import { UserRound } from "lucide-react";
import { useState } from "react";

const avatarSizes = {
  small: { style: "size-8 text-xs", icon: 16 },
  medium: { style: "size-10 text-xs", icon: 18 },
  large: { style: "size-16 text-lg", icon: 28 },
};

// Displays a profile image or initials with an optional online indicator.
export function TalentAvatar({ name, avatarUrl, size = "medium", online = false }: {
  name: string;
  avatarUrl?: string | null;
  size?: keyof typeof avatarSizes;
  online?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageUrl = avatarUrl?.trim();
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "").join("").toUpperCase();

  const avatar = (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-outline bg-primary-tint font-semibold text-on-primary-tint ${avatarSizes[size].style}`}>
      {initials || <UserRound size={avatarSizes[size].icon} />}
      {imageUrl && imageUrl !== failedUrl && (
        <img key={imageUrl} src={imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover"
          onError={() => setFailedUrl(imageUrl)} />
      )}
    </span>
  );

  if (!online) return avatar;

  return (
    <span className="relative shrink-0">
      {avatar}
      <span role="img" aria-label="Online" className="absolute right-0 bottom-0 size-2.5 rounded-full border border-panel bg-success" />
    </span>
  );
}
