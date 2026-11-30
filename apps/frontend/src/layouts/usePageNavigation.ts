import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

export function usePageNavigation(matchesPage: (pathname: string) => boolean) {
  const [location, setLocation] = useState(() => window.location.href);
  const container = useRef<HTMLDivElement>(null);
  const address = new URL(location);
  const page = address.pathname + address.search;
  const previousPage = useRef(page);

  useEffect(() => {
    function handleHistory() {
      setLocation(window.location.href);
    }
    window.addEventListener("popstate", handleHistory);
    return () => window.removeEventListener("popstate", handleHistory);
  }, []);

  useLayoutEffect(() => {
    if (previousPage.current === page) return;
    previousPage.current = page;
    window.scrollTo({ top: 0, behavior: "instant" });
    container.current?.querySelector("main")?.focus({ preventScroll: true });
  }, [page]);

  function navigate(url: string, replace = false) {
    window.history[replace ? "replaceState" : "pushState"](null, "", url);
    setLocation(window.location.href);
  }

  function handleLink(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return false;
    const destination = new URL(link.href);
    if (destination.origin !== address.origin || destination.hash || !matchesPage(destination.pathname)) return false;
    event.preventDefault();
    if (destination.href !== window.location.href) navigate(destination.href);
    return true;
  }

  return { address, container, handleLink, navigate };
}
