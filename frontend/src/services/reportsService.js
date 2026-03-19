import { apiClient } from "../api/client.js";

export const reportsService = {
  async dashboardSummary() {
    const { data } = await apiClient.get("/reports/dashboard-summary");
    return data.data;
  },
  async dailyIncome(params) {
    const { data } = await apiClient.get("/reports/daily-income", { params });
    return data.data;
  },
  async monthlyIncome(params) {
    const { data } = await apiClient.get("/reports/monthly-income", { params });
    return data.data;
  },
  async unpaidInvoices(params) {
    const { data } = await apiClient.get("/reports/unpaid-invoices", { params });
    return data.data;
  },
  async occupancy() {
    const { data } = await apiClient.get("/reports/occupancy");
    return data.data;
  },
  async contractsExpiring(params) {
    const { data } = await apiClient.get("/reports/contracts-expiring", { params });
    return data.data;
  },
  async tenantList() {
    const { data } = await apiClient.get("/reports/tenant-list");
    return data.data;
  },
  async utilityUsage(params) {
    const { data } = await apiClient.get("/reports/utility-usage", { params });
    return data.data;
  },
  async expertAnalysis(params) {
    const { data } = await apiClient.get("/reports/expert-analysis", { params });
    return data.data;
  },
  async analystChat(payload) {
    const { data } = await apiClient.post("/reports/analyst-chat", payload);
    return data.data;
  }
};
