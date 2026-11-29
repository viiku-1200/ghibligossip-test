/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Discover & Connection Engine Types
 * ══════════════════════════════════════════════════
 * Rich Moods, Hobbies (Singing, Gaming, Voice Acting,
 * Anime, Poetry, Fashion, etc.), Languages, Compatibility
 * scoring, and 1-on-1 Icebreaker prompts.
 */

import { PatronProfile } from './feed';

export type DiscoverMode = 'swipe' | 'vibeMatch' | 'suggested';
export type SwipeIntent = 'friends' | 'vibe';
export type PatronGender = 'femme' | 'masc' | 'nonbinary';
export type AgeBracket = 'all' | '18-21' | '22-26' | '27+';

export interface VibeMoodMeta {
  id: string;
  label: string;
  emoji: string;
  shortLabel: string;
  accent: string;
  glowBg: string;
  maskPersona: string;
}

export type VibeGenderPreference = 'all' | PatronGender;

export interface LiveQueueWhisper {
  id: string;
  maskTitle: string;
  moodId: string;
  hobbyId: string;
  gender: PatronGender;
  lang: string;
  hook: string;
  waitingCount: number;
}

export interface VibeAmbienceTrack {
  id: string;
  emoji: string;
  label: string;
}

export interface VibeSyncCard {
  id: string;
  hobbyId: string;
  title: string;
  question: string;
  optionA: string;
  optionB: string;
}

export interface HobbyMeta {
  id: string;
  emoji: string;
  label: string;
  shortLabel: string;
  suggestedRoomId: string;
  suggestedRoomName: string;
  prompts: string[];
}

export interface LookingForMeta {
  id: string;
  label: string;
  emoji: string;
}

export interface UserVibeProfile {
  moodId: string;
  hobbyIds: string[];
  lookingForId: string;
  languages: string[];
  comfortAnime: string;
  gender?: PatronGender;
  age?: number;
}

export interface DiscoverFilters {
  intent: SwipeIntent;
  roomInterest: string;
  hobbyId: string;
  moodId: string;
  gender: 'all' | PatronGender;
  ageBracket: AgeBracket;
}

export interface DiscoverPatron extends PatronProfile {
  age: number;
  gender: PatronGender;
  pronouns: string;
  vibeTag: string;
  moodId: string;
  hobbyIds: string[];
  lookingForId: string;
  languages: string[];
  favoriteAnime: string;
  songAnthem: string;
  vibeHook?: string;
  recentPost: string;
  recentPostTime: string;
  compatibility: number;
  mutualFriends: number;
  mutualReason: string;
  isOnline: boolean;
  likesBack: boolean;
  alreadySwiped?: 'left' | 'right' | null;
  isMutualMatch?: boolean;
  isVerifiedUser?: boolean;
  avatarUrl?: string;
  heroBackdrop: any;
  intents: SwipeIntent[];
  favRoomIds: string[];
}

export const VIBE_MOODS: VibeMoodMeta[] = [
  {
    id: 'chill',
    label: '🌙 Chill Night Owl',
    emoji: '🌙',
    shortLabel: 'Night Owl',
    accent: '#dfba73',
    glowBg: 'rgba(223, 186, 115, 0.14)',
    maskPersona: 'Moonlit Listener',
  },
  {
    id: 'creative',
    label: '✨ Creative Spark',
    emoji: '✨',
    shortLabel: 'Creative',
    accent: '#ff85b3',
    glowBg: 'rgba(255, 133, 179, 0.14)',
    maskPersona: 'Starlight Muse',
  },
  {
    id: 'cozy',
    label: '☕ Cozy & Vent',
    emoji: '☕',
    shortLabel: 'Cozy Soft',
    accent: '#f3b07c',
    glowBg: 'rgba(243, 176, 124, 0.14)',
    maskPersona: 'Lantern Keeper',
  },
  {
    id: 'playful',
    label: '🔥 Chaotic / Fun',
    emoji: '🔥',
    shortLabel: 'Chaotic Fun',
    accent: '#ff7b3d',
    glowBg: 'rgba(255, 123, 61, 0.14)',
    maskPersona: 'Calcifer Spark',
  },
  {
    id: 'deep',
    label: '💭 Deep Talks',
    emoji: '💭',
    shortLabel: 'Deep Talks',
    accent: '#cfa0eb',
    glowBg: 'rgba(207, 160, 235, 0.14)',
    maskPersona: 'Midnight Confidant',
  },
  {
    id: 'hyped',
    label: '⚡ Hyped & Social',
    emoji: '⚡',
    shortLabel: 'Hyped',
    accent: '#00e5ff',
    glowBg: 'rgba(0, 229, 255, 0.14)',
    maskPersona: 'Galaxy Comet',
  },
];

export const VIBE_HOOK_PRESETS: string[] = [
  'Down to sing 1 chorus or trade songs 🎤',
  'Need a chill duo, zero tilt 🎮',
  '2 AM overthinking — distract me 🌙',
  'Trade your wildest anime hot take 🔥',
  'Calm company while listening to beats ☕',
];

export const VIBE_AMBIENCE_TRACKS: VibeAmbienceTrack[] = [
  { id: 'rain', emoji: '🌧️', label: 'Rainy Lo-Fi' },
  { id: 'piano', emoji: '🎹', label: 'Ghibli Piano' },
  { id: 'acoustic', emoji: '🎸', label: 'Velvet Acoustic' },
  { id: 'synth', emoji: '🌌', label: 'Midnight Synth' },
];

export const VIBE_GENDER_OPTIONS: Array<{
  id: VibeGenderPreference;
  label: string;
  shortLabel: string;
}> = [
  { id: 'all', label: 'Everyone', shortLabel: 'All Spirits' },
  { id: 'femme', label: 'Femme', shortLabel: 'Femme' },
  { id: 'masc', label: 'Masc', shortLabel: 'Masc' },
  { id: 'nonbinary', label: 'Non-Binary', shortLabel: 'Non-Binary' },
];

export const LIVE_QUEUE_WHISPERS: LiveQueueWhisper[] = [
  {
    id: 'qw_1',
    maskTitle: 'Starlight Muse #412',
    moodId: 'creative',
    hobbyId: 'singing',
    gender: 'femme',
    lang: 'EN',
    hook: 'Warming up vocals — who wants to swap one anime chorus?',
    waitingCount: 6,
  },
  {
    id: 'qw_2',
    maskTitle: 'Midnight Confidant #108',
    moodId: 'deep',
    hobbyId: 'gaming',
    gender: 'masc',
    lang: 'EN · JP',
    hook: 'Looking for a calm duo partner with mic after this chat',
    waitingCount: 5,
  },
  {
    id: 'qw_3',
    maskTitle: 'Calcifer Spark #704',
    moodId: 'playful',
    hobbyId: 'comedy',
    gender: 'nonbinary',
    lang: 'EN · HI',
    hook: 'Drop your best 1-line roast — loser buys the next stage drink 🔥',
    waitingCount: 3,
  },
  {
    id: 'qw_4',
    maskTitle: 'Moonlit Listener #219',
    moodId: 'chill',
    hobbyId: 'anime_art',
    gender: 'femme',
    lang: 'EN · JP',
    hook: 'Comfort watch check: Spirited Away vs Howl — defend your pick!',
    waitingCount: 4,
  },
  {
    id: 'qw_5',
    maskTitle: 'Lantern Keeper #331',
    moodId: 'cozy',
    hobbyId: 'late_listener',
    gender: 'masc',
    lang: 'EN · HI',
    hook: 'Wide awake at 3 AM, happy to listen or share playlist recs',
    waitingCount: 3,
  },
];

export const VIBE_SYNC_CARDS: VibeSyncCard[] = [
  {
    id: 'sync_ost',
    hobbyId: 'singing',
    title: 'DUET VIBE SYNC',
    question: 'First song if we hop into Velvet Unplugged?',
    optionA: '🎶 High-Energy Anime OP',
    optionB: '🌙 Soft Acoustic Slow Jam',
  },
  {
    id: 'sync_duo',
    hobbyId: 'gaming',
    title: 'SQUAD CHEMISTRY CHECK',
    question: 'Pick our duo style tonight:',
    optionA: '🎯 Locked-In Ranked Wins',
    optionB: '😂 Pure Chaos & Laughs',
  },
  {
    id: 'sync_ghibli',
    hobbyId: 'anime_art',
    title: 'GHIBLI WORLD PICK',
    question: 'Live inside one world for 7 days:',
    optionA: '🏰 Howl’s Moving Castle',
    optionB: '🛁 Spirited Bathhouse',
  },
  {
    id: 'sync_voice',
    hobbyId: 'voice_acting',
    title: 'CASTING TABLE CHECK',
    question: 'Pick your anime voice role tomorrow:',
    optionA: '😈 Unhinged Villain Laugh',
    optionB: '🦊 Calm Mysterious Mentor',
  },
  {
    id: 'sync_snack',
    hobbyId: 'general',
    title: '2 AM CRAVING SYNC',
    question: 'Late-night sanctuary fuel?',
    optionA: '🍜 Hot Midnight Ramen',
    optionB: '🍵 Iced Matcha Latte',
  },
  {
    id: 'sync_energy',
    hobbyId: 'general',
    title: 'TONIGHT’S ENERGY',
    question: 'What heals a long week faster?',
    optionA: '🔥 Unfiltered Laughs & Roasts',
    optionB: '💭 Quiet Music & Real Talk',
  },
];

export const HOBBY_CATALOG: HobbyMeta[] = [
  {
    id: 'singing',
    emoji: '🎤',
    label: 'Singing & Karaoke',
    shortLabel: 'Singing',
    suggestedRoomId: 'acoustic',
    suggestedRoomName: 'Velvet Unplugged',
    prompts: [
      'What anime OP or late-night song can you sing by heart?',
      'Duets first or solo warm-up when we step into Velvet Unplugged?',
      'Which singer or anime soundtrack shaped your voice style?',
    ],
  },
  {
    id: 'gaming',
    emoji: '🎮',
    label: 'Gaming & Co-op',
    shortLabel: 'Gaming',
    suggestedRoomId: 'lobby',
    suggestedRoomName: 'The Galaxy Lobby',
    prompts: [
      'What game is stealing your sleep right now — co-op, ranked, or story RPG?',
      'Carry or support role when queuing in a late-night duo?',
      'Best video game OST to chill to at 2 AM?',
    ],
  },
  {
    id: 'voice_acting',
    emoji: '🎙️',
    label: 'Voice Acting',
    shortLabel: 'Voice Acting',
    suggestedRoomId: 'dance',
    suggestedRoomName: 'Galaverse Dance',
    prompts: [
      'Which anime character voice can you pull off on command?',
      'Hero monologue or unhinged villain laugh — which is easier?',
    ],
  },
  {
    id: 'anime_art',
    emoji: '🎨',
    label: 'Anime & Sketching',
    shortLabel: 'Anime & Art',
    suggestedRoomId: 'vip',
    suggestedRoomName: 'VIP Cinema',
    prompts: [
      'Which Ghibli movie scene would you hang framed in your room?',
      'One underrated anime everyone sleeps on that deserves 10/10?',
    ],
  },
  {
    id: 'music_dj',
    emoji: '🎧',
    label: 'Beats & City Pop',
    shortLabel: 'Music & DJ',
    suggestedRoomId: 'dj',
    suggestedRoomName: 'Rooftop Afterhours',
    prompts: [
      'Rainy lo-fi loops or Tokyo 80s city-pop synth for tonight?',
      'Send the mood of the last track stuck in your head!',
    ],
  },
  {
    id: 'comedy',
    emoji: '🎭',
    label: 'Comedy & Roasts',
    shortLabel: 'Comedy',
    suggestedRoomId: 'comedy',
    suggestedRoomName: 'The Laugh Vault',
    prompts: [
      'Give me your safest 1-liner roast without getting kicked off stage 😂',
      'Audience roaster or brave enough to grab the Laugh Vault mic?',
    ],
  },
  {
    id: 'poetry',
    emoji: '✍️',
    label: 'Poetry & Writing',
    shortLabel: 'Poetry',
    suggestedRoomId: 'acoustic',
    suggestedRoomName: 'Velvet Unplugged',
    prompts: [
      'One late-night line you wrote or memorized recently?',
      'Do you write character lore, journal entries, or midnight poetry?',
    ],
  },
  {
    id: 'fashion',
    emoji: '👗',
    label: 'Fashion & Cosplay',
    shortLabel: 'Cosplay',
    suggestedRoomId: 'runway',
    suggestedRoomName: 'The Catwalk',
    prompts: [
      'Dream anime cosplay build if budget did not exist?',
      'Dark obsidian streetwear or Venetian gold formal fits?',
    ],
  },
  {
    id: 'languages',
    emoji: '🗣️',
    label: 'Language Exchange',
    shortLabel: 'Languages',
    suggestedRoomId: 'truthdare',
    suggestedRoomName: 'The Circle',
    prompts: [
      'Which language are you learning right now, and how did anime help?',
      'Teach me your favorite phrase in another language!',
    ],
  },
  {
    id: 'late_listener',
    emoji: '☕',
    label: 'Midnight Listener',
    shortLabel: 'Listener',
    suggestedRoomId: 'spinbottle',
    suggestedRoomName: 'Spin The Bottle',
    prompts: [
      'How did your week really go — hype highlights or honest vent?',
      'Coffee, matcha, or ice water while talking until 3 AM?',
    ],
  },
];

export const LOOKING_FOR_OPTIONS: LookingForMeta[] = [
  { id: 'duet', label: '🎤 Duet / Jam Partner', emoji: '🎤' },
  { id: 'duo', label: '🎮 Duo / Squad Mate', emoji: '🎮' },
  { id: 'chill_talk', label: '🗣️ Cozy Convo', emoji: '🗣️' },
  { id: 'laugh', label: '🔥 Roast & Banter', emoji: '🔥' },
  { id: 'cinema', label: '🍿 Watch Party Buddy', emoji: '🍿' },
  { id: 'listener', label: '☕ Safe Vent / Advice', emoji: '☕' },
];

export const LANGUAGE_TAGS = ['EN', 'HI', 'JP', 'ES', 'KR', 'FR'];

export const DEFAULT_USER_VIBE: UserVibeProfile = {
  moodId: 'chill',
  hobbyIds: ['singing', 'gaming', 'anime_art'],
  lookingForId: 'chill_talk',
  languages: ['EN', 'HI'],
  comfortAnime: 'Spirited Away',
  gender: 'nonbinary',
  age: 22,
};

export const DEFAULT_DISCOVER_FILTERS: DiscoverFilters = {
  intent: 'friends',
  roomInterest: 'all',
  hobbyId: 'all',
  moodId: 'all',
  gender: 'all',
  ageBracket: 'all',
};

export const ROOM_INTEREST_FILTERS = [
  { id: 'all', label: 'All Sanctuaries' },
  { id: 'comedy', label: 'The Laugh Vault' },
  { id: 'vip', label: 'VIP Cinema' },
  { id: 'lobby', label: 'Galaxy Lobby' },
  { id: 'runway', label: 'The Catwalk' },
  { id: 'dj', label: 'Afterhours' },
  { id: 'acoustic', label: 'Velvet Unplugged' },
];

export const GENERAL_ICEBREAKERS: string[] = [
  'Which Ghibli sanctuary would you spend a whole weekend in, and why?',
  'Hot take: best anime soundtrack for a 2 AM city walk?',
  'Truth or Dare — first game when stepping into The Galaxy Lobby?',
  'What is one guilty-pleasure show you secretly defend every time?',
];

export const DISCOVER_PATRONS: DiscoverPatron[] = [
  {
    id: 'u_sophie',
    name: 'Sophie Hatter',
    handle: '@starlight.sophie',
    emoji: '⭐',
    vipTier: 'GOLD',
    age: 23,
    gender: 'femme',
    pronouns: 'she/her',
    vibeTag: 'Acoustic Singer',
    moodId: 'creative',
    hobbyIds: ['singing', 'poetry', 'anime_art'],
    lookingForId: 'duet',
    languages: ['EN', 'FR'],
    favoriteAnime: 'Howl’s Moving Castle',
    songAnthem: 'Merry-Go-Round of Life (Acoustic)',
    vibeHook: 'Warming up vocals — down to swap an anime chorus or soft duet 🎤',
    bio: 'Warming up vocals in Velvet Unplugged. Always looking for late-night acoustic duets and Ghibli OST fans.',
    favRooms: ['Velvet Unplugged', 'The Laugh Vault'],
    favRoomIds: ['acoustic', 'comedy'],
    followers: 740,
    following: 162,
    giftsReceived: 3890,
    activeRoom: { id: 'acoustic', name: 'Velvet Unplugged' },
    recentPost: 'Practicing a soft fingerstyle cover for tonight’s Velvet Unplugged duet hour 🎤✨',
    recentPostTime: '18m ago',
    compatibility: 96,
    mutualFriends: 4,
    mutualReason: '4 mutual friends · Loves Singing & Poetry',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_acoustic.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_ashitaka',
    name: 'Ashitaka Emishi',
    handle: '@ashitaka.bow',
    emoji: '🏹',
    vipTier: 'SILVER',
    age: 25,
    gender: 'masc',
    pronouns: 'he/him',
    vibeTag: 'Calm Strategist',
    moodId: 'deep',
    hobbyIds: ['gaming', 'anime_art', 'voice_acting'],
    lookingForId: 'duo',
    languages: ['EN', 'JP'],
    favoriteAnime: 'Princess Mononoke',
    songAnthem: 'Ashita no Kioku',
    vibeHook: 'Looking for one chill co-op/ranked duo tonight, zero tilt 🎮',
    bio: 'Valorant & Elden Ring co-op player by night, synchronized VIP Cinema geek on weekends.',
    favRooms: ['The Galaxy Lobby', 'VIP Cinema'],
    favRoomIds: ['lobby', 'vip'],
    followers: 528,
    following: 119,
    giftsReceived: 2150,
    activeRoom: { id: 'lobby', name: 'The Galaxy Lobby' },
    recentPost: 'Looking for one relaxed support/comms teammate for tonight’s duo queue 🎮',
    recentPostTime: '32m ago',
    compatibility: 93,
    mutualFriends: 3,
    mutualReason: '3 mutual friends · Gamer & Voice Actor',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_lobby.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_kiki',
    name: 'Kiki_Beats',
    handle: '@kiki.dj',
    emoji: '🎧',
    vipTier: 'GOLD',
    age: 21,
    gender: 'femme',
    pronouns: 'she/her',
    vibeTag: 'Midnight Selector',
    moodId: 'chill',
    hobbyIds: ['music_dj', 'singing', 'gaming'],
    lookingForId: 'chill_talk',
    languages: ['EN', 'JP'],
    favoriteAnime: 'Kiki’s Delivery Service',
    songAnthem: 'Plastic Love — City Pop Edit',
    vibeHook: 'Spinning city-pop synth + down to sing chill hooks 🎧',
    bio: 'Spinning city-pop synthsets on Rooftop Afterhours + singing hooks between Zelda shrines.',
    favRooms: ['Rooftop Afterhours', 'Velvet Unplugged'],
    favRoomIds: ['dj', 'acoustic'],
    followers: 930,
    following: 192,
    giftsReceived: 5110,
    activeRoom: { id: 'dj', name: 'Rooftop Afterhours' },
    recentPost: 'Dropping unreleased Tokyo city-pop edits on the rooftop deck all night ✨',
    recentPostTime: '28m ago',
    compatibility: 91,
    mutualFriends: 2,
    mutualReason: '2 mutual friends · Singing & Gaming overlap',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_dj.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_calcifer',
    name: 'Calci_Spark',
    handle: '@hearth.flame',
    emoji: '🔥',
    vipTier: 'NONE',
    age: 20,
    gender: 'nonbinary',
    pronouns: 'they/them',
    vibeTag: 'Chaos Gamer',
    moodId: 'playful',
    hobbyIds: ['gaming', 'comedy', 'voice_acting'],
    lookingForId: 'duo',
    languages: ['EN', 'HI'],
    favoriteAnime: 'Mob Psycho 100',
    songAnthem: '99.9 — MOB CHOIR',
    vibeHook: 'Dare me to do an anime villain laugh right now 🔥',
    bio: 'High-chaos co-op gamer, anime impressionist, and Laugh Vault roast instigator.',
    favRooms: ['The Laugh Vault', 'Spin The Bottle'],
    favRoomIds: ['comedy', 'spinbottle'],
    followers: 418,
    following: 260,
    giftsReceived: 1620,
    activeRoom: { id: 'comedy', name: 'The Laugh Vault' },
    recentPost: 'Who wants to queue co-op chaos + drop terrible anime voice impressions? 🔥🎮',
    recentPostTime: '45m ago',
    compatibility: 92,
    mutualFriends: 1,
    mutualReason: 'Shares Gaming & Voice Acting',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_comedy.jpg'),
    intents: ['friends'],
  },
  {
    id: 'u_seita',
    name: 'Sora Nocturne',
    handle: '@sora.lofi',
    emoji: '🌙',
    vipTier: 'SILVER',
    age: 22,
    gender: 'nonbinary',
    pronouns: 'they/she',
    vibeTag: 'Velvet Vocalist',
    moodId: 'deep',
    hobbyIds: ['singing', 'poetry', 'late_listener'],
    lookingForId: 'duet',
    languages: ['EN', 'KR'],
    favoriteAnime: 'Your Name',
    songAnthem: 'Sparkle — RADWIMPS',
    vibeHook: 'Soft harmonies & safe 2 AM conversations ☕',
    bio: 'Singing gentle acoustic covers & keeping company for anyone needing a calm 2 AM listener.',
    favRooms: ['Velvet Unplugged', 'VIP Cinema'],
    favRoomIds: ['acoustic', 'vip'],
    followers: 584,
    following: 175,
    giftsReceived: 2490,
    activeRoom: { id: 'acoustic', name: 'Velvet Unplugged' },
    recentPost: 'Practicing "One Summer’s Day" fingerstyle & harmony choruses tonight 🎤🌙',
    recentPostTime: '3h ago',
    compatibility: 89,
    mutualFriends: 2,
    mutualReason: '2 mutual friends · Singing & Midnight Talks',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_acoustic.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_san',
    name: 'San.Couture',
    handle: '@wolfprincess',
    emoji: '💃',
    vipTier: 'SILVER',
    age: 24,
    gender: 'femme',
    pronouns: 'she/they',
    vibeTag: 'Obsidian Couture',
    moodId: 'hyped',
    hobbyIds: ['fashion', 'anime_art', 'music_dj'],
    lookingForId: 'chill_talk',
    languages: ['EN', 'ES'],
    favoriteAnime: 'Nana',
    songAnthem: 'Rose — Anna Tsuchiya',
    vibeHook: 'Rating fits, cosplay ideas & midnight music recs ✨',
    bio: 'Runway judge, sketchbook obsessive, and midnight cosplay builder on The Catwalk.',
    favRooms: ['The Catwalk', 'Rooftop Afterhours'],
    favRoomIds: ['runway', 'dj'],
    followers: 612,
    following: 145,
    giftsReceived: 2940,
    activeRoom: { id: 'runway', name: 'The Catwalk' },
    recentPost: 'Rehearsal lights on The Catwalk before scoring opens. Bring Venetian Gold accents.',
    recentPostTime: '1h ago',
    compatibility: 88,
    mutualFriends: 2,
    mutualReason: 'Both love The Catwalk & Anime Art',
    isOnline: true,
    likesBack: false,
    heroBackdrop: require('../metaverse/anime_image/upperroom_runway.png'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_chihiro',
    name: 'Chihiro_Spirit',
    handle: '@chihiro',
    emoji: '🌸',
    vipTier: 'GOLD',
    age: 21,
    gender: 'femme',
    pronouns: 'she/her',
    vibeTag: 'Cinema Curator',
    moodId: 'chill',
    hobbyIds: ['anime_art', 'singing', 'languages'],
    lookingForId: 'cinema',
    languages: ['EN', 'JP'],
    favoriteAnime: 'Spirited Away',
    songAnthem: 'Always With Me',
    vibeHook: 'Hosting Ghibli movie talk + EN/JP exchange 🌸',
    bio: 'Curating 4K Ghibli watch nights, practicing Japanese/English exchange & chorus harmonies.',
    favRooms: ['VIP Cinema', 'Velvet Unplugged'],
    favRoomIds: ['vip', 'acoustic'],
    followers: 865,
    following: 210,
    giftsReceived: 4320,
    activeRoom: { id: 'vip', name: 'VIP Cinema' },
    recentPost: 'Hosting a synchronized 4K screening + post-movie OST sing-along in VIP Cinema ✨',
    recentPostTime: '24m ago',
    compatibility: 95,
    mutualFriends: 4,
    mutualReason: '4 mutual friends · Spirited Away & Singing',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_vip.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_haku',
    name: 'Haku_Dragon',
    handle: '@haku.river',
    emoji: '🐉',
    vipTier: 'DIAMOND',
    age: 26,
    gender: 'masc',
    pronouns: 'he/him',
    vibeTag: 'Cinema & Strategy',
    moodId: 'cozy',
    hobbyIds: ['gaming', 'anime_art', 'late_listener'],
    lookingForId: 'listener',
    languages: ['EN', 'JP', 'HI'],
    favoriteAnime: 'Spirited Away',
    songAnthem: 'The Name of Life',
    vibeHook: 'Calm voice on comms, safe space for 2 AM thoughts 🐉',
    bio: 'Tactical co-op player, late-night confidant, and loyal front-row VIP Cinema regular.',
    favRooms: ['VIP Cinema', 'Spin The Bottle'],
    favRoomIds: ['vip', 'spinbottle'],
    followers: 1105,
    following: 98,
    giftsReceived: 7600,
    activeRoom: { id: 'vip', name: 'VIP Cinema' },
    recentPost: 'Good strategy, calm energy, and late-night Spirited Away screenings in Suite 1 🐉',
    recentPostTime: '1h ago',
    compatibility: 92,
    mutualFriends: 5,
    mutualReason: '5 mutual friends · Gaming & Language match',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_vip.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_howl',
    name: 'Howl Pendragon',
    handle: '@howl.vip',
    emoji: '👑',
    vipTier: 'DIAMOND',
    age: 27,
    gender: 'masc',
    pronouns: 'he/him',
    vibeTag: 'Roast Sovereign',
    moodId: 'playful',
    hobbyIds: ['comedy', 'voice_acting', 'singing'],
    lookingForId: 'laugh',
    languages: ['EN', 'FR'],
    favoriteAnime: 'Gintama',
    songAnthem: 'Fly Me to the Moon',
    vibeHook: 'Give me your safest 1-line roast before Laugh Vault opens 👑',
    bio: 'Stand-up host, dramatic voice actor & occasional midnight crooner on stage.',
    favRooms: ['The Laugh Vault', 'The Galaxy Lobby'],
    favRoomIds: ['comedy', 'lobby'],
    followers: 1420,
    following: 184,
    giftsReceived: 12850,
    activeRoom: { id: 'comedy', name: 'The Laugh Vault' },
    recentPost: 'Tonight’s Stand-Up Roast in The Laugh Vault broke the scoreboard — 240 live laughs.',
    recentPostTime: '8m ago',
    compatibility: 90,
    mutualFriends: 6,
    mutualReason: '6 mutual friends · Comedy & Voice Acting',
    isOnline: true,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_comedy.jpg'),
    intents: ['friends', 'vibe'],
  },
  {
    id: 'u_baron',
    name: 'Baron Humbert',
    handle: '@baron.gold',
    emoji: '🎩',
    vipTier: 'DIAMOND',
    age: 28,
    gender: 'masc',
    pronouns: 'he/him',
    vibeTag: 'Gala Storyteller',
    moodId: 'chill',
    hobbyIds: ['poetry', 'languages', 'gaming'],
    lookingForId: 'chill_talk',
    languages: ['EN', 'JP', 'FR'],
    favoriteAnime: 'Whisper of the Heart',
    songAnthem: 'Country Roads (Ghibli Ver.)',
    vibeHook: 'Trade a midnight poem or bilingual story line 🎩',
    bio: 'Black-tie table banter, chess duels, and bilingual storytelling in The Galaxy Lobby.',
    favRooms: ['The Galaxy Lobby', 'The Laugh Vault'],
    favRoomIds: ['lobby', 'comedy'],
    followers: 1380,
    following: 104,
    giftsReceived: 9240,
    activeRoom: { id: 'lobby', name: 'The Galaxy Lobby' },
    recentPost: 'Smart banter wins every duel — join table 3 at the penthouse bar.',
    recentPostTime: '2h ago',
    compatibility: 87,
    mutualFriends: 3,
    mutualReason: '3 mutual friends · Strategy & Storytelling',
    isOnline: false,
    likesBack: true,
    heroBackdrop: require('../metaverse/anime_image/room_lobby.jpg'),
    intents: ['friends', 'vibe'],
  },
];

export function getMoodMeta(moodId: string): VibeMoodMeta {
  return VIBE_MOODS.find(m => m.id === moodId) || VIBE_MOODS[0];
}

export function getHobbyMeta(hobbyId: string): HobbyMeta {
  return HOBBY_CATALOG.find(h => h.id === hobbyId) || HOBBY_CATALOG[0];
}

export function getLookingForMeta(lookingForId: string): LookingForMeta {
  return (
    LOOKING_FOR_OPTIONS.find(l => l.id === lookingForId) ||
    LOOKING_FOR_OPTIONS[2]
  );
}

export function computePatronCompatibility(
  patron: DiscoverPatron,
  userVibe: UserVibeProfile,
): { score: number; sharedHobbyIds: string[]; sharedLanguages: string[]; moodMatch: boolean } {
  const sharedHobbyIds = patron.hobbyIds.filter(h =>
    userVibe.hobbyIds.includes(h),
  );
  const sharedLanguages = patron.languages.filter(l =>
    userVibe.languages.includes(l),
  );
  const moodMatch = patron.moodId === userVibe.moodId;

  const base = 68;
  const hobbyBoost = sharedHobbyIds.length * 9;
  const moodBoost = moodMatch ? 7 : 0;
  const langBoost = Math.min(sharedLanguages.length, 2) * 3;
  const mutualBoost = Math.min(patron.mutualFriends, 4) * 2;
  const intentBoost = patron.lookingForId === userVibe.lookingForId ? 4 : 0;

  const score = Math.min(
    99,
    base + hobbyBoost + moodBoost + langBoost + mutualBoost + intentBoost,
  );
  return { score, sharedHobbyIds, sharedLanguages, moodMatch };
}

export function matchesAgeBracket(age: number, bracket: AgeBracket): boolean {
  if (bracket === 'all') return true;
  if (bracket === '18-21') return age >= 18 && age <= 21;
  if (bracket === '22-26') return age >= 22 && age <= 26;
  return age >= 27;
}

export function filterDiscoverPatrons(
  patrons: DiscoverPatron[],
  filters: DiscoverFilters,
): DiscoverPatron[] {
  return patrons.filter(p => {
    if (!p.intents.includes(filters.intent)) return false;
    if (
      filters.roomInterest !== 'all' &&
      !p.favRoomIds.includes(filters.roomInterest)
    ) {
      return false;
    }
    if (filters.hobbyId !== 'all' && !p.hobbyIds.includes(filters.hobbyId)) {
      return false;
    }
    if (filters.moodId !== 'all' && p.moodId !== filters.moodId) {
      return false;
    }
    if (filters.gender !== 'all' && p.gender !== filters.gender) return false;
    if (!matchesAgeBracket(p.age, filters.ageBracket)) return false;
    return true;
  });
}

export function toPatronProfile(
  patron: DiscoverPatron,
  isFollowing: boolean,
): PatronProfile {
  const moodMeta = getMoodMeta(patron.moodId);
  const lookingMeta = getLookingForMeta(patron.lookingForId);
  const hobbyLabels = patron.hobbyIds.map(id => {
    const meta = getHobbyMeta(id);
    return `${meta.emoji} ${meta.shortLabel}`;
  });

  return {
    id: patron.id,
    name: patron.name,
    handle: patron.handle,
    emoji: patron.emoji,
    vipTier: patron.vipTier,
    bio: patron.bio,
    favRooms: patron.favRooms,
    followers: patron.followers + (isFollowing ? 1 : 0),
    following: patron.following,
    giftsReceived: patron.giftsReceived,
    activeRoom: patron.activeRoom,
    isFollowing,
    currentMoodLabel: `${moodMeta.emoji} ${moodMeta.shortLabel}`,
    lookingForLabel: lookingMeta.label,
    hobbies: hobbyLabels,
    languages: patron.languages,
    favoriteAnime: patron.favoriteAnime,
  };
}
