import { apiClient } from "../api/client.js";

export const authService = {
  async login(credentials) {
    const { data } = await apiClient.post("/auth/login", credentials);
    return data.data;
  },
  async me() {
    const { data } = await apiClient.get("/auth/me");
    return data.data;
  }
};
