import { secondaryButton } from "../../assets/components/ui";

const accentSurface = "bg-blue-50 dark:bg-[#171e2a]";
const panel = "rounded-xl border border-line bg-panel shadow-sm shadow-slate-900/5 dark:shadow-black/15";
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-blue-300";
const topicAction = `min-h-10 flex-1 px-3 xl:flex-none ${focusRing}`;

export const interviewStyles = {
  theme: "bg-canvas text-ink dark:[--canvas:#111111] dark:[--panel:#1c1c1c] dark:[--inset:#19212f] dark:[--line:#303845] dark:[--track:#344158] dark:[--ink:#f5f5f5] dark:[--muted:#a3a3a3]",
  hero: `rounded-xl border border-blue-200/70 ${accentSurface} p-4 sm:p-6 dark:border-blue-400/25`,
  progressPanel: "rounded-lg border border-line bg-panel p-4 sm:w-64",
  panel,
  sectionTitle: "text-title",
  description: "text-sm leading-relaxed text-muted",
  roleButton: `grid min-h-16 min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border border-line p-2 text-left enabled:cursor-pointer enabled:hover:bg-inset disabled:cursor-not-allowed disabled:opacity-60 aria-pressed:border-primary aria-pressed:bg-blue-50 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:px-3 dark:aria-pressed:bg-[#171e2a] ${focusRing}`,
  roleIcon: "grid size-7 shrink-0 place-items-center rounded-md bg-inset text-on-primary-tint sm:size-8 dark:text-blue-200",
  topicRow: "grid min-w-0 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center xl:gap-4",
  badge: "inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
  reviewed: "bg-success-tint text-on-success-tint dark:bg-success/15 dark:text-emerald-300",
  pending: "bg-inset text-muted",
  startTraining: `inline-flex items-center justify-center gap-2 rounded-md bg-primary-tint text-sm font-medium text-on-primary-tint hover:bg-blue-100 dark:bg-blue-400/15 dark:text-blue-200 dark:hover:bg-blue-400/25 ${topicAction}`,
  practiceQuiz: `${secondaryButton} ${topicAction}`,
  reviewAction: `inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm font-medium text-muted hover:bg-inset hover:text-ink aria-pressed:text-on-success-tint dark:aria-pressed:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`,
};
