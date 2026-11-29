/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — User Service
 * ══════════════════════════════════════════════════
 * API calls for user features: character selection,
 * follow system, search, leaderboard, profile.
 */

import { authFetch } from './authService';

// ── Character Data ──
export interface CharacterInfo {
  id: string;
  name: string;
  emoji: string;
  description: string;
  isVip: boolean;
  requiredTier?: string;
}

export const FREE_CHARACTERS: CharacterInfo[] = [
  { id: 'casual_boy', name: 'Casual Boy', emoji: '🧑', description: 'Hoodie, headphones, chill vibes', isVip: false },
  { id: 'casual_girl', name: 'Casual Girl', emoji: '👩', description: 'Cute dress, flower crown', isVip: false },
  { id: 'street_dancer', name: 'Street Dancer', emoji: '🕺', description: 'Hip-hop, fresh sneakers', isVip: false },
  { id: 'indie_singer', name: 'Indie Singer', emoji: '🎤', description: 'Guitar, simple outfit', isVip: false },
  { id: 'comic', name: 'Comic', emoji: '🤡', description: 'Funny hat, expressive face', isVip: false },
];

export const VIP_CHARACTERS: CharacterInfo[] = [
  { id: 'royal_host', name: 'Royal Host', emoji: '👑', description: 'Crown, golden cape', isVip: true, requiredTier: 'SILVER' },
  { id: 'runway_model', name: 'Runway Model', emoji: '💃', description: 'High fashion, spotlight', isVip: true, requiredTier: 'SILVER' },
  { id: 'dj_master', name: 'DJ Master', emoji: '🎧', description: 'Neon gear, turntables', isVip: true, requiredTier: 'GOLD' },
  { id: 'movie_star', name: 'Movie Star', emoji: '🎬', description: 'Red carpet glamour', isVip: true, requiredTier: 'GOLD' },
  { id: 'mythic_spirit', name: 'Mythic Spirit', emoji: '✨', description: 'Ethereal aura, mythic wings', isVip: true, requiredTier: 'DIAMOND' },
];

export const ALL_CHARACTERS = [...FREE_CHARACTERS, ...VIP_CHARACTERS];

// ── Select Character ──
export const selectCharacter = async (characterId: string) => {
  return authFetch('/api/users/character', {
    method: 'POST',
    body: JSON.stringify({ characterId }),
  });
};

// ── Follow / Unfollow ──
export const followUser = async (userId: string) => {
  return authFetch(`/api/users/${userId}/follow`, { method: 'POST' });
};

export const unfollowUser = async (userId: string) => {
  return authFetch(`/api/users/${userId}/unfollow`, { method: 'POST' });
};

export const getFollowers = async (userId: string) => {
  return authFetch(`/api/users/${userId}/followers`);
};

export const getFollowing = async (userId: string) => {
  return authFetch(`/api/users/${userId}/following`);
};

// ── Search Users ──
export const searchUsers = async (query: string) => {
  return authFetch(`/api/users/search?q=${encodeURIComponent(query)}`);
};

// ── Leaderboard ──
export const getLeaderboard = async (type: string = 'active', period: string = 'weekly') => {
  return authFetch(`/api/users/leaderboard?type=${type}&period=${period}`);
};

// ── User Profile ──
export const getUserProfile = async (userId: string) => {
  return authFetch(`/api/users/${userId}/profile`);
};

// ── Top Value Rooms (for Home) ──
export const getTopValueRooms = async () => {
  return authFetch('/api/users/top-rooms');
};
