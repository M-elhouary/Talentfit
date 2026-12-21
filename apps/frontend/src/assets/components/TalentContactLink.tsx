import { useEffect, useState } from "react";
import { Link } from "react-router";
import { talentRoutes } from "../../layouts/talentNavigation";
import { getPublicTalentProfile, type PublicTalentProfileData } from "../../services/profileApi";
import type { TalentFriend } from "../../services/friendsApi";
import { TalentAvatar } from "./TalentAvatar";

// Displays a contact and links to their public profile.
export function TalentContactLink({ userId, profile, showTitle, className, online }: {
  userId: string;
  profile?: TalentFriend["profile"];
  showTitle?: boolean;
  className?: string;
  online?: boolean;
}) {
  const listedName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : "";
  const [publicProfile, setPublicProfile] = useState<PublicTalentProfileData | null>(null);

  useEffect(() => {
    if (listedName) return;
    const controller = new AbortController();
    getPublicTalentProfile(userId, controller.signal).then((result) => {
      if (!controller.signal.aborted) setPublicProfile(result);
    }).catch(() => {
      // The profile link still works when a display name cannot be loaded.
    });
    return () => controller.abort();
  }, [listedName, userId]);

  const title = profile?.professionalTitle || publicProfile?.title;
  const name = listedName || publicProfile?.name || "";
  return (
    <Link to={talentRoutes.publicProfile(userId)} state={{ fromTalent: true }}
      className={`flex min-w-0 items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-primary ${className ?? "group"}`}>
      <TalentAvatar name={name} avatarUrl={profile?.avatarUrl || publicProfile?.avatarUrl} online={online} />
      <div className="min-w-0">
        <span className="font-medium wrap-anywhere group-hover:underline">{name || "Talent profile"}</span>
        {showTitle && title && <p className="text-xs text-muted">{title}</p>}
      </div>
    </Link>
  );
}
