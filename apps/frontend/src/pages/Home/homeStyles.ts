import { card, primaryButton } from "../../assets/components/ui";

const frame = "w-full px-4 sm:px-6 lg:px-10";
const actionFocus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300";
const surfaceColors = "[--home-surface:var(--canvas)] [--home-accent:var(--color-blue-50)] [--home-alternate:var(--color-slate-100)] dark:[--home-accent:#171e2a] dark:[--home-alternate:#1a1c22]"
  + " [--home-navbar:color-mix(in_oklab,var(--home-accent),#f9fafb)]"
  + " dark:[--home-navbar:color-mix(in_oklab,var(--home-accent),#111111)]";
// Adjacent sections use the same midpoint color on both sides of their shared edge.
const surfaceFade = "bg-[linear-gradient(to_bottom,var(--home-fade-start,color-mix(in_oklab,var(--home-fade-from),var(--home-surface))),transparent),linear-gradient(to_top,color-mix(in_oklab,var(--home-surface),var(--home-fade-to,var(--home-surface))),transparent)]"
  + " [background-size:100%_var(--home-fade-length,3rem),100%_var(--home-fade-length,3rem)]"
  + " [background-position:top,bottom] bg-no-repeat";

export const homeStyles = {
  frame,
  theme: `bg-canvas text-ink dark:[--canvas:#111111] dark:[--panel:#1c1c1c] dark:[--line:#2a2a2a] dark:[--inset:#151515] dark:[--ink:#f5f5f5] dark:[--muted:#a3a3a3] ${surfaceColors}`,
  navbar: `${surfaceColors} [--canvas:var(--home-navbar)] [--line:color-mix(in_oklab,var(--home-navbar),var(--ink)_12%)]`,
  section: frame + " py-12 sm:py-14 lg:py-16",
  accentSurface: "bg-[var(--home-accent)] [--home-surface:var(--home-accent)]",
  alternateSurface: "bg-[var(--home-alternate)] [--home-surface:var(--home-alternate)]",
  fadeFromCanvas: `${surfaceFade} [--home-fade-from:var(--canvas)]`,
  fadeFromAccent: `${surfaceFade} [--home-fade-from:var(--home-accent)]`,
  fadeFromAlternate: `${surfaceFade} [--home-fade-from:var(--home-alternate)]`,
  fadeToCanvas: "[--home-fade-to:var(--canvas)]",
  fadeToAccent: "[--home-fade-to:var(--home-accent)]",
  fadeToAlternate: "[--home-fade-to:var(--home-alternate)]",
  shortFade: "[--home-fade-length:1.5rem]",
  scrollReveal: "motion-safe:data-[home-reveal=pending]:opacity-0 motion-safe:data-[home-reveal=visible]:animate-home-reveal focus-within:animate-none! focus-within:opacity-100!",
  anchor: "scroll-mt-36 sm:scroll-mt-32 lg:scroll-mt-22",
  title: "text-xl font-semibold tracking-tight sm:text-2xl",
  muted: "text-sm leading-6 text-muted",
  supportingText: "text-sm leading-6 text-ink/80",
  panel: card,
  outlinedPanel: "rounded-md border border-outline bg-panel",
  previewPanel: "min-w-0 rounded-md border border-line bg-canvas dark:bg-inset",
  previewMeta: "font-mono text-xs text-muted tabular-nums",
  action: `${primaryButton} min-h-10 ${actionFocus}`,
  actionFocus,
};
