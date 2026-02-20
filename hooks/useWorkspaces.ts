"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { Workspace } from "@/types/shift";

export function useWorkspaces() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWorkspaces = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch("/api/workspaces", { credentials: "include" });
      if (!response.ok) {
        if (response.status === 401) return;
        throw new Error("Failed to fetch workspaces");
      }
      const data = await response.json();
      setWorkspaces(Array.isArray(data) ? data : []);
    } catch {
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const createWorkspace = useCallback(
    async (name: string, hourlyRate: number) => {
      if (!user) return;
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, hourlyRate }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create workspace");
      }
      const created = await response.json();
      setWorkspaces((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      return created;
    },
    [user]
  );

  const updateWorkspace = useCallback(
    async (id: string, updates: { name?: string; hourlyRate?: number }) => {
      if (!user) return;
      const response = await fetch(`/api/workspaces/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to update workspace");
      }
      const updated = await response.json();
      setWorkspaces((prev) =>
        prev.map((w) => (w.id === id ? updated : w)).sort((a, b) => a.name.localeCompare(b.name))
      );
      return updated;
    },
    [user]
  );

  const deleteWorkspace = useCallback(
    async (id: string) => {
      if (!user) return;
      const response = await fetch(`/api/workspaces/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to delete workspace");
      setWorkspaces((prev) => prev.filter((w) => w.id !== id));
    },
    [user]
  );

  return {
    workspaces,
    loading,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    refetch: fetchWorkspaces,
  };
}
