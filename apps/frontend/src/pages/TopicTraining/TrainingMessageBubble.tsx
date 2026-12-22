import { UserRound } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import lightLogo from "../../assets/talentfit-favicon-light.png";
import darkLogo from "../../assets/talentfit-favicon-dark.png";
import type { TrainingMessage } from "../../services/interviewApi";
import { trainingStyles as styles } from "./trainingStyles";

const bubble = styles.bubble;
const avatarStyle = "grid size-8 shrink-0 place-items-center rounded-full";
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

// Displays a user or Atlas message with formatted content and sources.
export default function TrainingMessageBubble({ message, avatar }: { message: TrainingMessage; avatar?: string | null }) {
  const fromTalent = message.author === "talent";
  return (
    <div className={`flex items-start gap-2 ${fromTalent ? "justify-end" : ""}`}>
      {!fromTalent &&(<span className={avatarStyle}>
                          <img
                            src={lightLogo}
                            alt="Atlas"
                            className="size-7 object-contain dark:hidden"
                          />
                          <img
                            src={darkLogo}
                            alt="Atlas"
                            className="hidden size-7 object-contain dark:block"
                          />
                      </span>)}
      <div className={`${bubble} ${fromTalent ? styles.talentBubble : styles.mentorBubble}`}>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="font-medium">{fromTalent ? "You" : "Atlas"}</span>
          <time dateTime={message.time} className="tabular-nums">{timeFormat.format(new Date(message.time))}</time>
        </div>
        {message.grounded === false && <span className="text-xs font-medium text-muted">Unsupported by the knowledge base</span>}
        {fromTalent ? message.text.split("```").map((part, index) => {
          const isCode = index % 2 === 1;
          if (isCode) {
            return (
              <pre key={index} className="overflow-x-auto rounded-md border border-line bg-canvas p-2 font-mono text-xs text-ink">
                <code>{part.replace(/^\w*\r?\n/, "").trimEnd()}</code>
              </pre>
            );
          }
          const paragraph = part.trim();
          if (!paragraph) return null;
          return <p key={index} className="text-sm whitespace-pre-wrap wrap-break-word">{paragraph}</p>;
        }) : (
          <div className={styles.markdown}>
            <Markdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]} components={{
              // Wraps a Markdown table in a keyboard-accessible scrollable area.
              table: ({ children }) => (
                <div className={styles.tableWrap} role="region" aria-label="Scrollable table" tabIndex={0}>
                  <table className={styles.markdownTable}>{children}</table>
                </div>
              ),
            }}>
              {message.text}
            </Markdown>
          </div>
        )}
        {Boolean(message.sources?.length) && (
          <div className="space-y-1 border-t border-line pt-2 text-xs text-muted">
            <p className="font-semibold">Sources</p>
            <ul className="list-inside list-disc">
              {message.sources?.map(({ title, section }) => <li key={JSON.stringify([title, section])}>{title}{section && ` · ${section}`}</li>)}
            </ul>
          </div>
        )}
      </div>
      {fromTalent && (avatar
        ? <img src={avatar} alt="" className={`${avatarStyle} border border-outline object-cover`} />
        : <span className={`${avatarStyle} border border-outline text-muted`}><UserRound size={16} aria-hidden="true" /></span>)}
    </div>
  );
}
