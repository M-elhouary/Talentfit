import { useState } from "react";
import { ChevronDown } from "lucide-react";
import "../../../styles/interview-practice.css";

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

export default function InterviewPractice() {
  return (
    <div className="interview-practice">
      <div className="section-wrap">
        <PracticeExample />
      </div>

      <section id="practice-tips" aria-labelledby="practice-tips-title" className="interview-practice-tips" tabIndex={-1}>
        <div className="section-wrap">
          <h2 id="practice-tips-title">A checklist for your next answer</h2>
          <ul>
            {practiceTips.map((tip) => (
              <li key={tip.title}>
                <h3>{tip.title}</h3>
                <p>{tip.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="sample-feedback-title" className="interview-practice-feedback">
        <div className="section-wrap">
          <h2 id="sample-feedback-title">Sample interview feedback</h2>
          <p>
            How would you debounce a search request in React when the user types?
          </p>

          <div className="interview-practice-feedback-grid">
            <div className="interview-practice-feedback-card">
              <h3>Candidate answer</h3>
              <blockquote>
                “I’d start a 250 ms timer in an effect whenever the search query changes. I’d clear the timer in the effect cleanup so quick keystrokes don’t each send a request.”
              </blockquote>
            </div>

            <div className="interview-practice-feedback-card interview-practice-feedback-notes">
              <h3>What worked</h3>
              <p>
                Clearing the timer cancels a search that hasn’t started when the query changes again.
              </p>
              <h3>What to improve</h3>
              <p>
                Explain what happens once a request is already running. Pass an <code>AbortController</code>’s signal to <code>fetch</code>, then abort the pending request in cleanup when the query changes.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function PracticeExample() {
  const [example, setExample] = useState(practiceExamples[0]);

  return (
    <section id="practice-example" className="interview-practice-example" aria-labelledby="practice-example-title" tabIndex={-1}>
      <div className="interview-practice-example-header">
        <h2 id="practice-example-title">Practice questions</h2>
        <div className="interview-practice-topics" role="group" aria-label="Choose a topic">
          {practiceExamples.map((item) => (
            <button
              key={item.topic}
              type="button"
              aria-pressed={example.topic === item.topic}
              onClick={() => setExample(item)}
            >
              {item.topic}
            </button>
          ))}
        </div>
      </div>
      <div className="interview-practice-example-body">
        <div aria-live="polite">
          <h3>{example.question}</h3>
          <pre><code>{example.code}</code></pre>
        </div>
        <details className="interview-practice-explanation" key={example.topic}>
          <summary className="interview-practice-reveal">
            <span>Show explanation</span>
            <span>Hide explanation</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <p>{example.explanation}</p>
        </details>
      </div>
    </section>
  );
}
