import { apiClient } from "../api/client.js";

export const roomsService = {
  async list(params) {
    const { data } = await apiClient.get("/rooms", { params });
    return data.data;
  },
  async get(id) {
    const { data } = await apiClient.get(`/rooms/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await apiClient.post("/rooms", payload);
    return data.data;
  },
  async update(id, payload) {
    const { data } = await apiClient.put(`/rooms/${id}`, payload);
    return data.data;
  },
  async remove(id) {
    const { data } = await apiClient.delete(`/rooms/${id}`);
    return data.data;
  }
};
