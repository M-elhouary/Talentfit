import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { LegalFooter } from "./assets/components/LegalLinks";
import { BrandLink } from "./assets/components/BrandLink";
import ThemeButton from "./assets/components/ThemeButton";
import type { Theme } from "./assets/components/ThemeButton";
import { navbarFrame, stickyNavbar } from "./assets/components/ui";
import PublicLayout from "./layouts/PublicLayout";
import TalentLayout from "./layouts/TalentLayout";
import { isTalentPage } from "./layouts/talentNavigation";
import Home from "./pages/Home/Home";
import SignIn from "./pages/SignIn/SignIn";
import SignUp from "./pages/SignUp/SignUp";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword";
import ResetPassword from "./pages/ResetPassword/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail/VerifyEmail";
import PrivacyPolicy from "./pages/PrivacyPolicy/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService/TermsOfService";
import { requestPasswordReset, resetPassword } from "./services/api";

const pages = {
  "/": Home,
  "/sign-in": SignIn,
  "/sign-up": SignUp,
  "/verify-email": VerifyEmail,
  "/privacy": PrivacyPolicy,
  "/terms": TermsOfService,
} as const;

const themeStorageKey = "talentfit-theme";

function readSavedTheme(): Theme {
  try {
    const savedTheme = localStorage.getItem(themeStorageKey);

    if (savedTheme === "dark" || savedTheme === "system") {
      return savedTheme;
    }
  } catch {
    // Storage can be unavailable in some browsers.
  }

  return "light";
}

export default function App() {
  const location = useLocation();
  const [theme, setTheme] = useState<Theme>(readSavedTheme);

  useEffect(() => {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

    function applyTheme() {
      const useDarkTheme = theme === "dark" || (theme === "system" && systemTheme.matches);
      document.documentElement.classList.toggle("dark", useDarkTheme);
    }

    applyTheme();
    systemTheme.addEventListener("change", applyTheme);

    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch {
      // The theme still applies for this visit.
    }

    return () => systemTheme.removeEventListener("change", applyTheme);
  }, [theme]);

  function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark");
  }

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);

  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  if (location.hash === "#privacy-policy" && Object.hasOwn(pages, pathname)) {
    return <Navigate to="/privacy" replace />;
  }
  if (isTalentPage(pathname)) return <TalentLayout theme={theme} onThemeChange={setTheme} />;

  if (pathname === "/forgot-password" || pathname === "/reset-password") {
    return (
      <div className="flex min-h-dvh flex-col bg-canvas">
        <header className={stickyNavbar}>
          <div className={`${navbarFrame} justify-between`}>
            <BrandLink />
            <ThemeButton onToggleTheme={toggleTheme} />
          </div>
        </header>
        <div className="flex grow items-center justify-center px-6 pt-8 pb-20">
          {pathname === "/forgot-password"
            ? <ForgotPassword requestLink={requestPasswordReset} />
            : <ResetPassword key={location.search} reset={resetPassword} />}
        </div>
        <LegalFooter />
      </div>
    );
  }

  const Page = Object.hasOwn(pages, pathname) ? pages[pathname as keyof typeof pages] : undefined;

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
