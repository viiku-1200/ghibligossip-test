/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Backend Sync Service
 * ══════════════════════════════════════════════════
 * Hydrates and persists Social Feed posts/stories,
 * Direct Messages, Room Invites, Notifications, and
 * Vault updates across local dev & Render backends.
 */

import { getApiBaseCandidates } from '../config/api';
import { getAuthToken, getCurrentUser } from './authService';
import { FeedPost, FeedStory, ReactionKey } from '../types/feed';
import {
  DirectMessageItem,
  DmThread,
  NotificationItem,
  NotificationKind,
  SanctuaryInvitePayload,
} from '../types/social';

let preferredBaseUrl: string | null = null;

function buildPatronHeaders(): Record<string, string> {
  const user = getCurrentUser();
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'x-patron-id': user._id,
  };
  if (token && !token.startsWith('guest_')) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchJsonWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.success ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function requestBackendJson<T = any>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  bodyObj?: Record<string, any>,
): Promise<T | null> {
  const candidates = getApiBaseCandidates();
  const ordered = preferredBaseUrl
    ? [preferredBaseUrl, ...candidates.filter(c => c !== preferredBaseUrl)]
    : candidates;

  const headers = buildPatronHeaders();
  const requestInit: RequestInit = {
    method,
    headers,
    ...(bodyObj ? { body: JSON.stringify(bodyObj) } : {}),
  };

  for (const base of ordered) {
    const isLocal = base.includes('localhost') || base.includes('10.0.2.2');
    const data = await fetchJsonWithTimeout(
      `${base}${path}`,
      requestInit,
      isLocal ? 2500 : 6500,
    );
    if (data) {
      preferredBaseUrl = base;
      return data as T;
    }
  }

  return null;
}

function getPatronMetaBody() {
  const user = getCurrentUser();
  return {
    authorId: user._id,
    authorName: user.name,
    authorHandle:
      '@' + (user.username || user.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'patron'),
    authorEmoji: '✨',
    authorVipTier: user.vipTier || 'NONE',
  };
}

// ── Social Feed & Stories Persistence ──

export async function fetchFeedAndStories(): Promise<{
  posts: FeedPost[];
  stories: FeedStory[];
} | null> {
  const user = getCurrentUser();
  const data = await requestBackendJson<{ posts: FeedPost[]; stories: FeedStory[] }>(
    `/api/feed?userId=${encodeURIComponent(user._id)}`,
    'GET',
  );
  if (!data) return null;
  return {
    posts: Array.isArray(data.posts) ? data.posts : [],
    stories: Array.isArray(data.stories) ? data.stories : [],
  };
}

export async function persistFeedPost(post: FeedPost): Promise<FeedPost | null> {
  const imageUrl =
    post.image && typeof post.image === 'object' && typeof post.image.uri === 'string'
      ? post.image.uri
      : '';
  const data = await requestBackendJson<{ post: FeedPost }>('/api/feed/posts', 'POST', {
    ...post,
    imageUrl,
  });
  return data?.post || null;
}

export async function persistFeedStory(story: FeedStory): Promise<FeedStory | null> {
  const mediaUrl =
    story.mediaImage &&
    typeof story.mediaImage === 'object' &&
    typeof story.mediaImage.uri === 'string'
      ? story.mediaImage.uri
      : '';
  const data = await requestBackendJson<{ story: FeedStory }>('/api/feed/stories', 'POST', {
    ...story,
    mediaUrl,
  });
  return data?.story || null;
}

export async function syncPostLike(postId: string): Promise<void> {
  await requestBackendJson(
    `/api/feed/posts/${encodeURIComponent(postId)}/like`,
    'POST',
    getPatronMetaBody(),
  );
}

export async function syncPostReaction(postId: string, key: ReactionKey): Promise<void> {
  await requestBackendJson(
    `/api/feed/posts/${encodeURIComponent(postId)}/react`,
    'POST',
    { ...getPatronMetaBody(), key },
  );
}

export async function syncPostVote(postId: string, optionId: string): Promise<void> {
  await requestBackendJson(
    `/api/feed/posts/${encodeURIComponent(postId)}/vote`,
    'POST',
    { ...getPatronMetaBody(), optionId },
  );
}

export async function syncPostComment(
  postId: string,
  text: string,
  authorName: string,
  authorBadge: string,
): Promise<void> {
  await requestBackendJson(
    `/api/feed/posts/${encodeURIComponent(postId)}/comments`,
    'POST',
    { ...getPatronMetaBody(), text, authorName, authorBadge },
  );
}

export async function syncPostGift(
  postId: string,
  coins: number,
  giftName: string,
): Promise<void> {
  await requestBackendJson(
    `/api/feed/posts/${encodeURIComponent(postId)}/gift`,
    'POST',
    { ...getPatronMetaBody(), coins, giftName },
  );
}

export async function syncStorySeen(storyId: string): Promise<void> {
  await requestBackendJson(
    `/api/feed/stories/${encodeURIComponent(storyId)}/seen`,
    'POST',
    getPatronMetaBody(),
  );
}

// ── Direct Messages & Invites ──

export async function fetchConversations(): Promise<DmThread[] | null> {
  const user = getCurrentUser();
  const data = await requestBackendJson<{ conversations: DmThread[] }>(
    `/api/social/conversations?userId=${encodeURIComponent(user._id)}`,
    'GET',
  );
  return data?.conversations || null;
}

export async function fetchThreadMessages(
  peerId: string,
): Promise<DirectMessageItem[] | null> {
  const user = getCurrentUser();
  const data = await requestBackendJson<{ messages: DirectMessageItem[] }>(
    `/api/social/messages/${encodeURIComponent(peerId)}?userId=${encodeURIComponent(user._id)}`,
    'GET',
  );
  return data?.messages || null;
}

export async function sendDirectMessageApi(params: {
  id: string;
  senderId: string;
  senderName: string;
  senderHandle: string;
  senderEmoji: string;
  senderVipTier: string;
  recipientId: string;
  recipientName: string;
  recipientHandle: string;
  recipientEmoji: string;
  recipientVipTier: string;
  kind: 'text' | 'room_invite' | 'photo';
  text: string;
  roomInvite?: SanctuaryInvitePayload;
}): Promise<DirectMessageItem | null> {
  const data = await requestBackendJson<{ message: DirectMessageItem }>(
    '/api/social/messages',
    'POST',
    params,
  );
  return data?.message || null;
}

// ── Live Notifications ──

export async function fetchNotifications(): Promise<NotificationItem[] | null> {
  const user = getCurrentUser();
  const data = await requestBackendJson<{ notifications: NotificationItem[] }>(
    `/api/social/notifications?userId=${encodeURIComponent(user._id)}`,
    'GET',
  );
  return data?.notifications || null;
}

export async function pushNotificationApi(params: {
  recipientId: string;
  type: NotificationKind;
  title: string;
  body: string;
  targetId?: string;
  roomTag?: { id: string; name: string };
}): Promise<NotificationItem | null> {
  const meta = getPatronMetaBody();
  const data = await requestBackendJson<{ notification: NotificationItem }>(
    '/api/social/notifications',
    'POST',
    {
      ...params,
      actorId: meta.authorId,
      actorName: meta.authorName,
      actorHandle: meta.authorHandle,
      actorEmoji: meta.authorEmoji,
    },
  );
  return data?.notification || null;
}

export async function markNotificationsReadApi(notificationId?: string): Promise<void> {
  const user = getCurrentUser();
  await requestBackendJson('/api/social/notifications/read-all', 'POST', {
    userId: user._id,
    notificationId,
  });
}

// ── Vault Sync ──

export async function syncVaultStateApi(patch: {
  name?: string;
  bio?: string;
  selectedCharacter?: string;
  coins?: number;
  vipTier?: string;
}): Promise<void> {
  await requestBackendJson('/api/social/vault-sync', 'POST', patch);
}
