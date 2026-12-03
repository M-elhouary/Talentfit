import { Link } from "react-router";
import lightLogo from "../talentfit-logo-light.png";
import darkLogo from "../talentfit-logo-dark.png";

export function BrandLink({ compact = false, href = "/", label = "TalentFit home" }: { compact?: boolean; href?: string; label?: string }) {
  const linkSize = compact ? "h-8 w-28" : "h-10 w-34";
  const imageSize = compact ? "w-40" : "w-48";
  const imagePosition = "pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2";
  return (
    <Link
      to={href}
      aria-label={label}
      className={"relative block shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-primary " + linkSize}
    >
      <img src={lightLogo} alt="" className={imagePosition + " " + imageSize + " dark:hidden"} />
      <img src={darkLogo} alt="" className={imagePosition + " " + imageSize + " hidden dark:block"} />
    </Link>
  );
}
