import { ChevronRight, LayoutGrid, List, Search, Users } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { talentRoutes } from "../../layouts/talentNavigation";

const careerLabels: Record<string, string> = {
  FRONTEND: "Frontend",
  BACKEND: "Backend",
  FULLSTACK: "Full-Stack",
  DEVOPS: "Systems & DevOps",
  AI: "Data & ML",
  SECURITY: "Security",
};

const availabilityOptions = {
  open: "Open to Work",
  interviewing: "Interviewing",
};

const fieldStyle = "h-10 rounded-md border border-outline bg-canvas text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const viewButtonStyle = "inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-panel aria-pressed:text-ink";

type DirectoryTalent = {
  userId: string;
  firstName: string;
  lastName: string;
  careerPath: string;
  professionalTitle: string;
  availability?: keyof typeof availabilityOptions;
  location: string;
  skills: string[];
};

export default function TalentDirectory({ profiles = [] }: { profiles?: DirectoryTalent[] }) {
  const [params, setParams] = useSearchParams();
  const search = (params.get("q") ?? "").slice(0, 120);
  const roleParam = params.get("role") ?? "";
  const role = Object.hasOwn(careerLabels, roleParam) ? roleParam : "";
  const availabilityParam = params.get("availability") ?? "";
  const availability = Object.hasOwn(availabilityOptions, availabilityParam) ? availabilityParam : "";
  const grid = params.get("view") === "grid";
  const query = search.trim().toLowerCase();
  const results = profiles.filter((profile) => {
    const { firstName, lastName, careerPath, professionalTitle, location, skills } = profile;
    const searchable = [firstName, lastName, careerLabels[careerPath] ?? careerPath, professionalTitle, location, ...skills];
    return (!role || careerPath === role) && (!availability || profile.availability === availability) &&
      searchable.join(" ").toLowerCase().includes(query);
  });

  function updateParam(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-headline">Talent Directory</h1>
        <p className="mt-1 text-sm text-muted">Find talent by name, role, skill, or location.</p>
      </header>

      <section aria-label="Search and filter talent" className="flex flex-col gap-4 rounded-md border border-line bg-panel p-4 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative flex min-w-0 flex-1 items-center">
            <Search size={16} className="pointer-events-none absolute left-3 text-muted" aria-hidden="true" />
            <input type="search" aria-label="Search talent" placeholder="Search by name, role, skill, or location…" value={search}
              maxLength={120} onChange={(event) => updateParam("q", event.target.value)}
              className={`${fieldStyle} w-full pr-3 pl-9 placeholder:text-muted/60`} />
          </label>
          <div className="flex items-center gap-2">
            <select aria-label="Filter by availability" value={availability}
              onChange={(event) => updateParam("availability", event.target.value)} className={`${fieldStyle} min-w-0 px-3`}>
              <option value="">All Availability</option>
              {Object.entries(availabilityOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div role="group" aria-label="Results layout" className="inline-flex shrink-0 gap-1 rounded-md border border-line bg-inset p-1">
              <button type="button" aria-label="List view" aria-pressed={!grid} className={viewButtonStyle} onClick={() => updateParam("view", "")}>
                <List size={16} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Grid view" aria-pressed={grid} className={viewButtonStyle} onClick={() => updateParam("view", "grid")}>
                <LayoutGrid size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <div role="group" aria-label="Filter by role" className="flex flex-wrap gap-2">
          {[["", "All Roles"], ...Object.entries(careerLabels)].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={role === value} onClick={() => updateParam("role", value)}
              className="cursor-pointer rounded-md border border-outline bg-panel px-3 py-1 text-xs font-medium text-muted hover:bg-inset focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white">
              {label}
            </button>
          ))}
        </div>
      </section>

      {results.length > 0 ? (
        <ul aria-label="Search results" className={grid ? "grid gap-4 md:grid-cols-2" : "divide-y divide-line rounded-md border border-line bg-panel"}>
          {results.map(({ userId, firstName, lastName, professionalTitle, location, skills }) => (
            <li key={userId}>
              <Link to={talentRoutes.publicProfile(userId)} state={{ fromTalent: true }} className={`flex h-full items-center justify-between gap-4 rounded-md px-4 py-3 hover:bg-inset focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${grid ? "border border-line bg-panel" : ""}`}>
                <div className="min-w-0 space-y-1 wrap-anywhere">
                  <h2 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{firstName} {lastName}</h2>
                  <p className="text-sm text-muted">{[professionalTitle, location].filter(Boolean).join(" · ")}</p>
                  {skills.length > 0 && <p className="text-[13px]/[18px] text-muted">{skills.join(", ")}</p>}
                </div>
                <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="flex flex-col items-center gap-2 rounded-md border border-line bg-panel px-4 py-10 text-center">
          <Users size={24} className="text-muted" aria-hidden="true" />
          <p role="status" className="text-[15px]/[22px] font-semibold">
            {profiles.length ? "No matching talent found" : "No talent profiles available"}
          </p>
          {(search || role || availability) && (
            <button type="button" onClick={() => setParams(grid ? { view: "grid" } : {}, { replace: true })}
              className="mt-1 cursor-pointer rounded-md border border-outline bg-panel px-3 py-1.5 text-sm font-medium hover:bg-inset focus-visible:outline-2 focus-visible:outline-primary">
              Clear all filters
            </button>
          )}
        </section>
      )}
    </main>
  );
}
