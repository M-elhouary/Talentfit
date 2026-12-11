import { UserRound } from "lucide-react";
import { useState } from "react";

export function TalentAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageUrl = avatarUrl?.trim();
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "").join("").toUpperCase();

  return (
    <span aria-hidden="true" className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-outline bg-primary-tint text-xs font-semibold text-on-primary-tint">
      {initials || <UserRound size={18} />}
      {imageUrl && imageUrl !== failedUrl && (
        <img key={imageUrl} src={imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover"
          onError={() => setFailedUrl(imageUrl)} />
      )}
    </span>
  );
}
