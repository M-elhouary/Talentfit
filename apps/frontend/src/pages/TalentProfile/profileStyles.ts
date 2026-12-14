import { field, primaryFormAction, secondaryFormAction, textLink } from "../../assets/components/ui";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-blue-300";
const panel = "min-w-0 rounded-xl border border-line bg-panel shadow-sm shadow-slate-900/5 dark:shadow-black/15";
const action = `min-h-10 rounded-lg ${focusRing}`;

export const profileStyles = {
  frame: "mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
  hero: "flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200/70 bg-surface-accent p-4 sm:p-5 dark:border-blue-400/25",
  pageIcon: "grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-white",
  sectionIcon: "grid size-9 shrink-0 place-items-center rounded-lg bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200",
  sectionHeading: "flex min-w-0 items-center gap-3",
  title: "text-base font-semibold tracking-tight",
  muted: "text-sm leading-relaxed text-muted",
  panel,
  section: `${panel} space-y-4 p-4 sm:p-5`,
  overviewGrid: "grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
  availability: "inline-flex rounded-full bg-primary-tint px-2.5 py-1 text-xs font-medium text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200",
  skill: "max-w-full rounded-full border border-line bg-inset px-2.5 py-1 text-xs text-ink wrap-anywhere",
  profileLink: `${textLink} inline-flex items-center gap-1.5 rounded-md border border-outline px-3 py-2 text-sm hover:bg-inset ${focusRing}`,
  primaryAction: `${primaryFormAction} ${action}`,
  secondaryAction: `${secondaryFormAction} ${action}`,
  field: `${field} min-h-11 rounded-lg bg-canvas disabled:bg-inset disabled:text-muted`,
  media: "min-w-0 rounded-lg border border-line bg-inset/60 p-4",
};
