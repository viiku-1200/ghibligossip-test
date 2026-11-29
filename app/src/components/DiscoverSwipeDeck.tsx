/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Interactive Discover Swipe Deck
 * ══════════════════════════════════════════════════
 * Tactile PanResponder swipe cards with Make Friends /
 * Vibe Match modes, Mood & Hobby matching (Singing,
 * Gaming, Voice Acting, Anime, etc.), Rewind & Match sheet.
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  Image,
  Modal,
  ScrollView,
} from 'react-native';
import {
  AgeBracket,
  computePatronCompatibility,
  DEFAULT_DISCOVER_FILTERS,
  DiscoverFilters,
  DiscoverPatron,
  filterDiscoverPatrons,
  getHobbyMeta,
  getLookingForMeta,
  getMoodMeta,
  HOBBY_CATALOG,
  PatronGender,
  ROOM_INTEREST_FILTERS,
  SwipeIntent,
  UserVibeProfile,
  VIBE_MOODS,
} from '../types/discover';

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.25;
const CARD_HEIGHT = Math.min(Math.max(height * 0.445, 340), 398);
const HERO_HEIGHT = Math.round(CARD_HEIGHT * 0.45);

interface DiscoverSwipeDeckProps {
  patrons: DiscoverPatron[];
  userVibe: UserVibeProfile;
  followedMap: Record<string, boolean>;
  initialHobbyFilter?: string;
  incomingMatchPatron?: DiscoverPatron | null;
  onConsumeInitialHobby?: () => void;
  onConsumeIncomingMatch?: () => void;
  onFollowPatron: (patronId: string) => void;
  onSwipeDecision?: (
    patron: DiscoverPatron,
    direction: 'left' | 'right',
    intent: SwipeIntent,
  ) => Promise<{ isMutualMatch?: boolean } | void>;
  onUndoSwipe?: (patron: DiscoverPatron) => void;
  onInspectPatron: (patron: DiscoverPatron) => void;
  onJoinRoom: (roomId: string, roomName: string) => void;
  onStartIcebreakerWith: (patron: DiscoverPatron) => void;
}

const AGE_OPTIONS: Array<{ id: AgeBracket; label: string }> = [
  { id: 'all', label: 'All Ages' },
  { id: '18-21', label: '18 – 21' },
  { id: '22-26', label: '22 – 26' },
  { id: '27+', label: '27+' },
];

const GENDER_OPTIONS: Array<{ id: 'all' | PatronGender; label: string }> = [
  { id: 'all', label: 'Everyone' },
  { id: 'femme', label: 'Femme Spirits' },
  { id: 'masc', label: 'Masc Spirits' },
  { id: 'nonbinary', label: 'Non-Binary' },
];

export default function DiscoverSwipeDeck({
  patrons,
  userVibe,
  followedMap,
  initialHobbyFilter,
  incomingMatchPatron,
  onConsumeInitialHobby,
  onConsumeIncomingMatch,
  onFollowPatron,
  onSwipeDecision,
  onUndoSwipe,
  onInspectPatron,
  onJoinRoom,
  onStartIcebreakerWith,
}: DiscoverSwipeDeckProps) {
  const [filters, setFilters] = useState<DiscoverFilters>(DEFAULT_DISCOVER_FILTERS);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [history, setHistory] = useState<
    Array<{ index: number; decision: 'left' | 'right' }>
  >([]);
  const [matchedPatron, setMatchedPatron] = useState<DiscoverPatron | null>(null);

  const position = useRef(new Animated.ValueXY()).current;
  const isAnimatingRef = useRef(false);

  // Sync quick hobby radar shortcut into Swipe Deck filters
  useEffect(() => {
    if (initialHobbyFilter) {
      setFilters(prev => ({ ...prev, hobbyId: initialHobbyFilter }));
      onConsumeInitialHobby?.();
    }
  }, [initialHobbyFilter, onConsumeInitialHobby]);

  // Show Mutual Match modal immediately if remote peer swipes right back in real time
  useEffect(() => {
    if (incomingMatchPatron) {
      setMatchedPatron(incomingMatchPatron);
      onConsumeIncomingMatch?.();
    }
  }, [incomingMatchPatron, onConsumeIncomingMatch]);

  const deck = useMemo(() => {
    const filtered = filterDiscoverPatrons(patrons, filters);
    return [...filtered].sort((a, b) => {
      const aSwiped = a.alreadySwiped ? 1 : 0;
      const bSwiped = b.alreadySwiped ? 1 : 0;
      if (aSwiped !== bSwiped) return aSwiped - bSwiped;
      const sa = computePatronCompatibility(a, userVibe).score;
      const sb = computePatronCompatibility(b, userVibe).score;
      return sb - sa;
    });
  }, [patrons, filters, userVibe]);

  useEffect(() => {
    setCurrentIndex(0);
    setHistory([]);
    position.setValue({ x: 0, y: 0 });
    isAnimatingRef.current = false;
  }, [filters, position]);

  const currentPatron = deck[currentIndex] || null;
  const nextPatron = deck[currentIndex + 1] || null;

  const activeFilterCount =
    (filters.roomInterest !== 'all' ? 1 : 0) +
    (filters.hobbyId !== 'all' ? 1 : 0) +
    (filters.moodId !== 'all' ? 1 : 0) +
    (filters.gender !== 'all' ? 1 : 0) +
    (filters.ageBracket !== 'all' ? 1 : 0);

  const performSwipe = (direction: 'left' | 'right') => {
    if (!currentPatron || isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    const toX = direction === 'right' ? width * 1.35 : -width * 1.35;
    Animated.timing(position, {
      toValue: { x: toX, y: 24 },
      duration: 210,
      useNativeDriver: true,
    }).start(() => {
      const swipedPatron = currentPatron;
      setHistory(prev => [...prev, { index: currentIndex, decision: direction }]);
      setCurrentIndex(prev => prev + 1);
      position.setValue({ x: 0, y: 0 });
      isAnimatingRef.current = false;

      if (direction === 'right') {
        if (!followedMap[swipedPatron.id]) {
          onFollowPatron(swipedPatron.id);
        }
        if (swipedPatron.likesBack) {
          setMatchedPatron(swipedPatron);
        }
      }

      if (onSwipeDecision) {
        onSwipeDecision(swipedPatron, direction, filters.intent)
          .then(res => {
            if (direction === 'right' && res?.isMutualMatch && !swipedPatron.likesBack) {
              setMatchedPatron(swipedPatron);
            }
          })
          .catch(() => {});
      }
    });
  };

  const swipeFnRef = useRef(performSwipe);
  swipeFnRef.current = performSwipe;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !isAnimatingRef.current &&
        Math.abs(gesture.dx) > 12 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.25,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy * 0.25 });
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          swipeFnRef.current('right');
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          swipeFnRef.current('left');
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const handleRewind = () => {
    if (history.length === 0 || isAnimatingRef.current) return;
    const last = history[history.length - 1];
    const target = deck[last.index];
    setHistory(prev => prev.slice(0, -1));
    setCurrentIndex(last.index);
    position.setValue({ x: 0, y: 0 });
    if (target) {
      onUndoSwipe?.(target);
    }
  };

  const rotate = position.x.interpolate({
    inputRange: [-width * 0.5, 0, width * 0.5],
    outputRange: ['-9deg', '0deg', '9deg'],
    extrapolate: 'clamp',
  });

  const likeStampOpacity = position.x.interpolate({
    inputRange: [24, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const passStampOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, -24],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const nextCardScale = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
    outputRange: [0.99, 0.94, 0.99],
    extrapolate: 'clamp',
  });

  const isVibeIntent = filters.intent === 'vibe';
  const accentColor = isVibeIntent ? '#f08ca5' : '#dfba73';

  const currentCompat = currentPatron
    ? computePatronCompatibility(currentPatron, userVibe)
    : null;
  const currentMood = currentPatron ? getMoodMeta(currentPatron.moodId) : null;
  const currentLooking = currentPatron
    ? getLookingForMeta(currentPatron.lookingForId)
    : null;

  const matchedCompat = matchedPatron
    ? computePatronCompatibility(matchedPatron, userVibe)
    : null;

  return (
    <View style={styles.container}>
      {/* ═══ INTENT TOGGLE + FILTERS ROW ═══ */}
      <View style={styles.controlsBar}>
        <View style={styles.intentSwitch}>
          {[
            { id: 'friends' as SwipeIntent, label: '✦ Make Friends' },
            { id: 'vibe' as SwipeIntent, label: '♥ Vibe Match' },
          ].map(item => {
            const active = filters.intent === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.intentPill,
                  active &&
                    (item.id === 'vibe'
                      ? styles.intentPillVibeActive
                      : styles.intentPillFriendsActive),
                ]}
                onPress={() => setFilters(prev => ({ ...prev, intent: item.id }))}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.intentText,
                    active &&
                      (item.id === 'vibe'
                        ? styles.intentTextVibeActive
                        : styles.intentTextFriendsActive),
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[
            styles.filterBtn,
            activeFilterCount > 0 && styles.filterBtnActive,
          ]}
          onPress={() => setFilterModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.filterBtnText,
              activeFilterCount > 0 && styles.filterBtnTextActive,
            ]}
          >
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ═══ QUICK HOBBY FOCUS STRIP ═══ */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.hobbyStripScroll}
        contentContainerStyle={styles.hobbyStripContent}
      >
        <TouchableOpacity
          style={[
            styles.hobbyQuickPill,
            filters.hobbyId === 'all' && styles.hobbyQuickPillActive,
          ]}
          onPress={() => setFilters(prev => ({ ...prev, hobbyId: 'all' }))}
        >
          <Text
            style={[
              styles.hobbyQuickText,
              filters.hobbyId === 'all' && styles.hobbyQuickTextActive,
            ]}
          >
            All Vibes
          </Text>
        </TouchableOpacity>

        {HOBBY_CATALOG.map(hobby => {
          const active = filters.hobbyId === hobby.id;
          return (
            <TouchableOpacity
              key={hobby.id}
              style={[
                styles.hobbyQuickPill,
                active && styles.hobbyQuickPillActive,
              ]}
              onPress={() =>
                setFilters(prev => ({
                  ...prev,
                  hobbyId: prev.hobbyId === hobby.id ? 'all' : hobby.id,
                }))
              }
            >
              <Text
                style={[
                  styles.hobbyQuickText,
                  active && styles.hobbyQuickTextActive,
                ]}
              >
                {hobby.emoji} {hobby.shortLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ═══ SWIPE CARD STACK ═══ */}
      <View style={styles.deckArea}>
        {currentPatron && currentCompat && currentMood && currentLooking ? (
          <>
            {/* Background Next Card */}
            {nextPatron && (
              <Animated.View
                key={`next_${nextPatron.id}`}
                style={[
                  styles.card,
                  styles.nextCard,
                  { transform: [{ scale: nextCardScale }] },
                ]}
              >
                <View style={styles.heroSection}>
                  <Image
                    source={nextPatron.heroBackdrop}
                    style={styles.heroImg}
                    resizeMode="cover"
                  />
                  <View style={styles.heroScrimTop} />
                  <View style={styles.heroScrimMid} />
                  <View style={styles.heroScrimBottom} />
                  <View style={styles.heroTopRow}>
                    <View style={styles.moodPill}>
                      <Text style={styles.moodPillText}>
                        {getMoodMeta(nextPatron.moodId).label}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.avatarRow}>
                    <View style={[styles.avatarCrest, { borderColor: accentColor }]}>
                      <Text style={styles.avatarEmoji}>{nextPatron.emoji}</Text>
                    </View>
                    <View style={styles.titleBlock}>
                      <Text style={styles.patronName}>{nextPatron.name}</Text>
                      <Text style={styles.patronMeta}>
                        {nextPatron.handle} · {nextPatron.age}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.cardBody} />
              </Animated.View>
            )}

            {/* Top Interactive Draggable Card */}
            <Animated.View
              key={currentPatron.id}
              {...panResponder.panHandlers}
              style={[
                styles.card,
                styles.topCard,
                isVibeIntent && styles.cardVibe,
                {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate },
                  ],
                },
              ]}
            >
              {/* Atmospheric Sanctuary Backdrop Header */}
              <View style={styles.heroSection}>
                <Image
                  source={currentPatron.heroBackdrop}
                  style={styles.heroImg}
                  resizeMode="cover"
                />
                <View style={styles.heroScrimTop} />
                <View style={styles.heroScrimMid} />
                <View style={styles.heroScrimBottom} />

                {/* Top Badges */}
                <View style={styles.heroTopRow}>
                  <View style={[styles.compatPill, { borderColor: accentColor }]}>
                    <Text style={[styles.compatText, { color: accentColor }]}>
                      {currentCompat.score}% MATCH
                    </Text>
                  </View>

                  {currentPatron.activeRoom ? (
                    <TouchableOpacity
                      style={styles.liveRoomPill}
                      onPress={() =>
                        onJoinRoom(
                          currentPatron.activeRoom!.id,
                          currentPatron.activeRoom!.name,
                        )
                      }
                    >
                      <View style={styles.liveDot} />
                      <Text style={styles.liveRoomText} numberOfLines={1}>
                        {currentPatron.activeRoom.name}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.moodPill}>
                      <Text style={styles.moodPillText}>
                        {currentMood.emoji} {currentMood.shortLabel}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Swipe Decision Stamps */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stampBadge,
                    styles.likeStamp,
                    { opacity: likeStampOpacity, borderColor: accentColor },
                  ]}
                >
                  <Text style={[styles.stampText, { color: accentColor }]}>
                    {isVibeIntent ? 'VIBE ✧' : 'FRIEND +'}
                  </Text>
                </Animated.View>

                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stampBadge,
                    styles.passStamp,
                    { opacity: passStampOpacity },
                  ]}
                >
                  <Text style={[styles.stampText, styles.passStampText]}>PASS</Text>
                </Animated.View>

                {/* Anime Avatar Crest Seated Along Horizon */}
                <View style={styles.avatarRow}>
                  <View style={[styles.avatarCrest, { borderColor: accentColor }]}>
                    <Text style={styles.avatarEmoji}>{currentPatron.emoji}</Text>
                    {currentPatron.isOnline && <View style={styles.onlineBadge} />}
                  </View>

                  <View style={styles.titleBlock}>
                    <View style={styles.nameLine}>
                      <Text style={styles.patronName} numberOfLines={1}>
                        {currentPatron.name}, {currentPatron.age}
                      </Text>
                      {currentPatron.vipTier !== 'NONE' && (
                        <View style={styles.vipPill}>
                          <Text style={styles.vipText}>{currentPatron.vipTier}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.patronMeta} numberOfLines={1}>
                      {currentMood.emoji} {currentMood.shortLabel} · 🌐{' '}
                      {currentPatron.languages.join(' · ')}
                      {currentPatron.isVerifiedUser ? ' · ✓ Live' : ''}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Solid Obsidian Body: Bio, Hobbies, Intent & Gossip */}
              <View style={styles.cardBody}>
                <Text style={styles.bioText} numberOfLines={2}>
                  {currentPatron.bio}
                </Text>

                {/* Hobby Pills (Shared hobbies glow gold) */}
                <View style={styles.hobbiesWrap}>
                  {currentPatron.hobbyIds.map(hid => {
                    const meta = getHobbyMeta(hid);
                    const isShared = currentCompat.sharedHobbyIds.includes(hid);
                    return (
                      <View
                        key={hid}
                        style={[
                          styles.hobbyTag,
                          isShared && styles.hobbyTagShared,
                        ]}
                      >
                        <Text
                          style={[
                            styles.hobbyTagText,
                            isShared && styles.hobbyTagTextShared,
                          ]}
                        >
                          {meta.emoji} {meta.shortLabel}
                          {isShared ? ' ✦' : ''}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Looking For & Sanctuary Chip */}
                <View style={styles.metaRow}>
                  <View style={styles.lookingPill}>
                    <Text style={styles.lookingText} numberOfLines={1}>
                      {currentLooking.label}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.roomChip}
                    onPress={() =>
                      onJoinRoom(
                        currentPatron.favRoomIds[0] || 'lobby',
                        currentPatron.favRooms[0] || 'Galaxy Lobby',
                      )
                    }
                  >
                    <Text style={styles.roomChipText} numberOfLines={1}>
                      ✦ {currentPatron.favRooms[0]}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Recent Feed / Anime Taste */}
                <View style={styles.recentPostBox}>
                  <View style={styles.recentHeader}>
                    <Text style={styles.recentLabel} numberOfLines={1}>
                      🎬 {currentPatron.favoriteAnime.toUpperCase()}
                    </Text>
                    <Text style={styles.recentTime}>
                      {currentPatron.recentPostTime}
                    </Text>
                  </View>
                  <Text style={styles.recentText} numberOfLines={1}>
                    “{currentPatron.recentPost}”
                  </Text>
                </View>
              </View>
            </Animated.View>
          </>
        ) : (
          <View style={styles.emptyDeckCard}>
            <Text style={styles.emptyIcon}>✧</Text>
            <Text style={styles.emptyTitle}>You’ve Explored Every Match</Text>
            <Text style={styles.emptyDesc}>
              {deck.length === 0
                ? 'No patrons match your active Hobby, Mood, or Sanctuary filters.'
                : 'Rewind your stack or relax filters to meet more Patrons across the sanctuaries.'}
            </Text>
            <View style={styles.emptyBtns}>
              {deck.length > 0 && (
                <TouchableOpacity
                  style={styles.resetPrimaryBtn}
                  onPress={() => {
                    setCurrentIndex(0);
                    setHistory([]);
                  }}
                >
                  <Text style={styles.resetPrimaryText}>RELOAD STACK</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.resetSecondaryBtn}
                onPress={() => setFilters(DEFAULT_DISCOVER_FILTERS)}
              >
                <Text style={styles.resetSecondaryText}>RESET FILTERS</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* ═══ TACTILE ACTION BAR ═══ */}
      {currentPatron && (
        <View style={styles.actionDock}>
          <TouchableOpacity
            style={[
              styles.smallCircleBtn,
              history.length === 0 && styles.disabledBtn,
            ]}
            disabled={history.length === 0}
            onPress={handleRewind}
          >
            <Text style={styles.rewindIcon}>↺</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.passCircleBtn}
            onPress={() => performSwipe('left')}
            activeOpacity={0.8}
          >
            <Text style={styles.passIcon}>✕</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.peekCircleBtn}
            onPress={() => onInspectPatron(currentPatron)}
            activeOpacity={0.8}
          >
            <Text style={styles.peekIcon}>◈</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.connectCircleBtn,
              isVibeIntent ? styles.connectCircleVibe : styles.connectCircleFriends,
              { borderColor: accentColor },
            ]}
            onPress={() => performSwipe('right')}
            activeOpacity={0.8}
          >
            <Text style={[styles.connectIcon, { color: accentColor }]}>
              {isVibeIntent ? '♥' : '✧'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ═══ EXPANDED FILTERS MODAL ═══ */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setFilterModalVisible(false)}
          />
          <View style={styles.filterSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>CURATE YOUR MATCHES</Text>
              <TouchableOpacity
                onPress={() =>
                  setFilters(prev => ({
                    ...DEFAULT_DISCOVER_FILTERS,
                    intent: prev.intent,
                  }))
                }
              >
                <Text style={styles.clearLink}>Reset</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.filterSectionLabel}>BY HOBBY & TALENT</Text>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[
                    styles.filterChip,
                    filters.hobbyId === 'all' && styles.filterChipActive,
                  ]}
                  onPress={() =>
                    setFilters(prev => ({ ...prev, hobbyId: 'all' }))
                  }
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filters.hobbyId === 'all' && styles.filterChipTextActive,
                    ]}
                  >
                    All Hobbies
                  </Text>
                </TouchableOpacity>
                {HOBBY_CATALOG.map(h => {
                  const active = filters.hobbyId === h.id;
                  return (
                    <TouchableOpacity
                      key={h.id}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() =>
                        setFilters(prev => ({ ...prev, hobbyId: h.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {h.emoji} {h.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterSectionLabel}>BY CURRENT MOOD</Text>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[
                    styles.filterChip,
                    filters.moodId === 'all' && styles.filterChipActive,
                  ]}
                  onPress={() => setFilters(prev => ({ ...prev, moodId: 'all' }))}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filters.moodId === 'all' && styles.filterChipTextActive,
                    ]}
                  >
                    Any Mood
                  </Text>
                </TouchableOpacity>
                {VIBE_MOODS.map(m => {
                  const active = filters.moodId === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setFilters(prev => ({ ...prev, moodId: m.id }))}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterSectionLabel}>FAVORITE SANCTUARY</Text>
              <View style={styles.chipWrap}>
                {ROOM_INTEREST_FILTERS.map(room => {
                  const active = filters.roomInterest === room.id;
                  return (
                    <TouchableOpacity
                      key={room.id}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() =>
                        setFilters(prev => ({ ...prev, roomInterest: room.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {room.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterSectionLabel}>PATRON EXPRESSION</Text>
              <View style={styles.chipWrap}>
                {GENDER_OPTIONS.map(opt => {
                  const active = filters.gender === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() =>
                        setFilters(prev => ({ ...prev, gender: opt.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterSectionLabel}>AGE RANGE</Text>
              <View style={styles.chipWrap}>
                {AGE_OPTIONS.map(opt => {
                  const active = filters.ageBracket === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() =>
                        setFilters(prev => ({ ...prev, ageBracket: opt.id }))
                      }
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.applyBtnText}>
                SHOW {deck.length} MATCHING PATRONS ✧
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ═══ MUTUAL MATCH CELEBRATION MODAL ═══ */}
      <Modal
        visible={Boolean(matchedPatron)}
        transparent
        animationType="fade"
        onRequestClose={() => setMatchedPatron(null)}
      >
        <View style={styles.matchOverlay}>
          <View style={styles.matchCard}>
            <Text style={styles.matchEyebrow}>MUTUAL CONNECTION</Text>
            <Text style={styles.matchHeadline}>
              {isVibeIntent ? 'IT’S A GILDED VIBE ✧' : 'NEW SANCTUARY FRIEND ✧'}
            </Text>

            <View style={styles.matchCrestRow}>
              <View style={styles.matchCrestCircle}>
                <Text style={styles.matchEmoji}>✨</Text>
              </View>
              <Text style={styles.matchBridge}>✦</Text>
              <View style={[styles.matchCrestCircle, { borderColor: accentColor }]}>
                <Text style={styles.matchEmoji}>{matchedPatron?.emoji}</Text>
              </View>
            </View>

            <Text style={styles.matchSub}>
              You & {matchedPatron?.name} share a{' '}
              {matchedCompat?.score ?? matchedPatron?.compatibility}% vibe match
              {matchedCompat && matchedCompat.sharedHobbyIds.length > 0
                ? ` on ${matchedCompat.sharedHobbyIds
                    .map(id => getHobbyMeta(id).shortLabel)
                    .join(' & ')}`
                : ''}.
            </Text>

            <TouchableOpacity
              style={styles.matchPrimaryBtn}
              onPress={() => {
                const patron = matchedPatron;
                setMatchedPatron(null);
                if (patron) onStartIcebreakerWith(patron);
              }}
            >
              <Text style={styles.matchPrimaryText}>START 1-ON-1 ICEBREAKER 🎙️</Text>
            </TouchableOpacity>

            {matchedPatron?.activeRoom && (
              <TouchableOpacity
                style={styles.matchRoomBtn}
                onPress={() => {
                  const room = matchedPatron.activeRoom!;
                  setMatchedPatron(null);
                  onJoinRoom(room.id, room.name);
                }}
              >
                <Text style={styles.matchRoomText}>
                  JOIN THEM IN {matchedPatron.activeRoom.name.toUpperCase()}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.matchDismissBtn}
              onPress={() => setMatchedPatron(null)}
            >
              <Text style={styles.matchDismissText}>Keep Swiping</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },

  // Intent + Filters
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  intentSwitch: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  intentPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
  },
  intentPillFriendsActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.18)',
    borderColor: '#dfba73',
  },
  intentPillVibeActive: {
    backgroundColor: 'rgba(240, 140, 165, 0.18)',
    borderColor: '#f08ca5',
  },
  intentText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '800',
  },
  intentTextFriendsActive: { color: '#dfba73' },
  intentTextVibeActive: { color: '#f08ca5' },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  filterBtnActive: {
    borderColor: 'rgba(223, 186, 115, 0.5)',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  filterBtnText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '800',
  },
  filterBtnTextActive: { color: '#dfba73' },

  // Quick Hobby Focus Strip
  hobbyStripScroll: { maxHeight: 34, marginBottom: 8 },
  hobbyStripContent: { gap: 6, alignItems: 'center' },
  hobbyQuickPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  hobbyQuickPillActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
  },
  hobbyQuickText: { color: 'rgba(255,255,255,0.58)', fontSize: 10, fontWeight: '700' },
  hobbyQuickTextActive: { color: '#dfba73', fontWeight: '900' },

  // Deck
  deckArea: {
    height: CARD_HEIGHT,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: CARD_HEIGHT,
    backgroundColor: '#0c0c14',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 10,
  },
  topCard: { zIndex: 2 },
  cardVibe: { borderColor: 'rgba(240, 140, 165, 0.42)' },
  nextCard: {
    zIndex: 1,
    opacity: 0.72,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  heroSection: {
    height: HERO_HEIGHT,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    padding: 13,
  },
  heroImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HERO_HEIGHT,
  },
  heroScrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 54,
    backgroundColor: 'rgba(7, 7, 10, 0.45)',
  },
  heroScrimMid: {
    position: 'absolute',
    bottom: 62,
    left: 0,
    right: 0,
    height: 44,
    backgroundColor: 'rgba(12, 12, 20, 0.42)',
  },
  heroScrimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 62,
    backgroundColor: 'rgba(12, 12, 20, 0.92)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    zIndex: 2,
  },
  compatPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(7, 7, 10, 0.78)',
    borderWidth: 1,
  },
  compatText: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  liveRoomPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 165,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.45)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ffaa',
  },
  liveRoomText: { color: '#00e5ff', fontSize: 10, fontWeight: '800' },
  moodPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(7, 7, 10, 0.76)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  moodPillText: { color: '#fff', fontSize: 10, fontWeight: '800' },

  // Stamps
  stampBadge: {
    position: 'absolute',
    top: 48,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: 'rgba(7, 7, 10, 0.8)',
    zIndex: 5,
  },
  likeStamp: {
    left: 16,
    transform: [{ rotate: '-12deg' }],
  },
  passStamp: {
    right: 16,
    borderColor: '#ff6b6b',
    transform: [{ rotate: '12deg' }],
  },
  passStampText: { color: '#ff6b6b' },
  stampText: { fontSize: 16, fontWeight: '900', letterSpacing: 2 },

  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    zIndex: 2,
  },
  avatarCrest: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    backgroundColor: '#12121d',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarEmoji: { fontSize: 25 },
  onlineBadge: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#00ffaa',
    borderWidth: 2,
    borderColor: '#0c0c14',
  },
  titleBlock: { flex: 1 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  patronName: { color: '#fff', fontSize: 17, fontWeight: '900', flexShrink: 1 },
  vipPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  vipText: { color: '#dfba73', fontSize: 8, fontWeight: '900' },
  patronMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },

  // Body
  cardBody: {
    flex: 1,
    backgroundColor: '#0c0c14',
    padding: 13,
    justifyContent: 'space-between',
  },
  bioText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12.5,
    lineHeight: 17,
  },
  hobbiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  hobbyTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  hobbyTagShared: {
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderColor: 'rgba(223, 186, 115, 0.55)',
  },
  hobbyTagText: { color: 'rgba(255,255,255,0.78)', fontSize: 10, fontWeight: '700' },
  hobbyTagTextShared: { color: '#dfba73', fontWeight: '900' },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lookingPill: {
    flex: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.25)',
  },
  lookingText: { color: '#9beeff', fontSize: 10, fontWeight: '800' },
  roomChip: {
    maxWidth: 145,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.28)',
  },
  roomChipText: { color: '#dfba73', fontSize: 10, fontWeight: '800' },

  recentPostBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
    gap: 8,
  },
  recentLabel: {
    flex: 1,
    color: 'rgba(223, 186, 115, 0.78)',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  recentTime: { color: 'rgba(255,255,255,0.35)', fontSize: 9 },
  recentText: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11,
    fontStyle: 'italic',
  },

  // Action Dock
  actionDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 10,
    marginBottom: 4,
  },
  smallCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: { opacity: 0.35 },
  rewindIcon: { color: '#fff', fontSize: 18, fontWeight: '700' },
  passCircleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 82, 82, 0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 82, 82, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  passIcon: { color: '#ff6b6b', fontSize: 21, fontWeight: '800' },
  peekCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peekIcon: { color: '#dfba73', fontSize: 15, fontWeight: '800' },
  connectCircleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectCircleFriends: { backgroundColor: 'rgba(223, 186, 115, 0.18)' },
  connectCircleVibe: { backgroundColor: 'rgba(240, 140, 165, 0.16)' },
  connectIcon: { fontSize: 23, fontWeight: '800' },

  // Empty Deck
  emptyDeckCard: {
    width: '100%',
    height: CARD_HEIGHT,
    backgroundColor: '#0c0c14',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyIcon: { fontSize: 34, color: '#dfba73', marginBottom: 10 },
  emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '900', textAlign: 'center' },
  emptyDesc: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 20,
  },
  emptyBtns: { flexDirection: 'row', gap: 10 },
  resetPrimaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#dfba73',
  },
  resetPrimaryText: { color: '#07070a', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  resetSecondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  resetSecondaryText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },

  // Filter Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: { flex: 1 },
  filterSheet: {
    maxHeight: '82%',
    backgroundColor: '#0c0c14',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    padding: 20,
    paddingBottom: 32,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: { color: '#dfba73', fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  clearLink: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '700' },
  filterSectionLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginTop: 12,
    marginBottom: 8,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  filterChipActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
  },
  filterChipText: { color: 'rgba(255,255,255,0.72)', fontSize: 11, fontWeight: '700' },
  filterChipTextActive: { color: '#dfba73', fontWeight: '900' },
  applyBtn: {
    marginTop: 18,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  applyBtnText: { color: '#07070a', fontSize: 12, fontWeight: '900', letterSpacing: 1.4 },

  // Match Modal
  matchOverlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 4, 8, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  matchCard: {
    width: '100%',
    backgroundColor: '#0e0e18',
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.5)',
    padding: 24,
    alignItems: 'center',
  },
  matchEyebrow: {
    color: 'rgba(223, 186, 115, 0.8)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.5,
    marginBottom: 6,
  },
  matchHeadline: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 18,
  },
  matchCrestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  matchCrestCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchEmoji: { fontSize: 30 },
  matchBridge: { color: '#dfba73', fontSize: 18 },
  matchSub: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  matchPrimaryBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#dfba73',
    alignItems: 'center',
    marginBottom: 10,
  },
  matchPrimaryText: { color: '#07070a', fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  matchRoomBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.45)',
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    alignItems: 'center',
    marginBottom: 10,
  },
  matchRoomText: { color: '#00e5ff', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  matchDismissBtn: { paddingVertical: 8 },
  matchDismissText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700' },
});
