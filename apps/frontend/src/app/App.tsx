export default function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <a className="brand" href="/" aria-label="TalentFit home">
          Talent<span>Fit</span>
        </a>
        <span className="status">Under development</span>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="welcome" aria-labelledby="welcome-title">
          <p className="eyebrow">Skills. Practice. Opportunity.</p>
          <h1 id="welcome-title">Your next chapter starts with TalentFit.</h1>
          <p className="intro">
            A platform for talents to build their skills and for companies to
            connect with talent.
          </p>
          <p className="notice">
            We’re building TalentFit. Accounts and profiles are coming next.
          </p>
        </section>
      </main>
      <footer className="site-footer">TalentFit — grow with purpose.</footer>
    </>
  );
}
