import { card, primaryButton } from "../../assets/components/ui";

const frame = "w-full px-4 sm:px-6 lg:px-10";
const actionFocus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300";
const surfaceColors = "[--home-surface:var(--canvas)] [--home-accent:var(--surface-accent)] [--home-alternate:color-mix(in_oklab,var(--canvas),var(--home-accent)_50%)]";
// Adjacent sections use the same midpoint color on both sides of their shared edge.
const surfaceFade = "bg-[linear-gradient(to_bottom,var(--home-fade-start,color-mix(in_oklab,var(--home-fade-from),var(--home-surface))),transparent),linear-gradient(to_top,color-mix(in_oklab,var(--home-surface),var(--home-fade-to,var(--home-surface))),transparent)]"
  + " [background-size:100%_var(--home-fade-length,3rem),100%_var(--home-fade-length,3rem)]"
  + " [background-position:top,bottom] bg-no-repeat";

export const homeStyles = {
  frame,
  theme: `bg-canvas text-ink ${surfaceColors}`,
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
