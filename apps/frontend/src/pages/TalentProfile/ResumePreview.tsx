import { useEffect, useRef, useState } from "react";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { secondaryButton } from "../../assets/components/ui";
import { requestErrorMessage } from "../../services/apiClient";
import { getTalentResume, talentResumeUrl } from "../../services/profileApi";

// Loads an authorized PDF into a dialog and releases its temporary URL.
export default function ResumePreview({ userId, accessWarning, onClose }: {
  userId: string;
  accessWarning?: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    if (navigator.pdfViewerEnabled === false) {
      setError("This browser cannot preview PDFs. You can still download the resume.");
      return;
    }

    const controller = new AbortController();
    let objectUrl = "";
    getTalentResume(userId, controller.signal).then((pdf) => {
      if (controller.signal.aborted) return;
      if (pdf.type !== "application/pdf" || pdf.size === 0) throw new Error("TalentFit could not load a PDF to preview.");
      objectUrl = URL.createObjectURL(pdf);
      setUrl(objectUrl);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setError(requestErrorMessage(error));
    });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [userId]);

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="resume-preview-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl rounded-md border border-line bg-panel p-4 text-ink backdrop:bg-black/50 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="resume-preview-title" className="text-title">Resume preview</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className={secondaryButton}>Close</button>
          <a href={talentResumeUrl(userId)} download="resume.pdf" className={secondaryButton}>Download PDF</a>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {accessWarning && <InlineNotice>{accessWarning}</InlineNotice>}
        {error ? <InlineNotice>{error}</InlineNotice> : url ? (
          <iframe src={url} title="Resume PDF" className="h-[65dvh] w-full rounded-md border border-line bg-canvas"
            onError={() => setError("The resume preview could not be displayed. You can still download the resume.")} />
        ) : <p role="status" className="text-sm text-muted">Loading resume preview…</p>}
      </div>
    </dialog>
  );
}
