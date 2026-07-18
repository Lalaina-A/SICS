import { create } from "zustand";
import type { AxiosError } from "axios";

export type NotificationSeverity = "success" | "error" | "warning" | "info";

interface Notification {
  id: number;
  message: string;
  severity: NotificationSeverity;
}

interface NotificationState {
  notifications: Notification[];
  nextId: number;
  notify: (message: string, severity?: NotificationSeverity) => void;
  notifyError: (error: unknown) => void;
  dismiss: (id: number) => void;
}

function extractErrorMessage(error: unknown): string {
  if (!error) return "An unexpected error occurred";

  const axiosErr = error as AxiosError<{ message?: string; detail?: string; errors?: string[] }>;

  if (axiosErr?.response?.data) {
    const data = axiosErr.response.data;
    if (data.message) return data.message;
    if (data.detail) return data.detail;
    if (data.errors && data.errors.length > 0) return data.errors[0];
  }

  if (error instanceof Error) {
    if (error.message.startsWith("Request failed with status code")) {
      const code = error.message.replace("Request failed with status code ", "");
      return `Server error (${code}). Please try again.`;
    }
    if (error.message === "Network Error") {
      return "Network error. Please check your connection.";
    }
    return error.message;
  }

  return "An unexpected error occurred";
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  nextId: 1,

  notify: (message, severity = "info") => {
    const id = get().nextId;
    set((s) => ({
      notifications: [...s.notifications, { id, message, severity }],
      nextId: s.nextId + 1,
    }));
  },

  notifyError: (error) => {
    const message = extractErrorMessage(error);
    const id = get().nextId;
    set((s) => ({
      notifications: [
        ...s.notifications,
        { id, message, severity: "error" },
      ],
      nextId: s.nextId + 1,
    }));
  },

  dismiss: (id) => {
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    }));
  },
}));
