import { ArrowUpRight, BriefcaseBusiness, ChevronRight, LayoutGrid, List, MapPin, Search, SlidersHorizontal, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, searchTalentDirectory, type TalentDirectoryPage, type TalentDirectorySort } from "../../services/api";
import { availabilityOptions, parseAvailability, type AvailabilityStatus } from "../TalentProfile/availability";
import { directoryStyles as styles } from "./directoryStyles";

const sortOptions: { value: TalentDirectorySort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
];

export default function TalentDirectory() {
  const [params, setParams] = useSearchParams();
  const [sortingUnavailable, setSortingUnavailable] = useState(false);
  const search = (params.get("q") ?? "").slice(0, 120);
  const availability = parseAvailability(params.get("availability"));
  const sortParam = params.get("sort");
  const sort = sortingUnavailable ? null : sortOptions.find(({ value }) => value === sortParam)?.value ?? "newest";
  const grid = params.get("view") === "grid";
  const query = search.trim();

  function updateParam(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    next.delete("q");
    next.delete("availability");
    setParams(next, { replace: true, preventScrollReset: true });
  }

  return (
    <main className={`${styles.frame} bg-canvas text-ink`} tabIndex={-1}>
      <header className={`${styles.hero} flex flex-wrap items-end justify-between gap-5`}>
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span className={styles.heroIcon}><Users size={20} aria-hidden="true" /></span>
          <div className="min-w-0 space-y-1.5">
            <p className={styles.eyebrow}>Talent community</p>
            <h1 className="text-headline">Discover your next connection</h1>
            <p className={`${styles.muted} max-w-2xl`}>Explore the TalentFit community by name, skills, location, and availability.</p>
          </div>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-on-primary-tint dark:border-blue-400/25 dark:bg-blue-400/10 dark:text-blue-200">
          <span className="size-1.5 rounded-full bg-primary dark:bg-blue-300" aria-hidden="true" />
          Connect with Talent
        </p>
      </header>

      <section aria-label="Search and filter talent" className={`${styles.panel} ${styles.filters}`}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 space-y-1.5">
            <span className={styles.filterLabel}>Search the directory</span>
            <span className="relative flex items-center">
              <Search size={17} className={styles.searchIcon} aria-hidden="true" />
              <input type="search" aria-label="Search talent" placeholder="Name, skill, or location…" value={search}
              maxLength={120} onChange={(event) => updateParam("q", event.target.value)}
              className={`${styles.field} pr-10 pl-10 placeholder:text-muted/60`} />
              {search && <button type="button" aria-label="Clear search" onClick={() => updateParam("q", "")}
                className="absolute right-2 grid size-8 place-items-center rounded-md text-muted hover:bg-inset hover:text-ink focus-visible:outline-2 focus-visible:outline-primary">
                <X size={15} aria-hidden="true" />
              </button>}
            </span>
          </label>
          <label className="min-w-40 space-y-1.5">
            <span className={styles.filterLabel}>Availability</span>
            <select aria-label="Filter by availability" value={availability}
              onChange={(event) => updateParam("availability", event.target.value)} className={`${styles.field} ${styles.select}`}>
              <option value="">All availability</option>
              {Object.entries(availabilityOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="min-w-36 space-y-1.5">
            <span className={styles.filterLabel}>Sort by</span>
            <select value={sort ?? ""} disabled={sortingUnavailable} aria-describedby={sortingUnavailable ? "directory-sort-help" : undefined}
                onChange={(event) => updateParam("sort", event.target.value)} className={`${styles.field} ${styles.select} disabled:cursor-not-allowed disabled:text-muted`}>
                {sortingUnavailable ? <option value="">Default order</option> : sortOptions.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
            </select>
          </label>
          <div className={styles.viewGroup} role="group" aria-label="Results layout">
              <button type="button" aria-label="List view" aria-pressed={!grid} className={styles.viewButton} onClick={() => updateParam("view", "")}>
                <List size={16} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Grid view" aria-pressed={grid} className={styles.viewButton} onClick={() => updateParam("view", "grid")}>
                <LayoutGrid size={16} aria-hidden="true" />
              </button>
          </div>
        </div>
        {(query || availability) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Active filters:</span>
              {query && <span className={styles.skill}>“{query}”</span>}
              {availability && <span className={styles.skill}>{availabilityOptions[availability]}</span>}
            </div>
            <button type="button" onClick={clearFilters} className="rounded-sm text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary dark:text-blue-300">
              Clear filters
            </button>
          </div>
        )}
        {sortingUnavailable && <p id="directory-sort-help" role="status" className="mt-2 text-xs text-muted">Sorting is unavailable on this server.</p>}
      </section>

      <DirectoryResults
        key={JSON.stringify([query, availability, sort])}
        query={query}
        availability={availability}
        sort={sort}
        onSortingUnavailable={setSortingUnavailable}
        grid={grid}
        onClearFilters={clearFilters}
      />
    </main>
  );
}

function DirectoryResults({ query, availability, sort, grid, onClearFilters, onSortingUnavailable }: {
  query: string;
  availability: AvailabilityStatus | "";
  sort: TalentDirectorySort | null;
  grid: boolean;
  onClearFilters: () => void;
  onSortingUnavailable: (unavailable: boolean) => void;
}) {
  const [page, setPage] = useState<TalentDirectoryPage>({ profiles: [], nextCursor: null });
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { profiles, nextCursor, totalCount } = page;
  const hasFilters = Boolean(query || availability);
  const countLabel = totalCount === undefined
    ? `${profiles.length} ${profiles.length === 1 ? "result" : "results"} shown`
    : `${totalCount} ${totalCount === 1 ? "match" : "matches"}`;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const firstPage = request.cursor === null;

    async function fetchPage() {
      try {
        const result = await searchTalentDirectory({ query, availability, sort, cursor: request.cursor }, signal);
        if (signal.aborted) return;
        if (firstPage) {
          setPage(result);
        } else {
          setPage((previous) => ({
            ...result,
            profiles: [...previous.profiles, ...result.profiles],
          }));
        }
      } catch (error) {
        if (signal.aborted) return;
        if (sort !== null && error instanceof ApiRequestError && error.status === 422 &&
          error.details.some(({ field, message }) => field === "sort" && message === "is not allowed")) {
          onSortingUnavailable(true);
        } else {
          setError(authErrorMessage(error));
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }

    const timer = window.setTimeout(fetchPage, query && firstPage ? 250 : 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, availability, sort, request, onSortingUnavailable]);

  function loadPage(cursor: string | null) {
    setError("");
    setLoading(true);
    setRequest({ cursor });
  }

  return (
    <section aria-label="Talent search results" aria-busy={loading} className="space-y-4">
      {(profiles.length > 0 || (!loading && !error)) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200">
              <Users size={15} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">People to know</h2>
              <p className={styles.count}>{countLabel}</p>
            </div>
          </div>
          {loading && profiles.length > 0 && <span role="status" className="text-xs text-muted">Updating results…</span>}
        </div>
      )}
      {profiles.length > 0 && (
        <ul aria-label="Search results" className={grid ? styles.cardGrid : `${styles.panel} ${styles.resultsList}`}>
          {profiles.map((profile) => (
            <li key={profile.userId}>
              <Link to={talentRoutes.publicProfile(profile.userId)} state={{ fromTalent: true }}
                className={grid ? styles.gridLink : styles.listLink}>
                <div className={`flex min-w-0 items-center gap-3 ${grid ? "sm:gap-4" : ""}`}>
                  <TalentAvatar name={`${profile.firstName} ${profile.lastName}`} avatarUrl={profile.avatarUrl} size={grid ? "large" : "medium"} />
                  <div className="min-w-0 space-y-1.5 wrap-anywhere">
                    <h3 className={`${styles.profileName} text-[15px]/[22px]`}>{profile.firstName} {profile.lastName}</h3>
                    {profile.professionalTitle && <p className={styles.detail}><BriefcaseBusiness size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">{profile.professionalTitle}</span></p>}
                    {profile.location && <p className={styles.detail}><MapPin size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">{profile.location}</span></p>}
                  </div>
                  {!grid && <ChevronRight size={17} className="ml-auto shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary dark:group-hover:text-blue-300" aria-hidden="true" />}
                </div>
                {profile.skills.length > 0 && (
                  <div className={`flex flex-wrap gap-1.5 ${grid ? "mt-auto" : "ml-[3.25rem]"}`} aria-label="Skills">
                    {profile.skills.slice(0, grid ? 4 : 3).map((skill) => <span key={skill} className={styles.skill}>{skill}</span>)}
                    {profile.skills.length > (grid ? 4 : 3) && <span className={styles.moreSkills}>+{profile.skills.length - (grid ? 4 : 3)} more</span>}
                  </div>
                )}
                {grid && <span className="mt-auto inline-flex items-center gap-1 self-start text-sm font-semibold text-primary dark:text-blue-300">View profile <ArrowUpRight size={14} aria-hidden="true" /></span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {loading && profiles.length === 0 && (
        <ul aria-label="Loading talent" className={grid ? styles.cardGrid : `${styles.panel} ${styles.resultsList}`}>
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} aria-hidden="true" className={grid ? `${styles.gridLink} animate-pulse` : "flex min-h-24 items-center gap-3 px-4 py-4 sm:px-5"}>
              <span className="size-12 shrink-0 rounded-full bg-track" />
              <span className="flex-1 space-y-2">
                <span className="block h-4 w-40 max-w-full rounded bg-track" />
                <span className="block h-3 w-56 max-w-full rounded bg-track" />
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <div className={`${styles.statePanel} min-h-48 gap-2`}>
          <Users size={24} className="text-error" aria-hidden="true" />
          <p role="alert" className="text-sm text-error">{error}</p>
          <button type="button" className={styles.clearButton} onClick={() => loadPage(request.cursor)}>Try again</button>
        </div>
      )}
      {!loading && !error && profiles.length === 0 && (
        <section className={`${styles.statePanel} gap-3`}>
          <span className={styles.heroIcon}><Search size={20} aria-hidden="true" /></span>
          <p role="status" className="text-base font-semibold">
            {hasFilters ? "No matching talent found" : "No talent profiles available"}
          </p>
          <p className={`${styles.muted} max-w-md`}>{hasFilters ? "Try a different search or remove one of your filters to explore more of the community." : "Profiles will appear here as people join the TalentFit community."}</p>
          {hasFilters && (
            <button type="button" onClick={onClearFilters} className={styles.clearButton}>
              Clear all filters
            </button>
          )}
        </section>
      )}
      {nextCursor !== null && !error && (
        <button type="button" className={styles.loadMore} disabled={loading} onClick={() => loadPage(nextCursor)}>
          {loading ? "Loading…" : "Load more talent"}
        </button>
      )}
    </section>
  );
}
