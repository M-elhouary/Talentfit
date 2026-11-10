import { useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import TrustedBy from "./components/TrustedBy";
import Services from "./components/Services";
import FT from "./components/Features";


const App = () => {
  const [flipped, setFlipped] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
    );
  return (
    <div className="dark:bg-[#090F1C] relative">
      <Navbar theme={theme} setTheme={setTheme} setFlipped={setFlipped}/>
      <Hero />
      <TrustedBy />
      <Services />
      <FT flipped={flipped} setFlipped={setFlipped} />
    </div>
  );
};

export default App;