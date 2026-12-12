import { ChevronRight, LayoutGrid, List, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { authErrorMessage, searchTalentDirectory, type TalentDirectoryPage } from "../../services/api";
import { availabilityOptions, parseAvailability, type AvailabilityStatus } from "../TalentProfile/availability";

const fieldStyle = "h-10 rounded-md border border-outline bg-canvas text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const viewButtonStyle = "inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-panel aria-pressed:text-ink";

export default function TalentDirectory() {
  const [params, setParams] = useSearchParams();
  const search = (params.get("q") ?? "").slice(0, 120);
  const availability = parseAvailability(params.get("availability"));
  const grid = params.get("view") === "grid";
  const query = search.trim();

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
        <p className="mt-1 text-sm text-muted">Find talent by name, skill, or location.</p>
      </header>

      <section aria-label="Search and filter talent" className="rounded-md border border-line bg-panel p-4 sm:p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <label className="relative flex min-w-0 flex-1 items-center">
            <Search size={16} className="pointer-events-none absolute left-3 text-muted" aria-hidden="true" />
            <input type="search" aria-label="Search talent" placeholder="Search by name, skill, or location…" value={search}
              maxLength={120} onChange={(event) => updateParam("q", event.target.value)}
              className={`${fieldStyle} w-full pr-3 pl-9 placeholder:text-muted/60`} />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Filter by availability" value={availability}
              onChange={(event) => updateParam("availability", event.target.value)} className={`${fieldStyle} min-w-0 px-3`}>
              <option value="">All Availability</option>
              {Object.entries(availabilityOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm text-muted">
              Sort by
              <select disabled aria-describedby="directory-sort-help" className={`${fieldStyle} px-3 disabled:cursor-not-allowed disabled:text-muted`}>
                <option>Default order</option>
              </select>
            </label>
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
        <p id="directory-sort-help" className="mt-2 text-xs text-muted">Only the default order is available.</p>
      </section>

      <DirectoryResults
        key={JSON.stringify([query, availability])}
        query={query}
        availability={availability}
        grid={grid}
        onClearFilters={() => setParams(grid ? { view: "grid" } : {}, { replace: true, preventScrollReset: true })}
      />
    </main>
  );
}

function DirectoryResults({ query, availability, grid, onClearFilters }: {
  query: string;
  availability: AvailabilityStatus | "";
  grid: boolean;
  onClearFilters: () => void;
}) {
  const [page, setPage] = useState<TalentDirectoryPage>({ profiles: [], nextCursor: null });
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { profiles, nextCursor } = page;
  const hasFilters = Boolean(query || availability);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(async () => {
      try {
        const result = await searchTalentDirectory({ query, availability, cursor: request.cursor }, signal);
        if (signal.aborted) return;
        setPage((previous) => ({
          profiles: request.cursor ? [...previous.profiles, ...result.profiles] : result.profiles,
          nextCursor: result.nextCursor,
        }));
      } catch (error) {
        if (!signal.aborted) setError(authErrorMessage(error));
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, query && !request.cursor ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, availability, request]);

  function loadPage(cursor: string | null) {
    setError("");
    setLoading(true);
    setRequest({ cursor });
  }

  return (
    <>
      {(profiles.length > 0 || (!loading && !error)) && (
        <p className="text-sm text-muted">{profiles.length} {profiles.length === 1 ? "result" : "results"} shown</p>
      )}
      {profiles.length > 0 && (
        <ul aria-label="Search results" className={grid ? "grid gap-4 md:grid-cols-2" : "divide-y divide-line rounded-md border border-line bg-panel"}>
          {profiles.map(({ userId, firstName, lastName, avatarUrl, professionalTitle, location, skills }) => (
            <li key={userId}>
              <Link to={talentRoutes.publicProfile(userId)} state={{ fromTalent: true }} className={`flex h-full items-center justify-between gap-4 rounded-md px-4 py-3 hover:bg-inset focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${grid ? "border border-line bg-panel" : ""}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <TalentAvatar name={`${firstName} ${lastName}`} avatarUrl={avatarUrl} />
                  <div className="min-w-0 space-y-1 wrap-anywhere">
                    <h2 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{firstName} {lastName}</h2>
                    <p className="text-sm text-muted">{[professionalTitle, location].filter(Boolean).join(" · ")}</p>
                    {skills.length > 0 && <p className="text-[13px]/[18px] text-muted">{skills.join(", ")}</p>}
                  </div>
                </div>
                <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {loading && <p role="status" className="text-center text-sm text-muted">Loading talent…</p>}
      {error && (
        <div className="flex flex-col items-center gap-2 rounded-md border border-line bg-panel px-4 py-6 text-center">
          <p role="alert" className="text-sm text-error">{error}</p>
          <button type="button" className={secondaryButton} onClick={() => loadPage(request.cursor)}>Try again</button>
        </div>
      )}
      {!loading && !error && profiles.length === 0 && (
        <section className="flex flex-col items-center gap-2 rounded-md border border-line bg-panel px-4 py-10 text-center">
          <Users size={24} className="text-muted" aria-hidden="true" />
          <p role="status" className="text-[15px]/[22px] font-semibold">
            {hasFilters ? "No matching talent found" : "No talent profiles available"}
          </p>
          {hasFilters && (
            <button type="button" onClick={onClearFilters} className={secondaryButton}>
              Clear all filters
            </button>
          )}
        </section>
      )}
      {nextCursor && !error && (
        <button type="button" className={`${secondaryButton} self-center`} disabled={loading} onClick={() => loadPage(nextCursor)}>
          Load more
        </button>
      )}
    </>
  );
}
