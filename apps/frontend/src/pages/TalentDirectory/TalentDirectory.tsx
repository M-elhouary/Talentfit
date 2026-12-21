import { LayoutGrid, List, Search, SlidersHorizontal, Users, X } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import type { TalentDirectorySort } from "../../services/talentApi";
import { availabilityOptions, parseAvailability } from "../TalentProfile/availability";
import DirectoryResults from "./DirectoryResults";
import { directoryStyles as styles } from "./directoryStyles";

const sortOptions: { value: TalentDirectorySort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name_asc", label: "Name A–Z" },
  { value: "name_desc", label: "Name Z–A" },
];

// Displays directory search, filters, sorting and view controls.
export default function TalentDirectory() {
  const [params, setParams] = useSearchParams();
  const [sortingUnavailable, setSortingUnavailable] = useState(false);
  const search = (params.get("q") ?? "").slice(0, 120);
  const availability = parseAvailability(params.get("availability"));
  const sortParam = params.get("sort");
  const sort = sortingUnavailable ? null : sortOptions.find(({ value }) => value === sortParam)?.value ?? "newest";
  const grid = params.get("view") === "grid";
  const query = search.trim();

  // Updates one search or filter parameter in the URL.
  function updateParam(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  // Clears the search term and availability filter.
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
