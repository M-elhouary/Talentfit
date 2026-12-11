import { UserRound } from "lucide-react";
import { useState } from "react";

const avatarSizes = {
  small: { style: "size-8 text-xs", icon: 16 },
  medium: { style: "size-10 text-xs", icon: 18 },
  large: { style: "size-16 text-lg", icon: 28 },
};

export function TalentAvatar({ name, avatarUrl, size = "medium" }: {
  name: string;
  avatarUrl?: string | null;
  size?: keyof typeof avatarSizes;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageUrl = avatarUrl?.trim();
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "").join("").toUpperCase();

  return (
    <span aria-hidden="true" className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-outline bg-primary-tint font-semibold text-on-primary-tint ${avatarSizes[size].style}`}>
      {initials || <UserRound size={avatarSizes[size].icon} />}
      {imageUrl && imageUrl !== failedUrl && (
        <img key={imageUrl} src={imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover"
          onError={() => setFailedUrl(imageUrl)} />
      )}
    </span>
  );
}
