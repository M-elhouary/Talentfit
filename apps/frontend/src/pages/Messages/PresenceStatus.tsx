export default function PresenceStatus({ online }: { online?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <span aria-hidden="true" className={`size-2 rounded-full ${online ? "bg-success" : "bg-muted"}`} />
      {online === undefined ? "Status unavailable" : online ? "Online" : "Offline"}
    </span>
  );
}
