"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClockButton } from "@/components/ClockButton";
import { ComplianceGauge } from "@/components/ComplianceGauge";
import { PaycheckDisplay } from "../components/PaycheckDisplay";
import { ActivityFeed } from "@/components/ActivityFeed";
import { BreakToggle } from "@/components/BreakToggle";
import { AuthButton } from "@/components/AuthButton";
import { HoursLeftBlock } from "@/components/HoursLeftBlock";
import { ManualClockEntry } from "@/components/ManualClockEntry";
import { InactivityLogout } from "@/components/InactivityLogout";
import { useShifts } from "@/hooks/useShifts";
import { useAuth } from "@/lib/auth/AuthProvider";
import { SHIFTS_UPDATED } from "@/lib/events";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <main className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-400">Loading...</div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return <DashboardContent />;
}

function DashboardContent() {
  const { activeShift, refetch: refetchShifts } = useShifts();
  const [isBreakActive, setBreakActive] = useState(false);

  useEffect(() => {
    const handler = () => refetchShifts();
    window.addEventListener(SHIFTS_UPDATED, handler);
    return () => window.removeEventListener(SHIFTS_UPDATED, handler);
  }, [refetchShifts]);

  useEffect(() => {
    if (!activeShift) setBreakActive(false);
  }, [activeShift]);

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="min-h-screen bg-zinc-950">
      <InactivityLogout />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <header className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-zinc-100 mb-2">
              Constraint
            </h1>
            <div className="text-zinc-400">{currentDate}</div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/settings"
              className="px-4 py-2 text-zinc-400 hover:text-zinc-100 rounded-lg transition-colors"
            >
              Settings
            </a>
            <AuthButton />
          </div>
        </header>

        <div className="mb-6">
          <PaycheckDisplay />
        </div>

        <div className="mb-6">
          <ClockButton
            isBreakActive={isBreakActive}
            setBreakActive={setBreakActive}
          />
        </div>

        <div className="mb-6">
          <ManualClockEntry />
        </div>

        {activeShift && (
          <div className="mb-6 flex justify-center">
            <BreakToggle
              isBreakActive={isBreakActive}
              setBreakActive={setBreakActive}
            />
          </div>
        )}

        <div className="mb-6">
          <ComplianceGauge />
        </div>

        <div className="mb-6">
          <HoursLeftBlock />
        </div>

        <div>
          <ActivityFeed />
        </div>
      </div>
    </main>
  );
}
