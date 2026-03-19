import { apiClient } from "../api/client.js";

export const usersService = {
  async list() {
    const { data } = await apiClient.get("/users");
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/users", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/users/${id}`, payload);
    return data.data;
  },
  async updateStatus(id, payload) {
    const { data } = await apiClient.patch(`/users/${id}/status`, payload);
    return data.data;
  },
  async resetPassword(id, payload) {
    const { data } = await apiClient.patch(`/users/${id}/reset-password`, payload);
    return data.data;
  }
};
