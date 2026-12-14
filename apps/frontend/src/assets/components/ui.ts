const button = "inline-flex shrink-0 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";

export const primaryButton = button + " bg-primary text-white hover:bg-blue-700";
export const secondaryButton = button + " border border-outline bg-panel text-ink hover:bg-inset dark:hover:bg-track";
export const iconButton = "inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-md border border-line bg-panel text-muted hover:text-ink";
export const card = "rounded-md border border-line bg-panel";
export const field = "w-full min-w-0 rounded-md border border-outline bg-panel px-4 py-2 text-sm text-ink focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none";
export const textLink = "font-medium text-primary hover:underline dark:text-blue-300";
export const stickyNavbar = "sticky top-0 z-30 shrink-0 border-b border-line bg-canvas";
export const navbarFrame = "flex min-h-18 w-full items-center gap-1 px-6 py-3 sm:gap-4 lg:px-8";
export const navbarCurrent = "border-primary/25 bg-primary-tint text-on-primary-tint dark:border-blue-400/30 dark:bg-blue-400/15 dark:text-blue-200";

export const formAction = "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";
export const primaryFormAction = formAction + " bg-primary text-white hover:opacity-90";
export const secondaryFormAction = formAction + " border border-outline bg-panel hover:bg-inset dark:hover:bg-track";
export const canvasField = "w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
export const compactFormLabel = "flex flex-col gap-1 text-xs font-medium tracking-[0.1px]";
export const authPageFrame = "mx-auto w-full max-w-lg px-6 py-12 lg:py-16";
export const authFieldLabel = "grid gap-1.5 text-sm font-medium";
