import { apiClient } from "../api/client.js";

export const contractsService = {
  async list(params) {
    const { data } = await apiClient.get("/contracts", { params });
    return data.data;
  },
  async get(id) {
    const { data } = await apiClient.get(`/contracts/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/contracts", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/contracts/${id}`, payload);
    return data.data;
  },
  async updateStatus(id, payload) {
    const { data } = await apiClient.patch(`/contracts/${id}/status`, payload);
    return data.data;
  }
};
