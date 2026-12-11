import { useEffect, useState } from "react";
import { Link } from "react-router";
import { talentRoutes } from "../../layouts/talentNavigation";
import { getPublicTalentProfile, type PublicTalentProfileData, type TalentFriend } from "../../services/api";

export function TalentContactLink({ userId, profile, showTitle }: {
  userId: string;
  profile?: TalentFriend["profile"];
  showTitle?: boolean;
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
  return (
    <div className="min-w-0">
      <Link to={talentRoutes.publicProfile(userId)} state={{ fromTalent: true }}
        className="rounded-sm font-medium wrap-anywhere hover:underline focus-visible:outline-2 focus-visible:outline-primary">
        {listedName || publicProfile?.name || "Talent profile"}
      </Link>
      {showTitle && title && <p className="text-xs text-muted">{title}</p>}
    </div>
  );
}
