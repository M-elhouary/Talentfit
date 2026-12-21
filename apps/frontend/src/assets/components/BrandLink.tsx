import type { MouseEventHandler } from "react";
import { Link } from "react-router";
import lightLogo from "../talentfit-logo-light.png";
import darkLogo from "../talentfit-logo-dark.png";

type BrandLinkProps = {
  href?: string;
  label?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

// Displays the TalentFit logo as a navigation link.
export function BrandLink({ href = "/", label = "TalentFit home", onClick }: BrandLinkProps) {
  const imageClass = "pointer-events-none absolute top-1/2 left-1/2 w-40 max-w-none -translate-1/2";
  return (
    <Link
      to={href}
      onClick={onClick}
      aria-label={label}
      className="relative block h-8 w-28 shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-primary"
    >
      <img src={lightLogo} alt="" className={imageClass + " dark:hidden"} />
      <img src={darkLogo} alt="" className={imageClass + " hidden dark:block"} />
    </Link>
  );
}
