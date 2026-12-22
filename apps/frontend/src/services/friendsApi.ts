import { apiRequest, jsonPost, readJson } from "./apiClient";

type FriendProfile = {
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  professionalTitle?: string | null;
};

export type TalentFriend = {
  id: string;
  userId: string;
  profile?: FriendProfile | null;
};

export type TalentFriendRequest = {
  id: string;
  requesterId: string;
  recipientId: string;
  createdAt: string;
  profile?: FriendProfile | null;
};

// Loads the current user's friends from the API.
export async function getTalentFriends(signal: AbortSignal) {
  const response = await apiRequest("/talent/friends", { signal, cache: "no-store" });
  const { friends } = await readJson<{ friends: TalentFriend[] }>(response);
  return friends;
}

// Loads incoming or outgoing friend requests.
export async function getTalentFriendRequests(direction: "incoming" | "outgoing", signal: AbortSignal) {
  const response = await apiRequest(`/talent/friends/requests/${direction}`, { signal, cache: "no-store" });
  const { requests } = await readJson<{ requests: TalentFriendRequest[] }>(response);
  return requests;
}

// Sends a friend request to another user.
export async function sendTalentFriendRequest(recipientId: string) {
  const response = await apiRequest("/talent/friends/requests", jsonPost({ recipientId }));
  return readJson<{ id: string }>(response);
}

// Accepts a pending friend request.
export async function acceptTalentFriendRequest(id: string) {
  await apiRequest(`/talent/friends/requests/${encodeURIComponent(id)}/accept`, { method: "PATCH" });
}

// Declines an incoming request or cancels an outgoing request.
export async function dismissTalentFriendRequest(id: string) {
  await apiRequest(`/talent/friends/requests/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// Removes an existing friendship.
export async function removeTalentFriend(userId: string) {
  await apiRequest(`/talent/friends/${encodeURIComponent(userId)}`, { method: "DELETE" });
}
