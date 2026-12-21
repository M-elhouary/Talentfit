import { Download, FileText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { secondaryButton } from "../../assets/components/ui";
import { ApiRequestError } from "../../services/apiClient";
import { getPublicTalentProfile, hasTalentResume, talentResumeUrl, type ResumeAvailability } from "../../services/profileApi";
import ResumePreview from "../TalentProfile/ResumePreview";

// Displays resume availability, preview and download actions.
export default function ProfileResume({ talentId, friendshipVersion, initialResumeStatus }: {
  talentId: string;
  friendshipVersion: number;
  initialResumeStatus?: ResumeAvailability;
}) {
  const initialVersion = useRef(friendshipVersion);
  const [status, setStatus] = useState<ResumeAvailability | "loading" | "signed-out">(initialResumeStatus ?? "loading");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);

  useEffect(() => {
    if (initialResumeStatus !== undefined && friendshipVersion === initialVersion.current) return;
    const controller = new AbortController();
    const { signal } = controller;

    // Refreshes resume access using profile metadata or the legacy endpoint.
    async function checkResume(): Promise<ResumeAvailability> {
      if (initialResumeStatus !== undefined) {
        const profile = await getPublicTalentProfile(talentId, signal);
        if (profile.resumeStatus !== undefined) return profile.resumeStatus;
      }
      return await hasTalentResume(talentId, signal) ? "available" : "missing";
    }

    checkResume().then((nextStatus) => {
      if (controller.signal.aborted) return;
      setCheckFailed(false);
      setStatus(nextStatus);
      if (nextStatus !== "available") setPreviewOpen(false);
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiRequestError && (error.status === 403 || error.status === 404 || error.status === 401)) {
        setCheckFailed(false);
        setStatus(error.status === 403 ? "restricted" : error.status === 404 ? "missing" : "signed-out");
        setPreviewOpen(false);
      } else {
        setCheckFailed(true);
      }
    });
    return () => controller.abort();
  }, [talentId, friendshipVersion, initialResumeStatus]);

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
