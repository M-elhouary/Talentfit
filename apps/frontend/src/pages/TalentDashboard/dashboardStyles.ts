import { card, primaryButton, secondaryButton } from "../../assets/components/ui";

export const styles = {
  theme: "dark:[--canvas:#111111] dark:[--panel:#1c1c1c] dark:[--line:#2a2a2a] dark:[--ink:#f5f5f5] dark:[--muted:#a3a3a3]",
  grid: "grid gap-4 md:grid-cols-2 xl:grid-cols-[3fr_2fr]",
  surface: card,
  card: card + " flex min-w-0 flex-col gap-4 p-4 sm:p-5",
  title: "text-base font-semibold",
  muted: "text-sm leading-relaxed text-muted",
  icon: "grid size-8 shrink-0 place-items-center rounded-sm bg-inset text-muted",
  badge: "inline-flex w-fit shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium",
  success: "bg-success-tint text-on-success-tint dark:bg-success/15 dark:text-emerald-300",
  active: "bg-primary-tint text-on-primary-tint dark:bg-primary/20 dark:text-blue-300",
  primaryAction: primaryButton + " self-start",
  secondaryAction: secondaryButton + " self-start",
  topicRow: "min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(7rem,22%)_7rem_4.5rem]",
};
