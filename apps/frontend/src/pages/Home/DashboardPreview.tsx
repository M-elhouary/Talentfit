import { homeStyles as styles } from "./homeStyles";

const previewTopics = [
  { name: "Linux", reviewed: true },
  { name: "Docker", reviewed: true },
  { name: "Kubernetes", reviewed: false },
  { name: "Networking", reviewed: false },
];
const reviewedCount = previewTopics.filter(({ reviewed }) => reviewed).length;
const reviewProgress = Math.round(reviewedCount / previewTopics.length * 100);

// Displays an illustrative progress bar for the home page preview.
function PreviewProgress({ value, success = false }: { value: number; success?: boolean }) {
  return (
    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-track">
      <div className={`h-full rounded-full ${success ? "bg-success" : "bg-primary"}`} style={{ width: `${value}%` }} />
    </div>
  );
}

// Shows an example of the dashboard on the home page.
export default function DashboardPreview() {
  return (
    <figure className={`${styles.outlinedPanel} min-w-0 overflow-hidden motion-safe:animate-home-reveal motion-safe:[animation-delay:620ms]`}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-inset px-4 py-3 sm:px-5">
        <span className="flex items-center gap-2 font-mono text-xs font-medium">
          <span className="size-2 rounded-full bg-success" aria-hidden="true" />
          Dashboard
          <span className={styles.previewMeta}>(Illustrative preview)</span>
        </span>
      </figcaption>

      <div className="grid gap-4 p-4 sm:p-5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className={`${styles.previewPanel} grid gap-2.5 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="text-xs font-semibold">Your Next Step</p>
              <span className="font-mono text-xs text-blue-700 dark:text-blue-300">To review</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium">Kubernetes</p>
              <span className={styles.previewMeta}>Atlas</span>
            </div>
            <p className={styles.previewMeta}>Continue learning</p>
          </div>
          <div className={`${styles.previewPanel} grid gap-2.5 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="text-xs font-semibold">Preparation Overview</p>
              <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300">{reviewProgress}% reviewed</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium">{reviewedCount} of {previewTopics.length} topics</p>
              <span className={styles.previewMeta}>Reviewed</span>
            </div>
            <PreviewProgress value={reviewProgress} success />
          </div>
        </div>

        <ul aria-label="Sample topic progress" className={`${styles.previewPanel} divide-y divide-line`}>
          {previewTopics.map(({ name, reviewed }) => (
            <li key={name} className="grid grid-cols-[minmax(0,1fr)_clamp(2.5rem,16vw,7rem)_4.5rem] items-center gap-2 px-4 py-3 text-xs sm:gap-3">
              <span className="font-medium">{name}</span>
              <PreviewProgress value={reviewed ? 100 : 0} success={reviewed} />
              <span className={`${styles.previewMeta} text-right`}>{reviewed ? "Reviewed" : "Pending"}</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
