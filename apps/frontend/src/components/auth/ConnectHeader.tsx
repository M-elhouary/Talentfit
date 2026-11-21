import LightLogo from "../../assets/logo_light.png";
import DarkLogo from "../../assets/logo_dark.png";
import ThemeToggelBtn from "../home/ThemeToggelBtn";

type Props = {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
};

export default function ConnectHeader({ theme, setTheme }: Props) {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between p-5">
      <a href="#">
        <img src={theme === "dark" ? DarkLogo : LightLogo} alt="TalentFit home" className="w-32" />
      </a>
      <div className="flex items-center gap-5">
        <a href="#" className="text-sm hover:text-primary">Back home</a>
        <ThemeToggelBtn theme={theme} setTheme={setTheme} />
      </div>
    </header>
  );
}
