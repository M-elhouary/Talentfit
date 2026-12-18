const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:focus-visible:outline-blue-300";

export const trainingStyles = {
  frame: "mx-auto flex min-h-0 w-full max-w-7xl min-w-0 flex-1 flex-col gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4 lg:px-8",
  backLink: `inline-flex shrink-0 items-center gap-1 rounded-sm text-sm font-medium text-muted hover:text-primary dark:hover:text-blue-300 ${focusRing}`,
  header: "shrink-0 rounded-2xl border border-blue-200/70 bg-surface-accent p-3 shadow-sm shadow-blue-950/5 sm:p-4 dark:border-blue-400/25",
  roleBadge: "inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-on-primary-tint shadow-sm dark:border-blue-400/25 dark:bg-blue-400/10 dark:text-blue-200",
  understandButton: `min-h-10 max-sm:px-2 max-sm:text-xs ${focusRing}`,
  chat: "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-lg shadow-slate-900/5 [container-type:size] dark:shadow-black/15",
  mentorBar: "flex shrink-0 flex-col gap-2 border-b border-line bg-panel px-3 py-2 sm:gap-3 sm:px-5 sm:py-3",
  mentorIdentity: "inline-flex items-center gap-3 text-sm font-semibold",
  mentorIcon: "grid size-10 place-items-center rounded-xl bg-primary text-white shadow-sm shadow-blue-900/20",
  prompt: `rounded-full border border-line bg-panel px-2 py-1.5 text-xs font-medium text-muted transition hover:border-primary hover:bg-primary-tint/50 hover:text-primary disabled:opacity-50 sm:px-3 sm:py-2 dark:hover:bg-blue-400/10 dark:hover:text-blue-200 ${focusRing}`,
  thread: "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain bg-canvas/60 px-4 py-5 sm:px-6 sm:py-6",
  empty: "mx-auto my-auto max-w-lg rounded-2xl border border-dashed border-blue-200 bg-surface-accent px-6 py-8 text-center dark:border-blue-400/25",
  emptyIcon: "mx-auto grid size-12 place-items-center rounded-2xl bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200",
  bubble: "flex min-w-0 max-w-[min(48rem,88%)] flex-col gap-2 rounded-2xl px-4 py-3.5 shadow-sm sm:max-w-[75%]",
  mentorBubble: "border border-line bg-inset",
  talentBubble: "bg-primary text-white shadow-sm",
  bubbleMeta: "flex items-center justify-between gap-4 text-xs",
  composer: "flex shrink-0 flex-col gap-1.5 border-t border-line bg-panel p-2 sm:p-4",
  textarea: `block field-sizing-content max-h-[min(20rem,38cqh)] min-h-12 w-full resize-none overflow-y-auto rounded-xl border border-outline bg-canvas px-4 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none ${focusRing}`,
  sendButton: `h-12 min-w-12 rounded-xl px-4 sm:px-5 ${focusRing}`,
};
