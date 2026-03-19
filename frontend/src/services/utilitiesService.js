import { apiClient } from "../api/client.js";

export const utilitiesService = {
  async list(params) {
    const { data } = await apiClient.get("/utilities", { params });
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/utilities", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/utilities/${id}`, payload);
    return data.data;
  }
};
