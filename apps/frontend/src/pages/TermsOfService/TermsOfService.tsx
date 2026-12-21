import LegalDocument, { LegalSection } from "../../assets/components/LegalDocument";

// Displays the platform's terms of service.
export default function TermsOfService() {
  return (
    <LegalDocument
      title="Terms of Service"
      summary="These terms describe how you may use TalentFit and what you can expect from the platform."
    >
      <LegalSection title="Introduction">
        <p>TalentFit is an educational project for developers preparing for technical interviews. It provides guided learning with Atlas, progress tracking, Talent profiles, and ways to connect and message other Talents.</p>
      </LegalSection>
      <LegalSection title="Eligibility and accounts">
        <p>Create an account with accurate information and an email address you can verify. Keep your credentials private and use the password reset flow if you lose access or suspect someone else knows your password. You are responsible for how you use your account.</p>
      </LegalSection>
      <LegalSection title="Acceptable use">
        <ul className="list-disc space-y-2 pl-5">
          <li>Treat others respectfully. Harassment, threats, abuse, spam, and impersonation are prohibited.</li>
          <li>Access only the accounts, files, and conversations you are authorized to use. Do not disrupt the service or try to bypass its access controls.</li>
          <li>Do not upload malicious files or post illegal content. Share other people’s personal information only if you have permission to do so.</li>
        </ul>
      </LegalSection>
      <LegalSection title="Talent profiles">
        <p>You are responsible for the accuracy of your profile and for having permission to share your avatar, resume, and other profile content. Review these details before saving them. Other signed-in Talents can see profile information, and accepted friends can download your resume.</p>
      </LegalSection>
      <LegalSection title="Messaging and user interaction">
        <p>Use Talent-to-Talent messages for respectful communication. The acceptable-use rules apply to messages and friend requests. You can remove a friend in TalentFit to stop messaging through that connection.</p>
      </LegalSection>
      <LegalSection title="Technical practice">
        <p>Atlas explanations and topic review marks help you identify topics for further study. Reviewed topics reflect your learning activity and carry no guarantee of employment, certification, or interview success.</p>
      </LegalSection>
      <LegalSection title="AI-assisted learning">
        <p>Atlas is available on supported topics, and availability may vary. Check important technical information against official documentation or your own tests. Generated answers can be incomplete or inaccurate.</p>
      </LegalSection>
      <LegalSection title="Intellectual property">
        <p>You retain ownership of material you provide. By adding it to TalentFit, you permit the platform to store, process, and display it as needed for the features you use, subject to the access rules in the Privacy Policy. Respect third-party copyrights, licenses, and other rights.</p>
      </LegalSection>
      <LegalSection title="Account restrictions">
        <p>Access may be restricted to protect other users or the service, including after account misuse, a security incident, or a violation of these terms. Sign-in requires an active account and a verified email address.</p>
      </LegalSection>
      <LegalSection title="Availability and changes">
        <p>Features may change as the project develops. Maintenance, technical problems, or external service interruptions may make some features temporarily unavailable.</p>
      </LegalSection>
      <LegalSection title="Liability">
        <p>Use TalentFit’s learning materials as educational guidance. Verify results before relying on them in an interview, a hiring decision, or production work. These terms leave any rights and remedies available to you under applicable law intact.</p>
      </LegalSection>
      <LegalSection title="Changes to these terms">
        <p>TalentFit will publish important changes on this page with a revised effective date and version. Review this page for the terms currently in effect.</p>
      </LegalSection>
      <LegalSection title="Contact">
        <p>TalentFit currently has no published support contact for questions about these terms or reports of misuse.</p>
      </LegalSection>
    </LegalDocument>
  );
}
