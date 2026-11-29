/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Discover Screen (Connection Engine)
 * ══════════════════════════════════════════════════
 * Tab 3: Your Vibe & Hobbies bar + Hobby-aware Search +
 * Swipe Cards + 1-on-1 Mood/Hobby Match + Live Radar
 * + People You May Know.
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  Modal,
  Alert,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { getAuthToken, getCurrentUser } from '../services/authService';
import { ALL_CHARACTERS, searchUsers } from '../services/userService';
import {
  fetchDiscoverDirectory,
  normalizeBackendPatron,
  recordDiscoverSwipeApi,
  saveDiscoverVibeApi,
  undoDiscoverSwipeApi,
} from '../services/discoverService';
import { connectSocket, offEvent, onEvent } from '../services/socketService';
import PatronPreviewModal from '../components/PatronPreviewModal';
import DiscoverSwipeDeck from '../components/DiscoverSwipeDeck';
import QuickVibeMatchPanel from '../components/QuickVibeMatchPanel';
import {
  computePatronCompatibility,
  DEFAULT_USER_VIBE,
  DISCOVER_PATRONS,
  DiscoverMode,
  DiscoverPatron,
  getHobbyMeta,
  getLookingForMeta,
  getMoodMeta,
  HOBBY_CATALOG,
  LANGUAGE_TAGS,
  LiveQueueWhisper,
  LOOKING_FOR_OPTIONS,
  PatronGender,
  toPatronProfile,
  UserVibeProfile,
  VIBE_MOODS,
} from '../types/discover';

type SuggestedFilter = 'all' | 'singing' | 'gaming' | 'mutual' | 'live';

interface DiscoverScreenProps {
  followedMap: Record<string, boolean>;
  userCoins: number;
  onToggleFollow: (authorId: string) => void;
  onJoinRoom: (roomId: string, roomName: string, roomData?: any) => void;
  onBestowPatronGift: (coins: number, patronName: string, giftName: string) => void;
  onOpenDMs?: (peer: import('../types/feed').PatronProfile) => void;
}

const GIFT_TIERS = [
  { id: 'sakura', emoji: '🌸', name: 'Sakura Shower', coins: 10 },
  { id: 'star', emoji: '⭐', name: 'Shooting Star', coins: 25 },
  { id: 'flame', emoji: '🔥', name: 'Dragon Flame', coins: 50 },
  { id: 'crown', emoji: '👑', name: 'Imperial Crown', coins: 100 },
];

function mapRemoteUserToPatron(u: any): DiscoverPatron {
  const charMeta = ALL_CHARACTERS.find(c => c.id === u.selectedCharacter);
  const rawHandle = u.username
    ? u.username.startsWith('@')
      ? u.username
      : `@${u.username}`
    : `@${(u.name || 'patron').toLowerCase().replace(/\s+/g, '')}`;

  return normalizeBackendPatron({
    id: String(u._id),
    name: u.name || 'Ghibli Patron',
    handle: rawHandle,
    emoji: charMeta?.emoji || '✨',
    avatarUrl: u.avatar || '',
    vipTier: u.vipTier || 'SILVER',
    age: u.discoverProfile?.age || 22,
    gender: u.discoverProfile?.gender || 'nonbinary',
    vibeTag: u.isOnline ? 'Active Spirit' : 'Society Member',
    moodId: u.discoverProfile?.moodId || 'chill',
    hobbyIds: u.discoverProfile?.hobbyIds || ['anime_art', 'late_listener'],
    lookingForId: u.discoverProfile?.lookingForId || 'chill_talk',
    languages: u.discoverProfile?.languages || ['EN'],
    favoriteAnime: u.discoverProfile?.comfortAnime || 'Spirited Away',
    bio: u.bio || 'Exploring the sanctuaries and stages of GhibliGossip.',
    followers: Number(u.followersCount) || 0,
    isOnline: Boolean(u.isOnline),
    likesBack: true,
    isVerifiedUser: true,
    mutualFriends: 1,
    mutualReason: 'Matched from GhibliGossip directory',
    recentPost: u.bio || 'Just stepped into the Twilight Lounge.',
    recentPostTime: u.isOnline ? 'Live now' : 'Recently',
  });
}

export default function DiscoverScreen({
  followedMap,
  userCoins,
  onToggleFollow,
  onJoinRoom,
  onBestowPatronGift,
  onOpenDMs,
}: DiscoverScreenProps) {
  const [mode, setMode] = useState<DiscoverMode>('swipe');
  const [userVibe, setUserVibe] = useState<UserVibeProfile>(DEFAULT_USER_VIBE);
  const [vibeEditorVisible, setVibeEditorVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [remotePatrons, setRemotePatrons] = useState<DiscoverPatron[]>([]);
  const [liveOnlineIds, setLiveOnlineIds] = useState<Record<string, boolean>>({});
  const [liveQueueCount, setLiveQueueCount] = useState<number>(0);
  const [liveWhispers, setLiveWhispers] = useState<LiveQueueWhisper[]>([]);
  const [refreshingPatrons, setRefreshingPatrons] = useState(false);
  const [remoteMatches, setRemoteMatches] = useState<DiscoverPatron[]>([]);
  const [suggestedFilter, setSuggestedFilter] = useState<SuggestedFilter>('all');
  const [swipeHobbyShortcut, setSwipeHobbyShortcut] = useState<string | undefined>(
    undefined,
  );
  const [previewPatron, setPreviewPatron] = useState<DiscoverPatron | null>(null);
  const [giftTarget, setGiftTarget] = useState<DiscoverPatron | null>(null);
  const [vibeTarget, setVibeTarget] = useState<DiscoverPatron | null>(null);
  const [incomingMatchPatron, setIncomingMatchPatron] =
    useState<DiscoverPatron | null>(null);

  const currentUser = getCurrentUser();

  const loadDiscoverDirectory = useCallback(async () => {
    const dir = await fetchDiscoverDirectory();
    if (!dir) return;

    setRemotePatrons(dir.patrons);
    const onlineMap: Record<string, boolean> = {};
    dir.onlineUserIds.forEach(uid => {
      onlineMap[uid] = true;
    });
    setLiveOnlineIds(onlineMap);
    setLiveQueueCount(dir.queueCount);
    setLiveWhispers(dir.whispers);

    if (dir.userVibe && dir.userVibe.moodId) {
      setUserVibe(prev => ({
        ...prev,
        ...dir.userVibe,
        gender: dir.userVibe?.gender || prev.gender || 'nonbinary',
      }));
    }
  }, []);

  const allPatrons = useMemo(() => {
    const merged: DiscoverPatron[] = [];
    const seen = new Set<string>();

    // Real verified registered patrons appear first, sorted online first
    const liveSorted = [...remotePatrons]
      .filter(p => p.id !== currentUser._id)
      .map(p => ({
        ...p,
        isOnline: liveOnlineIds[p.id] ?? p.isOnline,
      }))
      .sort((a, b) => Number(b.isOnline) - Number(a.isOnline));

    liveSorted.forEach(p => {
      seen.add(p.id);
      merged.push(p);
    });

    // Append curated showcase spirits so discovery stays lively
    DISCOVER_PATRONS.forEach(p => {
      if (p.id !== currentUser._id && !seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
    });

    return merged;
  }, [remotePatrons, liveOnlineIds, currentUser._id]);

  const allPatronsRef = useRef<DiscoverPatron[]>(allPatrons);
  allPatronsRef.current = allPatrons;

  useEffect(() => {
    connectSocket();
    loadDiscoverDirectory().catch(() => {});

    const onPresence = (payload: { userId?: string; isOnline?: boolean }) => {
      if (!payload?.userId) return;
      setLiveOnlineIds(prev => ({
        ...prev,
        [payload.userId!]: Boolean(payload.isOnline),
      }));
    };

    const onQueueStats = (stats: {
      queueCount?: number;
      whispers?: LiveQueueWhisper[];
    }) => {
      if (typeof stats?.queueCount === 'number') {
        setLiveQueueCount(stats.queueCount);
      }
      if (Array.isArray(stats?.whispers)) {
        setLiveWhispers(stats.whispers);
      }
    };

    const onDiscoverMatch = (payload: {
      partnerId?: string;
      partnerName?: string;
      partnerHandle?: string;
      partnerEmoji?: string;
    }) => {
      if (!payload?.partnerId) return;
      const found =
        allPatronsRef.current.find(p => p.id === String(payload.partnerId)) ||
        normalizeBackendPatron({
          id: payload.partnerId,
          name: payload.partnerName || 'Ghibli Patron',
          handle: payload.partnerHandle || '@patron',
          emoji: payload.partnerEmoji || '✨',
          isOnline: true,
          likesBack: true,
        });
      setIncomingMatchPatron(found);
      loadDiscoverDirectory().catch(() => {});
    };

    onEvent('patron-presence', onPresence);
    onEvent('vibe-queue-stats', onQueueStats);
    onEvent('discover-match', onDiscoverMatch);

    return () => {
      offEvent('patron-presence', onPresence);
      offEvent('vibe-queue-stats', onQueueStats);
      offEvent('discover-match', onDiscoverMatch);
    };
  }, [loadDiscoverDirectory]);

  const handleRefreshPatrons = async () => {
    setRefreshingPatrons(true);
    await loadDiscoverDirectory().catch(() => {});
    setRefreshingPatrons(false);
  };

  const onlineCount = useMemo(
    () => allPatrons.filter(p => p.isOnline).length,
    [allPatrons],
  );

  // Hobby radar counts for Tonight's Crowd
  const radarStats = useMemo(
    () => [
      {
        hobbyId: 'singing',
        emoji: '🎤',
        label: 'Singers',
        count: allPatrons.filter(
          p => p.isOnline && p.hobbyIds.includes('singing'),
        ).length,
      },
      {
        hobbyId: 'gaming',
        emoji: '🎮',
        label: 'Gamers',
        count: allPatrons.filter(
          p => p.isOnline && p.hobbyIds.includes('gaming'),
        ).length,
      },
      {
        hobbyId: 'voice_acting',
        emoji: '🎙️',
        label: 'Voice Actors',
        count: allPatrons.filter(
          p => p.isOnline && p.hobbyIds.includes('voice_acting'),
        ).length,
      },
      {
        hobbyId: 'anime_art',
        emoji: '🎨',
        label: 'Anime & Art',
        count: allPatrons.filter(
          p => p.isOnline && p.hobbyIds.includes('anime_art'),
        ).length,
      },
    ],
    [allPatrons],
  );

  // Query backend directory for verified accounts while keeping local search instant
  useEffect(() => {
    const clean = searchQuery.trim();
    if (clean.length < 2) {
      setRemoteMatches([]);
      return;
    }

    const token = getAuthToken();
    if (!token || token === 'guest_token' || token.startsWith('guest_')) {
      setRemoteMatches([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await searchUsers(clean);
        if (!cancelled && res?.success && Array.isArray(res.users)) {
          setRemoteMatches(res.users.map(mapRemoteUserToPatron));
        }
      } catch {
        if (!cancelled) setRemoteMatches([]);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const local = allPatrons.filter(p => {
      const moodLabel = getMoodMeta(p.moodId).label.toLowerCase();
      const hobbyNames = p.hobbyIds
        .map(id => `${getHobbyMeta(id).label} ${getHobbyMeta(id).shortLabel}`.toLowerCase())
        .join(' ');
      const lookingLabel = getLookingForMeta(p.lookingForId).label.toLowerCase();

      return (
        p.name.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.vibeTag.toLowerCase().includes(q) ||
        p.favoriteAnime.toLowerCase().includes(q) ||
        p.languages.join(' ').toLowerCase().includes(q) ||
        moodLabel.includes(q) ||
        hobbyNames.includes(q) ||
        lookingLabel.includes(q) ||
        p.favRooms.some(r => r.toLowerCase().includes(q))
      );
    });

    const seenIds = new Set(local.map(p => p.id));
    const merged = [...local];
    remoteMatches.forEach(rm => {
      if (!seenIds.has(rm.id)) {
        seenIds.add(rm.id);
        merged.push(rm);
      }
    });
    return merged;
  }, [searchQuery, remoteMatches, allPatrons]);

  const suggestedList = useMemo(() => {
    const base = allPatrons.filter(p => p.id !== currentUser._id);
    if (suggestedFilter === 'singing') {
      return base.filter(p => p.hobbyIds.includes('singing'));
    }
    if (suggestedFilter === 'gaming') {
      return base.filter(p => p.hobbyIds.includes('gaming'));
    }
    if (suggestedFilter === 'live') {
      return base.filter(p => Boolean(p.activeRoom) && p.isOnline);
    }
    if (suggestedFilter === 'mutual') {
      return [...base].sort((a, b) => b.mutualFriends - a.mutualFriends);
    }
    return [...base].sort(
      (a, b) =>
        computePatronCompatibility(b, userVibe).score -
        computePatronCompatibility(a, userVibe).score,
    );
  }, [suggestedFilter, currentUser._id, userVibe, allPatrons]);

  const livePatrons = useMemo(
    () => allPatrons.filter(p => p.isOnline && (p.activeRoom || p.isVerifiedUser)),
    [allPatrons],
  );

  const toggleMyHobby = (hobbyId: string) => {
    setUserVibe(prev => {
      const exists = prev.hobbyIds.includes(hobbyId);
      if (exists) {
        if (prev.hobbyIds.length <= 1) return prev;
        return { ...prev, hobbyIds: prev.hobbyIds.filter(id => id !== hobbyId) };
      }
      if (prev.hobbyIds.length >= 4) {
        return { ...prev, hobbyIds: [...prev.hobbyIds.slice(1), hobbyId] };
      }
      return { ...prev, hobbyIds: [...prev.hobbyIds, hobbyId] };
    });
  };

  const toggleMyLanguage = (lang: string) => {
    setUserVibe(prev => {
      const exists = prev.languages.includes(lang);
      if (exists) {
        if (prev.languages.length <= 1) return prev;
        return { ...prev, languages: prev.languages.filter(l => l !== lang) };
      }
      return { ...prev, languages: [...prev.languages, lang] };
    });
  };

  const handleGiftSelect = (coins: number, giftName: string) => {
    if (!giftTarget) return;
    if (userCoins < coins) {
      Alert.alert(
        'Insufficient Coins',
        `You need ◈ ${coins} coins to bestow ${giftName}. Current balance: ◈ ${userCoins}.`,
      );
      return;
    }
    const targetName = giftTarget.name;
    setGiftTarget(null);
    onBestowPatronGift(coins, targetName, giftName);
  };

  const jumpToHobbyDeck = (hobbyId: string) => {
    setSwipeHobbyShortcut(hobbyId);
    setMode('swipe');
  };

  const renderPatronListRow = (patron: DiscoverPatron) => {
    const isFollowed = Boolean(followedMap[patron.id]);
    const compat = computePatronCompatibility(patron, userVibe);
    const moodMeta = getMoodMeta(patron.moodId);

    return (
      <TouchableOpacity
        key={patron.id}
        style={styles.personCard}
        onPress={() => setPreviewPatron(patron)}
        activeOpacity={0.85}
      >
        <View style={styles.personLeft}>
          <View style={styles.personAvatarRing}>
            <Text style={styles.personEmoji}>{patron.emoji}</Text>
            {patron.isOnline && <View style={styles.onlineDot} />}
          </View>

          <View style={styles.personInfo}>
            <View style={styles.personNameRow}>
              <Text style={styles.personName} numberOfLines={1}>
                {patron.name}
              </Text>
              {patron.vipTier !== 'NONE' && (
                <View style={styles.vipPill}>
                  <Text style={styles.vipText}>{patron.vipTier}</Text>
                </View>
              )}
              <View style={styles.matchScoreBadge}>
                <Text style={styles.matchScoreText}>{compat.score}%</Text>
              </View>
            </View>

            <Text style={styles.personHandle} numberOfLines={1}>
              {moodMeta.emoji} {moodMeta.shortLabel} · 🌐 {patron.languages.join(' · ')}
            </Text>

            <View style={styles.personHobbiesRow}>
              {patron.hobbyIds.slice(0, 3).map(hid => {
                const h = getHobbyMeta(hid);
                const shared = compat.sharedHobbyIds.includes(hid);
                return (
                  <View
                    key={hid}
                    style={[styles.miniHobbyChip, shared && styles.miniHobbyChipShared]}
                  >
                    <Text
                      style={[
                        styles.miniHobbyText,
                        shared && styles.miniHobbyTextShared,
                      ]}
                    >
                      {h.emoji} {h.shortLabel}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.chipLine}>
              {patron.activeRoom && (
                <TouchableOpacity
                  style={styles.roomBadge}
                  onPress={() =>
                    onJoinRoom(patron.activeRoom!.id, patron.activeRoom!.name)
                  }
                >
                  <Text style={styles.roomBadgeText}>
                    ● LIVE: {patron.activeRoom.name}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.followBtn, isFollowed && styles.followingBtn]}
          onPress={() => onToggleFollow(patron.id)}
        >
          <Text
            style={[styles.followBtnText, isFollowed && styles.followingBtnText]}
          >
            {isFollowed ? 'FOLLOWING' : '+ FOLLOW'}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const myMoodMeta = getMoodMeta(userVibe.moodId);
  const myHobbiesPreview = userVibe.hobbyIds
    .slice(0, 2)
    .map(id => `${getHobbyMeta(id).emoji} ${getHobbyMeta(id).shortLabel}`)
    .join(' · ');
  const extraHobbiesCount = Math.max(0, userVibe.hobbyIds.length - 2);
  const isSearching = searchQuery.trim().length > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ═══ LUXURY HEADER ═══ */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.coinBadge}
          activeOpacity={0.75}
          onPress={() =>
            Alert.alert(
              'Ghibli Coins Vault',
              `Available Balance: ◈ ${userCoins} Coins\n\nSend gifts while discovering new patrons or on live stages.`,
            )
          }
        >
          <Text style={styles.coinDiamond}>◈</Text>
          <Text style={styles.coinAmount}>{userCoins}</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>GHIBLI GOSSIP</Text>
          <View style={styles.headerAccentRow}>
            <View style={styles.headerLine} />
            <Text style={styles.headerSub}>DISCOVER</Text>
            <View style={styles.headerLine} />
          </View>
        </View>

        <View style={styles.onlinePill}>
          <View style={styles.liveDotEmerald} />
          <Text style={styles.onlineText}>{onlineCount} ON</Text>
        </View>
      </View>

      {/* ═══ INSTANT HOBBY + PATRON SEARCH BAR & YOUR VIBE STRIP ═══ */}
      <View style={styles.searchSection}>
        <View style={styles.searchInputWrap}>
          <Text style={styles.searchGlyph}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search @name, singing, gaming, anime, JP..."
            placeholderTextColor="rgba(255,255,255,0.36)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {isSearching && (
            <TouchableOpacity
              style={styles.clearSearchBtn}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={styles.myVibeBar}
          onPress={() => setVibeEditorVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.myVibeLabel} numberOfLines={1}>
            MY VIBE: {myMoodMeta.emoji} {myMoodMeta.shortLabel} · {myHobbiesPreview}
            {extraHobbiesCount > 0 ? ` +${extraHobbiesCount}` : ''}
          </Text>
          <Text style={styles.myVibeEdit}>✎ Edit</Text>
        </TouchableOpacity>
      </View>

      {/* ═══ SEARCH RESULTS VIEW (WHEN TYPING) ═══ */}
      {isSearching ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionHeader}>
            SEARCH RESULTS ({searchResults.length})
          </Text>
          {searchResults.length === 0 ? (
            <View style={styles.emptySearchBox}>
              <Text style={styles.emptySearchEmoji}>✧</Text>
              <Text style={styles.emptySearchTitle}>No Patrons Found</Text>
              <Text style={styles.emptySearchSub}>
                Try “Singing”, “Gaming”, “Howl”, “JP”, or “Spirited Away”.
              </Text>
            </View>
          ) : (
            searchResults.map(patron => renderPatronListRow(patron))
          )}
        </ScrollView>
      ) : (
        <>
          {/* ═══ 3 MODE SUB-TABS ═══ */}
          <View style={styles.subTabBar}>
            {[
              { id: 'swipe' as DiscoverMode, label: 'SWIPE DECK' },
              { id: 'vibeMatch' as DiscoverMode, label: '🎙️ 1-ON-1 VIBE' },
              { id: 'suggested' as DiscoverMode, label: 'PEOPLE' },
            ].map(tab => {
              const active = mode === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={styles.subTab}
                  onPress={() => setMode(tab.id)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[styles.subTabText, active && styles.subTabTextActive]}
                  >
                    {tab.label}
                  </Text>
                  {active && <View style={styles.subTabIndicator} />}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* ═══ ACTIVE DISCOVER MODE CONTENT ═══ */}
          {mode === 'swipe' && (
            <DiscoverSwipeDeck
              patrons={allPatrons}
              userVibe={userVibe}
              followedMap={followedMap}
              initialHobbyFilter={swipeHobbyShortcut}
              incomingMatchPatron={incomingMatchPatron}
              onConsumeInitialHobby={() => setSwipeHobbyShortcut(undefined)}
              onConsumeIncomingMatch={() => setIncomingMatchPatron(null)}
              onFollowPatron={onToggleFollow}
              onSwipeDecision={async (patron, direction, intent) => {
                const res = await recordDiscoverSwipeApi({
                  targetId: patron.id,
                  direction,
                  intent,
                  targetName: patron.name,
                  targetHandle: patron.handle,
                  targetEmoji: patron.emoji,
                  targetLikesBack: !patron.isVerifiedUser && patron.likesBack,
                });
                return res || undefined;
              }}
              onUndoSwipe={patron => {
                undoDiscoverSwipeApi(patron.id).catch(() => {});
              }}
              onInspectPatron={setPreviewPatron}
              onJoinRoom={onJoinRoom}
              onStartIcebreakerWith={patron => {
                setVibeTarget(patron);
                setMode('vibeMatch');
              }}
            />
          )}

          {mode === 'vibeMatch' && (
            <QuickVibeMatchPanel
              patrons={allPatrons}
              userVibe={userVibe}
              followedMap={followedMap}
              currentUserGender={userVibe.gender || 'nonbinary'}
              liveQueueCount={liveQueueCount}
              liveWhispers={liveWhispers}
              initialTargetPatron={vibeTarget}
              onClearInitialTarget={() => setVibeTarget(null)}
              onFollowPatron={onToggleFollow}
              onInspectPatron={setPreviewPatron}
              onJoinRoom={onJoinRoom}
            />
          )}

          {mode === 'suggested' && (
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshingPatrons}
                  onRefresh={handleRefreshPatrons}
                  tintColor="#dfba73"
                  colors={['#dfba73']}
                />
              }
            >
              {/* Tonight's Hobby Radar */}
              <View style={styles.radarCard}>
                <Text style={styles.radarEyebrow}>TONIGHT’S HOBBY RADAR</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.radarRow}
                >
                  {radarStats.map(item => (
                    <TouchableOpacity
                      key={item.hobbyId}
                      style={styles.radarPill}
                      onPress={() => jumpToHobbyDeck(item.hobbyId)}
                    >
                      <Text style={styles.radarText}>
                        {item.emoji} {item.count} {item.label} Online →
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Active in Sanctuaries Horizontal Strip */}
              <View style={styles.liveStripBlock}>
                <Text style={styles.sectionHeader}>
                  CURRENTLY INSIDE SANCTUARIES
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.liveScroll}
                >
                  {livePatrons.map(patron => (
                    <TouchableOpacity
                      key={`live_${patron.id}`}
                      style={styles.liveMiniCard}
                      onPress={() => setPreviewPatron(patron)}
                      activeOpacity={0.8}
                    >
                      <View style={styles.miniAvatarRing}>
                        <Text style={styles.miniEmoji}>{patron.emoji}</Text>
                        <View style={styles.miniOnlineDot} />
                      </View>
                      <Text style={styles.miniName} numberOfLines={1}>
                        {patron.name.split(' ')[0]}
                      </Text>
                      {patron.activeRoom && (
                        <TouchableOpacity
                          style={styles.miniJoinPill}
                          onPress={() =>
                            onJoinRoom(
                              patron.activeRoom!.id,
                              patron.activeRoom!.name,
                            )
                          }
                        >
                          <Text style={styles.miniJoinText} numberOfLines={1}>
                            {patron.activeRoom.name}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* People You May Know + Hobby Sub-filters */}
              <Text style={styles.sectionHeader}>PEOPLE YOU MAY KNOW</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.suggestedPills}
              >
                {[
                  { id: 'all' as SuggestedFilter, label: '✧ Best Match' },
                  { id: 'singing' as SuggestedFilter, label: '🎤 Singers' },
                  { id: 'gaming' as SuggestedFilter, label: '🎮 Gamers' },
                  { id: 'mutual' as SuggestedFilter, label: 'Mutuals' },
                  { id: 'live' as SuggestedFilter, label: '● Live Now' },
                ].map(pill => {
                  const active = suggestedFilter === pill.id;
                  return (
                    <TouchableOpacity
                      key={pill.id}
                      style={[
                        styles.smallFilterPill,
                        active && styles.smallFilterPillActive,
                      ]}
                      onPress={() => setSuggestedFilter(pill.id)}
                    >
                      <Text
                        style={[
                          styles.smallFilterText,
                          active && styles.smallFilterTextActive,
                        ]}
                      >
                        {pill.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {suggestedList.map(patron => renderPatronListRow(patron))}
              <View style={styles.bottomSpacer} />
            </ScrollView>
          )}
        </>
      )}

      {/* ═══ YOUR VIBE & HOBBIES STUDIO MODAL ═══ */}
      <Modal
        visible={vibeEditorVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setVibeEditorVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setVibeEditorVisible(false)}
          />
          <View style={styles.vibeSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>CUSTOMIZE YOUR VIBE & HOBBIES</Text>
            <Text style={styles.vibeSheetSub}>
              Updates match % scores, shared badges & 1-on-1 recommendations instantly.
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.vibeGroupLabel}>TODAY’S MOOD</Text>
              <View style={styles.chipWrap}>
                {VIBE_MOODS.map(m => {
                  const active = userVibe.moodId === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.studioChip, active && styles.studioChipActive]}
                      onPress={() =>
                        setUserVibe(prev => ({ ...prev, moodId: m.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.studioChipText,
                          active && styles.studioChipTextActive,
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.vibeGroupLabel}>
                YOUR HOBBIES & TALENTS ({userVibe.hobbyIds.length}/4)
              </Text>
              <View style={styles.chipWrap}>
                {HOBBY_CATALOG.map(h => {
                  const active = userVibe.hobbyIds.includes(h.id);
                  return (
                    <TouchableOpacity
                      key={h.id}
                      style={[styles.studioChip, active && styles.studioChipActive]}
                      onPress={() => toggleMyHobby(h.id)}
                    >
                      <Text
                        style={[
                          styles.studioChipText,
                          active && styles.studioChipTextActive,
                        ]}
                      >
                        {h.emoji} {h.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.vibeGroupLabel}>LOOKING FOR TONIGHT</Text>
              <View style={styles.chipWrap}>
                {LOOKING_FOR_OPTIONS.map(opt => {
                  const active = userVibe.lookingForId === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.studioChip, active && styles.studioChipActive]}
                      onPress={() =>
                        setUserVibe(prev => ({ ...prev, lookingForId: opt.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.studioChipText,
                          active && styles.studioChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.vibeGroupLabel}>LANGUAGES SPOKEN</Text>
              <View style={styles.chipWrap}>
                {LANGUAGE_TAGS.map(lang => {
                  const active = userVibe.languages.includes(lang);
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={[styles.studioChip, active && styles.studioChipActive]}
                      onPress={() => toggleMyLanguage(lang)}
                    >
                      <Text
                        style={[
                          styles.studioChipText,
                          active && styles.studioChipTextActive,
                        ]}
                      >
                        🌐 {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.vibeGroupLabel}>YOUR EXPRESSION</Text>
              <View style={styles.chipWrap}>
                {[
                  { id: 'femme' as PatronGender, label: 'Femme' },
                  { id: 'masc' as PatronGender, label: 'Masc' },
                  { id: 'nonbinary' as PatronGender, label: 'Non-Binary' },
                ].map(opt => {
                  const active = (userVibe.gender || 'nonbinary') === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.studioChip, active && styles.studioChipActive]}
                      onPress={() =>
                        setUserVibe(prev => ({ ...prev, gender: opt.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.studioChipText,
                          active && styles.studioChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.vibeGroupLabel}>COMFORT ANIME / SHOW</Text>
              <TextInput
                style={styles.animeInput}
                placeholder="e.g., Spirited Away, Haikyuu, JJK..."
                placeholderTextColor="rgba(255,255,255,0.35)"
                value={userVibe.comfortAnime}
                onChangeText={val =>
                  setUserVibe(prev => ({ ...prev, comfortAnime: val }))
                }
              />
            </ScrollView>

            <TouchableOpacity
              style={styles.saveVibeBtn}
              onPress={() => {
                setVibeEditorVisible(false);
                saveDiscoverVibeApi(userVibe).catch(() => {});
              }}
            >
              <Text style={styles.saveVibeText}>UPDATE MY DISCOVER VIBE ✧</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ═══ PATRON PROFILE PREVIEW SHEET ═══ */}
      <PatronPreviewModal
        visible={Boolean(previewPatron)}
        patron={
          previewPatron
            ? toPatronProfile(
                previewPatron,
                Boolean(followedMap[previewPatron.id]),
              )
            : null
        }
        isOwnProfile={previewPatron?.id === currentUser._id}
        onClose={() => setPreviewPatron(null)}
        onToggleFollow={onToggleFollow}
        onJoinRoom={onJoinRoom}
        onSendGiftPress={() => {
          if (previewPatron) {
            setGiftTarget(previewPatron);
          }
        }}
        onMessagePress={
          onOpenDMs && previewPatron
            ? () =>
                onOpenDMs(
                  toPatronProfile(
                    previewPatron,
                    Boolean(followedMap[previewPatron.id]),
                  ),
                )
            : undefined
        }
      />

      {/* ═══ BESTOW GIFT MODAL ═══ */}
      <Modal
        visible={Boolean(giftTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setGiftTarget(null)}
      >
        <View style={styles.giftOverlay}>
          <TouchableOpacity
            style={styles.giftBackdrop}
            activeOpacity={1}
            onPress={() => setGiftTarget(null)}
          />
          <View style={styles.giftSheet}>
            <View style={styles.giftHandle} />
            <Text style={styles.giftTitle}>
              BESTOW GIFT TO {giftTarget?.name.toUpperCase()}
            </Text>
            <Text style={styles.giftBalance}>Available: ◈ {userCoins} Coins</Text>

            <View style={styles.giftGrid}>
              {GIFT_TIERS.map(g => (
                <TouchableOpacity
                  key={g.id}
                  style={styles.giftTile}
                  onPress={() => handleGiftSelect(g.coins, g.name)}
                >
                  <Text style={styles.giftEmoji}>{g.emoji}</Text>
                  <Text style={styles.giftName}>{g.name}</Text>
                  <Text style={styles.giftCost}>◈ {g.coins}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07070a' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(7, 7, 10, 0.98)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.16)',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    minWidth: 66,
  },
  coinDiamond: { color: '#dfba73', fontSize: 11 },
  coinAmount: { color: '#dfba73', fontSize: 12, fontWeight: '900' },
  headerCenter: { alignItems: 'center' },
  headerTitle: {
    color: '#dfba73',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 4,
  },
  headerAccentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  headerLine: {
    width: 14,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.35)',
  },
  headerSub: {
    color: 'rgba(223, 186, 115, 0.7)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 2,
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 170, 0.28)',
    backgroundColor: 'rgba(0, 255, 170, 0.07)',
    minWidth: 66,
    justifyContent: 'center',
  },
  liveDotEmerald: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ffaa',
  },
  onlineText: { color: '#00ffaa', fontSize: 10, fontWeight: '900' },

  // Search + Your Vibe Strip
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 9,
    paddingBottom: 8,
    backgroundColor: '#09090f',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    gap: 7,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#12121b',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    paddingHorizontal: 12,
  },
  searchGlyph: {
    color: '#dfba73',
    fontSize: 16,
    marginRight: 8,
    fontWeight: '700',
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 12.5,
    paddingVertical: 8,
  },
  clearSearchBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  clearSearchText: { color: 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: '800' },

  myVibeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    gap: 8,
  },
  myVibeLabel: {
    flex: 1,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 10.5,
    fontWeight: '700',
  },
  myVibeEdit: { color: '#dfba73', fontSize: 10.5, fontWeight: '900' },

  // Sub-tabs
  subTabBar: {
    flexDirection: 'row',
    backgroundColor: '#09090f',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  subTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    position: 'relative',
  },
  subTabText: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  subTabTextActive: { color: '#dfba73' },
  subTabIndicator: {
    position: 'absolute',
    bottom: 0,
    width: '55%',
    height: 2,
    backgroundColor: '#dfba73',
    borderRadius: 1,
  },

  // Suggested & Hobby Radar
  scrollView: { flex: 1 },
  listContent: { padding: 16, gap: 10 },
  sectionHeader: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  radarCard: {
    backgroundColor: '#0c0c14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.24)',
    padding: 12,
  },
  radarEyebrow: {
    color: '#dfba73',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  radarRow: { gap: 8 },
  radarPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
  },
  radarText: { color: '#fff', fontSize: 11, fontWeight: '800' },

  liveStripBlock: { marginTop: 2, marginBottom: 4 },
  liveScroll: { gap: 12, paddingTop: 10, paddingBottom: 4 },
  liveMiniCard: {
    width: 84,
    alignItems: 'center',
    backgroundColor: '#0c0c14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  miniAvatarRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    position: 'relative',
  },
  miniEmoji: { fontSize: 22 },
  miniOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00ffaa',
    borderWidth: 1.5,
    borderColor: '#0c0c14',
  },
  miniName: { color: '#fff', fontSize: 11, fontWeight: '800', marginBottom: 4 },
  miniJoinPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    maxWidth: '100%',
  },
  miniJoinText: { color: '#00e5ff', fontSize: 9, fontWeight: '800' },

  suggestedPills: { gap: 7, paddingVertical: 2 },
  smallFilterPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  smallFilterPillActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
  },
  smallFilterText: { color: 'rgba(255,255,255,0.55)', fontSize: 10.5, fontWeight: '800' },
  smallFilterTextActive: { color: '#dfba73' },

  personCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0c0c14',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.2)',
    padding: 12,
    gap: 10,
  },
  personLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  personAvatarRing: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  personEmoji: { fontSize: 23 },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#00ffaa',
    borderWidth: 2,
    borderColor: '#0c0c14',
  },
  personInfo: { flex: 1 },
  personNameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  personName: { color: '#fff', fontSize: 14, fontWeight: '900', flexShrink: 1 },
  vipPill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  vipText: { color: '#dfba73', fontSize: 8, fontWeight: '900' },
  matchScoreBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(0, 255, 170, 0.1)',
  },
  matchScoreText: { color: '#00ffaa', fontSize: 8.5, fontWeight: '900' },
  personHandle: { color: 'rgba(255,255,255,0.52)', fontSize: 11, marginTop: 2 },

  personHobbiesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 5 },
  miniHobbyChip: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  miniHobbyChipShared: {
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
  },
  miniHobbyText: { color: 'rgba(255,255,255,0.68)', fontSize: 9.5, fontWeight: '700' },
  miniHobbyTextShared: { color: '#dfba73', fontWeight: '800' },

  chipLine: { flexDirection: 'row', marginTop: 5 },
  roomBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.35)',
  },
  roomBadgeText: { color: '#00e5ff', fontSize: 9, fontWeight: '800' },

  followBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: '#dfba73',
  },
  followingBtn: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  followBtnText: { color: '#07070a', fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
  followingBtnText: { color: '#fff' },

  emptySearchBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptySearchEmoji: { fontSize: 32, color: '#dfba73', marginBottom: 8 },
  emptySearchTitle: { color: '#fff', fontSize: 16, fontWeight: '900' },
  emptySearchSub: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
  },

  // Vibe Studio Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: { flex: 1 },
  vibeSheet: {
    maxHeight: '84%',
    backgroundColor: '#0c0c14',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    padding: 20,
    paddingBottom: 30,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    color: '#dfba73',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.8,
    textAlign: 'center',
  },
  vibeSheetSub: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 12,
  },
  vibeGroupLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginTop: 12,
    marginBottom: 8,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  studioChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  studioChipActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
  },
  studioChipText: { color: 'rgba(255,255,255,0.72)', fontSize: 11.5, fontWeight: '700' },
  studioChipTextActive: { color: '#dfba73', fontWeight: '900' },
  animeInput: {
    backgroundColor: '#13131f',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
    marginBottom: 8,
  },
  saveVibeBtn: {
    marginTop: 14,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  saveVibeText: { color: '#07070a', fontSize: 12, fontWeight: '900', letterSpacing: 1.3 },

  // Gift Modal
  giftOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  giftBackdrop: { flex: 1 },
  giftSheet: {
    backgroundColor: '#0c0c14',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    padding: 20,
    paddingBottom: 32,
  },
  giftHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  giftTitle: {
    color: '#dfba73',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.8,
    textAlign: 'center',
  },
  giftBalance: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  giftGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  giftTile: {
    width: '48.2%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingVertical: 14,
    alignItems: 'center',
  },
  giftEmoji: { fontSize: 26, marginBottom: 4 },
  giftName: { color: '#fff', fontSize: 12, fontWeight: '800' },
  giftCost: { color: '#dfba73', fontSize: 11, fontWeight: '900', marginTop: 3 },
  bottomSpacer: { height: 24 },
});
