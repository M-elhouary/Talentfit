import { secondaryButton } from "../../assets/components/ui";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-blue-300";

export const directoryStyles = {
  frame: "mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
  hero: "relative isolate overflow-hidden rounded-xl border border-blue-200/70 bg-blue-50 p-5 sm:p-7 dark:border-blue-400/25 dark:bg-[#171e2a]",
  heroIcon: "grid size-10 shrink-0 place-items-center rounded-lg bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200",
  eyebrow: "text-xs font-semibold tracking-[0.12em] text-primary uppercase dark:text-blue-300",
  muted: "text-sm leading-relaxed text-muted",
  panel: "rounded-xl border border-line bg-panel shadow-sm shadow-slate-900/5 dark:shadow-black/15",
  filters: "space-y-4 p-4 sm:p-5",
  filterLabel: "text-xs font-semibold text-muted",
  field: `h-11 w-full rounded-lg border border-outline bg-canvas text-sm text-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20`,
  searchIcon: "pointer-events-none absolute left-3.5 text-muted",
  select: "px-3",
  viewGroup: "inline-flex h-11 shrink-0 items-center gap-1 rounded-lg border border-line bg-inset p-1",
  viewButton: `inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-muted transition hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-panel aria-pressed:text-primary aria-pressed:shadow-sm dark:aria-pressed:text-blue-300 ${focusRing}`,
  count: "text-sm font-medium text-muted",
  resultsList: "divide-y divide-line overflow-hidden",
  listLink: `group flex min-h-24 items-center justify-between gap-4 p-4 transition hover:bg-inset/70 sm:px-5 ${focusRing}`,
  gridLink: `group flex h-full min-h-60 flex-col gap-4 rounded-xl border border-line bg-panel p-4 shadow-sm shadow-slate-900/5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md dark:shadow-black/15 dark:hover:border-blue-400/40 sm:p-5 ${focusRing}`,
  cardGrid: "grid gap-3 sm:grid-cols-2 xl:grid-cols-3",
  profileName: "font-semibold tracking-tight text-ink group-hover:text-primary dark:group-hover:text-blue-300",
  detail: "inline-flex min-w-0 items-center gap-1.5 text-sm text-muted",
  skill: "max-w-full rounded-full border border-line bg-inset px-2.5 py-1 text-xs text-muted wrap-anywhere",
  moreSkills: "px-1 text-xs font-medium text-primary dark:text-blue-300",
  clearButton: `${secondaryButton} min-h-10 ${focusRing}`,
  statePanel: "grid min-h-64 place-items-center rounded-xl border border-line bg-panel px-5 py-10 text-center shadow-sm shadow-slate-900/5 dark:shadow-black/15",
  loadMore: `${secondaryButton} min-h-11 self-center px-6 ${focusRing}`,
};
