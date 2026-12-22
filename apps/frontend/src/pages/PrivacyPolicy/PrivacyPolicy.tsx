import LegalDocument, { LegalSection } from "../../assets/components/LegalDocument";

// Displays the platform's privacy policy.
export default function PrivacyPolicy() {
  return (
    <LegalDocument
      title="Privacy Policy"
      summary="This policy explains what TalentFit collects, how it is used, and which information other people can see."
      effectiveDate="2026-12-20"
      version="1.1"
    >
      <LegalSection title="Information we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>Account details include your name, email address, account status, and a password hash if you have set a TalentFit password. Google sign-in accounts also have a Google account identifier and verified email status.</li>
          <li>Profile details you provide may include a title, location, availability, biography, skills, experience, education, links, avatar, and resume.</li>
          <li>Learning records include topic review marks saved to your account. Accounts that used earlier learning features may have historical scores and completion times. Review marks may also be saved in your browser.</li>
          <li>Social activity includes friend requests and connections, message text, participants, timestamps, and read status. Connected friends can see your online status.</li>
          <li>Session and security data include token hashes, expiry and revocation records, and request information such as IP addresses used for rate limiting.</li>
        </ul>
      </LegalSection>
      <LegalSection title="How we use information">
        <p>We use your information to create and verify your account, authenticate you, help you reset your password, show your profile, connect you with other Talents, deliver messages, track topic reviews, and operate and protect the platform. Atlas uses learning prompts to answer your questions.</p>
      </LegalSection>
      <LegalSection title="Cookies and browser storage">
        <p>TalentFit uses an authentication cookie called <code>sid</code> so you can remain signed in for up to seven days. The cookie is HttpOnly and uses SameSite=Lax. Production sets the Secure flag so it is sent over HTTPS. Signing out revokes the current session and clears its cookie.</p>
        <p>When you choose Google sign-in, a temporary <code>google_oauth_state</code> cookie helps verify that the sign-in request belongs to your browser. It expires after ten minutes or is cleared when the callback is handled.</p>
        <p>Your theme preference and locally reviewed topics can be stored on this device. Clearing site data removes these local values and your session cookie from the browser.</p>
      </LegalSection>
      <LegalSection title="Where data is stored">
        <p>Account, profile, learning, and messaging records are stored in PostgreSQL and accessed through Prisma. Uploaded avatars and resumes are stored as files in the server’s media storage. Redis is used for authentication rate limiting and temporary Google sign-in verification data.</p>
      </LegalSection>
      <LegalSection title="Who can see your data">
        <p>Other signed-in users can see profile details such as your name, skills, avatar, and shared links. Your account email and learning records are outside those public profile fields. Your resume can be downloaded by you and accepted friends.</p>
        <p>The messaging routes allow access to a conversation’s participants while they are accepted friends. The people you message receive and can read the content you send them.</p>
      </LegalSection>
      <LegalSection title="Email and AI services">
        <p>The configured email delivery service receives your email address and the contents of verification and password-reset messages so it can deliver them. The delivery service depends on how TalentFit is deployed.</p>
        <p>Atlas uses Ollama to process questions for retrieving relevant learning material and may send the question and retrieved material to OpenRouter for answer generation. Avoid putting passwords, resumes, or other sensitive personal details in learning prompts.</p>
      </LegalSection>
      <LegalSection title="Google sign-in">
        <p>If you use Continue with Google, your browser is redirected to Google to authenticate. TalentFit requests your basic identity, email, and profile information. We use your Google account identifier, verified email address, and, when available and valid, your first and last names to create or recognize your account.</p>
        <p>Your Google password is entered on Google's sign-in page. TalentFit verifies the identity token received from Google and creates its own session. Google access and refresh tokens are not stored in TalentFit's account records. Google processes the authentication request under its own privacy policy.</p>
      </LegalSection>
      <LegalSection title="Security">
        <p>TalentFit stores salted password hashes for accounts with passwords, along with hashed session tokens. The API checks session validity and conversation membership, limits authentication attempts, and validates avatar and resume uploads. Treat links in your profile and information you share with others as visible to the people authorized to access them.</p>
      </LegalSection>
      <LegalSection title="Retention and deletion">
        <p>Sessions expire, and you can end your current session by signing out. You can replace or remove your avatar and resume from your profile. A file someone already downloaded is outside TalentFit’s media storage.</p>
        <p>You can deactivate or permanently delete your account in Settings. Signing in again reactivates a deactivated account. Self-service chat history deletion is currently unavailable. Removing a friend ends access through that connection while the conversation records remain stored. TalentFit has no published retention schedule for account and message records.</p>
      </LegalSection>
      <LegalSection title="Access and correction">
        <p>Open your profile and dashboard to review information available to you. Edit your profile to correct the details it displays. Removing uploaded media and clearing local browser data are available through your profile and browser settings. Additional access, correction, deletion, or other rights depend on applicable law.</p>
      </LegalSection>
      <LegalSection title="Policy updates">
        <p>TalentFit will update this page and its effective date when the policy changes. Review this page for the current description of how information is handled.</p>
      </LegalSection>
      <LegalSection title="Contact">
        <p>TalentFit currently has no published contact for privacy questions or data requests.</p>
      </LegalSection>
    </LegalDocument>
  );
}
