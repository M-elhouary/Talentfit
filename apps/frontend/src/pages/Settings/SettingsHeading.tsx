import type { LucideIcon } from "lucide-react";
import { settingsStyles as styles } from "./settingsStyles";

// Displays a heading and icon for a settings section.
export default function SettingsHeading({ id, title, Icon, description }: { id: string; title: string; Icon: LucideIcon; description?: string }) {
  return (
    <div className={styles.heading}>
      <span className={styles.headingIcon}><Icon size={18} aria-hidden="true" /></span>
      <div className="min-w-0">
        <h2 id={id} className={styles.title}>{title}</h2>
        {description && <p className={styles.muted}>{description}</p>}
      </div>
    </div>
  );
}
