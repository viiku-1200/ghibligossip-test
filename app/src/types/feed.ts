/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Social Feed Types & Seed Data
 * ══════════════════════════════════════════════════
 * Defines Post, Story, Poll, Comment, Reaction, and
 * Patron Profile models for the Social Feed + Composer.
 */

export type FeedTabType = 'forYou' | 'following' | 'anonymous';
export type FeedFilterType = 'all' | 'highlight' | 'poll' | 'photo';
export type PostKind = 'post' | 'photo' | 'poll' | 'highlight' | 'anonymous';
export type ComposerMode = 'standard' | 'photo' | 'poll' | 'anonymous' | 'story';
export type ReactionKey = 'sakura' | 'tomato' | 'fire' | 'laugh' | 'crown';

export interface GhibliReactionMeta {
  key: ReactionKey;
  emoji: string;
  label: string;
  accent: string;
}

export const GHIBLI_REACTIONS: GhibliReactionMeta[] = [
  { key: 'sakura', emoji: '🌸', label: 'Sakura', accent: '#ff85b3' },
  { key: 'tomato', emoji: '🍅', label: 'Tomato', accent: '#ff5252' },
  { key: 'fire', emoji: '🔥', label: 'Savage', accent: '#ff7b3d' },
  { key: 'laugh', emoji: '😂', label: 'Haha', accent: '#00e5ff' },
  { key: 'crown', emoji: '👑', label: 'Royal', accent: '#ffd166' },
];

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface FeedComment {
  id: string;
  authorName: string;
  authorBadge: string;
  text: string;
  timeAgo: string;
  likes: number;
  isLiked?: boolean;
}

export interface FeedPost {
  id: string;
  kind: PostKind;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorEmoji: string;
  authorVipTier: 'NONE' | 'SILVER' | 'GOLD' | 'DIAMOND';
  isAnonymous: boolean;
  anonymousAlias?: string;
  isFollowing?: boolean;
  timeAgo: string;
  mood?: string;
  text: string;
  image?: any; // local require(...) or { uri: string }
  roomTag?: {
    id: string;
    name: string;
    badge: string;
    roomData?: any;
  };
  pollOptions?: PollOption[];
  votedOptionId?: string | null;
  likes: number;
  isLiked: boolean;
  isBookmarked: boolean;
  giftsCoins: number;
  userReaction?: ReactionKey | null;
  reactions: Record<ReactionKey, number>;
  comments: FeedComment[];
}

export interface FeedStory {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorEmoji: string;
  vipTier: 'NONE' | 'SILVER' | 'GOLD' | 'DIAMOND';
  accent: string;
  isLive: boolean;
  roomId?: string;
  roomName?: string;
  mediaImage: any;
  caption: string;
  mood: string;
  timeAgo: string;
  isSeen?: boolean;
}

export interface PatronProfile {
  id: string;
  name: string;
  handle: string;
  emoji: string;
  vipTier: 'NONE' | 'SILVER' | 'GOLD' | 'DIAMOND';
  bio: string;
  favRooms: string[];
  followers: number;
  following: number;
  giftsReceived: number;
  activeRoom?: { id: string; name: string };
  isAnonymous?: boolean;
  isFollowing?: boolean;
  currentMoodLabel?: string;
  lookingForLabel?: string;
  hobbies?: string[];
  languages?: string[];
  favoriteAnime?: string;
}

export const SANCTUARY_TAGS = [
  { id: 'lobby', name: 'The Galaxy Lobby', badge: '🍸 Galaxy Lobby' },
  { id: 'comedy', name: 'The Laugh Vault', badge: '🎙️ Laugh Vault' },
  { id: 'vip', name: 'VIP Cinema', badge: '🎬 VIP Cinema' },
  { id: 'runway', name: 'The Catwalk', badge: '👠 The Catwalk' },
  { id: 'dj', name: 'Rooftop Afterhours', badge: '🎧 Afterhours' },
  { id: 'acoustic', name: 'Velvet Unplugged', badge: '🎸 Acoustic' },
  { id: 'spinbottle', name: 'Spin The Bottle', badge: '🍾 Spin Bottle' },
  { id: 'truthdare', name: 'The Circle', badge: '🔮 Truth or Dare' },
];

export const FEED_PHOTO_PRESETS = [
  { id: 'lobby', label: 'Galaxy Lounge', source: require('../metaverse/anime_image/room_lobby.jpg') },
  { id: 'comedy', label: 'Laugh Vault', source: require('../metaverse/anime_image/room_comedy.jpg') },
  { id: 'runway', label: 'The Catwalk', source: require('../metaverse/anime_image/upperroom_runway.png') },
  { id: 'dj', label: 'Rooftop DJ', source: require('../metaverse/anime_image/room_dj.jpg') },
  { id: 'vip', label: 'VIP Cinema', source: require('../metaverse/anime_image/room_vip.jpg') },
  { id: 'acoustic', label: 'Velvet Lounge', source: require('../metaverse/anime_image/room_acoustic.jpg') },
];

export const PATRON_DIRECTORY: Record<string, Omit<PatronProfile, 'isFollowing'>> = {
  u_howl: {
    id: 'u_howl',
    name: 'Howl Pendragon',
    handle: '@howl.vip',
    emoji: '👑',
    vipTier: 'DIAMOND',
    bio: 'Late-night stand-up host & roast champion. Catch me holding court on the velvet stage.',
    favRooms: ['The Laugh Vault', 'The Galaxy Lobby'],
    followers: 1420,
    following: 184,
    giftsReceived: 12850,
    activeRoom: { id: 'comedy', name: 'The Laugh Vault' },
  },
  u_chihiro: {
    id: 'u_chihiro',
    name: 'Chihiro_Spirit',
    handle: '@chihiro',
    emoji: '🌸',
    vipTier: 'GOLD',
    bio: 'Curating 4K Ghibli watch nights, chill playlists, and cozy late-night convos.',
    favRooms: ['VIP Cinema', 'Velvet Unplugged'],
    followers: 865,
    following: 210,
    giftsReceived: 4320,
    activeRoom: { id: 'vip', name: 'VIP Cinema' },
  },
  u_san: {
    id: 'u_san',
    name: 'San.Couture',
    handle: '@wolfprincess',
    emoji: '💃',
    vipTier: 'SILVER',
    bio: 'Runway judge & obsidian couture collector. Zero mercy scores on The Catwalk.',
    favRooms: ['The Catwalk', 'Rooftop Afterhours'],
    followers: 612,
    following: 145,
    giftsReceived: 2940,
    activeRoom: { id: 'runway', name: 'The Catwalk' },
  },
  u_kiki: {
    id: 'u_kiki',
    name: 'Kiki_Beats',
    handle: '@kiki.dj',
    emoji: '🎧',
    vipTier: 'GOLD',
    bio: 'Resident lo-fi selector spinning city pop & sunset synthsets every midnight.',
    favRooms: ['Rooftop Afterhours', 'Velvet Unplugged'],
    followers: 930,
    following: 192,
    giftsReceived: 5110,
    activeRoom: { id: 'dj', name: 'Rooftop Afterhours' },
  },
  u_haku: {
    id: 'u_haku',
    name: 'Haku_Dragon',
    handle: '@haku.river',
    emoji: '🐉',
    vipTier: 'DIAMOND',
    bio: 'Cinema regular and Spin the Bottle strategist.',
    favRooms: ['VIP Cinema', 'Spin The Bottle'],
    followers: 1105,
    following: 98,
    giftsReceived: 7600,
    activeRoom: { id: 'vip', name: 'VIP Cinema' },
  },
};

export const INITIAL_STORIES: FeedStory[] = [
  {
    id: 'story_1',
    authorId: 'u_howl',
    authorName: 'Howl',
    authorHandle: '@howl.vip',
    authorEmoji: '👑',
    vipTier: 'DIAMOND',
    accent: '#e5a93c',
    isLive: true,
    roomId: 'comedy',
    roomName: 'Laugh Vault',
    mediaImage: require('../metaverse/anime_image/room_comedy.jpg'),
    caption: 'Mic check in The Laugh Vault — open roast qualifiers starting in 5 mins!',
    mood: '🔥 On Stage',
    timeAgo: '6m ago',
    isSeen: false,
  },
  {
    id: 'story_2',
    authorId: 'u_chihiro',
    authorName: 'Chihiro',
    authorHandle: '@chihiro',
    authorEmoji: '🌸',
    vipTier: 'GOLD',
    accent: '#dfba73',
    isLive: true,
    roomId: 'lobby',
    roomName: 'Galaxy Lobby',
    mediaImage: require('../metaverse/anime_image/room_lobby.jpg'),
    caption: 'Front lounge tables are filling up fast before the cinema screening.',
    mood: '🍸 Pre-Show',
    timeAgo: '14m ago',
    isSeen: false,
  },
  {
    id: 'story_3',
    authorId: 'u_kiki',
    authorName: 'Kiki',
    authorHandle: '@kiki.dj',
    authorEmoji: '🎧',
    vipTier: 'GOLD',
    accent: '#00e5ff',
    isLive: true,
    roomId: 'dj',
    roomName: 'Afterhours',
    mediaImage: require('../metaverse/anime_image/room_dj.jpg'),
    caption: 'Dropping city-pop edits on the rooftop deck all night ✨',
    mood: '🌙 Rooftop Set',
    timeAgo: '28m ago',
    isSeen: false,
  },
  {
    id: 'story_4',
    authorId: 'u_san',
    authorName: 'San',
    authorHandle: '@wolfprincess',
    authorEmoji: '👠',
    vipTier: 'SILVER',
    accent: '#ff3366',
    isLive: false,
    roomId: 'runway',
    roomName: 'The Catwalk',
    mediaImage: require('../metaverse/anime_image/upperroom_runway.png'),
    caption: 'Tonight’s runway theme: Midnight Obsidian & Venetian Gold.',
    mood: '👠 Couture',
    timeAgo: '45m ago',
    isSeen: false,
  },
  {
    id: 'story_5',
    authorId: 'u_haku',
    authorName: 'Haku',
    authorHandle: '@haku.river',
    authorEmoji: '🎬',
    vipTier: 'DIAMOND',
    accent: '#b372cf',
    isLive: true,
    roomId: 'vip',
    roomName: 'VIP Cinema',
    mediaImage: require('../metaverse/anime_image/room_vip.jpg'),
    caption: 'Velvet recliners & 4K screening queued up in Suite 1.',
    mood: '🍿 Screening',
    timeAgo: '1h ago',
    isSeen: true,
  },
];

export const INITIAL_FEED_POSTS: FeedPost[] = [
  {
    id: 'post_1',
    kind: 'highlight',
    authorId: 'u_howl',
    authorName: 'Howl Pendragon',
    authorHandle: '@howl.vip',
    authorEmoji: '👑',
    authorVipTier: 'DIAMOND',
    isAnonymous: false,
    isFollowing: true,
    timeAgo: '8m ago',
    mood: '🔥 Roast Battle',
    text: 'Tonight’s Stand-Up Roast in The Laugh Vault completely broke the scoreboard — 240 live laughs and 3 Imperial Crowns dropped in 10 minutes.',
    image: require('../metaverse/anime_image/room_comedy.jpg'),
    roomTag: { id: 'comedy', name: 'The Laugh Vault', badge: '🎙️ The Laugh Vault · LIVE' },
    likes: 184,
    isLiked: false,
    isBookmarked: false,
    giftsCoins: 650,
    userReaction: null,
    reactions: { sakura: 19, tomato: 14, fire: 82, laugh: 95, crown: 27 },
    comments: [
      { id: 'c1', authorName: 'Sophie', authorBadge: '⭐', text: 'Round 2 had me crying laughing 😂', timeAgo: '5m', likes: 12, isLiked: false },
      { id: 'c2', authorName: 'Ashitaka', authorBadge: '🏹', text: 'Save me a front seat for the 10 PM set!', timeAgo: '2m', likes: 4, isLiked: false },
    ],
  },
  {
    id: 'post_2',
    kind: 'poll',
    authorId: 'u_chihiro',
    authorName: 'Chihiro_Spirit',
    authorHandle: '@chihiro',
    authorEmoji: '🌸',
    authorVipTier: 'GOLD',
    isAnonymous: false,
    isFollowing: true,
    timeAgo: '24m ago',
    mood: '🎬 Movie Night',
    text: 'Hosting a synchronized screening in VIP Cinema tonight at 10:30 PM. Which vibe are we locking in?',
    roomTag: { id: 'vip', name: 'VIP Cinema', badge: '🎬 VIP Cinema' },
    pollOptions: [
      { id: 'opt_1', label: '✨ Spirited Away (4K Restored)', votes: 68 },
      { id: 'opt_2', label: '🎧 Cyberpunk Lo-Fi Visual Mix', votes: 41 },
      { id: 'opt_3', label: '🍿 Anime Trailers + Comedy Clips', votes: 29 },
    ],
    votedOptionId: null,
    likes: 96,
    isLiked: false,
    isBookmarked: true,
    giftsCoins: 120,
    userReaction: 'sakura',
    reactions: { sakura: 31, tomato: 4, fire: 14, laugh: 4, crown: 9 },
    comments: [
      { id: 'c3', authorName: 'Haku', authorBadge: '🐉', text: 'Spirited Away + popcorn tosses all night 🍿', timeAgo: '15m', likes: 9, isLiked: false },
    ],
  },
  {
    id: 'post_3',
    kind: 'anonymous',
    authorId: 'anon_1',
    authorName: 'Anonymous',
    authorHandle: '@hidden',
    authorEmoji: '🎭',
    authorVipTier: 'NONE',
    isAnonymous: true,
    anonymousAlias: 'Masked Spirit #402',
    isFollowing: false,
    timeAgo: '41m ago',
    mood: '🎭 Confession',
    text: 'Unpopular opinion: half the people pretending to be mysterious in The Galaxy Lobby are secretly practicing their Spin the Bottle roasts in notes first 💀',
    likes: 215,
    isLiked: true,
    isBookmarked: false,
    giftsCoins: 85,
    userReaction: 'tomato',
    reactions: { sakura: 5, tomato: 48, fire: 64, laugh: 138, crown: 11 },
    comments: [
      { id: 'c4', authorName: 'Masked Owl #19', authorBadge: '🎭', text: 'Why are you exposing me like this 😭', timeAgo: '30m', likes: 21, isLiked: false },
      { id: 'c5', authorName: 'Masked Fox #88', authorBadge: '🎭', text: 'Wait until you hear tonight’s savage prompts 🔥', timeAgo: '12m', likes: 8, isLiked: false },
    ],
  },
  {
    id: 'post_4',
    kind: 'photo',
    authorId: 'u_san',
    authorName: 'San.Couture',
    authorHandle: '@wolfprincess',
    authorEmoji: '💃',
    authorVipTier: 'SILVER',
    isAnonymous: false,
    isFollowing: false,
    timeAgo: '1h ago',
    mood: '👠 Haute Couture',
    text: 'Rehearsal lights on The Catwalk before tonight’s runway scoring opens. Bring your sharpest outfits and zero mercy judges ✨',
    image: require('../metaverse/anime_image/upperroom_runway.png'),
    roomTag: { id: 'runway', name: 'The Catwalk', badge: '👠 The Catwalk' },
    likes: 142,
    isLiked: false,
    isBookmarked: false,
    giftsCoins: 210,
    userReaction: null,
    reactions: { sakura: 22, tomato: 6, fire: 38, laugh: 0, crown: 19 },
    comments: [],
  },
  {
    id: 'post_5',
    kind: 'anonymous',
    authorId: 'anon_2',
    authorName: 'Anonymous',
    authorHandle: '@hidden',
    authorEmoji: '🎭',
    authorVipTier: 'NONE',
    isAnonymous: true,
    anonymousAlias: 'Shadow Kitsune #77',
    isFollowing: false,
    timeAgo: '2h ago',
    mood: '🌙 Late Night',
    text: 'Met someone randomly in Rooftop Afterhours at 2 AM and we ended up talking for 3 hours straight about anime soundtracks. Low-key best night on any app this year.',
    roomTag: { id: 'dj', name: 'Rooftop Afterhours', badge: '🎧 Rooftop Afterhours' },
    likes: 309,
    isLiked: false,
    isBookmarked: false,
    giftsCoins: 340,
    userReaction: null,
    reactions: { sakura: 94, tomato: 18, fire: 18, laugh: 0, crown: 24 },
    comments: [
      { id: 'c6', authorName: 'Masked Crane #04', authorBadge: '🎭', text: 'Rooftop lo-fi vibes hit completely different at night ✨', timeAgo: '1h', likes: 16, isLiked: false },
    ],
  },
];
