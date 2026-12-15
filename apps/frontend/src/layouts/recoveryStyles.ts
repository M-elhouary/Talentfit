import { card } from "../assets/components/ui";

export const recoveryStyles = {
  card: card + " mx-auto flex w-full max-w-md flex-col gap-6 p-5 sm:p-8",
  field: "w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel",
  error: "rounded-md border border-error/30 bg-error-tint px-4 py-2 text-[13px]/[18px] text-on-error-tint",
  form: "flex flex-col gap-4",
  statusIcon: "mb-1 grid size-9 place-items-center",
  heading: "flex flex-col items-center gap-1 text-center",
};
