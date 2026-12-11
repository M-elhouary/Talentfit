import { UserRound } from "lucide-react";
import { useState } from "react";

export function TalentAvatar({ name, avatarUrl, large = false }: { name: string; avatarUrl?: string | null; large?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageUrl = avatarUrl?.trim();
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "").join("").toUpperCase();

  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-outline bg-primary-tint font-semibold text-on-primary-tint ${large ? "size-16 text-lg" : "size-10 text-xs"}`}>
      {initials || <UserRound size={large ? 28 : 18} />}
      {imageUrl && imageUrl !== failedUrl && (
        <img key={imageUrl} src={imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover"
          onError={() => setFailedUrl(imageUrl)} />
      )}
    </span>
  );
}
