import { lazy, Suspense } from "react";

const isAdmin = window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/");
const Page = isAdmin
  ? lazy(() => import("./features/admin/AdminApp"))
  : lazy(() => import("./PublicApp"));

export default function App() {
  return <Suspense fallback={<p role="status">Loading…</p>}><Page /></Suspense>;
}
