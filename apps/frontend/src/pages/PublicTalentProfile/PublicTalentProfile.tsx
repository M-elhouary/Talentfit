import { ArrowLeft, Briefcase, CircleCheck, Download, ExternalLink, FileText, Github, Linkedin, MapPin, MessageSquare, UserRoundPlus, UserRoundX } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { primaryButton, secondaryButton } from "../../assets/components/ui";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { talentRoutes } from "../../layouts/talentNavigation";
import {
  ApiRequestError,
  acceptTalentFriendRequest,
  authErrorMessage,
  dismissTalentFriendRequest,
  getPublicTalentProfile,
  getTalentFriendRequests,
  getTalentFriends,
  hasTalentResume,
  removeTalentFriend,
  sendTalentFriendRequest,
  talentResumeUrl,
  type PublicTalentProfileData,
} from "../../services/api";
import { availabilityOptions, parseAvailability } from "../TalentProfile/availability";
import ResumePreview from "../TalentProfile/ResumePreview";

type ProfileState =
  | { status: "loading" | "not-found" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: PublicTalentProfileData };

type FriendState =
  | { status: "loading" | "available" | "friends" }
  | { status: "error"; message: string }
  | { status: "incoming" | "outgoing"; requestId: string };

function FriendAction({ talentId, friendshipVersion, onFriendshipChange }: {
  talentId: string;
  friendshipVersion: number;
  onFriendshipChange: () => void;
}) {
  const [connection, setConnection] = useState<FriendState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (submitting) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      getTalentFriends(signal),
      getTalentFriendRequests("incoming", signal),
      getTalentFriendRequests("outgoing", signal),
    ]).then(([friends, incoming, outgoing]) => {
      if (signal.aborted) return;
      const userId = talentId.toLowerCase();
      const outgoingRequest = outgoing.find(({ recipientId }) => recipientId === userId);
      const incomingRequest = incoming.find(({ requesterId }) => requesterId === userId);
      if (friends.some((friend) => friend.userId === userId)) setConnection({ status: "friends" });
      else if (outgoingRequest) setConnection({ status: "outgoing", requestId: outgoingRequest.id });
      else if (incomingRequest) setConnection({ status: "incoming", requestId: incomingRequest.id });
      else setConnection({ status: "available" });
    }).catch((error: unknown) => {
      if (!signal.aborted) setConnection({ status: "error", message: authErrorMessage(error) });
    });
    return () => controller.abort();
  }, [talentId, attempt, friendshipVersion, submitting]);

  function reload() {
    setConnection({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  async function updateRequest(response?: "accept" | "decline") {
    if (submitting) return;
    setActionError("");
    setSubmitting(true);
    try {
      if (connection.status === "incoming" && response) {
        if (response === "accept") {
          await acceptTalentFriendRequest(connection.requestId);
          setConnection({ status: "friends" });
        } else {
          await dismissTalentFriendRequest(connection.requestId);
          setConnection({ status: "available" });
        }
      } else if (connection.status === "outgoing") {
        await dismissTalentFriendRequest(connection.requestId);
        setConnection({ status: "available" });
      } else if (connection.status === "friends") {
        await removeTalentFriend(talentId);
        setConnection({ status: "available" });
      } else if (connection.status === "available") {
        const { id } = await sendTalentFriendRequest(talentId);
        setConnection({ status: "outgoing", requestId: id });
      }
    } catch (error) {
      setActionError(authErrorMessage(error));
      reload();
    } finally {
      setSubmitting(false);
      onFriendshipChange();
    }
  }

  const canUpdate = connection.status === "available" || connection.status === "outgoing" || connection.status === "friends";
  const label = {
    loading: "Checking friendship…",
    available: "Add Friend",
    outgoing: "Cancel Request",
    incoming: "Accept",
    friends: "Remove Friend",
    error: "Retry",
  }[connection.status];
  const Icon = connection.status === "outgoing" || connection.status === "friends" ? UserRoundX : UserRoundPlus;
  const error = connection.status === "error" ? connection.message : actionError;

  return (
    <div className="space-y-1" aria-busy={submitting || connection.status === "loading"}>
      {connection.status === "incoming" ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Friend request">
          <button type="button" className={primaryButton} disabled={submitting} onClick={() => void updateRequest("accept")}>{label}</button>
          <button type="button" className={secondaryButton} disabled={submitting} onClick={() => void updateRequest("decline")}>Decline</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${secondaryButton} whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary`}
            disabled={submitting || (!canUpdate && connection.status !== "error")}
            onClick={connection.status === "error" ? reload : () => void updateRequest()}>
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
          {connection.status === "friends" && !submitting && (
            <Link to={`${talentRoutes.messages}?${new URLSearchParams({ participant: talentId })}`} className={primaryButton}>
              <MessageSquare size={16} aria-hidden="true" /> Message
            </Link>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </div>
  );
}

function ProfileResume({ talentId, friendshipVersion }: { talentId: string; friendshipVersion: number }) {
  const [status, setStatus] = useState<"loading" | "available" | "missing" | "restricted" | "signed-out">("loading");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    hasTalentResume(talentId, controller.signal).then((available) => {
      if (controller.signal.aborted) return;
      setCheckFailed(false);
      setStatus(available ? "available" : "missing");
      if (!available) setPreviewOpen(false);
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiRequestError && (error.status === 403 || error.status === 401)) {
        setCheckFailed(false);
        setStatus(error.status === 403 ? "restricted" : "signed-out");
        setPreviewOpen(false);
      } else {
        setCheckFailed(true);
      }
    });
    return () => controller.abort();
  }, [talentId, friendshipVersion]);

  const message = {
    loading: "Checking resume…",
    available: "",
    missing: "No resume uploaded.",
    restricted: "Available to accepted friends.",
    "signed-out": "Sign in to view this resume.",
  }[status];
  const accessWarning = checkFailed ? "Could not check resume availability. We’ll check again shortly." : "";

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-panel p-6">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-tint text-on-primary-tint">
          <FileText size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px]/[22px] font-semibold">Resume</h2>
          {accessWarning && !previewOpen
            ? <p role="alert" className="text-sm text-error">{accessWarning}</p>
            : <p role="status" className="text-sm text-muted">{message}</p>}
        </div>
      </div>
      {status === "available" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButton} onClick={() => setPreviewOpen(true)}>Preview PDF</button>
          <a href={talentResumeUrl(talentId)} download="resume.pdf" className={secondaryButton}>
            <Download size={16} aria-hidden="true" /> Download PDF
          </a>
          {previewOpen && <ResumePreview userId={talentId} accessWarning={accessWarning} onClose={() => setPreviewOpen(false)} />}
        </div>
      )}
    </section>
  );
}

function socialLink(url: string | null | undefined, domain: string) {
  if (!url) return undefined;
  try {
    const link = new URL(url);
    if (link.protocol === "https:" && (link.hostname === domain || link.hostname === `www.${domain}`)) return link.href;
  } catch {
    return undefined;
  }
}

export default function PublicTalentProfile({ talentId, canAddFriend, friendshipVersion, onFriendshipChange, onBack }: {
  talentId: string;
  canAddFriend: boolean;
  friendshipVersion: number;
  onFriendshipChange: () => void;
  onBack: () => void;
}) {
  const [state, setState] = useState<ProfileState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const profile = state.status === "ready" ? state.profile : null;
  const availability = parseAvailability(profile?.availability ?? null);
  const availabilityLabel = availability ? availabilityOptions[availability] : profile?.availability;
  const links = [
    { label: "GitHub", Icon: Github, url: socialLink(profile?.github, "github.com") },
    { label: "LinkedIn", Icon: Linkedin, url: socialLink(profile?.linkedin, "linkedin.com") },
  ];

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getPublicTalentProfile(talentId, signal).then((profile) => {
      if (!signal.aborted) setState({ status: "ready", profile });
    }).catch((error: unknown) => {
      if (signal.aborted) return;
      if (error instanceof ApiRequestError && error.status === 404) setState({ status: "not-found" });
      else setState({ status: "error", message: authErrorMessage(error) });
    });
    return () => controller.abort();
  }, [talentId, attempt]);

  return (
    <main className="flex min-w-0 flex-col gap-6 px-6 py-8" tabIndex={-1}>
      <button type="button" onClick={onBack} className="inline-flex w-fit cursor-pointer items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>

      {state.status === "loading" && <p role="status" className="text-sm text-muted">Loading profile…</p>}
      {state.status === "not-found" && <p role="status" className="text-sm text-muted">Talent profile not found.</p>}
      {state.status === "error" && (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-error">{state.message}</p>
          <button type="button" className={secondaryButton} onClick={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}>Try again</button>
        </div>
      )}

      {profile && (
        <>
          <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-6">
            <div className="flex flex-col items-start gap-4 md:flex-row md:justify-between md:gap-6">
              <div className="flex min-w-0 items-center gap-4">
                <TalentAvatar name={profile.name} avatarUrl={profile.avatarUrl} size="large" />
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-headline">{profile.name || "Talent profile"}</h1>
                    {availabilityLabel && <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-1 text-xs font-medium tracking-[0.1px] text-on-success-tint"><CircleCheck size={14} /> {availabilityLabel}</span>}
                  </div>
                  {profile.title && <p className="text-[15px]/[22px] font-semibold tracking-[-0.1px] text-muted">{profile.title}</p>}
                  {(profile.location || profile.experience) && <div className="flex flex-wrap items-center gap-4 pt-1 text-[13px]/[18px] text-muted">
                    {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={16} /> {profile.location}</span>}
                    {profile.experience && <span className="inline-flex items-center gap-1"><Briefcase size={16} /> {profile.experience}</span>}
                  </div>}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {canAddFriend && <FriendAction talentId={talentId} friendshipVersion={friendshipVersion} onFriendshipChange={onFriendshipChange} />}
              </div>
            </div>
            <div className="flex flex-col gap-1 border-t border-line pt-6">
              <h2 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">About</h2>
              <p className="max-w-prose text-pretty text-sm text-muted">{profile.about || "No public information available."}</p>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h2 className="text-title">Technical skills</h2>
              <div className="flex flex-wrap gap-2">
                {profile.skills.length ? profile.skills.map((skill) => <span key={skill} className="rounded-md border border-line bg-inset px-2 py-1 font-mono text-xs dark:bg-track">{skill}</span>) : <span className="text-[13px]/[18px] text-muted">Unavailable</span>}
              </div>
            </div>
            <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
              <div className="flex flex-col gap-1"><h3 className="text-xs font-medium tracking-[0.1px] text-muted">Experience</h3><p className="text-sm">{profile.experience || "Unavailable"}</p></div>
              <div className="flex flex-col gap-1"><h3 className="text-xs font-medium tracking-[0.1px] text-muted">Education</h3><p className="text-sm">{profile.education || "Unavailable"}</p></div>
            </div>
            <div className="flex flex-col gap-2 border-t border-line pt-6">
              <h3 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">Links</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {links.map(({ label, Icon, url }) => {
                  const content = <><Icon size={16} className="shrink-0 text-muted" /><div className="min-w-0 grow"><p className="text-xs font-medium tracking-[0.1px]">{label}</p><p className="truncate font-mono text-xs text-muted">{url ? url.replace(/^https:\/\//, "") : "Unavailable"}</p></div><ExternalLink size={16} className="shrink-0 text-muted" /></>;
                  const style = "flex items-center gap-2 rounded-md border border-line bg-inset p-4";
                  return url ? <a key={label} href={url} target="_blank" rel="noopener noreferrer" className={`${style} hover:border-primary`}>{content}</a> : <div key={label} className={style}>{content}</div>;
                })}
              </div>
            </div>
          </section>

          <ProfileResume key={talentId} talentId={talentId} friendshipVersion={friendshipVersion} />
        </>
      )}
    </main>
  );
}
