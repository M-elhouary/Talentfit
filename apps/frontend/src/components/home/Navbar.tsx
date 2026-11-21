import LightLogo from "../../assets/logo_light.png";
import DarkLogo from "../../assets/logo_dark.png";
import arrow_icon from "../../assets/arrow_icon.svg";
import ThemeToggelBtn from "./ThemeToggelBtn";
import { motion } from "motion/react";

type NavbarProps = {
  setFlipped: (flipped: boolean) => void;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
};

const Navbar = ({theme, setTheme, setFlipped} : NavbarProps) => {
  return (
    <motion.nav
    initial={{opacity: 0, y: -50}}
    animate={{opacity: 1, y: 0}}
    transition={{duration: 0.4, ease: 'easeOut'}}
      className="sticky top-0 z-20 flex items-center justify-between
                 bg-white/50 px-4 py-4 font-medium backdrop-blur-xl
                 sm:px-12 lg:px-24 xl:px-40
                 dark:bg-gray-900/70"
    >
      <img src={theme == 'dark' ? DarkLogo : LightLogo} alt="" className="w-32 sm:w-40"
      />
      <div className="text-gray-700 dark:text-white sm:text-sm max-sm:w-60
      max-sm:pl-10 max-sm:fixed top-0 bottom-0 right-0 max-sm:min-h-screen
      max-sm:h-full max-sm:flex-col max-sm:bg-primary max-sm:text-white
      max-sm:pt-20 flex sm:items-center gap-5 transition-all">

        <a href="#" className="sm:hover:border-b" >Home</a>
        <a href="#services" className="sm:hover:border-b" >Services</a>
        <a href="#features" onClick={() => setFlipped(false)} className="sm:hover:border-b" >For Talents</a>
        <a href="#features" onClick={() => setFlipped(true)} className="sm:hover:border-b" >For Companies</a>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        
        <ThemeToggelBtn theme={theme} setTheme={setTheme}/>

        <a href="#login" className="text-sm relative flex
        items-center gap-2 bg-primary text-white px-6 py-2 rounded-full
        cursor-pointer hover:scale-103 transition-all">
                Connect <img src={arrow_icon} width={14} alt=""/>
        </a>
      </div>
    </motion.nav>
  );
};

export default Navbar;
