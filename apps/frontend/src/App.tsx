import { useEffect, useState } from "react";
import type { Theme } from "./assets/components/ThemeButton";
import PublicLayout from "./layouts/PublicLayout";
import TalentLayout from "./layouts/TalentLayout";
import { isTalentPage } from "./layouts/talentNavigation";
import Home from "./pages/Home/Home";
import SignIn from "./pages/SignIn/SignIn";
import SignUp from "./pages/SignUp/SignUp";
import VerifyEmail from "./pages/VerifyEmail/VerifyEmail";

const pages = {
  "/": Home,
  "/sign-in": SignIn,
  "/sign-up": SignUp,
  "/verify-email": VerifyEmail,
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

  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  if (isTalentPage(pathname)) return <TalentLayout onToggleTheme={toggleTheme} />;

  const Page = Object.hasOwn(pages, pathname) ? pages[pathname as keyof typeof pages] : undefined;

  if (!Page) {
    return (
      <main className="mx-auto w-full max-w-2xl px-6 py-16">
        <h1 className="text-headline">Page not found</h1>
        <a href="/" className="mt-4 inline-block font-medium text-primary hover:underline dark:text-blue-300">
          Back to TalentFit
        </a>
      </main>
    );
  }

  return (
    <PublicLayout onToggleTheme={toggleTheme} isHome={pathname === "/"}>
      <Page />
    </PublicLayout>
  );
}
