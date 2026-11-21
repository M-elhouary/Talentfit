import { useState } from "react";

const inputStyle = "mt-2 w-full rounded-md border border-gray-300 p-3 text-sm focus:outline-primary dark:border-gray-700 dark:bg-gray-900";

type InputProps = {
  label: string;
  name: string;
  type?: string;
  autoComplete: string;
};

export function FormInput({ label, name, type = "text", autoComplete }: InputProps) {
  return (
    <label className="block text-sm">
      {label}
      <input name={name} type={type} autoComplete={autoComplete} required maxLength={type === "text" ? 100 : undefined} className={inputStyle} />
    </label>
  );
}

export function RegistrationFields({ role }: { role: "talent" | "company" }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {role === "talent" ? (
        <>
          <FormInput label="First name" name="firstName" autoComplete="given-name" />
          <FormInput label="Last name" name="lastName" autoComplete="family-name" />
        </>
      ) : (
        <>
          <FormInput label="Company name" name="companyName" autoComplete="organization" />
          <FormInput label="Your name" name="contactName" autoComplete="name" />
        </>
      )}
    </div>
  );
}

export function PasswordInput({ signup }: { signup: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-2 text-sm">
      <label className="block">
        Password
        <input
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={signup ? "new-password" : "current-password"}
          required
          minLength={signup ? 8 : undefined}
          pattern={signup ? "(?=.*[A-Za-z])(?=.*[0-9]).{8,}" : undefined}
          aria-describedby={signup ? "password-hint" : undefined}
          className={inputStyle}
        />
      </label>
      {signup && <p id="password-hint" className="text-xs text-gray-500">At least 8 characters, with a letter and a number.</p>}
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={visible} onChange={() => setVisible(!visible)} />
        Show password
      </label>
    </div>
  );
}
