import { apiClient } from "../api/client.js";

export const invoicesService = {
  async list(params) {
    const { data } = await apiClient.get("/invoices", { params });
    return data.data;
  },
  async get(id) {
    const { data } = await apiClient.get(`/invoices/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/invoices", payload);
    return data.data;
  },
  async generateMonthly(payload) {
    const { data } = await apiClient.post("/invoices/generate-monthly", payload);
    return data.data;
  },
  async updateStatus(id, payload) {
    const { data } = await apiClient.patch(`/invoices/${id}/status`, payload);
    return data.data;
  }
};
