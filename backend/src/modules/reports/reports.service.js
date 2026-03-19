import { query } from "../../db/query.js";
import { currentMonthStart, normalizeBillingMonth, normalizeDateInput, today } from "../../utils/date.js";
import { buildExpertAnalysis, normalizeAnalysisFocus } from "./reports.expert-system.js";

const normalizePositiveInteger = (value, fallback) => {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
};

const shiftMonthStart = (dateValue, monthsOffset) => {
  const date = new Date(`${dateValue}T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + monthsOffset);
  return date.toISOString().slice(0, 10);
};

export const getDashboardSummary = async () => {
  const [roomStatsResult, tenantCountResult, invoiceCountsResult, revenueResult, contractAlertsResult, recentPaymentsResult, recentInvoicesResult] =
    await Promise.all([
      query(
        `SELECT
           COUNT(*)::int AS total_rooms,
           COUNT(*) FILTER (WHERE status = 'occupied')::int AS occupied_rooms,
           COUNT(*) FILTER (WHERE status = 'available')::int AS available_rooms,
           COUNT(*) FILTER (WHERE status = 'maintenance')::int AS maintenance_rooms,
           COUNT(*) FILTER (WHERE status = 'reserved')::int AS reserved_rooms
         FROM rooms`
      ),
      query(`SELECT COUNT(*)::int AS total_tenants FROM tenants`),
      query(
        `SELECT
           COUNT(*) FILTER (WHERE invoice_status = 'unpaid')::int AS unpaid_invoices_count,
           COUNT(*) FILTER (WHERE invoice_status = 'partial')::int AS partial_paid_invoices_count,
           COALESCE(SUM(balance_due) FILTER (WHERE invoice_status IN ('unpaid', 'partial')), 0) AS outstanding_balance
         FROM invoices`
      ),
      query(
        `SELECT
           (
             SELECT COALESCE(SUM(amount), 0)
             FROM payments
             WHERE DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE)
           ) AS monthly_revenue,
           (
             SELECT COALESCE(SUM(water_amount + electricity_amount), 0)
             FROM invoices
             WHERE DATE_TRUNC('month', billing_month) = DATE_TRUNC('month', CURRENT_DATE)
               AND invoice_status <> 'cancelled'
           ) AS utility_revenue`
      ),
      query(
        `SELECT
           COUNT(*) FILTER (
             WHERE contract_status = 'active' AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
           )::int AS expiring_within_7_days,
           COUNT(*) FILTER (
             WHERE contract_status = 'active' AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
           )::int AS expiring_within_30_days
         FROM contracts`
      ),
      query(
        `SELECT
           p.id,
           p.payment_date,
           p.payment_method,
           p.amount,
           i.invoice_number,
           r.room_number,
           t.full_name AS tenant_name
         FROM payments p
         INNER JOIN invoices i ON i.id = p.invoice_id
         INNER JOIN rooms r ON r.id = i.room_id
         INNER JOIN tenants t ON t.id = i.tenant_id
         ORDER BY p.payment_date DESC, p.created_at DESC
         LIMIT 5`
      ),
      query(
        `SELECT
           i.id,
           i.invoice_number,
           i.billing_month,
           i.total_amount,
           i.balance_due,
           i.invoice_status,
           r.room_number,
           t.full_name AS tenant_name
         FROM invoices i
         INNER JOIN rooms r ON r.id = i.room_id
         INNER JOIN tenants t ON t.id = i.tenant_id
         ORDER BY i.created_at DESC
         LIMIT 5`
      )
    ]);

  return {
    room_stats: roomStatsResult.rows[0],
    tenant_summary: tenantCountResult.rows[0],
    invoice_summary: invoiceCountsResult.rows[0],
    income_summary: revenueResult.rows[0],
    contract_alerts: contractAlertsResult.rows[0],
    recent_payments: recentPaymentsResult.rows,
    recent_invoices: recentInvoicesResult.rows
  };
};

export const getDailyIncomeReport = async ({ start_date, end_date }) => {
  const endDate = normalizeDateInput(end_date) || today();
  const startDate = normalizeDateInput(start_date) || normalizeDateInput(new Date(Date.now() - 6 * 86400000));

  const { rows } = await query(
    `SELECT
       payment_date,
       SUM(amount) AS total_amount
     FROM payments
     WHERE payment_date BETWEEN $1 AND $2
     GROUP BY payment_date
     ORDER BY payment_date`,
    [startDate, endDate]
  );

  return {
    start_date: startDate,
    end_date: endDate,
    rows
  };
};

export const getMonthlyIncomeReport = async ({ months }) => {
  const monthCount = Number(months || 6);
  const { rows } = await query(
    `SELECT
       TO_CHAR(DATE_TRUNC('month', payment_date), 'YYYY-MM') AS month,
       SUM(amount) AS total_amount
     FROM payments
     WHERE payment_date >= DATE_TRUNC('month', CURRENT_DATE) - ($1 - 1) * INTERVAL '1 month'
     GROUP BY DATE_TRUNC('month', payment_date)
     ORDER BY DATE_TRUNC('month', payment_date)`,
    [monthCount]
  );

  return {
    months: monthCount,
    rows
  };
};

export const getUnpaidInvoicesReport = async ({ billing_month }) => {
  const values = [];
  const filters = [`i.invoice_status IN ('unpaid', 'partial')`];

  if (billing_month) {
    values.push(normalizeBillingMonth(billing_month));
    filters.push(`i.billing_month = $${values.length}`);
  }

  const { rows } = await query(
    `SELECT
       i.id,
       i.invoice_number,
       i.billing_month,
       i.total_amount,
       i.paid_amount,
       i.balance_due,
       i.invoice_status,
       i.due_date,
       r.room_number,
       t.full_name AS tenant_name
     FROM invoices i
     INNER JOIN rooms r ON r.id = i.room_id
     INNER JOIN tenants t ON t.id = i.tenant_id
     WHERE ${filters.join(" AND ")}
     ORDER BY i.due_date ASC, i.billing_month DESC`,
    values
  );

  return rows;
};

export const getOccupancyReport = async () => {
  const [summaryResult, rowsResult] = await Promise.all([
    query(
      `SELECT
         status,
         COUNT(*)::int AS count
       FROM rooms
       GROUP BY status
       ORDER BY status`
    ),
    query(
      `SELECT
         r.id,
         r.room_number,
         r.floor,
         r.building_block,
         r.status,
         t.full_name AS tenant_name
       FROM rooms r
       LEFT JOIN contracts c ON c.room_id = r.id AND c.contract_status = 'active'
       LEFT JOIN tenants t ON t.id = c.tenant_id
       ORDER BY r.building_block, r.floor, r.room_number`
    )
  ]);

  return {
    summary: summaryResult.rows,
    rows: rowsResult.rows
  };
};

export const getContractsExpiringReport = async ({ days }) => {
  const daysValue = Number(days || 30);
  const { rows } = await query(
    `SELECT
       c.id,
       c.start_date,
       c.end_date,
       c.contract_status,
       r.room_number,
       t.full_name AS tenant_name,
       (c.end_date - CURRENT_DATE) AS days_remaining
     FROM contracts c
     INNER JOIN rooms r ON r.id = c.room_id
     INNER JOIN tenants t ON t.id = c.tenant_id
     WHERE c.contract_status = 'active'
       AND c.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + ($1 || ' days')::interval
     ORDER BY c.end_date ASC`,
    [daysValue]
  );

  return {
    days: daysValue,
    rows
  };
};

export const getTenantListReport = async () => {
  const { rows } = await query(
    `SELECT
       t.id,
       t.full_name,
       t.phone,
       t.gender,
       t.move_in_date,
       r.room_number,
       c.contract_status
     FROM tenants t
     LEFT JOIN contracts c ON c.tenant_id = t.id AND c.contract_status = 'active'
     LEFT JOIN rooms r ON r.id = c.room_id
     ORDER BY t.full_name`
  );

  return rows;
};

export const getUtilityUsageReport = async ({ billing_month }) => {
  const normalizedMonth = normalizeBillingMonth(billing_month) || normalizeBillingMonth(today());
  const { rows } = await query(
    `SELECT
       ur.id,
       ur.billing_month,
       ur.water_usage,
       ur.water_total,
       ur.electricity_usage,
       ur.electricity_total,
       r.room_number
     FROM utility_readings ur
     INNER JOIN rooms r ON r.id = ur.room_id
     WHERE ur.billing_month = $1
     ORDER BY r.room_number`,
    [normalizedMonth]
  );

  return {
    billing_month: normalizedMonth,
    rows
  };
};

export const getExpertAnalysisReport = async ({ start_date, end_date, billing_month, contract_days, focus }) => {
  const endDate = normalizeDateInput(end_date) || today();
  const startDate = normalizeDateInput(start_date) || normalizeDateInput(new Date(Date.now() - 6 * 86400000));
  const normalizedMonth = normalizeBillingMonth(billing_month) || currentMonthStart();
  const previousMonth = shiftMonthStart(normalizedMonth, -1);
  const contractDays = normalizePositiveInteger(contract_days, 30);
  const normalizedFocus = normalizeAnalysisFocus(focus);

  const [roomStatsResult, invoiceHealthResult, selectedIncomeResult, revenueTrendResult, utilityTrendResult, contractResult, topOverdueResult] =
    await Promise.all([
      query(
        `SELECT
           COUNT(*)::int AS total_rooms,
           COUNT(*) FILTER (WHERE status = 'occupied')::int AS occupied_rooms,
           COUNT(*) FILTER (WHERE status = 'available')::int AS available_rooms,
           COUNT(*) FILTER (WHERE status = 'reserved')::int AS reserved_rooms,
           COUNT(*) FILTER (WHERE status = 'maintenance')::int AS maintenance_rooms
         FROM rooms`
      ),
      query(
        `SELECT
           COUNT(*) FILTER (WHERE invoice_status IN ('unpaid', 'partial'))::int AS open_invoices_count,
           COUNT(*) FILTER (WHERE invoice_status = 'unpaid')::int AS unpaid_invoices_count,
           COUNT(*) FILTER (WHERE invoice_status = 'partial')::int AS partial_invoices_count,
           COALESCE(SUM(balance_due) FILTER (WHERE invoice_status IN ('unpaid', 'partial')), 0) AS outstanding_balance,
           COUNT(*) FILTER (
             WHERE invoice_status IN ('unpaid', 'partial')
               AND due_date < CURRENT_DATE
           )::int AS overdue_invoices_count,
           COALESCE(
             SUM(balance_due) FILTER (
               WHERE invoice_status IN ('unpaid', 'partial')
                 AND due_date < CURRENT_DATE
             ),
             0
           ) AS overdue_balance,
           COALESCE(
             MAX((CURRENT_DATE - due_date)) FILTER (
               WHERE invoice_status IN ('unpaid', 'partial')
                 AND due_date < CURRENT_DATE
             ),
             0
           )::int AS max_days_overdue,
           COALESCE(
             SUM(total_amount) FILTER (
               WHERE billing_month = $1
                 AND invoice_status <> 'cancelled'
             ),
             0
           ) AS selected_month_billed_total,
           COALESCE(
             SUM(balance_due) FILTER (
               WHERE billing_month = $1
                 AND invoice_status IN ('unpaid', 'partial')
             ),
             0
           ) AS selected_month_open_balance
         FROM invoices`,
        [normalizedMonth]
      ),
      query(
        `SELECT
           COALESCE(SUM(amount), 0) AS selected_period_income,
           COUNT(DISTINCT payment_date)::int AS active_collection_days
         FROM payments
         WHERE payment_date BETWEEN $1 AND $2`,
        [startDate, endDate]
      ),
      query(
        `SELECT
           COALESCE(
             SUM(amount) FILTER (
               WHERE DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE)
             ),
             0
           ) AS current_month_revenue,
           COALESCE(
             SUM(amount) FILTER (
               WHERE DATE_TRUNC('month', payment_date) = DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
             ),
             0
           ) AS previous_month_revenue
         FROM payments`
      ),
      query(
        `SELECT
           COALESCE(
             SUM(water_total + electricity_total) FILTER (WHERE billing_month = $1),
             0
           ) AS current_utility_total,
           COUNT(*) FILTER (WHERE billing_month = $1)::int AS utility_rooms_covered,
           COALESCE(
             SUM(water_total + electricity_total) FILTER (WHERE billing_month = $2),
             0
           ) AS previous_utility_total
         FROM utility_readings`,
        [normalizedMonth, previousMonth]
      ),
      query(
        `SELECT
           COUNT(*) FILTER (
             WHERE contract_status = 'active'
               AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
           )::int AS expiring_within_7_days,
           COUNT(*) FILTER (
             WHERE contract_status = 'active'
               AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + ($1 || ' days')::interval
           )::int AS expiring_within_selected_days,
           COUNT(*) FILTER (
             WHERE contract_status = 'active'
               AND end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
           )::int AS expiring_within_30_days
         FROM contracts`,
        [contractDays]
      ),
      query(
        `SELECT
           i.invoice_number,
           i.balance_due,
           i.due_date,
           r.room_number,
           t.full_name AS tenant_name,
           (CURRENT_DATE - i.due_date)::int AS days_overdue
         FROM invoices i
         INNER JOIN rooms r ON r.id = i.room_id
         INNER JOIN tenants t ON t.id = i.tenant_id
         WHERE i.invoice_status IN ('unpaid', 'partial')
           AND i.due_date < CURRENT_DATE
         ORDER BY i.balance_due DESC, i.due_date ASC
         LIMIT 5`
      )
    ]);

  const roomStats = roomStatsResult.rows[0];
  const invoiceHealth = invoiceHealthResult.rows[0];
  const selectedIncome = selectedIncomeResult.rows[0];
  const revenueTrend = revenueTrendResult.rows[0];
  const utilityTrend = utilityTrendResult.rows[0];
  const contractSnapshot = contractResult.rows[0];

  return buildExpertAnalysis({
    metrics: {
      totalRooms: Number(roomStats.total_rooms || 0),
      occupiedRooms: Number(roomStats.occupied_rooms || 0),
      availableRooms: Number(roomStats.available_rooms || 0),
      reservedRooms: Number(roomStats.reserved_rooms || 0),
      maintenanceRooms: Number(roomStats.maintenance_rooms || 0),
      openInvoicesCount: Number(invoiceHealth.open_invoices_count || 0),
      unpaidInvoicesCount: Number(invoiceHealth.unpaid_invoices_count || 0),
      partialInvoicesCount: Number(invoiceHealth.partial_invoices_count || 0),
      outstandingBalance: Number(invoiceHealth.outstanding_balance || 0),
      overdueInvoicesCount: Number(invoiceHealth.overdue_invoices_count || 0),
      overdueBalance: Number(invoiceHealth.overdue_balance || 0),
      maxDaysOverdue: Number(invoiceHealth.max_days_overdue || 0),
      selectedMonthBilledTotal: Number(invoiceHealth.selected_month_billed_total || 0),
      selectedMonthOpenBalance: Number(invoiceHealth.selected_month_open_balance || 0),
      selectedPeriodIncome: Number(selectedIncome.selected_period_income || 0),
      activeCollectionDays: Number(selectedIncome.active_collection_days || 0),
      currentMonthRevenue: Number(revenueTrend.current_month_revenue || 0),
      previousMonthRevenue: Number(revenueTrend.previous_month_revenue || 0),
      currentUtilityTotal: Number(utilityTrend.current_utility_total || 0),
      previousUtilityTotal: Number(utilityTrend.previous_utility_total || 0),
      utilityRoomsCovered: Number(utilityTrend.utility_rooms_covered || 0),
      expiringWithin7Days: Number(contractSnapshot.expiring_within_7_days || 0),
      expiringWithinSelectedDays: Number(contractSnapshot.expiring_within_selected_days || 0),
      expiringWithin30Days: Number(contractSnapshot.expiring_within_30_days || 0),
      topOverdueInvoices: topOverdueResult.rows.map((row) => ({
        ...row,
        balance_due: Number(row.balance_due || 0),
        days_overdue: Number(row.days_overdue || 0)
      }))
    },
    filters: {
      start_date: startDate,
      end_date: endDate,
      billing_month: normalizedMonth,
      contract_days: contractDays,
      focus: normalizedFocus
    }
  });
};
