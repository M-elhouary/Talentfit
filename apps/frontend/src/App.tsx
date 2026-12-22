import { lazy, Suspense, useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router";
import PasswordRecoveryLayout from "./layouts/PasswordRecoveryLayout";
import PublicLayout from "./layouts/PublicLayout";
import { isTalentPage } from "./layouts/talentNavigation";
import Home from "./pages/Home/Home";
import SignIn from "./pages/SignIn/SignIn";
import SignUp from "./pages/SignUp/SignUp";
import VerifyEmail from "./pages/VerifyEmail/VerifyEmail";
import PrivacyPolicy from "./pages/PrivacyPolicy/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService/TermsOfService";
import { useTheme } from "./useTheme";

const TalentLayout = lazy(() => import("./layouts/TalentLayout"));

const publicPages = {
  "/": Home,
  "/sign-in": SignIn,
  "/sign-up": SignUp,
  "/verify-email": VerifyEmail,
  "/privacy": PrivacyPolicy,
  "/terms": TermsOfService,
} as const;

// Chooses the correct page and layout based on the current URL.
export default function App() {
  const location = useLocation();
  const { theme, setTheme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  if (location.hash === "#privacy-policy" && Object.hasOwn(publicPages, pathname)) {
    return <Navigate to="/privacy" replace />;
  }
  if (isTalentPage(pathname)) {
    return (
      <Suspense fallback={<main className="grid min-h-dvh place-items-center bg-canvas text-sm text-muted"><p role="status">Loading…</p></main>}>
        <TalentLayout theme={theme} onThemeChange={setTheme} />
      </Suspense>
    );
  }

  if (pathname === "/forgot-password" || pathname === "/reset-password") {
    return (
      <PasswordRecoveryLayout isResetPage={pathname === "/reset-password"}
        search={location.search} onToggleTheme={toggleTheme} />
    );
  }

  const Page = Object.hasOwn(publicPages, pathname) ? publicPages[pathname as keyof typeof publicPages] : undefined;

  if (!Page) {
    return (
      <PublicLayout key={pathname} routeAccess="not-found" isHome={false} onToggleTheme={toggleTheme}>
        <main className="mx-auto w-full max-w-2xl px-6 py-16">
          <h1 className="text-headline">Page not found</h1>
          <Link to="/" className="mt-4 inline-block font-medium text-primary hover:underline dark:text-blue-300">
            Back to TalentFit
          </Link>
        </main>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout key={pathname} onToggleTheme={toggleTheme} isHome={pathname === "/"}
      routeAccess={pathname === "/sign-in" || pathname === "/sign-up" ? "guest" : undefined}>
      <Page key={location.search} />
    </PublicLayout>
  );
}
