import { useEffect, useState } from "react";
import type { Theme } from "./assets/components/ThemeButton";

const themeStorageKey = "talentfit-theme";

// Reads the saved theme from browser storage.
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

// Manages the theme preference and applies it to the page.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readSavedTheme);

  useEffect(() => {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

    // Applies the dark class based on the selected or system theme.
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

  // Switches between the currently displayed light and dark themes.
  function toggleTheme() {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "light" : "dark");
  }

  return { theme, setTheme, toggleTheme };
}
