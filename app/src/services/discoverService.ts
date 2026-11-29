/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Discover & Follow Service
 * ══════════════════════════════════════════════════
 * Hydrates live registered patrons, syncs Swipe &
 * Match state, persists Vibe Profiles, and syncs
 * Follow toggles via the shared backend client.
 */

import { getCurrentUser } from './authService';
import { requestBackendJson } from './syncService';
import {
  DiscoverPatron,
  LiveQueueWhisper,
  SwipeIntent,
  UserVibeProfile,
} from '../types/discover';

const HOBBY_BACKDROPS: Record<string, any> = {
  singing: require('../metaverse/anime_image/room_acoustic.jpg'),
  gaming: require('../metaverse/anime_image/room_dj.jpg'),
  voice_acting: require('../metaverse/anime_image/room_comedy.jpg'),
  comedy: require('../metaverse/anime_image/room_comedy.jpg'),
  fashion: require('../metaverse/anime_image/upperroom_runway.png'),
  cinema: require('../metaverse/anime_image/room_vip.jpg'),
  music_dj: require('../metaverse/anime_image/room_dj.jpg'),
};

const DEFAULT_BACKDROP = require('../metaverse/anime_image/room_lobby.jpg');

function pickBackdropForHobbies(hobbyIds: string[] = []): any {
  for (const h of hobbyIds) {
    if (HOBBY_BACKDROPS[h]) return HOBBY_BACKDROPS[h];
  }
  return DEFAULT_BACKDROP;
}

export function normalizeBackendPatron(raw: any): DiscoverPatron {
  const hobbies = Array.isArray(raw?.hobbyIds) && raw.hobbyIds.length > 0
    ? raw.hobbyIds
    : ['singing', 'anime_art'];
  return {
    id: String(raw.id || raw._id),
    name: raw.name || 'Ghibli Patron',
    handle: raw.handle || '@patron',
    emoji: raw.emoji || '✨',
    avatarUrl: raw.avatarUrl || '',
    vipTier: raw.vipTier || 'NONE',
    age: Number(raw.age) || 22,
    gender: raw.gender === 'femme' || raw.gender === 'masc' ? raw.gender : 'nonbinary',
    pronouns:
      raw.pronouns ||
      (raw.gender === 'femme'
        ? 'she/her'
        : raw.gender === 'masc'
        ? 'he/him'
        : 'they/them'),
    vibeTag: raw.vibeTag || 'Sanctuary Spirit',
    moodId: raw.moodId || 'chill',
    hobbyIds: hobbies,
    lookingForId: raw.lookingForId || 'chill_talk',
    languages: Array.isArray(raw.languages) && raw.languages.length > 0 ? raw.languages : ['EN'],
    favoriteAnime: raw.favoriteAnime || 'Spirited Away',
    songAnthem: raw.songAnthem || 'One Summer’s Day',
    vibeHook: raw.vibeHook || raw.bio || 'Open to midnight voice conversations.',
    bio: raw.bio || 'Exploring the sanctuaries of GhibliGossip.',
    favRooms: Array.isArray(raw.favRooms) ? raw.favRooms : ['The Galaxy Lobby'],
    favRoomIds: Array.isArray(raw.favRoomIds) ? raw.favRoomIds : ['lobby'],
    followers: Number(raw.followers) || 0,
    following: Number(raw.following) || 0,
    giftsReceived: Number(raw.giftsReceived) || 0,
    isOnline: Boolean(raw.isOnline),
    likesBack: Boolean(raw.likesBack),
    alreadySwiped: raw.alreadySwiped || null,
    isMutualMatch: Boolean(raw.isMutualMatch),
    isVerifiedUser: Boolean(raw.isVerifiedUser ?? true),
    mutualFriends: Number(raw.mutualFriends) || 1,
    mutualReason: raw.mutualReason || 'Verified GhibliGossip patron',
    recentPost: raw.recentPost || 'Active in the Twilight Lounge.',
    recentPostTime: raw.recentPostTime || 'Recently',
    compatibility: Number(raw.compatibility) || 88,
    heroBackdrop: pickBackdropForHobbies(hobbies),
    intents: Array.isArray(raw.intents) ? raw.intents : ['friends', 'vibe'],
  };
}

export interface DiscoverDirectoryPayload {
  patrons: DiscoverPatron[];
  followingIds: string[];
  swipedRightIds: string[];
  swipedLeftIds: string[];
  mutualMatchIds: string[];
  onlineUserIds: string[];
  queueCount: number;
  whispers: LiveQueueWhisper[];
  userVibe: UserVibeProfile | null;
}

export async function fetchDiscoverDirectory(): Promise<DiscoverDirectoryPayload | null> {
  const user = getCurrentUser();
  const data = await requestBackendJson<any>(
    `/api/discover/patrons?userId=${encodeURIComponent(user._id)}`,
    'GET',
  );
  if (!data) return null;

  return {
    patrons: Array.isArray(data.patrons) ? data.patrons.map(normalizeBackendPatron) : [],
    followingIds: Array.isArray(data.followingIds) ? data.followingIds.map(String) : [],
    swipedRightIds: Array.isArray(data.swipedRightIds) ? data.swipedRightIds.map(String) : [],
    swipedLeftIds: Array.isArray(data.swipedLeftIds) ? data.swipedLeftIds.map(String) : [],
    mutualMatchIds: Array.isArray(data.mutualMatchIds) ? data.mutualMatchIds.map(String) : [],
    onlineUserIds: Array.isArray(data.onlineUserIds) ? data.onlineUserIds.map(String) : [],
    queueCount: Number(data.queueCount) || 0,
    whispers: Array.isArray(data.whispers) ? data.whispers : [],
    userVibe: data.userVibe || null,
  };
}

export async function saveDiscoverVibeApi(vibe: UserVibeProfile): Promise<boolean> {
  const res = await requestBackendJson<{ success: boolean }>('/api/discover/vibe', 'PUT', vibe);
  return Boolean(res?.success);
}

export async function recordDiscoverSwipeApi(params: {
  targetId: string;
  direction: 'right' | 'left';
  intent: SwipeIntent;
  targetName?: string;
  targetHandle?: string;
  targetEmoji?: string;
  targetLikesBack?: boolean;
}): Promise<{ isMutualMatch: boolean } | null> {
  const res = await requestBackendJson<{ isMutualMatch: boolean }>(
    '/api/discover/swipe',
    'POST',
    params,
  );
  if (!res) return null;
  return { isMutualMatch: Boolean(res.isMutualMatch) };
}

export async function undoDiscoverSwipeApi(targetId: string): Promise<boolean> {
  const res = await requestBackendJson<{ success: boolean }>(
    `/api/discover/swipe/${encodeURIComponent(targetId)}`,
    'DELETE',
  );
  return Boolean(res?.success);
}

export async function followPatronApi(
  targetId: string,
  follow: boolean,
): Promise<{ success: boolean; isFollowing?: boolean } | null> {
  const endpoint = follow
    ? `/api/discover/follow/${encodeURIComponent(targetId)}`
    : `/api/discover/unfollow/${encodeURIComponent(targetId)}`;
  return requestBackendJson<{ success: boolean; isFollowing?: boolean }>(
    endpoint,
    'POST',
    {},
  );
}
