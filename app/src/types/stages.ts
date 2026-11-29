/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Stage Formats & 2D/3D Catalog
 * ══════════════════════════════════════════════════
 * Defines 2D Voice Stage options and 3D Metaverse Stage
 * templates (5 Free for all patrons + 4 VIP Membership).
 */

export type RoomFormat = '2d' | '3d';
export type VipTierLevel = 'NONE' | 'SILVER' | 'GOLD' | 'DIAMOND';

export interface Stage2DMeta {
  key: string;
  label: string;
  sub: string;
  icon: string;
  accent: string;
  backdrop: any;
}

export interface Stage3DMeta {
  templateId: string;
  roomType: string; // compatible with Room.js type field
  name: string;
  sub: string;
  icon: string;
  accent: string;
  backdrop: any;
  isVip: boolean;
  requiredVipTier: VipTierLevel;
  defaultCap: number;
}

export const FREE_2D_STAGES: Stage2DMeta[] = [
  {
    key: 'chat',
    label: 'Chat Lounge',
    sub: 'Casual voice room',
    icon: '◈',
    accent: '#dfba73',
    backdrop: require('../metaverse/anime_image/room_lobby.jpg'),
  },
  {
    key: 'comedy',
    label: 'Comedy Mic',
    sub: 'Roasts & stand-up',
    icon: '🎭',
    accent: '#e5a93c',
    backdrop: require('../metaverse/anime_image/room_comedy.jpg'),
  },
  {
    key: 'music',
    label: 'Music Room',
    sub: 'Beats & vocals',
    icon: '🎧',
    accent: '#00e5ff',
    backdrop: require('../metaverse/anime_image/room_dj.jpg'),
  },
  {
    key: 'chill',
    label: 'Chill Vibes',
    sub: 'Lo-fi & late talks',
    icon: '🌙',
    accent: '#cfa0eb',
    backdrop: require('../metaverse/anime_image/room_acoustic.jpg'),
  },
  {
    key: 'debate',
    label: 'Debate Arena',
    sub: 'Hot takes live',
    icon: '🔥',
    accent: '#ff6b54',
    backdrop: require('../metaverse/anime_image/upperroom_runway.png'),
  },
  {
    key: 'gaming',
    label: 'Gaming & Watch',
    sub: 'Party voice lounge',
    icon: '🎮',
    accent: '#4ade80',
    backdrop: require('../metaverse/anime_image/room_vip.jpg'),
  },
];

/** 5 Free + 4 VIP-Locked 3D Metaverse Stage Templates */
export const METAVERSE_3D_STAGES: Stage3DMeta[] = [
  // ── 5 FREE 3D ROOMS (Open for any user to host) ──
  {
    templateId: 'lobby',
    roomType: 'chat',
    name: 'Galaxy Lobby',
    sub: 'Penthouse lounge & bar',
    icon: '🍸',
    accent: '#dfba73',
    backdrop: require('../metaverse/anime_image/room_lobby.jpg'),
    isVip: false,
    requiredVipTier: 'NONE',
    defaultCap: 50,
  },
  {
    templateId: 'comedy',
    roomType: 'comedy',
    name: 'Laugh Vault',
    sub: '3D stand-up & roast hall',
    icon: '🎙️',
    accent: '#e5a93c',
    backdrop: require('../metaverse/anime_image/room_comedy.jpg'),
    isVip: false,
    requiredVipTier: 'NONE',
    defaultCap: 50,
  },
  {
    templateId: 'acoustic',
    roomType: 'chill',
    name: 'Velvet Unplugged',
    sub: 'Candlelight indie stage',
    icon: '🎸',
    accent: '#cfa0eb',
    backdrop: require('../metaverse/anime_image/room_acoustic.jpg'),
    isVip: false,
    requiredVipTier: 'NONE',
    defaultCap: 40,
  },
  {
    templateId: 'truthdare',
    roomType: 'chat',
    name: 'The Circle',
    sub: 'Truth or Dare salon',
    icon: '🔮',
    accent: '#8b5cf6',
    backdrop: require('../metaverse/anime_image/room_vip.jpg'),
    isVip: false,
    requiredVipTier: 'NONE',
    defaultCap: 25,
  },
  {
    templateId: 'spinbottle',
    roomType: 'chat',
    name: 'Spin The Bottle',
    sub: 'Duo challenger lounge',
    icon: '🍾',
    accent: '#f43f5e',
    backdrop: require('../metaverse/anime_image/dancefloor_2.png'),
    isVip: false,
    requiredVipTier: 'NONE',
    defaultCap: 25,
  },

  // ── 4 VIP MEMBERSHIP 3D ROOMS (VIP Host Lock) ──
  {
    templateId: 'runway',
    roomType: 'debate',
    name: 'The Catwalk',
    sub: 'Haute couture runway',
    icon: '👠',
    accent: '#ff3366',
    backdrop: require('../metaverse/anime_image/upperroom_runway.png'),
    isVip: true,
    requiredVipTier: 'SILVER',
    defaultCap: 100,
  },
  {
    templateId: 'vip',
    roomType: 'gaming',
    name: 'VIP Cinema',
    sub: 'Velvet theater suite',
    icon: '🎬',
    accent: '#dfba73',
    backdrop: require('../metaverse/anime_image/room_vip.jpg'),
    isVip: true,
    requiredVipTier: 'GOLD',
    defaultCap: 25,
  },
  {
    templateId: 'dj',
    roomType: 'music',
    name: 'Rooftop Afterhours',
    sub: 'Skyline DJ & dancefloor',
    icon: '🎧',
    accent: '#00e5ff',
    backdrop: require('../metaverse/anime_image/room_dj.jpg'),
    isVip: true,
    requiredVipTier: 'GOLD',
    defaultCap: 50,
  },
  {
    templateId: 'dance',
    roomType: 'music',
    name: 'Galaverse Ballroom',
    sub: 'Grand orchestra & crowd',
    icon: '💃',
    accent: '#ffd166',
    backdrop: require('../metaverse/anime_image/dancefloor_11.png'),
    isVip: true,
    requiredVipTier: 'DIAMOND',
    defaultCap: 100,
  },
];

const TIER_RANK: Record<string, number> = {
  NONE: 0,
  BRONZE: 0,
  SILVER: 1,
  GOLD: 2,
  VIP: 2,
  DIAMOND: 3,
};

export function canUserHost3DStage(
  userVipTier: string | undefined,
  isGuest: boolean,
  requiredTier: VipTierLevel,
): boolean {
  if (requiredTier === 'NONE') return true;
  if (isGuest) return false;
  const userRank = TIER_RANK[(userVipTier || 'NONE').toUpperCase()] ?? 0;
  const reqRank = TIER_RANK[requiredTier] ?? 1;
  return userRank >= reqRank;
}

export function resolveStage3DTemplate(
  sceneTemplate?: string,
  roomType?: string,
): Stage3DMeta {
  if (sceneTemplate) {
    const exact = METAVERSE_3D_STAGES.find(s => s.templateId === sceneTemplate);
    if (exact) return exact;
  }
  if (roomType) {
    const byType = METAVERSE_3D_STAGES.find(s => s.roomType === roomType);
    if (byType) return byType;
  }
  return METAVERSE_3D_STAGES[0];
}
