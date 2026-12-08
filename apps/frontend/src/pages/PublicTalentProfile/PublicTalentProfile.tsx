import { Link } from "react-router";
import { ArrowLeft, Briefcase, CircleCheck, Download, ExternalLink, FileText, Github, Link as LinkIcon, Linkedin, MapPin, MessageSquare, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { talentRoutes } from "../../layouts/talentNavigation";

type Profile = {
  name: string;
  photo?: string;
  title: string;
  availability: string;
  location: string;
  about: string;
  skills: string[];
  experience: string;
  education: string;
  github?: string;
  linkedin?: string;
  resume?: { name: string; details: string };
};

function socialLink(url: string | undefined, domain: string) {
  if (!url) return undefined;
  try {
    const link = new URL(url);
    if (link.protocol === "https:" && (link.hostname === domain || link.hostname === `www.${domain}`)) return link.href;
  } catch {
    return undefined;
  }
}

export default function PublicTalentProfile({ talentId, onBack, profile }: { talentId: string; onBack: () => void; profile?: Profile }) {
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
  const links = [
    { label: "GitHub", Icon: Github, url: socialLink(profile?.github, "github.com") },
    { label: "LinkedIn", Icon: Linkedin, url: socialLink(profile?.linkedin, "linkedin.com") },
  ];

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  async function copyProfileLink() {
    try {
      const url = new URL(talentRoutes.publicProfile(talentId), window.location.origin);
      await navigator.clipboard.writeText(url.href);
      setNotice({ message: "Profile link copied", error: false });
    } catch {
      setNotice({ message: "Could not copy the profile link.", error: true });
    }
  }

  return (
    <main className="flex min-w-0 flex-col gap-6 px-6 py-8" tabIndex={-1}>
      <button type="button" onClick={onBack} className="inline-flex w-fit cursor-pointer items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>

      <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-6">
        <div className="flex flex-col items-start gap-4 md:flex-row md:justify-between md:gap-6">
          <div className="flex min-w-0 items-center gap-4">
            {profile?.photo ? <img src={profile.photo} alt="" className="size-20 shrink-0 rounded-full border border-outline object-cover" /> : (
              <span className="flex size-20 shrink-0 items-center justify-center rounded-full border border-outline bg-inset text-muted"><UserRound size={32} /></span>
            )}
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-headline">{profile?.name ?? "Talent profile"}</h1>
                {profile?.availability && <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-1 text-xs font-medium tracking-[0.1px] text-on-success-tint"><CircleCheck size={14} /> {profile.availability}</span>}
              </div>
              <p className={profile ? "text-[15px]/[22px] font-semibold tracking-[-0.1px] text-muted" : "text-[13px]/[18px] text-muted"}>{profile?.title ?? "Public profile details are unavailable."}</p>
              {profile && <div className="flex flex-wrap items-center gap-4 pt-1 text-[13px]/[18px] text-muted">
                {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={16} /> {profile.location}</span>}
                {profile.experience && <span className="inline-flex items-center gap-1"><Briefcase size={16} /> {profile.experience}</span>}
              </div>}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" onClick={copyProfileLink}><LinkIcon size={16} /> Copy link</button>
            {profile ? <Link to={`${talentRoutes.messages}?participant=${encodeURIComponent(talentId)}`} className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90"><MessageSquare size={16} /> Message {profile.name.split(" ")[0]}</Link>
              : <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90" disabled title="Conversations are unavailable"><MessageSquare size={16} /> Message</button>}
          </div>
        </div>
        <div className="flex flex-col gap-1 border-t border-line pt-6">
          <h2 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">About</h2>
          <p className="max-w-prose text-pretty text-sm text-muted">{profile?.about || "No public information available."}</p>
        </div>
      </section>

      <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-title">Technical skills</h2>
          <div className="flex flex-wrap gap-2">
            {profile?.skills.length ? profile.skills.map((skill) => <span key={skill} className="rounded-md border border-line bg-inset px-2 py-1 font-mono text-xs dark:bg-track">{skill}</span>) : <span className="text-[13px]/[18px] text-muted">Unavailable</span>}
          </div>
        </div>
        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1"><h3 className="text-xs font-medium tracking-[0.1px] text-muted">Experience</h3><p className="text-sm">{profile?.experience || "Unavailable"}</p></div>
          <div className="flex flex-col gap-1"><h3 className="text-xs font-medium tracking-[0.1px] text-muted">Education</h3><p className="text-sm">{profile?.education || "Unavailable"}</p></div>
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

      <section className="rounded-md border border-line bg-panel p-6 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-tint text-on-primary-tint"><FileText size={20} /></span>
          <div className="min-w-0"><h2 className="truncate text-[15px]/[22px] font-semibold tracking-[-0.1px]">{profile?.resume?.name ?? "Resume"}</h2><p className="text-[13px]/[18px] text-muted">{profile?.resume?.details ?? "No authorized PDF available."}</p></div>
        </div>
        <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" disabled><Download size={16} /> Download PDF</button>
      </section>

      {notice && <div role={notice.error ? "alert" : "status"} className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-[13px]/[18px] text-canvas shadow-md dark:bg-track dark:text-ink"><CircleCheck size={16} className={notice.error ? "text-error" : "text-success"} /> {notice.message}</div>}
    </main>
  );
}
