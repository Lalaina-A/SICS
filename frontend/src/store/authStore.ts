import { create } from "zustand";
import api from "../api/client";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: "USER" | "MANAGER" | "ADMIN";
  clearance_level: 1 | 2 | 3 | 4;
  totp_enabled: boolean;
  avatar?: string;
  avatar_url?: string | null;
  employee_profile?: {
    employee_id: string;
    first_name: string;
    last_name: string;
    display_name?: string | null;
    job_title?: string | null;
    department?: string | null;
    team?: string | null;
    phone?: string | null;
    office_location?: string | null;
    manager_id?: string | null;
    hired_at?: string | null;
  } | null;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  twoFAToken: string | null;
  isAuthenticated: boolean;
  pendingTwoFA: boolean;

  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, username: string, password: string) => Promise<void>;
  logout: () => void;
  verifyTOTP: (code: string) => Promise<void>;
  setupTOTP: () => Promise<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
  }>;
  confirmTOTP: (
    totpCode: string,
    secret: string,
  ) => Promise<{ message: string; backupCodes: string[] }>;
  loadAuthFromStorage: () => void;
  setAuthTokens: (
    accessToken: string,
    refreshToken: string,
    user: AuthUser,
  ) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  twoFAToken: null,
  isAuthenticated: false,
  pendingTwoFA: false,

  login: async (email: string, password: string) => {
    const response = await api.post("/auth/login", { email, password });
    const payload = response.data?.data ?? response.data;
    const { token, refreshToken, user, requires2FA } = payload;

    if (requires2FA) {
      // Store the short-lived 2FA token and mark pending — do NOT set isAuthenticated yet
      set({
        twoFAToken: token ?? null,
        pendingTwoFA: true,
        isAuthenticated: false,
        accessToken: null,
        refreshToken: null,
        user: null,
      });
      return;
    }

    set({
      accessToken: token,
      refreshToken: refreshToken ?? null,
      user,
      isAuthenticated: true,
      pendingTwoFA: false,
      twoFAToken: null,
    });
    localStorage.setItem("access_token", token);
    if (refreshToken) {
      localStorage.setItem("refresh_token", refreshToken);
    } else {
      localStorage.removeItem("refresh_token");
    }
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  },

  signup: async (email: string, username: string, password: string) => {
    const response = await api.post("/auth/register", {
      email,
      username,
      password,
    });
    const payload = response.data?.data ?? response.data;
    const { token, refreshToken, user } = payload;
    set({
      accessToken: token,
      refreshToken: refreshToken ?? null,
      user,
      isAuthenticated: true,
      pendingTwoFA: false,
      twoFAToken: null,
    });
    localStorage.setItem("access_token", token);
    if (refreshToken) {
      localStorage.setItem("refresh_token", refreshToken);
    } else {
      localStorage.removeItem("refresh_token");
    }
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  },

  logout: () => {
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      twoFAToken: null,
      isAuthenticated: false,
      pendingTwoFA: false,
    });
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    api.defaults.headers.common["Authorization"] = "";
  },

  verifyTOTP: async (code: string) => {
    const { twoFAToken } = get();

    // Send the short-lived 2FA token in the Authorization header so the server
    // can identify which partial-login session this verification belongs to.
    // The request interceptor only sets Authorization when access_token exists in
    // localStorage; since we haven't stored it yet, our custom header is preserved.
    const response = await api.post(
      "/auth/verify-2fa",
      { code },
      twoFAToken
        ? { headers: { Authorization: `Bearer ${twoFAToken}` } }
        : undefined,
    );

    const payload = response.data?.data ?? response.data;
    const { token, refreshToken, user } = payload;
    set({
      accessToken: token,
      refreshToken: refreshToken ?? null,
      user,
      isAuthenticated: true,
      pendingTwoFA: false,
      twoFAToken: null,
    });
    localStorage.setItem("access_token", token);
    if (refreshToken) {
      localStorage.setItem("refresh_token", refreshToken);
    } else {
      localStorage.removeItem("refresh_token");
    }
    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    } else {
      localStorage.removeItem("user");
    }
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  },

  setupTOTP: async () => {
    const response = await api.post("/auth/2fa/setup");
    const payload = response.data?.data ?? response.data;
    return payload;
  },

  confirmTOTP: async (totpCode: string, secret: string) => {
    const response = await api.post("/auth/2fa/confirm", { code: totpCode, secret });
    const payload = response.data?.data ?? response.data;
    return payload;
  },

  loadAuthFromStorage: () => {
    const accessToken = localStorage.getItem("access_token");
    const refreshToken = localStorage.getItem("refresh_token");
    const rawUser = localStorage.getItem("user");

    if (!accessToken || !rawUser || rawUser === "undefined" || rawUser === "null") {
      return;
    }

    try {
      const parsedUser = JSON.parse(rawUser) as AuthUser;
      set({
        accessToken,
        refreshToken,
        user: parsedUser,
        isAuthenticated: true,
        pendingTwoFA: false,
        twoFAToken: null,
      });
      api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
    } catch {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        twoFAToken: null,
        isAuthenticated: false,
        pendingTwoFA: false,
      });
      api.defaults.headers.common["Authorization"] = "";
    }
  },

  setAuthTokens: (
    accessToken: string,
    refreshToken: string,
    user: AuthUser,
  ) => {
    set({
      accessToken,
      refreshToken,
      user,
      isAuthenticated: true,
      pendingTwoFA: false,
      twoFAToken: null,
    });
    localStorage.setItem("access_token", accessToken);
    localStorage.setItem("refresh_token", refreshToken);
    localStorage.setItem("user", JSON.stringify(user));
    api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
  },
}));
