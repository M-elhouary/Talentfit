import { forwardRef, useSyncExternalStore, type AnchorHTMLAttributes } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

export function useAdminPath() {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}

export function useRouterState<T>({ select }: { select: (state: { location: { pathname: string } }) => T }) {
  return select({ location: { pathname: useAdminPath().replace(/\/+$/, '') } });
}

export const Link = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(
  function Link({ to, onClick, target, ...props }, ref) {
    return <a {...props} ref={ref} href={to} target={target} onClick={event => {
      onClick?.(event);
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (target && target !== '_self')) return;
      if (to !== '/admin' && !to.startsWith('/admin/')) return;
      event.preventDefault();
      window.history.pushState(null, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo(0, 0);
    }} />;
  },
);
