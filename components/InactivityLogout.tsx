"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";

const INACTIVITY_MS = 30 * 60 * 1000; // 30 min
const WARNING_COUNTDOWN_MS = 60 * 1000; // 1 min to cancel

const activityEvents = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click"];

export function InactivityLogout() {
  const { signOut } = useAuth();
  const lastActivityRef = useRef(Date.now());
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const warningCountdownRef = useRef<number | null>(null);
  const [warningCountdown, setWarningCountdown] = useState<number | null>(null);

  useEffect(() => {
    warningCountdownRef.current = warningCountdown;
  }, [warningCountdown]);

  useEffect(() => {
    const resetInactivity = () => {
      lastActivityRef.current = Date.now();
      if (warningCountdownRef.current !== null) {
        setWarningCountdown(null);
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
      }
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      inactivityTimerRef.current = setTimeout(() => {
        inactivityTimerRef.current = null;
        setWarningCountdown(Math.floor(WARNING_COUNTDOWN_MS / 1000));
      }, INACTIVITY_MS);
    };

    inactivityTimerRef.current = setTimeout(() => {
      inactivityTimerRef.current = null;
      setWarningCountdown(Math.floor(WARNING_COUNTDOWN_MS / 1000));
    }, INACTIVITY_MS);

    activityEvents.forEach((ev) => window.addEventListener(ev, resetInactivity));

    return () => {
      activityEvents.forEach((ev) => window.removeEventListener(ev, resetInactivity));
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (warningCountdown === null || warningCountdown > 0) return;
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setWarningCountdown(null);
    signOut();
  }, [warningCountdown, signOut]);

  useEffect(() => {
    if (warningCountdown === null || warningCountdown <= 0) return;
    countdownTimerRef.current = setInterval(() => {
      setWarningCountdown((s) => (s === null || s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
    };
  }, [warningCountdown]);

  if (warningCountdown === null) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inactivity-logout-title"
    >
      <div
        className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 max-w-sm w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="inactivity-logout-title" className="text-lg font-semibold text-zinc-100 mb-2">
          Still there?
        </h2>
        <p className="text-zinc-400 text-sm mb-4">
          No activity for 30 minutes. You’ll be logged out in{" "}
          <span className="font-semibold text-amber-400">{warningCountdown}s</span> unless you
          interact.
        </p>
        <button
          type="button"
          onClick={() => {
            setWarningCountdown(null);
            lastActivityRef.current = Date.now();
            if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
            inactivityTimerRef.current = setTimeout(() => {
              inactivityTimerRef.current = null;
              setWarningCountdown(Math.floor(WARNING_COUNTDOWN_MS / 1000));
            }, INACTIVITY_MS);
          }}
          className="w-full bg-zinc-700 hover:bg-zinc-600 text-zinc-100 font-medium py-2.5 rounded-lg transition-colors"
        >
          I’m still here
        </button>
      </div>
    </div>
  );
}
