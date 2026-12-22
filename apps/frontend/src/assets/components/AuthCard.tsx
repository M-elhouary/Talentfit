import type { ReactNode } from "react";

// Displays a shared card for authentication forms.
export default function AuthCard({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-6 rounded-md border border-line bg-panel p-6 md:p-8">{children}</div>;
}
