import "../styles/home.css";
import LandingPage from "./features/public/LandingPage";
import AuthPage from "./features/auth/SignUpPage";

export default function App() {
  if (window.location.pathname === "/sign-up") {
    return <AuthPage mode="sign-up" />;
  }

  if (window.location.pathname === "/sign-in") {
    return <AuthPage mode="sign-in" />;
  }

  return <LandingPage />;
}
