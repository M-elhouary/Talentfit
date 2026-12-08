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
    <main className="stitch-page" tabIndex={-1}>
      <div className="flex items-center justify-between gap-4">
        <button type="button" onClick={onBack} className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> Back</button>
        <span className="rounded-full border border-line bg-inset px-2 py-1 text-stitch-label text-muted dark:bg-track">Public profile view</span>
      </div>

      <section className="stitch-card flex flex-col gap-6">
        <div className="flex flex-col items-start gap-4 md:flex-row md:justify-between md:gap-6">
          <div className="flex min-w-0 items-center gap-4">
            {profile?.photo ? <img src={profile.photo} alt="" className="size-20 shrink-0 rounded-full border border-outline object-cover" /> : (
              <span className="flex size-20 shrink-0 items-center justify-center rounded-full border border-outline bg-inset text-muted"><UserRound size={32} /></span>
            )}
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-stitch-heading">{profile?.name ?? "Talent profile"}</h1>
                {profile?.availability && <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-1 text-stitch-label text-on-success-tint"><CircleCheck size={14} /> {profile.availability}</span>}
              </div>
              <p className={profile ? "text-stitch-title-sm text-muted" : "text-stitch-small text-muted"}>{profile?.title ?? "Public profile details are unavailable."}</p>
              {profile && <div className="flex flex-wrap items-center gap-4 pt-1 text-stitch-small text-muted">
                {profile.location && <span className="inline-flex items-center gap-1"><MapPin size={16} /> {profile.location}</span>}
                {profile.experience && <span className="inline-flex items-center gap-1"><Briefcase size={16} /> {profile.experience}</span>}
              </div>}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button type="button" className="stitch-button stitch-secondary" onClick={copyProfileLink}><LinkIcon size={16} /> Copy link</button>
            {profile ? <Link to={`${talentRoutes.messages}?participant=${encodeURIComponent(talentId)}`} className="stitch-button stitch-primary"><MessageSquare size={16} /> Message {profile.name.split(" ")[0]}</Link>
              : <button type="button" className="stitch-button stitch-primary" disabled title="Conversations are unavailable"><MessageSquare size={16} /> Message</button>}
          </div>
        </div>
        <div className="flex flex-col gap-1 border-t border-line pt-6">
          <h2 className="text-stitch-title-sm">About</h2>
          <p className="max-w-prose text-pretty text-sm text-muted">{profile?.about || "No public information available."}</p>
        </div>
      </section>

      <section className="stitch-card flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-stitch-title">Technical skills</h2>
          <div className="flex flex-wrap gap-2">
            {profile?.skills.length ? profile.skills.map((skill) => <span key={skill} className="rounded-md border border-line bg-inset px-2 py-1 font-mono text-xs dark:bg-track">{skill}</span>) : <span className="text-stitch-small text-muted">Unavailable</span>}
          </div>
        </div>
        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1"><h3 className="text-stitch-label text-muted">Experience</h3><p className="text-sm">{profile?.experience || "Unavailable"}</p></div>
          <div className="flex flex-col gap-1"><h3 className="text-stitch-label text-muted">Education</h3><p className="text-sm">{profile?.education || "Unavailable"}</p></div>
        </div>
        <div className="flex flex-col gap-2 border-t border-line pt-6">
          <h3 className="text-stitch-title-sm">Links</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {links.map(({ label, Icon, url }) => {
              const content = <><Icon size={16} className="shrink-0 text-muted" /><div className="min-w-0 grow"><p className="text-stitch-label">{label}</p><p className="truncate font-mono text-xs text-muted">{url ? url.replace(/^https:\/\//, "") : "Unavailable"}</p></div><ExternalLink size={16} className="shrink-0 text-muted" /></>;
              const style = "flex items-center gap-2 rounded-md border border-line bg-inset p-4";
              return url ? <a key={label} href={url} target="_blank" rel="noopener noreferrer" className={`${style} hover:border-primary`}>{content}</a> : <div key={label} className={style}>{content}</div>;
            })}
          </div>
        </div>
      </section>

      <section className="stitch-card flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-tint text-on-primary-tint"><FileText size={20} /></span>
          <div className="min-w-0"><h2 className="truncate text-stitch-title-sm">{profile?.resume?.name ?? "Resume"}</h2><p className="text-stitch-small text-muted">{profile?.resume?.details ?? "No authorized PDF available."}</p></div>
        </div>
        <button type="button" className="stitch-button stitch-secondary" disabled><Download size={16} /> Download PDF</button>
      </section>

      {notice && <div role={notice.error ? "alert" : "status"} className="stitch-toast"><CircleCheck size={16} className={notice.error ? "text-error" : "text-success"} /> {notice.message}</div>}
    </main>
  );
}
