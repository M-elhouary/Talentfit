import { Features, FinalCallToAction, Hero, HowItWorks, MeetTheTeam } from "./HomeSections";
import { homeStyles } from "./homeStyles";

export default function Home() {
  return (
    <main className={`grow ${homeStyles.theme}`}>
      <Hero />
      <Features />
      <HowItWorks />
      <MeetTheTeam />
      <FinalCallToAction />
    </main>
  );
}
