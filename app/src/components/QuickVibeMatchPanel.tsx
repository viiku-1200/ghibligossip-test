/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Private Twilight Salon (1-on-1 Vibe)
 * ══════════════════════════════════════════════════
 * Haute-couture Obsidian & Gold masquerade pairing:
 * - Atmospheric Golden Door hero backdrop & live whisper
 * - Gender preference (Everyone, Femme, Masc, Non-Binary)
 * - Emotional Mood, Concierge Pass (10 Hobbies, Language, Hook)
 * - Private Velvet Lounge with Vibe Sync cards & Mutual Reveal
 */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  ComponentRef,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Animated,
  Image,
  Modal,
} from 'react-native';
import {
  DiscoverPatron,
  GENERAL_ICEBREAKERS,
  getHobbyMeta,
  getMoodMeta,
  HOBBY_CATALOG,
  LANGUAGE_TAGS,
  LIVE_QUEUE_WHISPERS,
  LiveQueueWhisper,
  PatronGender,
  UserVibeProfile,
  VIBE_AMBIENCE_TRACKS,
  VIBE_GENDER_OPTIONS,
  VIBE_HOOK_PRESETS,
  VIBE_MOODS,
  VIBE_SYNC_CARDS,
  VibeGenderPreference,
  VibeSyncCard,
} from '../types/discover';
import { getCurrentUser } from '../services/authService';
import { ALL_CHARACTERS } from '../services/userService';
import { normalizeBackendPatron } from '../services/discoverService';
import {
  connectSocket,
  joinDirectVibeSession,
  joinVibeQueue,
  leaveVibeQueue,
  leaveVibeSession,
  offEvent,
  onEvent,
  requestVibeReveal,
  sendVibeAmbience,
  sendVibeChat,
  sendVibeReaction,
  sendVibeSyncDrop,
  sendVibeSyncPick,
  sendVibeTyping,
  sendVibeVoiceState,
} from '../services/socketService';
import {
  callPeer,
  cleanupWebRTC,
  initWebRTCSignaling,
  requestAudioPermission,
  setLocalMuted,
  startLocalAudio,
} from '../services/webrtcService';

type SessionPhase = 'idle' | 'searching' | 'active';
type ChannelType = 'text' | 'voice';
type RevealState = 'masked' | 'requested' | 'revealed';

interface ChatLine {
  id: string;
  sender: 'me' | 'partner' | 'system' | 'opener' | 'sync';
  text: string;
  time: string;
  openerAuthor?: string;
  syncCard?: VibeSyncCard;
  myPick?: 'A' | 'B';
  partnerPick?: 'A' | 'B';
}

interface MiniActivity {
  id: string;
  label: string;
  myLine: string;
  partnerLine: (partner: DiscoverPatron) => string;
}

interface FloatingBurst {
  id: string;
  emoji: string;
  translateY: Animated.Value;
  opacity: Animated.Value;
  lane: number;
}

interface QuickVibeMatchPanelProps {
  patrons: DiscoverPatron[];
  userVibe: UserVibeProfile;
  followedMap: Record<string, boolean>;
  currentUserGender?: PatronGender;
  liveQueueCount?: number;
  liveWhispers?: LiveQueueWhisper[];
  initialTargetPatron?: DiscoverPatron | null;
  onClearInitialTarget?: () => void;
  onFollowPatron: (patronId: string) => void;
  onInspectPatron: (patron: DiscoverPatron) => void;
  onJoinRoom: (roomId: string, roomName: string) => void;
}

const SESSION_SECONDS = 180;
const DOOR_HERO_HEIGHT = 178;
const REACTION_EMOJIS = ['🔥', '✨', '👏', '😂'];
const GENDER_LABELS: Record<PatronGender, string> = {
  femme: 'Femme',
  masc: 'Masc',
  nonbinary: 'Non-Binary',
};

const GOLDEN_DOOR_ART = require('../metaverse/anime_image/golden_door.jpg');
const ACOUSTIC_LOUNGE_ART = require('../metaverse/anime_image/room_acoustic.jpg');

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function getGenderDisplay(pref: VibeGenderPreference): string {
  const found = VIBE_GENDER_OPTIONS.find(g => g.id === pref);
  return found ? found.label : 'Everyone';
}

function buildPartnerReply(
  partner: DiscoverPatron,
  primaryHobbyId: string,
  userMessage: string,
): string {
  const lower = userMessage.toLowerCase();
  const hobby = getHobbyMeta(primaryHobbyId);

  if (
    lower.includes('sing') ||
    lower.includes('song') ||
    lower.includes('music') ||
    lower.includes('duet') ||
    lower.includes('chorus')
  ) {
    return `"${partner.songAnthem}" has been on repeat all evening — save a duet spot in Velvet Unplugged.`;
  }
  if (
    lower.includes('game') ||
    lower.includes('duo') ||
    lower.includes('valorant') ||
    lower.includes('rank') ||
    lower.includes('play')
  ) {
    return `100% down for calm duo comms — zero tilt, just late-night wins after this timer.`;
  }
  if (
    lower.includes('voice') ||
    lower.includes('acting') ||
    lower.includes('anime') ||
    lower.includes('ghibli')
  ) {
    return `Comfort rewatch is "${partner.favoriteAnime}" ✨ Which scene or line could you recite on cue?`;
  }
  if (
    lower.includes('room') ||
    lower.includes('join') ||
    lower.includes('unmask') ||
    lower.includes('reveal')
  ) {
    const room = partner.activeRoom?.name || hobby.suggestedRoomName;
    return `I'm enjoying this vibe too — tap Request Unmask or let's walk into ${room} together.`;
  }
  return `Love that ${hobby.shortLabel.toLowerCase()} energy — try a Vibe Sync card or let's head into ${
    partner.activeRoom?.name || hobby.suggestedRoomName
  } next.`;
}

function getDynamicActivities(hobbyIds: string[]): MiniActivity[] {
  const activities: MiniActivity[] = [];

  if (hobbyIds.includes('singing') || hobbyIds.includes('music_dj')) {
    activities.push({
      id: 'lyric',
      label: 'Drop Lyric',
      myLine: '🎤 What song chorus makes you stop everything and sing along?',
      partnerLine: p =>
        `Right now "${p.songAnthem}" is stuck in my head — let’s sing in ${p.favRooms[0]}.`,
    });
  }
  if (hobbyIds.includes('gaming')) {
    activities.push({
      id: 'gamer',
      label: 'Duo Check',
      myLine: '🎮 Sweat ranked queue or relaxed co-op chaos tonight?',
      partnerLine: p =>
        `Chill comms & zero tilt always — let’s squad up in ${
          p.activeRoom?.name || 'The Galaxy Lobby'
        }!`,
    });
  }
  if (hobbyIds.includes('voice_acting') || hobbyIds.includes('comedy')) {
    activities.push({
      id: 'voicedare',
      label: 'Voice Dare',
      myLine: '🎭 Deliver your sharpest 1-liner or dramatic anime villain line!',
      partnerLine: () =>
        'Give me 3 seconds to warm up my villain voice 😂 You go first!',
    });
  }
  if (activities.length === 0) {
    activities.push({
      id: 'anime',
      label: 'Comfort Pick',
      myLine: '🎬 Which anime world could you stay inside for an entire week?',
      partnerLine: p =>
        `Easily "${p.favoriteAnime}" — nothing beats its midnight atmosphere.`,
    });
  }

  activities.push({
    id: 'truths',
    label: '2 Truths 1 Lie',
    myLine:
      '✦ 2 Truths & 1 Lie: 1) Binged 14 eps at 3 AM  2) Undefeated in Spin the Bottle  3) Sang solo on stage',
    partnerLine: () =>
      'Calling #2 the lie immediately — nobody stays undefeated once Spin the Bottle starts!',
  });

  return activities;
}

export default function QuickVibeMatchPanel({
  patrons,
  userVibe,
  followedMap,
  currentUserGender = 'nonbinary',
  liveQueueCount = 0,
  liveWhispers,
  initialTargetPatron,
  onClearInitialTarget,
  onFollowPatron,
  onInspectPatron,
  onJoinRoom,
}: QuickVibeMatchPanelProps) {
  const [selectedGender, setSelectedGender] = useState<VibeGenderPreference>('all');
  const [selectedMoodId, setSelectedMoodId] = useState<string>(userVibe.moodId);
  const [selectedHobbies, setSelectedHobbies] = useState<string[]>(
    userVibe.hobbyIds.length > 0 ? userVibe.hobbyIds.slice(0, 2) : ['singing'],
  );
  const [selectedLang, setSelectedLang] = useState<string>(
    userVibe.languages[0] || 'Any',
  );
  const [vibeHook, setVibeHook] = useState<string>('');
  const [channelType, setChannelType] = useState<ChannelType>('text');
  const [curateVisible, setCurateVisible] = useState<boolean>(false);

  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [searchStage, setSearchStage] = useState<0 | 1>(0);
  const [whisperIdx, setWhisperIdx] = useState<number>(0);

  const [matchedPartner, setMatchedPartner] = useState<DiscoverPatron | null>(null);
  const [matchedSummary, setMatchedSummary] = useState<string>('');
  const [maskNumber, setMaskNumber] = useState<number>(307);
  const [revealState, setRevealState] = useState<RevealState>('masked');
  const [micActive, setMicActive] = useState<boolean>(false);
  const [ambienceIdx, setAmbienceIdx] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(SESSION_SECONDS);
  const [promptIndex, setPromptIndex] = useState<number>(0);
  const [syncCursor, setSyncCursor] = useState<number>(0);
  const [partnerTyping, setPartnerTyping] = useState<boolean>(false);
  const [draft, setDraft] = useState<string>('');
  const [messages, setMessages] = useState<ChatLine[]>([]);
  const [floatingBursts, setFloatingBursts] = useState<FloatingBurst[]>([]);

  // Live Socket.IO + WebRTC 1-on-1 Session State
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  const [isLivePeer, setIsLivePeer] = useState<boolean>(false);
  const [partnerRequestedReveal, setPartnerRequestedReveal] = useState<boolean>(false);
  const [remoteMicActive, setRemoteMicActive] = useState<boolean>(false);
  const [queueWaitCount, setQueueWaitCount] = useState<number>(liveQueueCount);
  const [remoteWhispers, setRemoteWhispers] = useState<LiveQueueWhisper[]>(
    liveWhispers || [],
  );

  const heroBreathAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const liveDotAnim = useRef(new Animated.Value(1)).current;
  const waveAnim = useRef(new Animated.Value(0.35)).current;

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchStageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  const phaseRef = useRef<SessionPhase>(phase);
  phaseRef.current = phase;
  const sessionIdRef = useRef<string | null>(liveSessionId);
  sessionIdRef.current = liveSessionId;
  const isLivePeerRef = useRef<boolean>(isLivePeer);
  isLivePeerRef.current = isLivePeer;
  const matchedPartnerRef = useRef<DiscoverPatron | null>(matchedPartner);
  matchedPartnerRef.current = matchedPartner;
  const selectedHobbiesRef = useRef<string[]>(selectedHobbies);
  selectedHobbiesRef.current = selectedHobbies;
  const selectedMoodRef = useRef<string>(selectedMoodId);
  selectedMoodRef.current = selectedMoodId;
  const vibeHookRef = useRef<string>(vibeHook);
  vibeHookRef.current = vibeHook;

  useEffect(() => {
    setQueueWaitCount(liveQueueCount);
  }, [liveQueueCount]);

  useEffect(() => {
    if (Array.isArray(liveWhispers)) {
      setRemoteWhispers(liveWhispers);
    }
  }, [liveWhispers]);

  const clearAllTimers = useCallback(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (searchStageTimerRef.current) clearTimeout(searchStageTimerRef.current);
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }, []);

  const primaryHobby = getHobbyMeta(selectedHobbies[0] || 'singing');
  const currentAmbience = VIBE_AMBIENCE_TRACKS[ambienceIdx % VIBE_AMBIENCE_TRACKS.length];

  const matchingWhispers = useMemo(() => {
    const source =
      remoteWhispers.length > 0 ? remoteWhispers : LIVE_QUEUE_WHISPERS;
    if (selectedGender === 'all') return source;
    const filtered = source.filter(w => w.gender === selectedGender);
    return filtered.length > 0 ? filtered : source;
  }, [selectedGender, remoteWhispers]);

  const currentWhisper = matchingWhispers[whisperIdx % matchingWhispers.length];

  const activePrompts = useMemo(() => {
    const hobbyPrompts: string[] = [];
    selectedHobbies.forEach(hid => {
      hobbyPrompts.push(...getHobbyMeta(hid).prompts);
    });
    return [...hobbyPrompts, ...GENERAL_ICEBREAKERS];
  }, [selectedHobbies]);

  const relevantActivities = useMemo(
    () => getDynamicActivities(selectedHobbies),
    [selectedHobbies],
  );

  const prioritizedSyncCards = useMemo(() => {
    const matching = VIBE_SYNC_CARDS.filter(
      c => selectedHobbies.includes(c.hobbyId) || c.hobbyId === 'general',
    );
    return matching.length > 0 ? matching : VIBE_SYNC_CARDS;
  }, [selectedHobbies]);

  const spawnBurst = useCallback((emoji: string, laneOffset = 0) => {
    const id = `burst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const translateY = new Animated.Value(0);
    const opacity = new Animated.Value(1);
    const lane = laneOffset % 3;

    setFloatingBursts(prev => [...prev.slice(-5), { id, emoji, translateY, opacity, lane }]);

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -150,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 1200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setFloatingBursts(prev => prev.filter(item => item.id !== id));
    });
  }, []);

  const startSessionWithPatron = useCallback(
    (
      patron: DiscoverPatron,
      alreadyRevealed: boolean,
      hobbies: string[],
      moodId: string,
      mode: ChannelType,
      customReason: string,
      myOpeningHook: string,
      options?: { skipGreeting?: boolean },
    ) => {
      const chosenHobby = getHobbyMeta(hobbies[0] || patron.hobbyIds[0] || 'singing');
      const partnerMood = getMoodMeta(patron.moodId);
      const roomName = patron.activeRoom?.name || chosenHobby.suggestedRoomName;
      const computedMaskNum = 200 + ((patron.name.length * 41) % 799);
      const personaAlias = `${partnerMood.maskPersona} #${computedMaskNum}`;

      const initialThread: ChatLine[] = [
        {
          id: 'sys_start',
          sender: 'system',
          text: alreadyRevealed
            ? `Private Suite with ${patron.name} · Break the ice before entering ${roomName}`
            : `${customReason} · Veiled behind masks until mutual reveal`,
          time: 'Now',
        },
      ];

      if (patron.vibeHook) {
        initialThread.push({
          id: 'opener_partner',
          sender: 'opener',
          openerAuthor: alreadyRevealed ? `${patron.name}’s Note` : `${personaAlias}’s Note`,
          text: patron.vibeHook,
          time: 'Now',
        });
      }

      if (myOpeningHook.trim()) {
        initialThread.push({
          id: 'opener_me',
          sender: 'opener',
          openerAuthor: 'Your Pass Note',
          text: myOpeningHook.trim(),
          time: 'Now',
        });
      }

      if (!options?.skipGreeting) {
        initialThread.push({
          id: 'partner_open',
          sender: 'partner',
          text: `Evening ✦ Caught your ${getMoodMeta(moodId).shortLabel.toLowerCase()} + ${chosenHobby.shortLabel.toLowerCase()} pass.`,
          time: 'Now',
        });
      }

      setMatchedPartner(patron);
      setMatchedSummary(customReason);
      setMaskNumber(computedMaskNum);
      setRevealState(alreadyRevealed ? 'revealed' : 'masked');
      setPartnerRequestedReveal(false);
      setRemoteMicActive(mode === 'voice');
      setMicActive(mode === 'voice');
      setSecondsLeft(SESSION_SECONDS);
      setPromptIndex(0);
      setSyncCursor(0);
      setPartnerTyping(false);
      setMessages(initialThread);
      setPhase('active');
    },
    [],
  );

  // Real-time Socket.IO Queue, Live 1-on-1 Session & WebRTC Voice Lifecycle
  useEffect(() => {
    connectSocket();

    const startVoiceSession = async (
      roomId: string,
      isInitiator: boolean,
      peerSocketId?: string,
      sessionId?: string,
    ) => {
      const granted = await requestAudioPermission();
      if (!granted) return;
      initWebRTCSignaling(roomId);
      await startLocalAudio();
      if (sessionId) {
        sendVibeVoiceState(sessionId, true, 'voice');
      }
      if (isInitiator && peerSocketId) {
        setTimeout(() => {
          callPeer(peerSocketId);
        }, 450);
      }
    };

    const onQueueStats = (stats: { queueCount?: number; whispers?: LiveQueueWhisper[] }) => {
      if (typeof stats?.queueCount === 'number') {
        setQueueWaitCount(stats.queueCount);
      }
      if (Array.isArray(stats?.whispers)) {
        setRemoteWhispers(stats.whispers);
      }
    };

    const onMatched = (payload: any) => {
      if (!payload?.sessionId || !payload?.partner) return;
      clearAllTimers();
      const livePatron = normalizeBackendPatron(payload.partner);
      const effectiveChannel: ChannelType =
        payload.channelType === 'voice' ? 'voice' : 'text';

      setLiveSessionId(payload.sessionId);
      setIsLivePeer(true);
      setChannelType(effectiveChannel);

      startSessionWithPatron(
        livePatron,
        false,
        selectedHobbiesRef.current,
        selectedMoodRef.current,
        effectiveChannel,
        `${payload.reason || 'Live Sanctuary Match'} · Real Spirit`,
        vibeHookRef.current,
        { skipGreeting: true },
      );

      if (effectiveChannel === 'voice' && payload.roomId) {
        startVoiceSession(
          payload.roomId,
          Boolean(payload.isInitiator),
          payload.peerSocketId,
          payload.sessionId,
        ).catch(() => {});
      }
    };

    const onPeerReady = (payload: {
      sessionId?: string;
      roomId?: string;
      peerSocketId?: string;
    }) => {
      if (!payload?.sessionId || !payload?.roomId || !payload?.peerSocketId) return;
      setLiveSessionId(payload.sessionId);
      setIsLivePeer(true);
      startVoiceSession(payload.roomId, true, payload.peerSocketId, payload.sessionId).catch(
        () => {},
      );
    };

    const onChat = (payload: { sessionId?: string; message?: ChatLine }) => {
      if (!payload?.message || payload.sessionId !== sessionIdRef.current) return;
      setPartnerTyping(false);
      const incoming: ChatLine = {
        id: payload.message.id || `p_${Date.now()}`,
        sender: 'partner',
        text: payload.message.text,
        time: payload.message.time || 'Now',
      };
      setMessages(prev =>
        prev.some(m => m.id === incoming.id) ? prev : [...prev, incoming],
      );
    };

    const onTyping = (payload: { sessionId?: string; isTyping?: boolean }) => {
      if (payload?.sessionId !== sessionIdRef.current) return;
      setPartnerTyping(Boolean(payload.isTyping));
    };

    const onReaction = (payload: { sessionId?: string; emoji?: string }) => {
      if (payload?.sessionId !== sessionIdRef.current || !payload.emoji) return;
      spawnBurst(payload.emoji, Math.floor(Math.random() * 3));
    };

    const onAmbience = (payload: {
      sessionId?: string;
      track?: { id?: string; emoji?: string; label?: string };
    }) => {
      if (payload?.sessionId !== sessionIdRef.current || !payload.track) return;
      const foundIdx = VIBE_AMBIENCE_TRACKS.findIndex(t => t.id === payload.track?.id);
      if (foundIdx >= 0) setAmbienceIdx(foundIdx);
      setMessages(prev => [
        ...prev,
        {
          id: `amb_remote_${Date.now()}`,
          sender: 'system',
          text: `🎵 Partner switched suite ambience to ${payload.track?.emoji || ''} ${payload.track?.label || ''}`,
          time: 'Now',
        },
      ]);
    };

    const onSyncDrop = (payload: {
      sessionId?: string;
      card?: VibeSyncCard;
      msgId?: string;
    }) => {
      if (
        payload?.sessionId !== sessionIdRef.current ||
        !payload.card ||
        !payload.msgId
      ) {
        return;
      }
      setMessages(prev =>
        prev.some(m => m.id === payload.msgId)
          ? prev
          : [
              ...prev,
              {
                id: payload.msgId!,
                sender: 'sync',
                text: payload.card!.question,
                time: 'Now',
                syncCard: payload.card,
              },
            ],
      );
    };

    const onSyncPick = (payload: {
      sessionId?: string;
      msgId?: string;
      pick?: 'A' | 'B';
    }) => {
      if (
        payload?.sessionId !== sessionIdRef.current ||
        !payload.msgId ||
        !payload.pick
      ) {
        return;
      }
      setMessages(prev =>
        prev.map(m => {
          if (m.id !== payload.msgId) return m;
          if (m.myPick) {
            const matched = m.myPick === payload.pick;
            spawnBurst(matched ? '✨' : '😂', matched ? 0 : 1);
          }
          return { ...m, partnerPick: payload.pick };
        }),
      );
    };

    const onRevealRequested = (payload: { sessionId?: string }) => {
      if (payload?.sessionId !== sessionIdRef.current) return;
      setPartnerRequestedReveal(true);
      setMessages(prev => [
        ...prev,
        {
          id: `sys_preq_${Date.now()}`,
          sender: 'system',
          text: '🎭 Your masked partner wants to unmask! Tap ACCEPT UNMASK below to reveal both identities.',
          time: 'Now',
        },
      ]);
    };

    const onRevealed = (payload: { sessionId?: string }) => {
      if (payload?.sessionId !== sessionIdRef.current) return;
      setPartnerRequestedReveal(false);
      setRevealState('revealed');
      spawnBurst('🎭', 0);
      spawnBurst('✨', 2);
      const partnerSnap = matchedPartnerRef.current;
      setMessages(prev => [
        ...prev,
        {
          id: `sys_prev_${Date.now()}`,
          sender: 'system',
          text: partnerSnap
            ? `✧ Masks Lifted · Meet ${partnerSnap.emoji} ${partnerSnap.name} (${partnerSnap.handle})`
            : '✧ Mutual Unmask Complete!',
          time: 'Now',
        },
      ]);
    };

    const onVoiceState = (payload: { sessionId?: string; micActive?: boolean }) => {
      if (payload?.sessionId !== sessionIdRef.current) return;
      setRemoteMicActive(Boolean(payload.micActive));
    };

    const onPartnerLeft = (payload: { sessionId?: string; reason?: string }) => {
      if (payload?.sessionId !== sessionIdRef.current) return;
      cleanupWebRTC();
      setIsLivePeer(false);
      setRemoteMicActive(false);
      setMessages(prev => [
        ...prev,
        {
          id: `sys_left_${Date.now()}`,
          sender: 'system',
          text: `🚪 ${payload.reason || 'Partner stepped out of the Private Salon.'}`,
          time: 'Now',
        },
      ]);
    };

    onEvent('vibe-queue-stats', onQueueStats);
    onEvent('vibe-queued', onQueueStats);
    onEvent('vibe-matched', onMatched);
    onEvent('vibe-peer-ready', onPeerReady);
    onEvent('vibe-chat', onChat);
    onEvent('vibe-typing', onTyping);
    onEvent('vibe-reaction', onReaction);
    onEvent('vibe-ambience', onAmbience);
    onEvent('vibe-sync-drop', onSyncDrop);
    onEvent('vibe-sync-pick', onSyncPick);
    onEvent('vibe-reveal-requested', onRevealRequested);
    onEvent('vibe-revealed', onRevealed);
    onEvent('vibe-voice-state', onVoiceState);
    onEvent('vibe-partner-left', onPartnerLeft);

    return () => {
      offEvent('vibe-queue-stats', onQueueStats);
      offEvent('vibe-queued', onQueueStats);
      offEvent('vibe-matched', onMatched);
      offEvent('vibe-peer-ready', onPeerReady);
      offEvent('vibe-chat', onChat);
      offEvent('vibe-typing', onTyping);
      offEvent('vibe-reaction', onReaction);
      offEvent('vibe-ambience', onAmbience);
      offEvent('vibe-sync-drop', onSyncDrop);
      offEvent('vibe-sync-pick', onSyncPick);
      offEvent('vibe-reveal-requested', onRevealRequested);
      offEvent('vibe-revealed', onRevealed);
      offEvent('vibe-voice-state', onVoiceState);
      offEvent('vibe-partner-left', onPartnerLeft);
      leaveVibeQueue();
      if (sessionIdRef.current) {
        leaveVibeSession(sessionIdRef.current);
      }
      cleanupWebRTC();
    };
  }, [clearAllTimers, spawnBurst, startSessionWithPatron]);

  // Direct invitation from Swipe Deck match celebration
  useEffect(() => {
    if (!initialTargetPatron) return;
    clearAllTimers();
    const patronHobbies =
      initialTargetPatron.hobbyIds.length > 0
        ? initialTargetPatron.hobbyIds.slice(0, 2)
        : ['singing'];
    setSelectedHobbies(patronHobbies);
    setSelectedMoodId(initialTargetPatron.moodId);
    setChannelType('voice');

    const me = getCurrentUser();
    const pair = [String(me._id), String(initialTargetPatron.id)].sort();
    const directSid = `direct_${pair[0]}__${pair[1]}`;
    const isVerified = Boolean(initialTargetPatron.isVerifiedUser);

    setLiveSessionId(isVerified ? directSid : null);
    setIsLivePeer(isVerified);

    if (isVerified) {
      const charEmoji =
        ALL_CHARACTERS.find(c => c.id === me.selectedCharacter)?.emoji || '✨';
      joinDirectVibeSession(initialTargetPatron.id, {
        id: me._id,
        name: me.name,
        emoji: charEmoji,
        moodId: userVibe.moodId,
        hobbyIds: patronHobbies,
      });
    }

    startSessionWithPatron(
      initialTargetPatron,
      true,
      patronHobbies,
      initialTargetPatron.moodId,
      'voice',
      `Direct invite · ${initialTargetPatron.name}`,
      vibeHook,
      { skipGreeting: isVerified },
    );
    onClearInitialTarget?.();
  }, [
    initialTargetPatron,
    clearAllTimers,
    onClearInitialTarget,
    startSessionWithPatron,
    vibeHook,
    userVibe.moodId,
  ]);

  // Breathing animation for Golden Door backdrop & emerald pulse
  useEffect(() => {
    if (phase !== 'idle') {
      liveDotAnim.setValue(1);
      heroBreathAnim.setValue(1);
      return;
    }

    const whisperTimer = setInterval(() => {
      setWhisperIdx(prev => prev + 1);
    }, 3800);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(liveDotAnim, { toValue: 0.35, duration: 950, useNativeDriver: true }),
        Animated.timing(liveDotAnim, { toValue: 1, duration: 950, useNativeDriver: true }),
      ]),
    );
    pulseLoop.start();

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heroBreathAnim, { toValue: 1.05, duration: 7000, useNativeDriver: true }),
        Animated.timing(heroBreathAnim, { toValue: 1, duration: 7000, useNativeDriver: true }),
      ]),
    );
    breathLoop.start();

    return () => {
      clearInterval(whisperTimer);
      pulseLoop.stop();
      breathLoop.stop();
    };
  }, [phase, liveDotAnim, heroBreathAnim]);

  useEffect(() => {
    if (phase !== 'searching') {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulseAnim]);

  useEffect(() => {
    if (phase !== 'active' || channelType !== 'voice' || !micActive) {
      waveAnim.setValue(0.35);
      return;
    }
    const eqLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, { toValue: 1, duration: 360, useNativeDriver: true }),
        Animated.timing(waveAnim, { toValue: 0.4, duration: 360, useNativeDriver: true }),
      ]),
    );
    eqLoop.start();
    return () => eqLoop.stop();
  }, [phase, channelType, micActive, waveAnim]);

  useEffect(() => {
    if (phase !== 'active' || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [phase, secondsLeft]);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const toggleHobby = (hobbyId: string) => {
    setSelectedHobbies(prev => {
      if (prev.includes(hobbyId)) {
        return prev.length > 1 ? prev.filter(id => id !== hobbyId) : prev;
      }
      if (prev.length >= 2) {
        return [prev[1], hobbyId];
      }
      return [...prev, hobbyId];
    });
  };

  const applyLiveWhisper = () => {
    setSelectedMoodId(currentWhisper.moodId);
    setSelectedHobbies([currentWhisper.hobbyId]);
    const firstLang = currentWhisper.lang.split(' ')[0];
    if (firstLang) {
      setSelectedLang(firstLang);
    }
    setVibeHook(`Answering "${currentWhisper.maskTitle}" — ready when you are.`);
  };

  const handleStartSearch = () => {
    clearAllTimers();
    setIsLivePeer(false);
    setLiveSessionId(null);
    setSearchStage(0);
    setPhase('searching');

    const me = getCurrentUser();
    const charEmoji =
      ALL_CHARACTERS.find(c => c.id === me.selectedCharacter)?.emoji || '✨';
    const rawHandle = me.username
      ? me.username.startsWith('@')
        ? me.username
        : `@${me.username}`
      : `@${(me.name || 'patron').toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    joinVibeQueue({
      userId: me._id,
      name: me.name || 'Ghibli Patron',
      handle: rawHandle,
      emoji: charEmoji,
      avatarUrl: me.avatar || '',
      vipTier: me.vipTier || 'NONE',
      age: userVibe.age || 22,
      myGender: currentUserGender || userVibe.gender || 'nonbinary',
      genderPref: selectedGender,
      moodId: selectedMoodId,
      hobbyIds: selectedHobbies,
      lang: selectedLang,
      favoriteAnime: userVibe.comfortAnime || 'Spirited Away',
      vibeHook,
      channelType,
    });

    searchStageTimerRef.current = setTimeout(() => {
      setSearchStage(1);
    }, 1200);

    // Concierge fallback if no second real user enters queue within 7 seconds
    searchTimerRef.current = setTimeout(() => {
      if (phaseRef.current !== 'searching') return;
      leaveVibeQueue();
      setIsLivePeer(false);
      setLiveSessionId(null);

      const genderPool =
        selectedGender === 'all'
          ? patrons
          : patrons.filter(p => p.gender === selectedGender);
      const searchPool = genderPool.length > 0 ? genderPool : patrons;

      const ranked = [...searchPool]
        .map(p => {
          const shared = p.hobbyIds.filter(h => selectedHobbies.includes(h));
          const langScore =
            selectedLang === 'Any' ? 2 : p.languages.includes(selectedLang) ? 4 : -2;
          const moodScore = p.moodId === selectedMoodId ? 3 : 0;
          const onlineBonus = p.isOnline ? 3 : 0;
          const total = shared.length * 5 + langScore + moodScore + onlineBonus;
          return { p, total, shared };
        })
        .sort((a, b) => b.total - a.total);

      const topPool = ranked.slice(0, Math.min(2, ranked.length));
      const chosenEntry =
        topPool[Math.floor(Math.random() * topPool.length)] || ranked[0];

      if (chosenEntry?.p) {
        const p = chosenEntry.p;
        const genderTag = GENDER_LABELS[p.gender];
        const sharedNames = chosenEntry.shared
          .slice(0, 2)
          .map(id => getHobbyMeta(id).shortLabel);
        const langTag =
          selectedLang !== 'Any' && p.languages.includes(selectedLang)
            ? ` · ${selectedLang}`
            : '';
        const reasonText =
          sharedNames.length > 0
            ? `${genderTag} · ${sharedNames.join(' & ')}${langTag} · Concierge`
            : `${genderTag} · ${getMoodMeta(p.moodId).shortLabel}${langTag} · Concierge`;

        startSessionWithPatron(
          p,
          false,
          selectedHobbies,
          selectedMoodId,
          channelType,
          reasonText,
          vibeHook,
        );
      } else {
        setPhase('idle');
      }
    }, 7000);
  };

  const handleCancelSearch = () => {
    clearAllTimers();
    leaveVibeQueue();
    setPhase('idle');
  };

  const handleEndSession = () => {
    clearAllTimers();
    if (isLivePeerRef.current && sessionIdRef.current) {
      leaveVibeSession(sessionIdRef.current);
    }
    cleanupWebRTC();
    setIsLivePeer(false);
    setLiveSessionId(null);
    setPartnerRequestedReveal(false);
    setRemoteMicActive(false);
    setPhase('idle');
    setMatchedPartner(null);
    setPartnerTyping(false);
    setMessages([]);
    setFloatingBursts([]);
  };

  const queuePartnerTextReply = (replyText: string, delayMs = 850) => {
    setPartnerTyping(true);
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    replyTimerRef.current = setTimeout(() => {
      setPartnerTyping(false);
      setMessages(prev => [
        ...prev,
        {
          id: `p_${Date.now()}`,
          sender: 'partner',
          text: replyText,
          time: 'Just now',
        },
      ]);
    }, delayMs);
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeTyping(sessionIdRef.current, val.trim().length > 0);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (val.trim().length > 0) {
        typingTimerRef.current = setTimeout(() => {
          if (sessionIdRef.current) {
            sendVibeTyping(sessionIdRef.current, false);
          }
        }, 1800);
      }
    }
  };

  const handleSendMessage = () => {
    const clean = draft.trim();
    if (!clean || !matchedPartner) return;

    const msgId = `m_${Date.now()}_${Math.floor(10 + Math.random() * 89)}`;
    const timeLabel = formatTimer(secondsLeft);

    setMessages(prev => [
      ...prev,
      {
        id: msgId,
        sender: 'me',
        text: clean,
        time: timeLabel,
      },
    ]);
    setDraft('');

    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeTyping(sessionIdRef.current, false);
      sendVibeChat(sessionIdRef.current, {
        id: msgId,
        text: clean,
        time: timeLabel,
      });
      return;
    }

    const reply = buildPartnerReply(
      matchedPartner,
      selectedHobbies[0] || 'singing',
      clean,
    );
    queuePartnerTextReply(reply, 900);
  };

  const handleCycleAmbience = () => {
    const nextIdx = (ambienceIdx + 1) % VIBE_AMBIENCE_TRACKS.length;
    const track = VIBE_AMBIENCE_TRACKS[nextIdx];
    setAmbienceIdx(nextIdx);
    setMessages(prev => [
      ...prev,
      {
        id: `amb_${Date.now()}`,
        sender: 'system',
        text: `🎵 Suite ambience switched to ${track.emoji} ${track.label}`,
        time: 'Now',
      },
    ]);
    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeAmbience(sessionIdRef.current, track);
    }
  };

  const handleDropSyncCard = () => {
    if (!matchedPartner) return;
    const card = prioritizedSyncCards[syncCursor % prioritizedSyncCards.length];
    const msgId = `sync_${Date.now()}_${Math.floor(10 + Math.random() * 89)}`;
    setSyncCursor(prev => prev + 1);
    setMessages(prev => [
      ...prev,
      {
        id: msgId,
        sender: 'sync',
        text: card.question,
        time: formatTimer(secondsLeft),
        syncCard: card,
      },
    ]);
    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeSyncDrop(sessionIdRef.current, card, msgId);
    }
  };

  const handleSyncPick = (msgId: string, pick: 'A' | 'B') => {
    setMessages(prev =>
      prev.map(m => {
        if (m.id !== msgId) return m;
        if (m.partnerPick && isLivePeerRef.current) {
          const synced = m.partnerPick === pick;
          spawnBurst(synced ? '✨' : '😂', synced ? 0 : 1);
        }
        return { ...m, myPick: pick };
      }),
    );

    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeSyncPick(sessionIdRef.current, msgId, pick);
      return;
    }

    setPartnerTyping(true);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);

    syncTimerRef.current = setTimeout(() => {
      setPartnerTyping(false);
      const partnerChoice: 'A' | 'B' =
        Math.random() < 0.65 ? pick : pick === 'A' ? 'B' : 'A';
      const synced = partnerChoice === pick;

      setMessages(prev =>
        prev.map(m =>
          m.id === msgId ? { ...m, partnerPick: partnerChoice } : m,
        ),
      );
      spawnBurst(synced ? '✨' : '😂', synced ? 0 : 1);
    }, 680);
  };

  const triggerMiniActivity = (activity: MiniActivity) => {
    if (!matchedPartner) return;
    const msgId = `act_${Date.now()}`;
    const timeLabel = formatTimer(secondsLeft);
    setMessages(prev => [
      ...prev,
      {
        id: msgId,
        sender: 'me',
        text: activity.myLine,
        time: timeLabel,
      },
    ]);
    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeChat(sessionIdRef.current, {
        id: msgId,
        text: activity.myLine,
        time: timeLabel,
      });
      return;
    }
    queuePartnerTextReply(activity.partnerLine(matchedPartner), 920);
  };

  const handleQuickBurst = (emoji: string, idx: number) => {
    spawnBurst(emoji, idx);
    if (isLivePeerRef.current && sessionIdRef.current) {
      sendVibeReaction(sessionIdRef.current, emoji);
      return;
    }
    if (Math.random() < 0.55) {
      setTimeout(() => spawnBurst(emoji, (idx + 1) % 3), 380);
    }
  };

  const handleToggleVoiceMic = async () => {
    const nextMic = !micActive;
    setMicActive(nextMic);
    if (!isLivePeerRef.current) return;

    if (nextMic) {
      const ok = await requestAudioPermission();
      if (ok) {
        await startLocalAudio();
        setLocalMuted(false);
      }
    } else {
      setLocalMuted(true);
    }

    if (sessionIdRef.current) {
      sendVibeVoiceState(sessionIdRef.current, nextMic, channelType);
    }
  };

  const handleUnmaskAction = () => {
    if (!matchedPartner) return;

    if (revealState === 'masked') {
      if (isLivePeerRef.current && sessionIdRef.current) {
        setRevealState(partnerRequestedReveal ? 'revealed' : 'requested');
        if (!partnerRequestedReveal) {
          setMessages(prev => [
            ...prev,
            {
              id: `sys_req_${Date.now()}`,
              sender: 'system',
              text: '🎭 Unmask invitation sent — awaiting partner confirmation…',
              time: 'Now',
            },
          ]);
        }
        requestVibeReveal(sessionIdRef.current);
        return;
      }

      setRevealState('requested');
      setMessages(prev => [
        ...prev,
        {
          id: `sys_req_${Date.now()}`,
          sender: 'system',
          text: '🎭 Unmask invitation sent — awaiting mutual consent…',
          time: 'Now',
        },
      ]);

      const partnerSnap = matchedPartner;
      if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
      revealTimerRef.current = setTimeout(() => {
        setRevealState('revealed');
        if (!followedMap[partnerSnap.id]) {
          onFollowPatron(partnerSnap.id);
        }
        spawnBurst('🎭', 0);
        spawnBurst('✨', 2);
        setMessages(prev => [
          ...prev,
          {
            id: `sys_rev_${Date.now()}`,
            sender: 'system',
            text: `✧ Masks Lifted · Meet ${partnerSnap.emoji} ${partnerSnap.name} (${partnerSnap.handle})`,
            time: 'Now',
          },
        ]);
      }, 1150);
      return;
    }

    if (revealState === 'revealed' && !followedMap[matchedPartner.id]) {
      onFollowPatron(matchedPartner.id);
    }
  };

  const targetRoom = matchedPartner?.activeRoom || {
    id: primaryHobby.suggestedRoomId,
    name: primaryHobby.suggestedRoomName,
  };

  const langChoices = ['Any', ...LANGUAGE_TAGS.slice(0, 4)];

  // ══════════════════════════════════════════════
  // PHASE 1: LUXURY SANCTUARY THRESHOLD LAUNCHER
  // ══════════════════════════════════════════════
  if (phase === 'idle') {
    const activeMood = getMoodMeta(selectedMoodId);
    const whisperHobby = getHobbyMeta(currentWhisper.hobbyId);
    const hobbySummaryLabel = selectedHobbies
      .map(id => `${getHobbyMeta(id).emoji} ${getHobbyMeta(id).shortLabel}`)
      .join('  ·  ');

    return (
      <View style={styles.idleWrap}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Cinematic Golden Door Hero Frame */}
          <View style={styles.doorHero}>
            <Animated.Image
              source={GOLDEN_DOOR_ART}
              style={[
                styles.doorHeroImg,
                { transform: [{ scale: heroBreathAnim }] },
              ]}
              resizeMode="cover"
            />
            <View style={styles.doorScrimTop} />
            <View style={styles.doorScrimMid} />
            <View style={styles.doorScrimBottom} />

            {/* Top Glass Status + Format Toggle */}
            <View style={styles.heroBarRow}>
              <View style={styles.statusGlassPill}>
                <Animated.View
                  style={[styles.liveDotEmerald, { opacity: liveDotAnim }]}
                />
                <Text style={styles.statusGlassText}>
                  {queueWaitCount > 0 ? `${queueWaitCount} WAITING LIVE` : 'LIVE SALON READY'}
                </Text>
              </View>

              <View style={styles.formatSegWrap}>
                {[
                  { id: 'text' as ChannelType, label: '💬 Text' },
                  { id: 'voice' as ChannelType, label: '🎙️ Voice' },
                ].map(ch => {
                  const active = channelType === ch.id;
                  return (
                    <TouchableOpacity
                      key={ch.id}
                      style={[
                        styles.formatSegBtn,
                        active && styles.formatSegBtnActive,
                      ]}
                      onPress={() => setChannelType(ch.id)}
                    >
                      <Text
                        style={[
                          styles.formatSegText,
                          active && styles.formatSegTextActive,
                        ]}
                      >
                        {ch.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Editorial Centerpiece */}
            <View style={styles.editorialCenter}>
              <Text style={styles.heroEyebrow}>PRIVATE MASQUERADE · 3 MIN</Text>
              <Text style={styles.heroTitle}>Twilight Salon</Text>
              <View style={styles.ornamentRow}>
                <View style={styles.ornamentLine} />
                <Text style={styles.ornamentStar}>✧</Text>
                <View style={styles.ornamentLine} />
              </View>
            </View>

            {/* Tappable Whisper Ribbon */}
            <TouchableOpacity
              style={styles.whisperGlassBar}
              onPress={applyLiveWhisper}
              activeOpacity={0.85}
            >
              <Text style={styles.whisperTextLine} numberOfLines={1}>
                “{currentWhisper.hook}”
              </Text>
              <Text style={styles.whisperMetaLine}>
                {currentWhisper.maskTitle} · {whisperHobby.shortLabel} ↗
              </Text>
            </TouchableOpacity>
          </View>

          {/* Bespoke Concierge Pass Deck */}
          <View style={styles.conciergeCard}>
            <View style={styles.deckTopGlint} />

            {/* 1. Gender Preference Rail */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionEyebrow}>MATCH PREFERENCE</Text>
              <Text style={styles.sectionGoldHint}>
                {getGenderDisplay(selectedGender)}
              </Text>
            </View>
            <View style={styles.genderRail}>
              {VIBE_GENDER_OPTIONS.map(opt => {
                const active = selectedGender === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.genderTab, active && styles.genderTabActive]}
                    onPress={() => setSelectedGender(opt.id)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.genderTabText,
                        active && styles.genderTabTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 2. Tonight's Mood Energy */}
            <Text style={styles.sectionEyebrow}>TONIGHT’S ENERGY</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.moodScroll}
              contentContainerStyle={styles.moodScrollContent}
            >
              {VIBE_MOODS.map(m => {
                const active = selectedMoodId === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[styles.moodPill, active && styles.moodPillActive]}
                    onPress={() => setSelectedMoodId(m.id)}
                  >
                    <Text
                      style={[
                        styles.moodPillText,
                        active && styles.moodPillTextActive,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* 3. Sculpted Salon Pass Row (Opens Curate Modal) */}
            <Text style={styles.sectionEyebrow}>YOUR SALON PASS & OPENER</Text>
            <TouchableOpacity
              style={styles.passRowCard}
              onPress={() => setCurateVisible(true)}
              activeOpacity={0.85}
            >
              <View style={styles.passLeftCol}>
                <Text style={styles.passTitleLine} numberOfLines={1}>
                  {hobbySummaryLabel}  ·  🌐 {selectedLang}
                </Text>
                <Text style={styles.passSubLine} numberOfLines={1}>
                  {vibeHook.trim()
                    ? `“${vibeHook.trim()}”`
                    : 'Tune interests, language & custom opener'}
                </Text>
              </View>

              <View style={styles.curatePill}>
                <Text style={styles.curatePillText}>CURATE ✎</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Pinned Haute-Couture Gold CTA */}
        <View style={styles.idleFooter}>
          <TouchableOpacity
            style={styles.enterSalonBtn}
            onPress={handleStartSearch}
            activeOpacity={0.88}
          >
            <View style={styles.goldSheen} />
            <Text style={styles.enterSalonText}>
              ENTER TWILIGHT SALON  ✦
            </Text>
          </TouchableOpacity>
          <Text style={styles.passCaption}>
            {getGenderDisplay(selectedGender)}  ·  {activeMood.shortLabel}  ·{' '}
            {primaryHobby.shortLabel}  ·  {selectedLang === 'Any' ? 'All Languages' : selectedLang}
          </Text>
        </View>

        {/* Curate Hobbies, Language & Opener Sheet */}
        <Modal
          visible={curateVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setCurateVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setCurateVisible(false)}
            />
            <View style={styles.curateSheet}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetEyebrow}>BESPOKE PAIRING</Text>
              <Text style={styles.sheetTitle}>Curate Your Salon Pass</Text>

              <ScrollView
                style={styles.sheetScroll}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sheetGroupLabel}>INTERESTS (UP TO 2)</Text>
                  <Text style={styles.sectionGoldHint}>
                    {selectedHobbies.length}/2
                  </Text>
                </View>
                <View style={styles.sheetChipGrid}>
                  {HOBBY_CATALOG.map(h => {
                    const active = selectedHobbies.includes(h.id);
                    return (
                      <TouchableOpacity
                        key={h.id}
                        style={[
                          styles.sheetChip,
                          active && styles.sheetChipActive,
                        ]}
                        onPress={() => toggleHobby(h.id)}
                      >
                        <Text
                          style={[
                            styles.sheetChipText,
                            active && styles.sheetChipTextActive,
                          ]}
                        >
                          {h.emoji} {h.shortLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.sheetGroupLabel}>LANGUAGE FILTER</Text>
                <View style={styles.sheetLangRow}>
                  {langChoices.map(lang => {
                    const active = selectedLang === lang;
                    return (
                      <TouchableOpacity
                        key={lang}
                        style={[
                          styles.sheetLangPill,
                          active && styles.sheetLangPillActive,
                        ]}
                        onPress={() => setSelectedLang(lang)}
                      >
                        <Text
                          style={[
                            styles.sheetLangText,
                            active && styles.sheetLangTextActive,
                          ]}
                        >
                          {lang === 'Any' ? '🌐 Any' : lang}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.sheetGroupLabel}>OPENING INVITATION NOTE</Text>
                <TextInput
                  style={styles.sheetHookInput}
                  placeholder="Write a 1-line note shown when you match..."
                  placeholderTextColor="rgba(255,255,255,0.34)"
                  value={vibeHook}
                  onChangeText={setVibeHook}
                  maxLength={85}
                />

                <View style={styles.sheetPresetsWrap}>
                  {VIBE_HOOK_PRESETS.map(preset => {
                    const picked = vibeHook === preset;
                    return (
                      <TouchableOpacity
                        key={preset}
                        style={[
                          styles.sheetPresetPill,
                          picked && styles.sheetChipActive,
                        ]}
                        onPress={() => setVibeHook(picked ? '' : preset)}
                      >
                        <Text
                          style={[
                            styles.sheetPresetText,
                            picked && styles.sheetChipTextActive,
                          ]}
                        >
                          {preset}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <TouchableOpacity
                style={styles.sheetDoneBtn}
                onPress={() => setCurateVisible(false)}
              >
                <Text style={styles.sheetDoneText}>APPLY PASS SETTINGS</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // ══════════════════════════════════════════════
  // PHASE 2: VELVET DOOR SEEKING
  // ══════════════════════════════════════════════
  if (phase === 'searching') {
    const moodMeta = getMoodMeta(selectedMoodId);
    const hobbySummary = selectedHobbies
      .map(id => getHobbyMeta(id).shortLabel)
      .join(' & ');

    return (
      <View style={styles.searchWrap}>
        <View style={styles.searchCard}>
          <Image
            source={GOLDEN_DOOR_ART}
            style={styles.searchBackdropImg}
            resizeMode="cover"
          />
          <View style={styles.searchScrim} />

          <Animated.View
            style={[
              styles.sonarOuter,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <View style={styles.sonarInner}>
              <Text style={styles.sonarStar}>✧</Text>
            </View>
          </Animated.View>

          <Text style={styles.searchEyebrow}>TWILIGHT LIVE QUEUE</Text>
          <Text style={styles.searchTitle}>
            {searchStage === 0
              ? 'Connecting to Live Patrons…'
              : 'Matching Your Vibe Signal…'}
          </Text>
          <Text style={styles.searchSub}>
            {getGenderDisplay(selectedGender)}  ·  {hobbySummary}  ·  {moodMeta.shortLabel}
          </Text>

          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelSearch}>
            <Text style={styles.cancelText}>WITHDRAW REQUEST</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ══════════════════════════════════════════════
  // PHASE 3: PRIVATE VELVET LOUNGE
  // ══════════════════════════════════════════════
  const isRevealed = revealState === 'revealed';
  const isFollowed = matchedPartner
    ? Boolean(followedMap[matchedPartner.id])
    : false;
  const partnerMoodMeta = matchedPartner
    ? getMoodMeta(matchedPartner.moodId)
    : getMoodMeta(selectedMoodId);
  const maskedDisplayName = `${partnerMoodMeta.maskPersona} #${maskNumber}`;

  const getUnmaskButtonLabel = () => {
    if (revealState === 'masked') {
      return partnerRequestedReveal ? '🎭 ACCEPT UNMASK' : '🎭 REQUEST UNMASK';
    }
    if (revealState === 'requested') return '⌛ AWAITING PARTNER';
    return isFollowed ? 'CONNECTED & FOLLOWING ✓' : '+ FOLLOW MATCH';
  };

  return (
    <View style={styles.sessionContainer}>
      {/* Velvet Header Card with Clipped Atmospheric Backdrop */}
      <View style={styles.sessionHeader}>
        <Image
          source={
            isRevealed && matchedPartner
              ? matchedPartner.heroBackdrop
              : ACOUSTIC_LOUNGE_ART
          }
          style={styles.sessionHeaderBg}
          resizeMode="cover"
        />
        <View style={styles.sessionHeaderScrim} />

        <TouchableOpacity
          style={styles.partnerBadgeRow}
          disabled={!isRevealed || !matchedPartner}
          onPress={() => matchedPartner && onInspectPatron(matchedPartner)}
        >
          <View
            style={[
              styles.maskCrest,
              isRevealed && styles.maskCrestRevealed,
            ]}
          >
            <Text style={styles.maskEmoji}>
              {isRevealed && matchedPartner ? matchedPartner.emoji : '🎭'}
            </Text>
          </View>
          <View style={styles.partnerTextCol}>
            <Text style={styles.partnerName} numberOfLines={1}>
              {isRevealed && matchedPartner
                ? matchedPartner.name
                : maskedDisplayName}
            </Text>
            <Text style={styles.partnerSub} numberOfLines={1}>
              {isRevealed && matchedPartner
                ? `${matchedPartner.handle} · Tap Profile ↗${isLivePeer && remoteMicActive ? ' · 🎙️' : ''}`
                : `${matchedSummary}${isLivePeer && remoteMicActive ? ' · 🎙️' : ''}`}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <View
            style={[
              styles.timerBadge,
              secondsLeft <= 30 && styles.timerBadgeUrgent,
            ]}
          >
            <Text
              style={[
                styles.timerText,
                secondsLeft <= 30 && styles.timerTextUrgent,
              ]}
            >
              {formatTimer(secondsLeft)}
            </Text>
          </View>

          <TouchableOpacity style={styles.endSmallBtn} onPress={handleEndSession}>
            <Text style={styles.endSmallText}>Exit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Slim Ambience + Spark Suite Banner */}
      <View style={styles.promptBanner}>
        <View style={styles.promptTop}>
          <TouchableOpacity
            style={styles.ambiencePill}
            onPress={handleCycleAmbience}
          >
            <Text style={styles.ambienceText}>
              🎵 {currentAmbience.label} ↻
            </Text>
          </TouchableOpacity>

          <View style={styles.promptRightBtns}>
            {channelType === 'voice' && (
              <TouchableOpacity
                style={[styles.micToggle, micActive && styles.micToggleOn]}
                onPress={handleToggleVoiceMic}
              >
                {micActive && (
                  <Animated.View
                    style={[
                      styles.eqBar,
                      { transform: [{ scaleY: waveAnim }] },
                    ]}
                  />
                )}
                <Text style={styles.micToggleText}>
                  {micActive ? (isLivePeer ? 'Voice Live' : 'Mic Live') : 'Muted'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() =>
                setPromptIndex(prev => (prev + 1) % activePrompts.length)
              }
            >
              <Text style={styles.shuffleLink}>Spark ↻</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.promptBody}>
          ✧ {activePrompts[promptIndex % activePrompts.length]}
        </Text>
      </View>

      {/* Velvet Chat Viewport + Floating Bursts */}
      <View style={styles.chatAreaWrap}>
        <ScrollView
          ref={scrollRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map(msg => {
            if (msg.sender === 'system') {
              return (
                <View key={msg.id} style={styles.systemBubble}>
                  <Text style={styles.systemText}>{msg.text}</Text>
                </View>
              );
            }

            if (msg.sender === 'opener') {
              return (
                <View key={msg.id} style={styles.openerCard}>
                  <Text style={styles.openerLabel}>{msg.openerAuthor}</Text>
                  <Text style={styles.openerQuote}>“{msg.text}”</Text>
                </View>
              );
            }

            if (msg.sender === 'sync' && msg.syncCard) {
              const card = msg.syncCard;
              const bothPicked = Boolean(msg.myPick && msg.partnerPick);
              const isSynced = bothPicked && msg.myPick === msg.partnerPick;

              return (
                <View key={msg.id} style={styles.syncCard}>
                  <View style={styles.syncHeaderRow}>
                    <Text style={styles.syncEyebrow}>✧ {card.title}</Text>
                    {bothPicked && (
                      <Text
                        style={[
                          styles.syncResultTag,
                          isSynced ? styles.syncResultGold : styles.syncResultCyan,
                        ]}
                      >
                        {isSynced ? '✦ 100% VIBE SYNCED' : '✧ OPPOSITE SPARKS'}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.syncQuestion}>{card.question}</Text>
                  <View style={styles.syncChoicesRow}>
                    {(['A', 'B'] as const).map(choiceKey => {
                      const label = choiceKey === 'A' ? card.optionA : card.optionB;
                      const pickedByMe = msg.myPick === choiceKey;
                      const pickedByPartner = msg.partnerPick === choiceKey;
                      return (
                        <TouchableOpacity
                          key={choiceKey}
                          style={[
                            styles.syncChoiceBtn,
                            pickedByMe && styles.syncChoiceMine,
                            pickedByPartner && styles.syncChoicePartner,
                          ]}
                          disabled={Boolean(msg.myPick)}
                          onPress={() => handleSyncPick(msg.id, choiceKey)}
                        >
                          <Text style={styles.syncChoiceText}>{label}</Text>
                          {(pickedByMe || pickedByPartner) && (
                            <Text style={styles.syncWhoTag}>
                              {pickedByMe && pickedByPartner
                                ? 'Both ✦'
                                : pickedByMe
                                ? 'You'
                                : 'Match'}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            }

            const isMe = msg.sender === 'me';
            return (
              <View
                key={msg.id}
                style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowPartner]}
              >
                <View
                  style={[
                    styles.msgBubble,
                    isMe ? styles.msgBubbleMe : styles.msgBubblePartner,
                  ]}
                >
                  <Text style={[styles.msgText, isMe && styles.msgTextMe]}>
                    {msg.text}
                  </Text>
                </View>
              </View>
            );
          })}

          {partnerTyping && (
            <View style={styles.typingRow}>
              <View style={styles.typingPill}>
                <Text style={styles.typingText}>
                  {isRevealed && matchedPartner ? matchedPartner.name : maskedDisplayName} is composing…
                </Text>
              </View>
            </View>
          )}

          {secondsLeft === 0 && (
            <View style={styles.timerEndedCard}>
              <Text style={styles.timerEndedTitle}>3-Minute Session Complete ✧</Text>
              <Text style={styles.timerEndedSub}>
                Continue privately or enter {targetRoom.name} together.
              </Text>
              <TouchableOpacity
                style={styles.extendBtn}
                onPress={() => setSecondsLeft(SESSION_SECONDS)}
              >
                <Text style={styles.extendBtnText}>EXTEND 3 MINUTES</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <View style={styles.burstLayer} pointerEvents="none">
          {floatingBursts.map(b => (
            <Animated.Text
              key={b.id}
              style={[
                styles.burstEmoji,
                b.lane === 0 && styles.burstLane0,
                b.lane === 1 && styles.burstLane1,
                b.lane === 2 && styles.burstLane2,
                {
                  opacity: b.opacity,
                  transform: [{ translateY: b.translateY }],
                },
              ]}
            >
              {b.emoji}
            </Animated.Text>
          ))}
        </View>
      </View>

      {/* Refined Ribbon: Sync Game + Reactions + Activities */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.miniActScroll}
        contentContainerStyle={styles.miniActContent}
      >
        <TouchableOpacity
          style={styles.syncTriggerPill}
          onPress={handleDropSyncCard}
        >
          <Text style={styles.syncTriggerText}>✧ Vibe Sync</Text>
        </TouchableOpacity>

        {REACTION_EMOJIS.map((em, idx) => (
          <TouchableOpacity
            key={em}
            style={styles.burstBtn}
            onPress={() => handleQuickBurst(em, idx)}
          >
            <Text style={styles.burstBtnEmoji}>{em}</Text>
          </TouchableOpacity>
        ))}

        {relevantActivities.map(act => (
          <TouchableOpacity
            key={act.id}
            style={styles.miniActPill}
            onPress={() => triggerMiniActivity(act)}
          >
            <Text style={styles.miniActText}>{act.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Unmask & Sanctuary Entrance Row */}
      <View style={styles.dualActionRow}>
        <TouchableOpacity
          style={[
            styles.revealBtn,
            revealState === 'requested' && styles.revealRequestedBtn,
            isRevealed && isFollowed && styles.revealedDoneBtn,
          ]}
          onPress={handleUnmaskAction}
          disabled={
            revealState === 'requested' || (isRevealed && isFollowed)
          }
        >
          <View style={styles.goldSheen} />
          <Text
            style={[
              styles.revealBtnText,
              revealState === 'requested' && styles.revealBtnDoneText,
              isRevealed && isFollowed && styles.revealedEmeraldText,
            ]}
          >
            {getUnmaskButtonLabel()}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.walkRoomBtn}
          onPress={() => onJoinRoom(targetRoom.id, targetRoom.name)}
        >
          <Text style={styles.walkRoomText} numberOfLines={1}>
            → {targetRoom.name}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tailored Composer */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Message behind the mask..."
          placeholderTextColor="rgba(255,255,255,0.34)"
          value={draft}
          onChangeText={handleDraftChange}
          onSubmitEditing={handleSendMessage}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSendMessage}>
          <Text style={styles.sendBtnText}>SEND</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  idleWrap: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 12,
  },

  // ── PHASE 1: GOLDEN DOOR HERO ──
  doorHero: {
    height: DOOR_HERO_HEIGHT,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.36)',
    overflow: 'hidden',
    backgroundColor: '#09090f',
    justifyContent: 'space-between',
    padding: 12,
  },
  doorHeroImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: DOOR_HERO_HEIGHT,
  },
  doorScrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 62,
    backgroundColor: 'rgba(7, 7, 11, 0.56)',
  },
  doorScrimMid: {
    position: 'absolute',
    top: 62,
    left: 0,
    right: 0,
    height: 62,
    backgroundColor: 'rgba(7, 7, 11, 0.38)',
  },
  doorScrimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 62,
    backgroundColor: 'rgba(7, 7, 11, 0.88)',
  },
  heroBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  statusGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: 'rgba(7, 7, 12, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
  },
  liveDotEmerald: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ffaa',
  },
  statusGlassText: {
    color: '#e8e0cf',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  formatSegWrap: {
    flexDirection: 'row',
    borderRadius: 12,
    backgroundColor: 'rgba(7, 7, 12, 0.76)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 2,
  },
  formatSegBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9,
  },
  formatSegBtnActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.22)',
  },
  formatSegText: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 10,
    fontWeight: '800',
  },
  formatSegTextActive: { color: '#f3d99f' },

  editorialCenter: {
    alignItems: 'center',
    zIndex: 2,
  },
  heroEyebrow: {
    color: 'rgba(243, 217, 159, 0.82)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 3,
    marginBottom: 2,
  },
  heroTitle: {
    color: '#fffbf2',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  ornamentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  ornamentLine: {
    width: 28,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.45)',
  },
  ornamentStar: { color: '#dfba73', fontSize: 10 },

  whisperGlassBar: {
    zIndex: 2,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 10, 16, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  whisperTextLine: {
    color: 'rgba(255, 250, 240, 0.9)',
    fontSize: 11,
    fontStyle: 'italic',
  },
  whisperMetaLine: {
    color: '#dfba73',
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 1,
  },

  // ── CONCIERGE SUITE CARD ──
  conciergeCard: {
    backgroundColor: '#0b0b12',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.24)',
    padding: 15,
    position: 'relative',
    overflow: 'hidden',
  },
  deckTopGlint: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 1.5,
    backgroundColor: 'rgba(255, 232, 180, 0.48)',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  sectionEyebrow: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 7,
  },
  sectionGoldHint: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 7,
  },

  // Gender Preference Segmented Rail
  genderRail: {
    flexDirection: 'row',
    backgroundColor: '#07070b',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 3,
    gap: 3,
    marginBottom: 14,
  },
  genderTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  genderTabActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderColor: 'rgba(223, 186, 115, 0.65)',
  },
  genderTabText: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 11,
    fontWeight: '700',
  },
  genderTabTextActive: { color: '#f3d99f', fontWeight: '900' },

  // Energy Mood Rail
  moodScroll: { marginBottom: 14 },
  moodScrollContent: { gap: 7 },
  moodPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  moodPillActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderColor: '#dfba73',
  },
  moodPillText: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
    fontWeight: '700',
  },
  moodPillTextActive: { color: '#f3d99f', fontWeight: '900' },

  // Salon Pass Concierge Summary Row
  passRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#10101b',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  passLeftCol: { flex: 1 },
  passTitleLine: {
    color: '#f8f2e4',
    fontSize: 12.5,
    fontWeight: '800',
  },
  passSubLine: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10.5,
    marginTop: 3,
  },
  curatePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.5)',
  },
  curatePillText: {
    color: '#dfba73',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.9,
  },

  // Pinned Golden CTA Footer
  idleFooter: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: '#07070a',
    borderTopWidth: 1,
    borderTopColor: 'rgba(223, 186, 115, 0.14)',
  },
  enterSalonBtn: {
    width: '100%',
    paddingVertical: 13.5,
    borderRadius: 15,
    backgroundColor: '#dfba73',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  goldSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '44%',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  enterSalonText: {
    color: '#07070a',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  passCaption: {
    color: 'rgba(223, 186, 115, 0.56)',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
    letterSpacing: 0.4,
  },

  // Curate Modal Sheet
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  curateSheet: {
    maxHeight: '84%',
    backgroundColor: '#0b0b13',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.42)',
    padding: 20,
    paddingBottom: 28,
  },
  sheetScroll: { maxHeight: 420 },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetEyebrow: {
    color: 'rgba(223, 186, 115, 0.78)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.2,
    marginBottom: 2,
  },
  sheetTitle: {
    color: '#fffbf2',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 14,
  },
  sheetGroupLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 8,
    marginTop: 4,
  },
  sheetChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  sheetChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sheetChipActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderColor: '#dfba73',
  },
  sheetChipText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11.5,
    fontWeight: '700',
  },
  sheetChipTextActive: { color: '#f3d99f', fontWeight: '900' },
  sheetLangRow: { flexDirection: 'row', gap: 7, marginBottom: 14 },
  sheetLangPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sheetLangPillActive: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
  },
  sheetLangText: { color: 'rgba(255,255,255,0.68)', fontSize: 11, fontWeight: '800' },
  sheetLangTextActive: { color: '#00e5ff' },
  sheetHookInput: {
    backgroundColor: '#12121f',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#fff',
    fontSize: 12,
    marginBottom: 9,
  },
  sheetPresetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  sheetPresetPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  sheetPresetText: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5 },
  sheetDoneBtn: {
    marginTop: 8,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  sheetDoneText: {
    color: '#07070a',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 1.4,
  },

  // ── PHASE 2: VELVET SEEKING ──
  searchWrap: { flex: 1, padding: 16, justifyContent: 'center' },
  searchCard: {
    backgroundColor: '#0b0b12',
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    paddingVertical: 34,
    paddingHorizontal: 22,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  searchBackdropImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
    opacity: 0.24,
  },
  searchScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 7, 11, 0.72)',
  },
  sonarOuter: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.5)',
    backgroundColor: 'rgba(223, 186, 115, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  sonarInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sonarStar: { color: '#f3d99f', fontSize: 28 },
  searchEyebrow: {
    color: 'rgba(223, 186, 115, 0.78)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.4,
    marginBottom: 4,
  },
  searchTitle: {
    color: '#fffbf2',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 6,
  },
  searchSub: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 22,
  },
  cancelBtn: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    backgroundColor: 'rgba(11, 11, 18, 0.75)',
  },
  cancelText: { color: '#dfba73', fontSize: 10.5, fontWeight: '800', letterSpacing: 1.4 },

  // ── PHASE 3: PRIVATE VELVET LOUNGE ──
  sessionContainer: { flex: 1, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 8 },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0c0c14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.34)',
    padding: 9,
    marginBottom: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  sessionHeaderBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 76,
    opacity: 0.3,
  },
  sessionHeaderScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 8, 14, 0.8)',
  },
  partnerBadgeRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 2,
  },
  maskCrest: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  maskCrestRevealed: {
    borderColor: '#00ffaa',
    backgroundColor: 'rgba(0, 255, 170, 0.14)',
  },
  maskEmoji: { fontSize: 18 },
  partnerTextCol: { flex: 1 },
  partnerName: { color: '#fffbf2', fontSize: 14, fontWeight: '900' },
  partnerSub: { color: '#dfba73', fontSize: 10, marginTop: 1 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 2,
  },
  timerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.42)',
  },
  timerBadgeUrgent: {
    backgroundColor: 'rgba(255, 107, 107, 0.16)',
    borderColor: 'rgba(255, 107, 107, 0.45)',
  },
  timerText: { color: '#f3d99f', fontSize: 11, fontWeight: '900' },
  timerTextUrgent: { color: '#ff6b6b' },
  endSmallBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: 'rgba(11, 11, 18, 0.65)',
  },
  endSmallText: { color: 'rgba(255,255,255,0.68)', fontSize: 10, fontWeight: '700' },

  promptBanner: {
    backgroundColor: '#0e0e18',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    padding: 8,
    marginBottom: 6,
  },
  promptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  ambiencePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.26)',
  },
  ambienceText: { color: '#dfba73', fontSize: 9.5, fontWeight: '800' },
  promptRightBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  micToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  micToggleOn: {
    backgroundColor: 'rgba(0, 255, 170, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 170, 0.35)',
  },
  eqBar: {
    width: 3,
    height: 11,
    borderRadius: 1.5,
    backgroundColor: '#00ffaa',
  },
  micToggleText: { color: '#fff', fontSize: 9.5, fontWeight: '800' },
  shuffleLink: { color: '#dfba73', fontSize: 10.5, fontWeight: '800' },
  promptBody: { color: 'rgba(255, 248, 232, 0.88)', fontSize: 11.5, lineHeight: 16 },

  chatAreaWrap: { flex: 1, position: 'relative' },
  chatScroll: { flex: 1 },
  chatContent: { gap: 7, paddingVertical: 6 },
  systemBubble: {
    alignSelf: 'center',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  systemText: { color: 'rgba(255,255,255,0.62)', fontSize: 10.5, textAlign: 'center' },

  openerCard: {
    alignSelf: 'center',
    width: '94%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#10101b',
    borderLeftWidth: 2.5,
    borderLeftColor: '#dfba73',
  },
  openerLabel: {
    color: '#dfba73',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  openerQuote: { color: '#fffbf2', fontSize: 11.5, fontStyle: 'italic' },

  syncCard: {
    backgroundColor: '#10101c',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    padding: 12,
    marginVertical: 2,
  },
  syncHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  syncEyebrow: {
    color: '#dfba73',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  syncResultTag: { fontSize: 9.5, fontWeight: '900' },
  syncResultGold: { color: '#00ffaa' },
  syncResultCyan: { color: '#00e5ff' },
  syncQuestion: {
    color: '#fffbf2',
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 8,
  },
  syncChoicesRow: { flexDirection: 'row', gap: 7 },
  syncChoiceBtn: {
    flex: 1,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
  },
  syncChoiceMine: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
  },
  syncChoicePartner: {
    borderColor: '#00e5ff',
  },
  syncChoiceText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
  },
  syncWhoTag: {
    color: '#dfba73',
    fontSize: 9,
    fontWeight: '900',
    marginTop: 3,
  },

  msgRow: { flexDirection: 'row' },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowPartner: { justifyContent: 'flex-start' },
  msgBubble: {
    maxWidth: '82%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  msgBubbleMe: { backgroundColor: '#dfba73', borderBottomRightRadius: 4 },
  msgBubblePartner: {
    backgroundColor: '#12121e',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.18)',
    borderBottomLeftRadius: 4,
  },
  msgText: { color: '#f8f2e6', fontSize: 12.5, lineHeight: 17.5 },
  msgTextMe: { color: '#07070a', fontWeight: '600' },

  typingRow: { flexDirection: 'row', justifyContent: 'flex-start' },
  typingPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 11,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
  },
  typingText: { color: '#dfba73', fontSize: 10.5, fontStyle: 'italic' },

  timerEndedCard: {
    marginTop: 8,
    backgroundColor: '#10101b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    padding: 13,
    alignItems: 'center',
  },
  timerEndedTitle: { color: '#dfba73', fontSize: 14, fontWeight: '900' },
  timerEndedSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  extendBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#dfba73',
  },
  extendBtnText: { color: '#07070a', fontSize: 10.5, fontWeight: '900' },

  burstLayer: {
    position: 'absolute',
    right: 14,
    bottom: 6,
    width: 96,
    height: 170,
  },
  burstEmoji: { position: 'absolute', bottom: 0, fontSize: 22 },
  burstLane0: { right: 4 },
  burstLane1: { right: 32 },
  burstLane2: { right: 60 },

  miniActScroll: { maxHeight: 33, marginTop: 4, marginBottom: 6 },
  miniActContent: { gap: 6, alignItems: 'center' },
  syncTriggerPill: {
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.5)',
  },
  syncTriggerText: { color: '#f3d99f', fontSize: 10.5, fontWeight: '900' },
  burstBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  burstBtnEmoji: { fontSize: 14 },
  miniActPill: {
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 10,
    backgroundColor: '#10101b',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  miniActText: { color: 'rgba(255,255,255,0.82)', fontSize: 10.5, fontWeight: '700' },

  dualActionRow: { flexDirection: 'row', gap: 8, marginBottom: 7 },
  revealBtn: {
    flex: 1.2,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#dfba73',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  revealRequestedBtn: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  revealedDoneBtn: {
    backgroundColor: 'rgba(0, 255, 170, 0.1)',
    borderWidth: 1,
    borderColor: '#00ffaa',
  },
  revealBtnText: {
    color: '#07070a',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  revealBtnDoneText: { color: '#dfba73' },
  revealedEmeraldText: { color: '#00ffaa' },
  walkRoomBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.36)',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    alignItems: 'center',
  },
  walkRoomText: { color: '#00e5ff', fontSize: 10.5, fontWeight: '800' },

  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: '#0f0f19',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#fff',
    fontSize: 12.5,
  },
  sendBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  sendBtnText: { color: '#f3d99f', fontSize: 10.5, fontWeight: '900', letterSpacing: 0.8 },
});
