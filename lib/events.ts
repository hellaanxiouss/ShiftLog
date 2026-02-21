/** Dispatched when shifts are added, updated, or deleted. Listen in components that show compliance/hours so they refetch. */
export const SHIFTS_UPDATED = "shiftsUpdated";

export function emitShiftsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SHIFTS_UPDATED));
  }
}
