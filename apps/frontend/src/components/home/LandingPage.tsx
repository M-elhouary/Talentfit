import { useRef, useState } from "react";
import { ArrowRight, Moon, Sun } from "lucide-react";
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

        <section aria-labelledby="practice-tips-title" className="tf-landing-tips">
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
      </main>

      <footer className="tf-landing-footer">
        <div className="tf-landing-frame tf-landing-footer-row">
          <div>
            <a href="/" className="tf-landing-brand" aria-label="TalentFit home">
              <img src={logo} alt="" />
            </a>
            <p>Practice examples for your next technical interview.</p>
          </div>
          <nav aria-label="Footer" className="tf-landing-footer-links">
            <a href="#login">Sign in</a>
            <a href="#for-talents">Create account</a>
            <button type="button" onClick={() => privacyDialog.current?.showModal()}>Privacy policy</button>
          </nav>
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
      <div className="tf-landing-example-body" aria-live="polite">
        <h3>{example.question}</h3>
        <pre><code>{example.code}</code></pre>
        <p>{example.explanation}</p>
      </div>
    </section>
  );
}
