import { apiClient } from "../api/client.js";

export const tenantsService = {
  async list(params) {
    const { data } = await apiClient.get("/tenants", { params });
    return data.data;
  },
  async get(id) {
    const { data } = await apiClient.get(`/tenants/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/tenants", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/tenants/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await apiClient.delete(`/tenants/${id}`);
    return data.data;
  }
};
