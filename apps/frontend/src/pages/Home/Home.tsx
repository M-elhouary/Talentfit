import { Features, FinalCallToAction, Hero, HowItWorks, MeetTheTeam } from "./HomeSections";
import FutureLabs from "./FutureLabs";
import { homeStyles } from "./homeStyles";

// Displays the public landing page sections.
export default function Home() {
  return (
    <main className={`grow ${homeStyles.theme}`}>
      <Hero />
      <Features />
      <HowItWorks />
      <FutureLabs />
      <MeetTheTeam />
      <FinalCallToAction />
    </main>
  );
}
