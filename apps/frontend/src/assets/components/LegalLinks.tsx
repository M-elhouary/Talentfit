import { Link } from "react-router";

const legalLink = "rounded-sm underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

// Displays links to the Privacy Policy and Terms of Service.
export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
      <Link className={legalLink} to="/privacy">Privacy Policy</Link>
      <Link className={legalLink} to="/terms">Terms of Service</Link>
    </nav>
  );
}
