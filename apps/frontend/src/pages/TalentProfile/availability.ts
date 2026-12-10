export const availabilityOptions = {
  open: "Open to Work",
  interviewing: "Interviewing",
};

export type AvailabilityStatus = keyof typeof availabilityOptions;

export function parseAvailability(value: string | null): AvailabilityStatus | "" {
  return value === "open" || value === "interviewing" ? value : "";
}
