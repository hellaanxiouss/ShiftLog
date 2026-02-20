import { calculateShiftHours } from "./compliance";

export function calculatePaycheck(totalHours: number, hourlyRate: number): number {
  return Math.round(totalHours * hourlyRate * 100) / 100;
}

export function getProjectedEarnings(
  remainingHours: number,
  hourlyRate: number
): number {
  return Math.round(remainingHours * hourlyRate * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function formatTime(hours: number): string {
  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);
  if (wholeHours === 0) {
    return `${minutes}m`;
  }
  if (minutes === 0) {
    return `${wholeHours}h`;
  }
  return `${wholeHours}h ${minutes}m`;
}

export function formatHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

export function formatDuration(startTime: string, endTime: string | null, breakDuration: number): string {
  if (!endTime) return "Active";
  const hours = calculateShiftHours(startTime, endTime, breakDuration);
  return formatTime(hours);
}
