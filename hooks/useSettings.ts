"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";

export function useSettings() {
  const { user } = useAuth();
  const [defaultHourlyRate, setDefaultHourlyRate] = useState<number | null>(null);
  const [defaultWorkspaceId, setDefaultWorkspaceIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch("/api/settings", { credentials: "include" });
      if (!response.ok) {
        if (response.status === 401) return;
        throw new Error("Failed to fetch settings");
      }
      const data = await response.json();
      setDefaultHourlyRate(
        data.defaultHourlyRate != null ? Number(data.defaultHourlyRate) : null
      );
      setDefaultWorkspaceIdState(data.defaultWorkspaceId ?? null);
    } catch {
      setDefaultHourlyRate(null);
      setDefaultWorkspaceIdState(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const setDefaultRate = useCallback(
    async (rate: number | null) => {
      if (!user) return;
      try {
        const response = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ defaultHourlyRate: rate }),
        });
        if (!response.ok) throw new Error("Failed to save default rate");
        const data = await response.json();
        setDefaultHourlyRate(
          data.defaultHourlyRate != null ? Number(data.defaultHourlyRate) : null
        );
      } catch {
        throw new Error("Failed to save default rate");
      }
    },
    [user]
  );

  const setDefaultWorkspaceId = useCallback(
    async (workspaceId: string | null) => {
      if (!user) return;
      try {
        const response = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ defaultWorkspaceId: workspaceId }),
        });
        if (!response.ok) throw new Error("Failed to save default workspace");
        const data = await response.json();
        setDefaultWorkspaceIdState(data.defaultWorkspaceId ?? null);
      } catch {
        throw new Error("Failed to save default workspace");
      }
    },
    [user]
  );

  return {
    defaultHourlyRate,
    defaultWorkspaceId,
    loading,
    setDefaultRate,
    setDefaultWorkspaceId,
    refetch: fetchSettings,
  };
}
