// Displays an error or success message inside a page.
export function InlineNotice({ children, tone = "error" }: {
  children: string;
  tone?: "error" | "success";
}) {
  const isError = tone === "error";
  const colors = isError ? "bg-error-tint text-on-error-tint" : "bg-success-tint text-on-success-tint";

  return (
    <p role={isError ? "alert" : "status"} className={`rounded-md p-3 text-sm ${colors}`}>
      {children}
    </p>
  );
}
