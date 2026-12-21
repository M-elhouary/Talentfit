import { Building2, ClipboardList, Code2, FileCheck2, GraduationCap } from "lucide-react";
import { homeStyles as styles } from "./homeStyles";

const labSteps = [
  {
    number: "01",
    title: "Define",
    description: "A company defines the technical requirements and acceptance criteria.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Build",
    description: "A Talent develops the solution locally and submits the requested project files.",
    icon: Code2,
  },
  {
    number: "03",
    title: "Evaluate",
    description: "AI compares the submitted work with the company's requirements.",
    icon: FileCheck2,
  },
];

const evaluationReports = [
  {
    title: "Talent Report",
    description: "Strengths, missing requirements, and actionable feedback to improve the solution.",
    icon: GraduationCap,
  },
  {
    title: "Company Report",
    description: "Requirements coverage and technical observations to support human review.",
    icon: Building2,
  },
];

const iconStyle = "shrink-0 text-muted";

// Displays the planned Labs workflow and evaluation reports.
export default function FutureLabs() {
  return (
    <section aria-labelledby="labs-title" className={`${styles.frame} bg-canvas ${styles.fadeFromAlternate} ${styles.fadeToAlternate} ${styles.shortFade} py-6 sm:py-7`}>
      <header data-home-reveal="pending" className={`${styles.scrollReveal} space-y-2`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id="labs-title" className={styles.title}>TalentFit Labs</h2>
          <span className="rounded-md border border-line bg-inset px-2 py-0.5 text-xs text-muted">Coming Soon</span>
        </div>
        <p className={styles.supportingText}>Companies define challenges. Developers build solutions. AI provides feedback.</p>
      </header>

      <ol aria-label="Planned Lab workflow" data-home-reveal="pending"
        className={`${styles.scrollReveal} mt-5 grid gap-3 md:grid-cols-3`}>
        {labSteps.map(({ number, title, description, icon: Icon }) => (
          <li key={number} className={`${styles.panel} min-w-0 p-4`}>
            <div className="flex items-center justify-between gap-3">
              <span aria-hidden="true" className="font-mono text-xs text-muted">{number}</span>
              <Icon size={18} aria-hidden="true" className={iconStyle} />
            </div>
            <h3 className="mt-2 text-base font-semibold">{title}</h3>
            <p className={`mt-1.5 ${styles.supportingText}`}>{description}</p>
          </li>
        ))}
      </ol>

      <section aria-labelledby="labs-reports-title" data-home-reveal="pending" className={`${styles.scrollReveal} mt-6`}>
        <h3 id="labs-reports-title" className="text-base font-semibold">Two reports. Two perspectives.</h3>
        <p className={`mt-1 ${styles.muted}`}>One AI evaluation would generate both reports.</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {evaluationReports.map(({ title, description, icon: Icon }) => (
            <li key={title} className="min-w-0 rounded-md border border-line bg-inset/60 px-4 py-3">
              <h4 className="flex items-center gap-2 text-sm font-semibold">
                <Icon size={16} aria-hidden="true" className={iconStyle} />
                {title}
              </h4>
              <p className={`mt-1 ${styles.supportingText}`}>{description}</p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
