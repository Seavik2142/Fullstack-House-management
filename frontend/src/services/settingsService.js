import { apiClient } from "../api/client.js";

export const settingsService = {
  async getSettings() {
    const { data } = await apiClient.get("/settings");
    return data.data;
  },
  async updateSettings(payload) {
    const { data } = await apiClient.put("/settings", payload);
    return data.data;
  }
};
