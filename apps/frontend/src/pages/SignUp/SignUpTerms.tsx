import type { ChangeEvent } from "react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";

type SignUpTermsProps = {
  id?: string;
  accepted: boolean;
  showError?: boolean;
  onAcceptChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onInvalid?: () => void;
};

// Displays the legal consent checkbox and document links.
export default function SignUpTerms({ id = "sign-up-terms", accepted, showError = false, onAcceptChange, onInvalid }: SignUpTermsProps) {
  return (
    <div>
      <div className="flex items-start gap-2">
        <input
          id={id}
          type="checkbox"
          checked={accepted}
          required
          onChange={onAcceptChange}
          onInvalid={onInvalid}
          aria-invalid={showError || undefined}
          aria-describedby={showError ? `${id}-error` : undefined}
          className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <label htmlFor={id} className="text-xs leading-5 text-muted">
          I agree to the{" "}
          <Link to="/terms" target="_blank" rel="noopener noreferrer" className={textLink + " underline"}>Terms of Service</Link>
          {" "}and acknowledge the{" "}
          <Link to="/privacy" target="_blank" rel="noopener noreferrer" className={textLink + " underline"}>Privacy Policy</Link>.
        </label>
      </div>
      {showError && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-error">
        Agree to the Terms of Service and acknowledge the Privacy Policy to create your account.
      </p>}
    </div>
  );
}
