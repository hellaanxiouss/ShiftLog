"use client";

import { useState, useEffect, useCallback } from "react";
import { ComplianceData } from "@/types/shift";
import { useAuth } from "@/lib/auth/AuthProvider";

export function useCompliance() {
  const { user } = useAuth();
  const [complianceData, setComplianceData] = useState<ComplianceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCompliance = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch("/api/compliance", {
        credentials: "include",
      });
      if (!response.ok) {
        if (response.status === 401) {
          window.location.href = "/login";
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch compliance data");
      }
      const data = await response.json();
      if (data && typeof data === "object") {
        setComplianceData(data as ComplianceData);
        setError(null);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (err) {
      console.error("Compliance fetch error:", err);
      setError(err instanceof Error ? err.message : "Unknown error");
      setComplianceData(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchCompliance();
      const interval = setInterval(fetchCompliance, 60000);
      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [user, fetchCompliance]);

  return {
    complianceData,
    loading,
    error,
    refetch: fetchCompliance,
  };
}
