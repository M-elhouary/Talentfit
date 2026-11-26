import { useEffect, useRef, useState, type Ref } from "react";
import heroVideo from "../../../assets/leadpage.mp4";
import BrandLogo from "../../../components/BrandLogo";
import InterviewPractice from "./InterviewPractice";

const TALENT_HOLD_VIEWPORTS = 0.3;
const PANEL_SLIDE_VIEWPORTS = 0.85;

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathwaysRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pathways = pathwaysRef.current;
    const viewport = pathways?.querySelector<HTMLElement>(".pathways-viewport");
    const track = pathways?.querySelector<HTMLElement>(".pathways-track");

    if (!pathways || !viewport || !track) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const panels = pathways.querySelectorAll<HTMLElement>(".pathway");
    let frame = 0;

    const updateTrack = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollProgress =
          -pathways.getBoundingClientRect().top / viewport.offsetHeight;
        const progress = Math.min(
          1,
          Math.max(
            0,
            (scrollProgress - TALENT_HOLD_VIEWPORTS) / PANEL_SLIDE_VIEWPORTS,
          ),
        );
        const panelWidth = panels[0]?.offsetWidth ?? viewport.offsetWidth;

        track.style.transform = `translate3d(${-progress * panelWidth}px, 0, 0)`;
        panels.forEach((panel, index) => {
          panel.classList.toggle("is-active", index === (progress < 0.5 ? 0 : 1));
        });
      });
    };

    window.addEventListener("scroll", updateTrack, { passive: true });
    window.addEventListener("resize", updateTrack);
    updateTrack();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateTrack);
      window.removeEventListener("resize", updateTrack);
    };
  }, []);

  const scrollToPathway = (index: number) => {
    const pathways = pathwaysRef.current;
    const viewport = pathways?.querySelector<HTMLElement>(".pathways-viewport");
    const panels = pathways?.querySelectorAll<HTMLElement>(".pathway");

    if (!pathways || !viewport || !panels) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panels[index]?.scrollIntoView({ behavior: "auto", block: "start" });
      return;
    }

    const top =
      window.scrollY +
      pathways.getBoundingClientRect().top +
      viewport.offsetHeight *
        (index === 0 ? 0 : TALENT_HOLD_VIEWPORTS + PANEL_SLIDE_VIEWPORTS);

    window.scrollTo({
      top,
      behavior: "smooth",
    });
  };

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="TalentFit home">
          <BrandLogo />
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>

        <nav className={menuOpen ? "main-nav is-open" : "main-nav"}>
          <a href="#services" onClick={() => setMenuOpen(false)}>
            Services
          </a>
          <a
            href="#talents"
            onClick={(event) => {
              event.preventDefault();
              setMenuOpen(false);
              scrollToPathway(0);
            }}
          >
            For talents
          </a>
          <a
            href="#companies"
            onClick={(event) => {
              event.preventDefault();
              setMenuOpen(false);
              scrollToPathway(1);
            }}
          >
            For companies
          </a>
          <a href="#practice-example" onClick={() => setMenuOpen(false)}>
            Practice
          </a>
          <a className="nav-sign-in" href="/sign-in">Sign in</a>
          <a
            className="nav-cta"
            href="/sign-up"
            onClick={() => setMenuOpen(false)}
          >
            Sign up
          </a>
        </nav>
      </header>

      <main id="top">
        <Hero />
        <Intro />
        <Pathways ref={pathwaysRef} />
        <InterviewPractice />
        <ClosingCallToAction />
      </main>
      <Footer />
    </>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <video
        className="hero-image"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
      >
        <source src={heroVideo} type="video/mp4" />
      </video>
      <div className="hero-shade" />
      <div className="hero-content">
        <p className="eyebrow hero-eyebrow">
          Interview preparation, practice, and company labs
        </p>
        <h1 id="hero-title">
          Learn with purpose.
          <br />
          <span>Show what you can do.</span>
        </h1>
        <p className="hero-copy">
          Prepare for interviews, build practical skills, and connect with
          companies through meaningful work, all in one place.
        </p>
      </div>
      <div className="hero-caption">
        <span>Learn by doing</span>
        <span className="caption-rule" />
        <span>Grow by showing</span>
      </div>
    </section>
  );
}

function Intro() {
  return (
    <section className="intro section-wrap" id="services">
      <p className="eyebrow">One platform, three ways to grow</p>
      <div className="intro-grid">
        <h2>
          Prepare. Practice.
          <br />
          <span>Move forward.</span>
        </h2>
        <p>
          TalentFit gives talents a place to prepare for interviews and practice
          their skills, while companies can create hands-on labs and review how
          people approach real problems.
        </p>
      </div>
      <div className="principles" aria-label="Platform approach">
        <div className="principle">
          <span className="principle-index">01</span>
          <h3>Interview preparation</h3>
          <p>Build confidence with focused preparation for your next interview.</p>
        </div>
        <div className="principle">
          <span className="principle-index">02</span>
          <h3>Hands-on practice</h3>
          <p>Strengthen practical skills through guided work and company labs.</p>
        </div>
        <div className="principle">
          <span className="principle-index">03</span>
          <h3>Company connections</h3>
          <p>
            Companies review your work and decide how to continue the
            conversation.
          </p>
        </div>
      </div>
    </section>
  );
}

function Pathways({
  ref,
}: {
  ref: Ref<HTMLDivElement>;
}) {
  return (
    <div className="pathways" ref={ref}>
      <div className="pathways-viewport">
        <div className="pathways-track">
          <section
            className="pathway talent-path is-active"
            id="talents"
            aria-labelledby="talents-title"
          >
            <img
              className="pathway-image"
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=2200&q=85"
              alt=""
              aria-hidden="true"
              loading="lazy"
            />
            <div className="pathway-shade" />
            <div className="pathway-content">
              <p className="eyebrow">For talents</p>
              <h2 id="talents-title">
                Turn practice
                <br />
                into progress.
              </h2>
              <p>
                Prepare for interviews, strengthen practical skills, and take
                on challenges that let your work do the talking.
              </p>
              <ul className="pathway-points">
                <li>Focused interview preparation</li>
                <li>Guided skills practice</li>
                <li>Company-created labs</li>
              </ul>
            </div>
            <span className="pathway-mark" aria-hidden="true">
              01
            </span>
          </section>
          <section
            className="pathway company-path"
            id="companies"
            aria-labelledby="companies-title"
          >
            <img
              className="pathway-image"
              src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=2200&q=85"
              alt=""
              aria-hidden="true"
              loading="lazy"
            />
            <div className="pathway-shade" />
            <div className="pathway-content">
              <p className="eyebrow">For companies</p>
              <h2 id="companies-title">
                Meet talent
                <br />
                through their work.
              </h2>
              <p>
                Create focused labs, review how talents approach real problems,
                and decide how you want to continue the conversation.
              </p>
              <ul className="pathway-points">
                <li>Build role-relevant challenges</li>
                <li>Review work and problem-solving</li>
                <li>Connect with promising talent</li>
              </ul>
            </div>
            <span className="pathway-mark" aria-hidden="true">
              02
            </span>
          </section>
        </div>
      </div>
    </div>
  );
}

function ClosingCallToAction() {
  return (
    <section className="closing-cta" aria-labelledby="closing-cta-title">
      <div className="closing-cta-inner">
        <p className="eyebrow">Your next step</p>
        <h2 id="closing-cta-title">Put your potential to work.</h2>
        <p className="closing-cta-copy">
          Build your skills or meet people who can show you what they can do.
        </p>
        <div className="closing-cta-actions">
          <a className="closing-cta-talent" href="/sign-up?type=talent">
            Join as a talent
          </a>
          <a className="closing-cta-company" href="/sign-up?type=company">
            Create a company lab
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const privacyDialog = useRef<HTMLDialogElement>(null);

  return (
    <footer className="site-footer">
      <div className="site-footer-content">
        <div className="site-footer-intro">
          <a className="wordmark footer-wordmark" href="/" aria-label="TalentFit home">
            <BrandLogo />
          </a>
          <p>
            Prepare for technical interviews with React, JavaScript, SQL, and
            Git questions. Use the code snippets and explanations to check
            your reasoning.
          </p>
        </div>
        <nav className="site-footer-links" aria-label="Footer">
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
              <li><a href="/sign-in">Sign in</a></li>
              <li><a href="/sign-up">Create account</a></li>
              <li>
                <button type="button" onClick={() => privacyDialog.current?.showModal()}>
                  Practice privacy
                </button>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <p className="site-footer-copyright">© {new Date().getFullYear()} TalentFit</p>
      <dialog className="practice-privacy" ref={privacyDialog} aria-labelledby="practice-privacy-title">
        <h2 id="practice-privacy-title">Practice privacy</h2>
        <p>
          The practice questions and explanations are built into this page.
          Switching topics and opening explanations happen in your browser.
        </p>
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
      </dialog>
    </footer>
  );
}
