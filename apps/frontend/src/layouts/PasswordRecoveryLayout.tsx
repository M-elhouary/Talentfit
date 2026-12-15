import { BrandLink } from "../assets/components/BrandLink";
import { LegalFooter } from "../assets/components/LegalLinks";
import ThemeButton from "../assets/components/ThemeButton";
import { navbarFrame, stickyNavbar } from "../assets/components/ui";
import ForgotPassword from "../pages/Home/ForgotPassword/ForgotPassword";
import ResetPassword from "../pages/ResetPassword/ResetPassword";
import { requestPasswordReset, resetPassword } from "../services/authApi";

type PasswordRecoveryLayoutProps = {
  isResetPage: boolean;
  search: string;
  onToggleTheme: () => void;
};

export default function PasswordRecoveryLayout({ isResetPage, search, onToggleTheme }: PasswordRecoveryLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className={stickyNavbar}>
        <div className={`${navbarFrame} justify-between`}>
          <BrandLink />
          <ThemeButton onToggleTheme={onToggleTheme} />
        </div>
      </header>
      <div className="flex grow items-center justify-center px-6 pt-8 pb-20">
        {!isResetPage
          ? <ForgotPassword requestLink={requestPasswordReset} />
          : <ResetPassword key={search} reset={resetPassword} />}
      </div>
      <LegalFooter />
    </div>
  );
}
