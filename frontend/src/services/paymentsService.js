import { apiClient } from "../api/client.js";

export const paymentsService = {
  async list(params) {
    const { data } = await apiClient.get("/payments", { params });
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/payments", payload);
    return data.data;
  }
};
