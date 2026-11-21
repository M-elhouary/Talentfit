import { useCallback, useEffect, useState } from "react";
import ConnectPage from "./components/auth/ConnectPage";
import Navbar from "./components/home/Navbar";
import Hero from "./components/home/Hero";
import TrustedBy from "./components/home/TrustedBy";
import Services from "./components/home/Services";
import FT from "./components/home/Features";
import Teams from "./components/home/Teams";
import toast, { Toaster } from "react-hot-toast";
import Footer from "./components/home/Footer"


const App = () => {
  const [hash, setHash] = useState(window.location.hash);
  const [flipped, setFlipped] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
    );

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, []);

  const finishSignIn = useCallback(() => {
    toast.success("You're signed in.");
    window.location.replace("#");
  }, []);

  const isSignup = hash === "#for-talents" || hash === "#for-companies";
  const isAuth = isSignup || hash === "#login" || hash === "#connect";

  return (
    <>
      <Toaster />
      {isAuth ? (
        <ConnectPage
          key={hash}
          theme={theme}
          setTheme={setTheme}
          initialSignup={isSignup}
          initialRole={hash === "#for-companies" ? "company" : "talent"}
          onConnect={finishSignIn}
        />
      ) : (
        <div className="dark:bg-[#090F1C] relative overflow-x-clip">
          <Navbar theme={theme} setTheme={setTheme} setFlipped={setFlipped}/>
          <Hero />
          <TrustedBy />
          <Services />
          <Teams />
          <FT flipped={flipped} setFlipped={setFlipped} />
          <Footer theme={theme} setFlipped={setFlipped}/>
        </div>
      )}
    </>
  );
};

export default App;
