import { Fragment, useState } from "react";
import { ArrowRight, BookOpen, CircleAlert, CircleCheck } from "lucide-react";
import { Link } from "react-router";
import { homeFrame, homeScrollReveal } from "../../layouts/PublicLayout";
import { primaryButton } from "../../assets/components/ui";

const practiceExamples = [
  {
    topic: "React",
    filename: "sample-prompt.ts",
    question: "Why should you return a cleanup function from useEffect when subscribing to events or starting requests?",
    code: `useEffect(() => {
  const controller = new AbortController();
  fetch("/api/profile", { signal: controller.signal });
  return () => controller.abort();
}, []);`,
    explanation: "React runs the cleanup when the effect runs again or the component unmounts. Use it to cancel pending requests or remove event listeners.",
  },
  {
    topic: "JavaScript",
    filename: "event-loop.js",
    question: "In what order do synchronous logs, Promise callbacks, and setTimeout callbacks execute?",
    code: `console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3"));
console.log("4");`,
    explanation: "The output is 1, 4, 3, 2. Synchronous code runs first, then the Promise callback, then the timer callback.",
  },
  {
    topic: "SQL",
    filename: "orders-index.sql",
    question: "Why does the column order in a composite B-tree index matter for filtered and sorted queries?",
    code: `CREATE INDEX idx_orders_user_date
ON orders (user_id, created_at DESC);`,
    explanation: "Putting user_id first lets the database find one user’s rows together. The created_at column then gives those rows in the requested date order.",
  },
  {
    topic: "Git",
    filename: "feature-branch.sh",
    question: "When should a team prefer git rebase over git merge on a local feature branch?",
    code: `git switch feature/auth
git fetch origin
git rebase origin/main`,
    explanation: "Rebase replays your local commits onto the latest main branch to keep a linear history. Use merge when you want to preserve how branches diverged, and avoid rebasing commits that teammates already use.",
  },
];

const checklist = [
  {
    title: "Clarify the prompt",
    text: "Confirm constraints, inputs, and expected behavior before writing code.",
  },
  {
    title: "Explain your choices",
    text: "Walk through trade-offs, time complexity, and why your approach fits the problem.",
  },
  {
    title: "Test an edge case",
    text: "Check empty inputs, race conditions, or boundary values aloud.",
  },
];

// The captured words and strings stay in the result when the code is split.
const highlightedTokens = /("[^"\n]*"|\b(?:useEffect|const|new|AbortController|return|Promise|CREATE INDEX|ON|DESC|git)\b)/g;
const headlineWords = "Prepare for your next technical interview.".split(" ");

export default function Home() {
  return (
    <main id="top" className="flex-1">
      <section aria-labelledby="home-title" className="border-b border-neutral-200 dark:border-neutral-800">
        <div className={homeFrame + " py-12 sm:py-16 lg:pt-20"}>
          <div className="mx-auto max-w-5xl text-center">
            <h1 id="home-title" className="mx-auto max-w-[19ch] text-4xl leading-[1.04] font-bold tracking-tight text-balance sm:text-5xl lg:text-[clamp(4rem,6vw,5rem)] lg:tracking-[-0.055em]">
              {headlineWords.map((word, index) => (
                <Fragment key={word}>
                  <span className="inline-block motion-safe:animate-home-reveal" style={{ animationDelay: `${index * 70}ms` }}>
                    {word}
                  </span>{" "}
                </Fragment>
              ))}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-pretty text-neutral-600 sm:text-lg lg:mt-6 motion-safe:animate-home-reveal motion-safe:[animation-delay:420ms] dark:text-neutral-400">
              Practice technical questions, improve your answers, and build confidence for your next interview.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:mt-8 motion-safe:animate-home-reveal motion-safe:[animation-delay:520ms] focus-within:animate-none">
              <a href="#practice-example" className={primaryButton + " min-h-11 px-5"}>
                Start practicing <ArrowRight size={16} aria-hidden="true" />
              </a>
              <Link to="/sign-up" className="inline-flex min-h-11 items-center rounded-md border border-neutral-200 px-5 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900">
                Create account
              </Link>
            </div>
          </div>

          <div className="mx-auto mt-7 max-w-5xl lg:mt-9 motion-safe:animate-home-reveal motion-safe:[animation-delay:620ms] focus-within:animate-none">
            <h2 id="practice-example-title" className="mb-3 text-sm font-semibold">Practice questions</h2>
            <PracticeExample />
          </div>
        </div>
      </section>

      <section id="practice-tips" aria-labelledby="practice-tips-title" tabIndex={-1} className="scroll-mt-6 border-b border-neutral-200 dark:border-neutral-800">
        <div data-home-reveal="pending" className={homeFrame + " py-12 md:py-16 " + homeScrollReveal}>
          <h2 id="practice-tips-title" className="text-subhead">Interview checklist</h2>
          <ul className="mt-6 grid gap-6 md:mt-8 md:grid-cols-3 md:gap-8 xl:gap-12">
            {checklist.map((item) => (
              <li key={item.title} className="border-t border-neutral-200 pt-4 dark:border-neutral-800">
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-neutral-600 dark:text-neutral-400">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="sample-feedback-title" className="bg-neutral-50 dark:bg-neutral-950">
        <div data-home-reveal="pending" className={homeFrame + " py-12 md:py-16 " + homeScrollReveal}>
          <h2 id="sample-feedback-title" className="text-subhead">Sample interview feedback</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            How would you optimize a slow SQL query filtering by <code>user_id</code> and sorting by <code>created_at</code>?
          </p>
          <div className="mt-7 grid gap-7 md:grid-cols-2 md:gap-10 xl:gap-16">
            <div className="rounded-md border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
              <h3 className="text-sm font-semibold">Candidate answer</h3>
              <blockquote className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                “I would add an index covering <code>user_id</code> and <code>created_at</code> so the database can find the user’s rows directly.”
              </blockquote>
            </div>

            <div className="min-w-0">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <CircleCheck size={16} className="text-on-success-tint dark:text-success" aria-hidden="true" /> What worked
              </h3>
              <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                A composite index can support both filtering and sorting.
              </p>
              <h3 className="mt-4 flex items-center gap-2 border-t border-neutral-200 pt-4 text-sm font-semibold dark:border-neutral-800">
                <CircleAlert size={16} className="text-on-warning-tint dark:text-amber-300" aria-hidden="true" /> What to improve
              </h3>
              <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                Specify <code>user_id</code> first and <code>created_at DESC</code> second. Verify the plan with <code>EXPLAIN ANALYZE</code>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function PracticeExample() {
  const [example, setExample] = useState(practiceExamples[0]);

  return (
    <section id="practice-example" aria-labelledby="practice-example-title" tabIndex={-1} className="min-w-0 scroll-mt-14 rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex min-h-14 items-center justify-between gap-3 rounded-t-lg border-b border-neutral-200 bg-neutral-50 px-3 py-2 sm:px-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div role="group" aria-label="Technical topics" className="flex flex-wrap gap-1">
          {practiceExamples.map((item) => (
            <button
              key={item.topic}
              type="button"
              aria-pressed={example.topic === item.topic}
              onClick={() => setExample(item)}
              className="min-h-9 cursor-pointer rounded-md px-2 text-xs font-medium text-neutral-600 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-neutral-200 aria-pressed:text-neutral-950 sm:px-3 sm:text-sm dark:text-neutral-400 dark:hover:text-white dark:aria-pressed:bg-neutral-800 dark:aria-pressed:text-white"
            >
              {item.topic}
            </button>
          ))}
        </div>
        <span className="hidden font-mono text-xs text-neutral-500 sm:block dark:text-neutral-400" aria-hidden="true">{example.filename}</span>
      </div>

      <div className="p-4 sm:p-7">
        <div aria-live="polite">
          <h3 className="max-w-xl text-base leading-relaxed font-semibold sm:text-lg">{example.question}</h3>
          <pre tabIndex={0} aria-label="Code example" className="mt-5 min-h-[10.5rem] overflow-x-auto rounded-md border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs leading-6 whitespace-pre-wrap wrap-anywhere sm:p-5 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900">
            <code>{example.code.split(highlightedTokens).map((token, index) => {
              if (index % 2 === 0) return token;

              const color = token.startsWith('"') ? "text-emerald-700 dark:text-emerald-300" : "text-blue-700 dark:text-blue-300";
              return <span key={index} className={color}>{token}</span>;
            })}</code>
          </pre>
        </div>
        <details key={example.topic} className="group mt-5">
          <summary className="inline-flex min-h-10 w-fit cursor-pointer list-none items-center gap-2 rounded-md border border-neutral-200 px-3 text-sm font-medium hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900 [&::-webkit-details-marker]:hidden">
            <BookOpen size={16} aria-hidden="true" />
            <span className="group-open:hidden">Show explanation</span>
            <span className="hidden group-open:inline">Hide explanation</span>
          </summary>
          <p className="mt-4 border-t border-neutral-200 pt-4 text-sm leading-6 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
            {example.explanation}
          </p>
        </details>
      </div>
    </section>
  );
}
