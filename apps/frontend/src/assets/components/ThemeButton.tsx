import { Moon, Sun } from "lucide-react";
import { iconButton } from "./ui";

export type Theme = "light" | "dark" | "system";

// Displays a button for switching between light and dark themes.
export default function ThemeButton({ onToggleTheme }: { onToggleTheme: () => void }) {
  return (
    <button type="button" onClick={onToggleTheme} aria-label="Toggle theme" className={iconButton}>
      <Sun size={16} className="dark:hidden" aria-hidden="true" />
      <Moon size={16} className="hidden dark:block" aria-hidden="true" />
    </button>
  );
}
