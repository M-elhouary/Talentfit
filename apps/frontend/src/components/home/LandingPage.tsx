import { useRef, useState } from "react";
import { ArrowRight, ChevronDown, Moon, Sun } from "lucide-react";
import lightLogo from "../../assets/logo_light.png";
import darkLogo from "../../assets/logo_dark.png";
import "./landing-page.css";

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

type LandingPageProps = {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
};

export default function LandingPage({ theme, setTheme }: LandingPageProps) {
  const darkMode = theme === "dark";
  const logo = darkMode ? darkLogo : lightLogo;
  const privacyDialog = useRef<HTMLDialogElement>(null);

  function toggleTheme() {
    const nextTheme = darkMode ? "light" : "dark";
    setTheme(nextTheme);
    try {
      localStorage.setItem("theme", nextTheme);
    } catch {
      // The current page still switches theme if storage is unavailable.
    }
  }

  return (
    <div className="tf-landing" data-theme={darkMode ? "dark" : "light"}>
      <header className="tf-landing-header">
        <div className="tf-landing-frame tf-landing-header-row">
          <a href="/" className="tf-landing-brand" aria-label="TalentFit home">
            <img src={logo} alt="" />
          </a>
          <div className="tf-landing-actions">
            <nav aria-label="Account" className="tf-landing-actions">
              <a className="tf-landing-link" href="#login">Sign in</a>
              <a className="tf-landing-secondary" href="#for-talents">Create account</a>
            </nav>
            <button type="button" className="tf-landing-theme" onClick={toggleTheme} aria-label="Dark mode" aria-pressed={darkMode}>
              {darkMode ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main className="tf-landing-main">
        <section aria-labelledby="home-title" className="tf-landing-hero">
          <div className="tf-landing-frame tf-landing-hero-grid">
            <div className="tf-landing-intro">
              <h1 id="home-title">Practice for your next technical interview.</h1>
              <p>Work through technical questions, explain your reasoning, and learn what to check before your next interview.</p>
              <a className="tf-landing-primary" href="#practice-example">
                Try a practice question
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <PracticeExample />
          </div>
        </section>

        <section id="practice-tips" aria-labelledby="practice-tips-title" className="tf-landing-tips" tabIndex={-1}>
          <div className="tf-landing-frame">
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

        <section aria-labelledby="sample-feedback-title" className="tf-landing-feedback">
          <div className="tf-landing-frame">
            <h2 id="sample-feedback-title">Sample interview feedback</h2>
            <p>
              How would you debounce a search request in React when the user types?
            </p>

            <div className="tf-landing-feedback-grid">
              <div className="tf-landing-feedback-card">
                <h3>Candidate answer</h3>
                <blockquote>
                  “I’d start a 250 ms timer in an effect whenever the search query changes. I’d clear the timer in the effect cleanup so quick keystrokes don’t each send a request.”
                </blockquote>
              </div>

              <div className="tf-landing-feedback-card tf-landing-feedback-notes">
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
      </main>

      <footer className="tf-landing-footer">
        <div className="tf-landing-frame">
          <div className="tf-landing-footer-row">
            <div className="tf-landing-footer-intro">
              <a href="/" className="tf-landing-brand" aria-label="TalentFit home">
                <img src={logo} alt="" />
              </a>
              <p>Prepare for technical interviews with React, JavaScript, SQL, and Git questions. Each example includes a code snippet and an explanation you can use to check your reasoning.</p>
            </div>
            <nav aria-label="Footer" className="tf-landing-footer-links">
              <div>
                <h2>Interview prep</h2>
                <ul>
                  <li><a href="#practice-example">Practice questions</a></li>
                  <li><a href="#practice-tips">Interview checklist</a></li>
                </ul>
              </div>
              <div>
                <h2>Site information</h2>
                <ul>
                  <li><a href="#login">Sign in</a></li>
                  <li><a href="#for-talents">Create account</a></li>
                  <li><button type="button" onClick={() => privacyDialog.current?.showModal()}>Privacy policy</button></li>
                </ul>
              </div>
            </nav>
          </div>
          <p className="tf-landing-copyright">© {new Date().getFullYear()} TalentFit</p>
        </div>
      </footer>

      <dialog className="tf-landing-privacy" ref={privacyDialog} aria-labelledby="privacy-title">
        <h2 id="privacy-title">Privacy policy</h2>
        <p>Browsing the practice examples requires no account. Example questions and code are built into the page. Your theme preference is saved in your browser.</p>
        <p>Talent account registration uses your name, email address, and password. TalentFit stores a password hash and uses its configured email provider to deliver a verification link. Signing in uses a session cookie.</p>
        <form method="dialog">
          <button type="submit" className="tf-landing-secondary">Close</button>
        </form>
      </dialog>
    </div>
  );
}

function PracticeExample() {
  const [example, setExample] = useState(practiceExamples[0]);

  return (
    <section id="practice-example" className="tf-landing-example" aria-labelledby="practice-example-title" tabIndex={-1}>
      <div className="tf-landing-example-header">
        <h2 id="practice-example-title">Practice questions</h2>
        <div className="tf-landing-topics" role="group" aria-label="Choose a topic">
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
      <div className="tf-landing-example-body">
        <div aria-live="polite">
          <h3>{example.question}</h3>
          <pre><code>{example.code}</code></pre>
        </div>
        <details className="tf-landing-explanation" key={example.topic}>
          <summary className="tf-landing-secondary">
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
