import type { ProfileAvailability } from "../../services/profileApi";

export const availabilityOptions: Record<ProfileAvailability, string> = {
  open: "Open to Work",
  interviewing: "Interviewing",
};

export function parseAvailability(value: string | null): ProfileAvailability | "" {
  return value === "open" || value === "interviewing" ? value : "";
}
