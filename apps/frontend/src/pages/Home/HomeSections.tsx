import { ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, MessageSquare } from "lucide-react";
import { Fragment } from "react";
import { Link } from "react-router";
import adamPhoto from "../../assets/Adam.png";
import dryouchPhoto from "../../assets/Dryouch.png";
import elHouaryPhoto from "../../assets/Mohamed.png";
import salahPhoto from "../../assets/Salah.png";
import { secondaryButton } from "../../assets/components/ui";
import { homeStyles as styles } from "./homeStyles";

const features = [
  {
    title: "Technical Interview Preparation",
    description: "Practice questions on JavaScript, React, SQL, and other technical topics with quizzes and answer explanations.",
    icon: BookOpen,
  },
  {
    title: "AI-Assisted Learning",
    description: "Ask technical questions and get explanations grounded in learning materials when AI Mentor becomes available.",
    icon: MessageSquare,
    planned: true,
  },
  {
    title: "Track Your Progress",
    description: "See your scores and completed sessions so you can decide what to practice next.",
    icon: ChartNoAxesColumnIncreasing,
  },
];

const availableTalentSteps = [
  { title: "Create your account", description: "Join TalentFit as a developer." },
  { title: "Build your profile", description: "Showcase your skills, experience, and resume." },
  { title: "Prepare for interviews", description: "Practice technical topics, take quizzes, and track your progress." },
];

const plannedTalentSteps = [
  { title: "Explore Company Labs", description: "Sign in to find challenges and read their requirements and deliverables." },
  { title: "Build and submit solutions", description: "Develop locally using your own tools and submit the requested project files." },
  { title: "Receive AI feedback", description: "See how your solution meets the requirements and what you can improve." },
];

const companySteps = [
  { title: "Create a company profile", description: "Register a Company account and introduce your team and technical needs." },
  { title: "Define a Lab", description: "Set the objectives, required features, preferred stack, acceptance criteria, deliverables, and submission instructions." },
  { title: "Publish the challenge", description: "Make the Lab available to eligible Talents who are signed in." },
  { title: "Review submissions", description: "Receive completed solutions and their requested deliverables." },
  { title: "Explore AI evaluations", description: "Review technical reports grounded in your requirements and the files submitted." },
  { title: "Connect with developers", description: "Decide who to contact or select after reviewing the work yourself." },
];

const teamMembers = [
  { name: "Adam Zahraoui", specialty: "Frontend", role: "Project Manager", photo: adamPhoto },
  { name: "Salah Eddine Hrimeche", specialty: "Backend", role: "Technical Lead", photo: salahPhoto },
  { name: "Mohamed El-Houary", specialty: "DevOps", role: "Product Owner", photo: elHouaryPhoto },
  { name: "Mohamed Dryouch", specialty: "AI", role: "Developer", photo: dryouchPhoto },
];

const workflowHeader = "flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3";
const workflowBadge = "rounded-md border px-2 py-0.5 font-mono text-[11px]";
const workflowList = `${styles.supportingText} list-decimal space-y-2.5 pl-6 marker:font-mono marker:text-xs marker:text-muted`;
const headlineWords = "Prepare for Interviews Prove Your Skills".split(" ");

function WorkflowSteps({ steps, start }: { steps: { title: string; description: string }[]; start?: number }) {
  return (
    <ol className={workflowList} start={start}>
      {steps.map(({ title, description }) => (
        <li key={title}><strong className="font-medium text-ink">{title}.</strong> {description}</li>
      ))}
    </ol>
  );
}

const previewTopics = [
  { name: "JavaScript", progress: 100 },
  { name: "SQL", progress: 65 },
  { name: "React", progress: 40 },
  { name: "Data Structures", progress: 0 },
];

function PreviewProgress({ value, success = false }: { value: number; success?: boolean }) {
  return (
    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-track">
      <div className={`h-full rounded-full ${success ? "bg-success" : "bg-primary"}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function DashboardPreview() {
  return (
    <figure className={`${styles.outlinedPanel} min-w-0 overflow-hidden motion-safe:animate-home-reveal motion-safe:[animation-delay:620ms]`}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-inset px-4 py-3 sm:px-5">
        <span className="flex items-center gap-2 font-mono text-xs font-medium">
          <span className="size-2 rounded-full bg-success" aria-hidden="true" />
          Talent Dashboard
        <span className={styles.previewMeta}>(Illustrative preview)</span>
        </span>
      </figcaption>

      <div className="grid gap-4 p-4 sm:p-5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className={`${styles.previewPanel} grid gap-2.5 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="text-xs font-semibold">Your Next Step</p>
              <span className="font-mono text-xs text-blue-700 dark:text-blue-300">In progress</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium">React</p>
              <span className={styles.previewMeta}>40%</span>
            </div>
            <PreviewProgress value={40} />
          </div>
          <div className={`${styles.previewPanel} grid gap-2.5 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="text-xs font-semibold">Preparation Overview</p>
              <span className="font-mono text-xs text-emerald-700 dark:text-emerald-300">41% overall</span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium">6 sessions</p>
              <span className={styles.previewMeta}>Avg 82%</span>
            </div>
            <PreviewProgress value={41} success />
          </div>
        </div>

        <ul aria-label="Sample topic progress" className={`${styles.previewPanel} divide-y divide-line`}>
          {previewTopics.map(({ name, progress }) => (
            <li key={name} className="grid grid-cols-[minmax(0,1fr)_clamp(2.5rem,16vw,7rem)_2.75rem] items-center gap-2 px-4 py-3 text-xs sm:gap-3">
              <span className="font-medium">{name}</span>
              <PreviewProgress value={progress} success={progress === 100} />
              <span className={`${styles.previewMeta} text-right`}>{progress}%</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

export function Hero() {
  return (
    <section aria-labelledby="home-title" className={`${styles.frame} ${styles.accentSurface} ${styles.fadeFromCanvas} ${styles.fadeToCanvas} grid items-center gap-8 py-10 [--home-fade-length:2.5rem] [--home-fade-start:var(--home-navbar)] sm:gap-10 sm:py-14 lg:grid-cols-[5fr_7fr] lg:gap-12 lg:py-20`}>
      <div className="min-w-0 space-y-4 sm:space-y-5">
        <h1 id="home-title" className="text-3xl leading-[1.15] font-semibold tracking-tight text-balance sm:text-4xl lg:text-[42px]">
          {headlineWords.map((word, index) => (
            <Fragment key={word}>
              {index > 0 && " "}
              <span className="inline-block motion-safe:animate-home-reveal" style={{ animationDelay: `${index * 70}ms` }}>
                {word}
              </span>
            </Fragment>
          ))}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-muted sm:text-base sm:leading-7 motion-safe:animate-home-reveal motion-safe:[animation-delay:420ms]">
          Prepare for technical interviews with topic-based practice, quiz explanations, and a dashboard that shows how you’re progressing.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row motion-safe:animate-home-reveal motion-safe:[animation-delay:520ms] focus-within:animate-none!">
          <Link to="/sign-up" className={styles.action}>Get Started <ArrowRight size={16} aria-hidden="true" /></Link>
          <a href="#features" className={`${secondaryButton} min-h-10 ${styles.actionFocus}`}>Explore Features</a>
        </div>
      </div>
      <DashboardPreview />
    </section>
  );
}

export function Features() {
  return (
    <section id="features" tabIndex={-1} aria-labelledby="features-title" className={`${styles.section} bg-canvas ${styles.fadeFromAccent} ${styles.fadeToAlternate} ${styles.anchor}`}>
      <h2 id="features-title" data-home-reveal="pending" className={`${styles.title} ${styles.scrollReveal}`}>What You Can Do</h2>
      <ul className="mt-6 grid gap-7 md:grid-cols-3 lg:gap-10">
        {features.map(({ title, description, icon: Icon, planned }, index) => (
          <li key={title} data-home-reveal="pending" className={`${styles.scrollReveal} grid content-start gap-2.5`}
            style={{ animationDelay: `${(index + 1) * 90}ms` }}>
            <span className="grid size-8 place-items-center rounded-md border border-line bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-300">
              <Icon size={16} aria-hidden="true" />
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="font-semibold">{title}</h3>
              {planned && <span className="rounded-sm border border-line bg-inset px-2 py-0.5 text-xs text-muted">Planned</span>}
            </div>
            <p className={styles.muted}>{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" tabIndex={-1} aria-labelledby="workflow-title" className={`${styles.section} ${styles.alternateSurface} ${styles.fadeFromCanvas} ${styles.fadeToCanvas} ${styles.anchor}`}>
      <h2 id="workflow-title" data-home-reveal="pending" className={`${styles.title} ${styles.scrollReveal}`}>How TalentFit Works</h2>
      <p data-home-reveal="pending" className={`mt-2 ${styles.muted} ${styles.scrollReveal}`} style={{ animationDelay: "70ms" }}>
        Developers can prepare for interviews today. Company Labs are planned for a later release.
      </p>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div data-home-reveal="pending" className={`${styles.outlinedPanel} ${styles.scrollReveal} space-y-4 p-5 sm:p-6`} style={{ animationDelay: "140ms" }}>
          <h3 className={`${workflowHeader} font-semibold`}>For Talents</h3>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Available now</h4>
            <WorkflowSteps steps={availableTalentSteps} />
          </div>
          <div className="space-y-2 border-t border-line pt-4">
            <h4 className="text-sm font-semibold text-muted">Coming later</h4>
            <WorkflowSteps steps={plannedTalentSteps} start={4} />
          </div>
        </div>
        <div data-home-reveal="pending" className={`${styles.outlinedPanel} ${styles.scrollReveal} space-y-4 p-5 sm:p-6`} style={{ animationDelay: "230ms" }}>
          <div className={workflowHeader}>
            <h3 className="font-semibold">For Companies</h3>
            <span className={`${workflowBadge} border-line bg-inset text-muted`}>Coming Soon</span>
          </div>
          <WorkflowSteps steps={companySteps} />
        </div>
      </div>
    </section>
  );
}

export function MeetTheTeam() {
  return (
    <section aria-labelledby="team-title" className={`${styles.section} ${styles.alternateSurface} ${styles.fadeFromCanvas} ${styles.fadeToAccent}`}>
      <h2 id="team-title" data-home-reveal="pending" className={`${styles.title} ${styles.scrollReveal}`}>Meet the Team</h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {teamMembers.map(({ name, specialty, role, photo }, index) => (
          <li key={name} data-home-reveal="pending" className={`${styles.outlinedPanel} ${styles.scrollReveal} flex min-w-0 flex-col items-center gap-2 p-3 text-center lg:flex-row lg:gap-3 lg:text-left`}
            style={{ animationDelay: `${(index + 1) * 90}ms` }}>
            <img src={photo} alt="" width={48} height={48} loading="lazy" decoding="async"
              className="size-12 shrink-0 rounded-full object-cover" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold wrap-anywhere">{name}</h3>
              <p className="mt-0.5 text-xs text-muted">{specialty} · {role}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FinalCallToAction() {
  return (
    <section aria-labelledby="cta-title" className={`${styles.section} ${styles.accentSurface} ${styles.fadeFromAlternate} ${styles.fadeToCanvas} flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between`}>
      <div data-home-reveal="pending" className={`${styles.scrollReveal} space-y-1.5`}>
        <h2 id="cta-title" className={styles.title}>Ready to take the next step?</h2>
        <p className={styles.muted}>Create a free Talent account and start preparing for your next interview.</p>
      </div>
      <Link to="/sign-up" data-home-reveal="pending" className={`${styles.action} ${styles.scrollReveal}`} style={{ animationDelay: "90ms" }}>
        Get Started <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}
