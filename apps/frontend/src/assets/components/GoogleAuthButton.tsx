import { startGoogleSignIn } from "../../services/authApi";
import googleLogo from "../google-logo.png";
import { secondaryButton } from "./ui";

// Starts Google sign-in when the user clicks the button.
export function GoogleAuthButton({ disabled = false }: { disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={startGoogleSignIn} className={`${secondaryButton} min-h-11 w-full`}>
      <img src={googleLogo} alt="" className="size-5 shrink-0 rounded-sm bg-white object-contain p-0.5" />
      Continue with Google
    </button>
  );
}

// Separates password authentication from Google sign-in.
export function AuthMethodDivider() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 text-xs text-muted">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
