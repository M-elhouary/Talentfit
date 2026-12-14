import { card, primaryButton, secondaryButton } from "../../assets/components/ui";

const accentSurface = "bg-blue-50 dark:bg-[#171e2a]";
const cardFrame = "rounded-xl border bg-panel shadow-sm shadow-slate-900/5 dark:shadow-black/15";
const cardPadding = "px-4 sm:px-5";
const iconFrame = "grid size-8 shrink-0 place-items-center rounded-sm";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-blue-300";
const cardAction = `min-h-10 w-full sm:w-fit ${focusRing}`;

export const styles = {
  theme: "dark:[--canvas:#111111] dark:[--panel:#1c1c1c] dark:[--inset:#19212f] dark:[--line:#303845] dark:[--track:#344158] dark:[--ink:#f5f5f5] dark:[--muted:#a3a3a3]",
  welcome: `rounded-md border border-blue-200/70 ${accentSurface} p-4 sm:p-5 dark:border-blue-400/25`,
  grid: "grid gap-4 md:grid-cols-2 xl:grid-cols-[3fr_2fr]",
  surface: `${cardFrame} border-line`,
  card: `${card} flex min-w-0 flex-col gap-4 p-4 sm:p-5`,
  overviewCard: `${cardFrame} flex min-w-0 flex-col border-line`,
  featuredCard: `${cardFrame} flex min-w-0 flex-col border-blue-200 dark:border-blue-400/35`,
  cardHeader: `flex items-start gap-3 rounded-t-[inherit] border-b border-line py-4 ${cardPadding}`,
  featuredHeader: accentSurface,
  cardBody: `flex grow flex-col gap-4 py-4 ${cardPadding}`,
  cardFooter: `mt-auto border-t border-line py-3 ${cardPadding}`,
  stat: "min-w-0 space-y-1 rounded-lg border border-line bg-inset px-3 py-2.5 sm:px-4",
  title: "text-base font-semibold tracking-tight",
  muted: "text-sm leading-relaxed text-muted",
  headingIcon: "grid size-9 shrink-0 place-items-center rounded-md bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200",
  topicIcon: `${iconFrame} bg-inset text-on-primary-tint dark:text-blue-300`,
  badge: "inline-flex w-fit shrink-0 items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium",
  success: "bg-success-tint text-on-success-tint dark:bg-success/15 dark:text-emerald-300",
  active: "bg-primary-tint text-on-primary-tint dark:bg-primary/20 dark:text-blue-300",
  progressFill: "bg-primary dark:bg-blue-400",
  progressValue: "text-base font-semibold tabular-nums text-on-primary-tint dark:text-blue-200",
  primaryAction: `${primaryButton} ${cardAction}`,
  secondaryAction: `${secondaryButton} self-start ${focusRing}`,
  overviewAction: `${secondaryButton} ${cardAction}`,
  focusRing,
  topicTableHeader: `border-b border-line ${accentSurface} text-on-primary-tint dark:text-blue-200`,
  topicRow: "min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(7rem,22%)_7rem_4.5rem]",
};
