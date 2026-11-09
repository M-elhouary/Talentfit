import { useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";


const App = () => {
  const [theme, setTheme] = useState<"light" | "dark">(
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
    );
  return (
    <div className="dark:bg-black relative">
      <Navbar theme={theme} setTheme={setTheme}/>
      <Hero />
    </div>
  );
};

export default App;