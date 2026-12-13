import { card, primaryButton } from "../../assets/components/ui";

const frame = "w-full px-4 sm:px-6 lg:px-10";

export const homeStyles = {
  frame,
  theme: "bg-canvas text-ink dark:[--canvas:#111111] dark:[--panel:#1c1c1c] dark:[--line:#2a2a2a] dark:[--inset:#151515] dark:[--ink:#f5f5f5] dark:[--muted:#a3a3a3]",
  section: frame + " border-b border-line py-12 sm:py-14 lg:py-16",
  scrollReveal: "motion-safe:data-[home-reveal=pending]:opacity-0 motion-safe:data-[home-reveal=visible]:animate-home-reveal focus-within:animate-none! focus-within:opacity-100!",
  anchor: "scroll-mt-36 sm:scroll-mt-32 lg:scroll-mt-22",
  title: "text-xl font-semibold tracking-tight sm:text-2xl",
  muted: "text-sm leading-6 text-muted",
  supportingText: "text-sm leading-6 text-ink/80",
  panel: card,
  previewPanel: "min-w-0 rounded-md border border-line bg-canvas dark:bg-inset",
  previewMeta: "font-mono text-xs text-muted tabular-nums",
  action: primaryButton + " min-h-10",
};
