import "../styles/home.css";
import LandingPage from "./features/public/LandingPage";
import SignUpPage from "./features/auth/SignUpPage";

export default function App() {
  if (window.location.pathname === "/sign-up") {
    return <SignUpPage mode="sign-up" />;
  }

  return <LandingPage />;
}
