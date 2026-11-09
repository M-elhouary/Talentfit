export default function HomePage() {
  return (
    <>
      <section>
        <h1>Welcome to TalentFit</h1>
        <p>Practice your skills, complete challenges and meet companies.</p>
        <div className="actions">
          <a className="button" href="/auth?mode=sign-up">Join as talent</a>
          <a className="button secondary" href="/auth?mode=sign-up&type=company">Join as company</a>
        </div>
      </section>
      <section>
        <h2>How it works</h2>
        <ol>
          <li>Create your account.</li>
          <li>Practice with real challenges and show your skills.</li>
          <li>Connect with companies looking for talent.</li>
        </ol>
      </section>
    </>
  );
}
