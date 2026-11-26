import lightLogo from "../talentfit-logo-light.png";
import darkLogo from "../talentfit-logo-dark.png";

export function BrandLink() {
  return (
    <a
      href="/"
      aria-label="TalentFit home"
      className="relative block h-12 w-40 shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-primary"
    >
      <img src={lightLogo} alt="" className="pointer-events-none absolute top-1/2 left-1/2 w-56 max-w-none -translate-1/2 dark:hidden" />
      <img src={darkLogo} alt="" className="pointer-events-none absolute top-1/2 left-1/2 hidden w-56 max-w-none -translate-1/2 dark:block" />
    </a>
  );
}
