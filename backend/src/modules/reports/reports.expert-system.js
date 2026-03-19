const VALID_FOCUS_AREAS = new Set([
  "overall",
  "collections",
  "occupancy",
  "utilities",
  "contracts",
  "revenue"
]);

const SEVERITY_RANK = {
  critical: 0,
  warning: 1,
  positive: 2,
  info: 3
};

const PRIORITY_RANK = {
  high: 0,
  medium: 1,
  low: 2
};

const FOCUS_CATEGORY_ORDER = {
  overall: ["collections", "revenue", "occupancy", "utilities", "contracts", "general"],
  collections: ["collections", "revenue", "contracts", "occupancy", "utilities", "general"],
  occupancy: ["occupancy", "contracts", "collections", "revenue", "utilities", "general"],
  utilities: ["utilities", "occupancy", "collections", "revenue", "contracts", "general"],
  contracts: ["contracts", "occupancy", "collections", "revenue", "utilities", "general"],
  revenue: ["revenue", "collections", "occupancy", "contracts", "utilities", "general"]
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const round = (value, decimals = 1) => Number(Number(value || 0).toFixed(decimals));
const pluralize = (word, count) => (count === 1 ? word : `${word}s`);

const calculateChangePercent = (currentValue, previousValue) => {
  if (previousValue > 0) {
    return ((currentValue - previousValue) / previousValue) * 100;
  }

  if (currentValue > 0) {
    return 100;
  }

  return 0;
};

const getCategoryRank = (category, focus) => {
  const orderedCategories = FOCUS_CATEGORY_ORDER[focus] || FOCUS_CATEGORY_ORDER.overall;
  const index = orderedCategories.indexOf(category);

  return index === -1 ? orderedCategories.length : index;
};

const sortFindings = (findings, focus) =>
  [...findings].sort((left, right) => {
    const severityDelta = SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity];

    if (severityDelta !== 0) {
      return severityDelta;
    }

    return getCategoryRank(left.category, focus) - getCategoryRank(right.category, focus);
  });

const sortRecommendations = (recommendations, focus) =>
  [...recommendations].sort((left, right) => {
    const priorityDelta = PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority];

    if (priorityDelta !== 0) {
      return priorityDelta;
    }

    return getCategoryRank(left.category, focus) - getCategoryRank(right.category, focus);
  });

const getHealthStatus = (healthScore) => {
  if (healthScore >= 85) {
    return "strong";
  }

  if (healthScore >= 70) {
    return "stable";
  }

  if (healthScore >= 55) {
    return "watch";
  }

  return "critical";
};

export const normalizeAnalysisFocus = (value) =>
  VALID_FOCUS_AREAS.has(String(value || "").toLowerCase()) ? String(value).toLowerCase() : "overall";

const buildScorecard = (metrics) => {
  const occupancyRate = metrics.totalRooms > 0 ? round((metrics.occupiedRooms / metrics.totalRooms) * 100) : 0;
  const collectionRate =
    metrics.selectedMonthBilledTotal > 0
      ? round(((metrics.selectedMonthBilledTotal - metrics.selectedMonthOpenBalance) / metrics.selectedMonthBilledTotal) * 100)
      : null;
  const revenueChangePct =
    metrics.currentMonthRevenue > 0 || metrics.previousMonthRevenue > 0
      ? round(calculateChangePercent(metrics.currentMonthRevenue, metrics.previousMonthRevenue))
      : null;
  const utilityCoverageRate =
    metrics.occupiedRooms > 0 ? round((Math.min(metrics.utilityRoomsCovered, metrics.occupiedRooms) / metrics.occupiedRooms) * 100) : null;
  const utilityChangePct =
    metrics.currentUtilityTotal > 0 || metrics.previousUtilityTotal > 0
      ? round(calculateChangePercent(metrics.currentUtilityTotal, metrics.previousUtilityTotal))
      : null;
  const averageDailyIncome = metrics.activeCollectionDays > 0 ? round(metrics.selectedPeriodIncome / metrics.activeCollectionDays, 2) : 0;

  let healthScore = 100;

  if (occupancyRate < 60) {
    healthScore -= 18;
  } else if (occupancyRate < 80) {
    healthScore -= 10;
  }

  if (metrics.overdueInvoicesCount > 0) {
    healthScore -= Math.min(18, metrics.overdueInvoicesCount * 4);
  }

  if (collectionRate != null) {
    if (collectionRate < 75) {
      healthScore -= 12;
    } else if (collectionRate < 90) {
      healthScore -= 6;
    } else if (collectionRate >= 98) {
      healthScore += 2;
    }
  }

  if (revenueChangePct != null) {
    if (revenueChangePct < -15) {
      healthScore -= 12;
    } else if (revenueChangePct < 0) {
      healthScore -= 5;
    } else if (revenueChangePct > 10) {
      healthScore += 4;
    }
  }

  if (utilityCoverageRate != null && utilityCoverageRate < 80) {
    healthScore -= 8;
  }

  if (metrics.expiringWithin7Days > 0) {
    healthScore -= Math.min(10, metrics.expiringWithin7Days * 3);
  }

  if (metrics.maintenanceRooms > 0) {
    healthScore -= Math.min(6, metrics.maintenanceRooms * 2);
  }

  healthScore = clamp(Math.round(healthScore), 0, 100);

  return {
    health_score: healthScore,
    health_status: getHealthStatus(healthScore),
    occupancy_rate: occupancyRate,
    collection_rate: collectionRate,
    revenue_change_pct: revenueChangePct,
    utility_coverage_rate: utilityCoverageRate,
    utility_change_pct: utilityChangePct,
    average_daily_income: averageDailyIncome,
    outstanding_balance: metrics.outstandingBalance,
    overdue_balance: metrics.overdueBalance,
    overdue_invoices_count: metrics.overdueInvoicesCount,
    available_rooms: metrics.availableRooms,
    maintenance_rooms: metrics.maintenanceRooms,
    contracts_expiring_count: metrics.expiringWithinSelectedDays,
    selected_period_income: metrics.selectedPeriodIncome
  };
};

const buildFindings = (metrics, scorecard, filters) => {
  const findings = [];
  const missingUtilityReadings = Math.max(metrics.occupiedRooms - metrics.utilityRoomsCovered, 0);

  if (
    metrics.totalRooms === 0 &&
    metrics.currentMonthRevenue === 0 &&
    metrics.selectedMonthBilledTotal === 0 &&
    metrics.openInvoicesCount === 0
  ) {
    findings.push({
      id: "limited-data",
      severity: "info",
      category: "general",
      title: "More operational data is needed",
      message:
        "The expert system is active, but it needs room, invoice, and payment records before it can produce deeper business analysis.",
      stat_label: "Tracked rooms",
      stat_value: metrics.totalRooms,
      stat_format: "number"
    });

    return findings;
  }

  if (metrics.overdueInvoicesCount > 0) {
    const severity =
      metrics.overdueInvoicesCount >= 4 || metrics.overdueBalance >= Math.max(metrics.currentMonthRevenue * 0.35, 1)
        ? "critical"
        : "warning";

    findings.push({
      id: "overdue-invoices",
      severity,
      category: "collections",
      title:
        severity === "critical"
          ? "Overdue invoices are putting pressure on cash flow"
          : "There are overdue invoices that need follow-up",
      message: `${metrics.overdueInvoicesCount} overdue ${pluralize("invoice", metrics.overdueInvoicesCount)} are still open, and the longest delay is ${metrics.maxDaysOverdue} ${pluralize("day", metrics.maxDaysOverdue)}.`,
      stat_label: "Overdue balance",
      stat_value: metrics.overdueBalance,
      stat_format: "currency"
    });
  }

  if (scorecard.collection_rate != null) {
    if (scorecard.collection_rate < 80) {
      findings.push({
        id: "collection-rate-low",
        severity: "warning",
        category: "collections",
        title: "Collection performance is below target",
        message: `Only ${scorecard.collection_rate}% of billed value for ${filters.billing_month.slice(0, 7)} has been collected so far.`,
        stat_label: "Collection rate",
        stat_value: scorecard.collection_rate,
        stat_format: "percent"
      });
    } else if (scorecard.collection_rate >= 95 && metrics.overdueInvoicesCount === 0) {
      findings.push({
        id: "collection-rate-healthy",
        severity: "positive",
        category: "collections",
        title: "Collections are landing on time",
        message: `The selected billing month has a healthy collection rate with no overdue invoices detected in the current snapshot.`,
        stat_label: "Collection rate",
        stat_value: scorecard.collection_rate,
        stat_format: "percent"
      });
    }
  }

  if (metrics.totalRooms > 0) {
    if (scorecard.occupancy_rate < 75) {
      findings.push({
        id: "occupancy-low",
        severity: "warning",
        category: "occupancy",
        title: "Occupancy is below the usual target range",
        message: `${metrics.availableRooms} ${pluralize("room", metrics.availableRooms)} are available and ${metrics.maintenanceRooms} ${pluralize("room", metrics.maintenanceRooms)} are in maintenance, reducing sellable inventory.`,
        stat_label: "Occupancy rate",
        stat_value: scorecard.occupancy_rate,
        stat_format: "percent"
      });
    } else if (scorecard.occupancy_rate >= 90) {
      findings.push({
        id: "occupancy-strong",
        severity: "positive",
        category: "occupancy",
        title: "Occupancy remains strong",
        message: "Most rooms are generating revenue, which gives the property a solid operating base.",
        stat_label: "Occupancy rate",
        stat_value: scorecard.occupancy_rate,
        stat_format: "percent"
      });
    }
  }

  if (scorecard.revenue_change_pct != null && Math.abs(scorecard.revenue_change_pct) >= 5) {
    findings.push({
      id: scorecard.revenue_change_pct >= 0 ? "revenue-up" : "revenue-down",
      severity: scorecard.revenue_change_pct >= 0 ? "positive" : "warning",
      category: "revenue",
      title:
        scorecard.revenue_change_pct >= 0
          ? "Monthly revenue is improving"
          : "Monthly revenue is trending down",
      message:
        scorecard.revenue_change_pct >= 0
          ? `Collections this month are ${Math.abs(scorecard.revenue_change_pct)}% higher than last month.`
          : `Collections this month are ${Math.abs(scorecard.revenue_change_pct)}% lower than last month.`,
      stat_label: "Revenue trend",
      stat_value: scorecard.revenue_change_pct,
      stat_format: "signed_percent"
    });
  }

  if (scorecard.utility_coverage_rate != null) {
    if (scorecard.utility_coverage_rate < 100) {
      findings.push({
        id: "utility-readings-missing",
        severity: "warning",
        category: "utilities",
        title: "Utility readings are incomplete for occupied rooms",
        message: `${missingUtilityReadings} occupied ${pluralize("room", missingUtilityReadings)} do not yet have utility readings recorded for ${filters.billing_month.slice(0, 7)}.`,
        stat_label: "Utility coverage",
        stat_value: scorecard.utility_coverage_rate,
        stat_format: "percent"
      });
    } else if (metrics.occupiedRooms > 0) {
      findings.push({
        id: "utility-readings-complete",
        severity: "positive",
        category: "utilities",
        title: "Utility capture is complete",
        message: "Every occupied room has a utility reading recorded for the selected billing month.",
        stat_label: "Utility coverage",
        stat_value: scorecard.utility_coverage_rate,
        stat_format: "percent"
      });
    }
  }

  if (metrics.expiringWithinSelectedDays > 0) {
    findings.push({
      id: "contracts-expiring",
      severity: metrics.expiringWithin7Days > 0 ? "warning" : "info",
      category: "contracts",
      title: "Contract renewals are approaching",
      message: `${metrics.expiringWithin7Days} ${pluralize("contract", metrics.expiringWithin7Days)} expire within 7 days and ${metrics.expiringWithinSelectedDays} within ${filters.contract_days} days.`,
      stat_label: "Expiring contracts",
      stat_value: metrics.expiringWithinSelectedDays,
      stat_format: "number"
    });
  }

  if (metrics.maintenanceRooms > 0 && scorecard.occupancy_rate >= 75) {
    findings.push({
      id: "maintenance-capacity",
      severity: "info",
      category: "occupancy",
      title: "Maintenance rooms are limiting future occupancy",
      message: `${metrics.maintenanceRooms} ${pluralize("room", metrics.maintenanceRooms)} are temporarily unavailable because of maintenance work.`,
      stat_label: "Maintenance rooms",
      stat_value: metrics.maintenanceRooms,
      stat_format: "number"
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: "steady-operations",
      severity: "positive",
      category: "general",
      title: "Operations look steady",
      message: "The expert system did not detect any urgent revenue, occupancy, utility, or contract risks in the selected view.",
      stat_label: "Health score",
      stat_value: scorecard.health_score,
      stat_format: "number"
    });
  }

  return findings;
};

const buildRecommendations = (metrics, scorecard, filters) => {
  const recommendations = [];
  const topOverdueInvoice = metrics.topOverdueInvoices[0];
  const missingUtilityReadings = Math.max(metrics.occupiedRooms - metrics.utilityRoomsCovered, 0);

  if (metrics.overdueInvoicesCount > 0) {
    recommendations.push({
      id: "follow-up-overdue",
      priority: "high",
      category: "collections",
      title: "Follow up overdue invoices first",
      action: topOverdueInvoice
        ? `Start with invoice ${topOverdueInvoice.invoice_number} for room ${topOverdueInvoice.room_number}, then work down the rest of the overdue list.`
        : "Call or message the tenants behind overdue invoices and confirm payment commitments.",
      impact: "This is the fastest way to reduce cash-flow pressure and prevent balances from aging further."
    });
  }

  if (metrics.expiringWithin7Days > 0) {
    recommendations.push({
      id: "renew-urgent-contracts",
      priority: "high",
      category: "contracts",
      title: "Resolve urgent contract renewals this week",
      action: `Contact tenants whose contracts expire within 7 days and confirm whether each lease will renew, terminate, or transition to a new agreement.`,
      impact: "This protects occupancy and prevents avoidable vacancy gaps."
    });
  }

  if (scorecard.utility_coverage_rate != null && scorecard.utility_coverage_rate < 100) {
    recommendations.push({
      id: "complete-utility-readings",
      priority: "medium",
      category: "utilities",
      title: "Complete missing utility readings",
      action: `Record the missing utility readings for ${missingUtilityReadings} occupied ${pluralize("room", missingUtilityReadings)} in ${filters.billing_month.slice(0, 7)} before final invoice follow-up.`,
      impact: "Complete utility data improves billing accuracy and helps avoid under-charging."
    });
  }

  if (scorecard.occupancy_rate < 85 && metrics.availableRooms > 0) {
    recommendations.push({
      id: "fill-vacant-rooms",
      priority: "medium",
      category: "occupancy",
      title: "Prioritize filling vacant rooms",
      action: "Review available rooms, refresh listings, and focus staff outreach on the highest-rent ready-to-move units.",
      impact: "Reducing vacancy lifts recurring monthly revenue without changing pricing."
    });
  }

  if (scorecard.revenue_change_pct != null && scorecard.revenue_change_pct < -10) {
    recommendations.push({
      id: "review-revenue-drop",
      priority: "medium",
      category: "revenue",
      title: "Investigate the revenue drop",
      action: "Compare this month's collections against last month by invoice status, payment timing, and room occupancy to locate the main slowdown.",
      impact: "This helps separate a temporary delay from a structural occupancy or collections issue."
    });
  }

  if (metrics.maintenanceRooms > 0) {
    recommendations.push({
      id: "return-maintenance-rooms",
      priority: "low",
      category: "occupancy",
      title: "Return maintenance rooms to service",
      action: "Track the repair status of each maintenance room and clear any ready rooms for leasing as soon as possible.",
      impact: "Restoring room inventory expands occupancy potential and improves revenue resilience."
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "maintain-process",
      priority: "low",
      category: "general",
      title: "Maintain the current operating rhythm",
      action: "Keep reviewing collections, occupancy, and contract alerts weekly so small issues are caught before they become urgent.",
      impact: "Consistent monitoring helps preserve the current performance level."
    });
  }

  return recommendations;
};

const buildOverview = (scorecard, findings, focus) => {
  const riskFindings = findings.filter((finding) => finding.severity === "critical" || finding.severity === "warning");
  const topFinding = riskFindings[0] || findings[0];

  if (!topFinding) {
    return {
      headline: "Expert analysis is ready",
      summary: "The expert system reviewed the current business data and did not find anything notable yet."
    };
  }

  if (scorecard.health_status === "critical") {
    return {
      headline: topFinding.title,
      summary: `The business health score is ${scorecard.health_score}/100, and the main priority in the ${focus} view is to address the highest-risk issue first.`
    };
  }

  if (scorecard.health_status === "watch") {
    return {
      headline: topFinding.title,
      summary: `The business is operating, but the expert system sees a few watch items that should be handled before they start affecting revenue or occupancy.`
    };
  }

  if (scorecard.health_status === "stable") {
    return {
      headline: topFinding.title,
      summary: `Overall performance is stable. The expert system recommends a focused review of the highest-ranked finding in the ${focus} analysis.`
    };
  }

  return {
    headline: topFinding.title,
    summary: "The current data looks healthy overall, with more positive operating signals than risk signals in the selected analysis."
  };
};

export const buildExpertAnalysis = ({ metrics, filters }) => {
  const focus = normalizeAnalysisFocus(filters.focus);
  const scorecard = buildScorecard(metrics);
  const findings = sortFindings(buildFindings(metrics, scorecard, filters), focus).slice(0, 5);
  const recommendations = sortRecommendations(buildRecommendations(metrics, scorecard, filters), focus).slice(0, 5);

  return {
    generated_at: new Date().toISOString(),
    focus,
    filters,
    overview: buildOverview(scorecard, findings, focus),
    scorecard,
    findings,
    recommendations
  };
};
