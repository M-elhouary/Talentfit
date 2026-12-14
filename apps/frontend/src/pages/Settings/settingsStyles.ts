import { canvasField, formAction, secondaryFormAction } from "../../assets/components/ui";

const panel = "min-w-0 rounded-xl border bg-panel shadow-sm shadow-slate-900/5 dark:shadow-black/15";
const focusRing = "focus-visible:outline-offset-2";

export const settingsStyles = {
  frame: "mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
  hero: "flex min-w-0 items-start gap-3 rounded-xl border border-blue-200/70 bg-surface-accent p-4 sm:items-center sm:p-5 dark:border-blue-400/25",
  pageIcon: "grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-white",
  grid: "grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
  section: `${panel} space-y-4 border-line p-4 sm:p-5`,
  row: "flex flex-wrap items-center justify-between gap-3",
  heading: "flex min-w-0 items-start gap-3",
  headingIcon: "grid size-9 shrink-0 place-items-center rounded-lg bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200",
  title: "text-base leading-6 font-semibold tracking-tight",
  muted: "text-sm leading-relaxed text-muted",
  field: `${canvasField} min-h-11`,
  action: `${secondaryFormAction} min-h-11 ${focusRing}`,
  dangerAction: `${formAction} min-h-11 border border-error/35 bg-error-tint text-on-error-tint hover:bg-error-tint/80 ${focusRing}`,
  themeChoice: "inline-flex min-h-16 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs leading-snug font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-sm",
  themeSelected: "border-primary/45 bg-primary-tint text-on-primary-tint dark:border-blue-400/45 dark:bg-blue-400/15 dark:text-blue-200",
  themeIdle: "border-line bg-canvas text-muted hover:border-outline hover:bg-inset hover:text-ink",
  dialog: `${panel} m-auto w-[calc(100%-2rem)] max-w-md border-line p-4 text-ink backdrop:bg-black/50 sm:p-6`,
};
