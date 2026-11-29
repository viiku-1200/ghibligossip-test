/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Social DMs & Notification Types
 * ══════════════════════════════════════════════════
 * Types and initial Sanctuary data for Direct Messages,
 * Room Invite Cards, and the Live Notification Center.
 */

export type DirectMessageKind = 'text' | 'room_invite' | 'photo';

export interface SanctuaryInvitePayload {
  roomId: string;
  roomName: string;
  badge: string;
  note?: string;
}

export interface DirectMessageItem {
  id: string;
  conversationId: string;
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
  kind: DirectMessageKind;
  text: string;
  mediaUrl?: string;
  roomInvite?: SanctuaryInvitePayload;
  readBy: string[];
  timeAgo: string;
  createdAt: string;
}

export interface DmThread {
  conversationId: string;
  peerId: string;
  peerName: string;
  peerHandle: string;
  peerEmoji: string;
  peerVipTier: string;
  lastMessage: string;
  lastTimeAgo: string;
  updatedAt: string;
  unreadCount: number;
}

export type NotificationKind =
  | 'dm'
  | 'room_invite'
  | 'like'
  | 'comment'
  | 'follow'
  | 'gift'
  | 'reaction'
  | 'system';

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorHandle: string;
  actorEmoji: string;
  type: NotificationKind;
  title: string;
  body: string;
  targetId?: string;
  roomTag?: {
    id: string;
    name: string;
  };
  isRead: boolean;
  timeAgo: string;
  createdAt: string;
}

export const buildConversationKey = (userA: string, userB: string): string => {
  const pair = [String(userA), String(userB)].sort();
  return `dm_${pair[0]}__${pair[1]}`;
};

export const createInitialSeedMessages = (currentUserId: string, currentUserName: string): DirectMessageItem[] => {
  const nowIso = new Date(Date.now() - 4 * 60 * 1000).toISOString();
  const earlierIso = new Date(Date.now() - 18 * 60 * 1000).toISOString();

  return [
    {
      id: 'seed_dm_howl_1',
      conversationId: buildConversationKey(currentUserId, 'u_howl'),
      senderId: 'u_howl',
      senderName: 'Howl Pendragon',
      senderHandle: '@howl.vip',
      senderEmoji: '👑',
      senderVipTier: 'DIAMOND',
      recipientId: currentUserId,
      recipientName: currentUserName,
      recipientHandle: '@patron',
      recipientEmoji: '✨',
      recipientVipTier: 'VIP',
      kind: 'room_invite',
      text: 'Front-row velvet seat saved for tonight’s Laugh Vault roast battle!',
      roomInvite: {
        roomId: 'comedy',
        roomName: 'The Laugh Vault',
        badge: '🎙️ Laugh Vault',
        note: 'Stand-up sets & rapid roasts live now',
      },
      readBy: [],
      timeAgo: '4m ago',
      createdAt: nowIso,
    },
    {
      id: 'seed_dm_chihiro_1',
      conversationId: buildConversationKey(currentUserId, 'u_chihiro'),
      senderId: 'u_chihiro',
      senderName: 'Chihiro_Spirit',
      senderHandle: '@chihiro',
      senderEmoji: '🌸',
      senderVipTier: 'GOLD',
      recipientId: currentUserId,
      recipientName: currentUserName,
      recipientHandle: '@patron',
      recipientEmoji: '✨',
      recipientVipTier: 'VIP',
      kind: 'text',
      text: 'Saved you a warm seat before our 4K Spirited Away screening starts ✨',
      readBy: [],
      timeAgo: '18m ago',
      createdAt: earlierIso,
    },
  ];
};

export const createInitialSeedNotifications = (currentUserId: string): NotificationItem[] => {
  const t1 = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  const t2 = new Date(Date.now() - 9 * 60 * 1000).toISOString();
  const t3 = new Date(Date.now() - 25 * 60 * 1000).toISOString();

  return [
    {
      id: 'seed_notif_invite',
      recipientId: currentUserId,
      actorId: 'u_howl',
      actorName: 'Howl Pendragon',
      actorHandle: '@howl.vip',
      actorEmoji: '👑',
      type: 'room_invite',
      title: 'Howl Pendragon invited you to The Laugh Vault',
      body: 'Front-row velvet seat saved for tonight’s roast battle!',
      targetId: buildConversationKey(currentUserId, 'u_howl'),
      roomTag: { id: 'comedy', name: 'The Laugh Vault' },
      isRead: false,
      timeAgo: '3m ago',
      createdAt: t1,
    },
    {
      id: 'seed_notif_gift',
      recipientId: currentUserId,
      actorId: 'u_chihiro',
      actorName: 'Chihiro_Spirit',
      actorHandle: '@chihiro',
      actorEmoji: '🌸',
      type: 'gift',
      title: 'Chihiro_Spirit sent 🌸 Sakura Shower',
      body: 'Welcome to GhibliGossip Society · +10 Charm aura',
      targetId: 'post_1',
      isRead: false,
      timeAgo: '9m ago',
      createdAt: t2,
    },
    {
      id: 'seed_notif_follow',
      recipientId: currentUserId,
      actorId: 'u_kiki',
      actorName: 'Kiki_Beats',
      actorHandle: '@kiki.dj',
      actorEmoji: '🎧',
      type: 'follow',
      title: 'Kiki_Beats started following you',
      body: 'Spinning city-pop synths in Rooftop Afterhours tonight.',
      targetId: 'u_kiki',
      roomTag: { id: 'dj', name: 'Rooftop Afterhours' },
      isRead: true,
      timeAgo: '25m ago',
      createdAt: t3,
    },
  ];
};
