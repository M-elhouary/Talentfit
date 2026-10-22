export type AccountType = "talent" | "company";
type SignUpField = {
  id: string;
  label: string;
  name: string;
  type: "email" | "password" | "text" | "url";
  autoComplete: string;
  placeholder: string;
  required: boolean;
  minLength?: number;
};

export const SIGN_UP_FIELDS: Record<AccountType, SignUpField[]> = {
  talent: [
    {
      id: "talent-name",
      label: "Full name",
      name: "name",
      type: "text",
      autoComplete: "name",
      placeholder: "Your name",
      required: true,
    },
    {
      id: "talent-email",
      label: "Email",
      name: "email",
      type: "email",
      autoComplete: "email",
      placeholder: "you@example.com",
      required: true,
    },
    { 
      id: "talent-password",
      label: "Password",
      name: "password",
      type: "password",
      autoComplete: "new-password",
      placeholder: "Create a password",
      minLength: 8,
      required: true,
    },
  ],
  company: [
    {
      id: "company-contact-name",
      label: "Your name",
      name: "contactName",
      type: "text",
      autoComplete: "name",
      placeholder: "Your name",
      required: true,
    },
    {
      id: "company-name",
      label: "Company name",
      name: "companyName",
      type: "text",
      autoComplete: "organization",
      placeholder: "Your company",
      required: true,
    },
    {
      id: "company-email",
      label: "Work email",
      name: "email",
      type: "email",
      autoComplete: "email",
      placeholder: "you@company.com",
      required: true,
    },
    {
      id: "company-website",
      label: "Company website",
      name: "website",
      type: "url",
      autoComplete: "url",
      placeholder: "https://company.com",
      required: false,
    },
    {
      id: "company-password",
      label: "Password",
      name: "password",
      type: "password",
      autoComplete: "new-password",
      placeholder: "Create a password",
      minLength: 8,
      required: true,
    },
  ],
};
