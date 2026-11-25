import { useCallback, useEffect, useState } from "react";
import ConnectPage from "./components/auth/ConnectPage";
import LandingPage from "./components/home/LandingPage";
import toast, { Toaster } from "react-hot-toast";

const App = () => {
  const [hash, setHash] = useState(window.location.hash);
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
        <LandingPage theme={theme} setTheme={setTheme} />
      )}
    </>
  );
};

export default App;
