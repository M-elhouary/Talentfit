import { Link } from "react-router";

const legalLink = "rounded-sm underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
      <Link className={legalLink} to="/privacy">Privacy Policy</Link>
      <Link className={legalLink} to="/terms">Terms of Service</Link>
    </nav>
  );
}

export function LegalFooter() {
  return (
    <footer className="border-t border-line bg-canvas px-4 py-3 sm:px-6 lg:px-8">
      <LegalLinks />
    </footer>
  );
}
