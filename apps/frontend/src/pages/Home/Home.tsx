import { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { publicFrame } from "../../layouts/PublicLayout";
import { card, primaryButton, secondaryButton } from "../../assets/components/ui";

const practiceExamples = [
  {
    topic: "React",
    question: "How would you debounce a search request and clean up when the query changes?",
    code: `useEffect(() => {
  const timeout = setTimeout(() => {
    fetchResults(query);
  }, 250);

  return () => clearTimeout(timeout);
}, [query]);`,
    explanation: "React clears the scheduled timer when the query changes. If a request has already started, cancel it separately with an AbortController.",
  },
  {
    topic: "JavaScript",
    question: "In what order do these three log statements run, and why?",
    code: `console.log("start");

Promise.resolve().then(() => {
  console.log("promise");
});

console.log("end");`,
    explanation: "The order is start, end, promise. The synchronous code runs first, then the promise callback runs as a microtask.",
  },
  {
    topic: "SQL",
    question: "How do you count orders per customer and still include customers with no orders?",
    code: `SELECT c.id, COUNT(o.id) AS order_count
FROM customers AS c
LEFT JOIN orders AS o
  ON o.customer_id = c.id
GROUP BY c.id;`,
    explanation: "The left join keeps every customer. Counting the order ID skips NULL, so customers without orders get a count of zero.",
  },
  {
    topic: "Git",
    question: "If you edit a file again after staging it, which version goes into the commit?",
    code: `git add app.ts
# Make another edit to app.ts
git commit -m "Update app"`,
    explanation: "The commit records the version staged by git add. The later edit stays in your working tree. Run git add app.ts again before committing if you want to include that edit.",
  },
];

const practiceTips = [
  {
    title: "Clarify the prompt",
    text: "Restate what the solution needs to do. If a requirement changes your approach, say what you’re assuming.",
  },
  {
    title: "Explain your choices",
    text: "Name one alternative. Explain why your approach fits the problem and what you give up by choosing it.",
  },
  {
    title: "Test an edge case",
    text: "Walk through one input that could break your solution. Explain what you expect to happen and why.",
  },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-canvas">
      <section aria-labelledby="home-title" className="border-b border-line">
        <div className={publicFrame + " grid gap-10 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14 lg:py-16 xl:gap-20"}>
          <div>
            <h1 id="home-title" className="max-w-[16ch] text-4xl leading-[1.06] font-semibold tracking-[-0.045em] lg:text-[clamp(3rem,4vw,4.25rem)]">
              Practice for your next technical interview.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-muted">
              Work through real technical questions, explain your reasoning, and learn what to check before your next interview.
            </p>
            <a href="#practice-example" className={primaryButton + " mt-8 min-h-11 px-5"}>
              Try a practice question
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>

          <PracticeExample />
        </div>
      </section>

      <section id="practice-tips" aria-labelledby="practice-tips-title" tabIndex={-1} className="scroll-mt-6">
        <div className={publicFrame + " py-9 lg:py-11"}>
          <h2 id="practice-tips-title" className="text-subhead">A checklist for your next answer</h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-3 lg:gap-10">
            {practiceTips.map((tip) => (
              <li key={tip.title} className="border-l border-outline pl-5">
                <h3 className="font-semibold">{tip.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{tip.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="sample-feedback-title" className="border-t border-line">
        <div className={publicFrame + " py-10 lg:py-14"}>
          <h2 id="sample-feedback-title" className="text-subhead">Sample interview feedback</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            How would you debounce a search request in React when the user types?
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-6">
            <div className={card + " p-5 sm:p-6 dark:border-outline"}>
              <h3 className="font-semibold">Candidate answer</h3>
              <blockquote className="mt-3 text-sm leading-6 text-muted">
                “I’d start a 250 ms timer in an effect whenever the search query changes. I’d clear the timer in the effect cleanup so quick keystrokes don’t each send a request.”
              </blockquote>
            </div>

            <div className="rounded-md border border-accent/40 bg-accent-tint p-5 sm:p-6 dark:bg-panel">
              <h3 className="font-semibold text-on-accent-tint dark:text-violet-300">What worked</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Clearing the timer cancels a search that hasn’t started when the query changes again.
              </p>
              <h3 className="mt-4 font-semibold text-on-accent-tint dark:text-violet-300">What to improve</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                Explain what happens once a request is already running. Pass an <code className="font-mono wrap-anywhere">AbortController</code>’s signal to <code className="font-mono">fetch</code>, then abort the pending request in cleanup when the query changes.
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
    <section
      id="practice-example"
      aria-labelledby="practice-example-title"
      tabIndex={-1}
      className={card + " min-w-0 scroll-mt-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
        <h2 id="practice-example-title" className="font-semibold">Practice questions</h2>
        <div role="group" aria-label="Choose a topic" className="flex flex-wrap gap-1 rounded-md bg-inset p-1">
          {practiceExamples.map((item) => (
            <button
              key={item.topic}
              type="button"
              aria-pressed={example.topic === item.topic}
              onClick={() => setExample(item)}
              className="cursor-pointer rounded-sm px-2.5 py-1.5 text-sm font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-panel aria-pressed:text-ink"
            >
              {item.topic}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 py-6 sm:px-7">
        <div aria-live="polite">
          <h3 className="min-h-14 max-w-xl text-title leading-7">{example.question}</h3>
          <pre className="mt-4 min-h-51 rounded-md border border-line bg-inset p-4 font-mono text-sm leading-6 whitespace-pre-wrap wrap-anywhere sm:p-5">
            <code>{example.code}</code>
          </pre>
        </div>
        <details key={example.topic} className="group mt-5">
          <summary className={secondaryButton + " min-h-11 w-fit cursor-pointer list-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden"}>
            <span className="group-open:hidden">Show explanation</span>
            <span className="hidden group-open:inline">Hide explanation</span>
            <ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="mt-4 max-w-xl border-l-2 border-primary/35 pl-4 text-sm leading-6 text-muted dark:border-blue-400/45">
            {example.explanation}
          </p>
        </details>
      </div>
    </section>
  );
}
