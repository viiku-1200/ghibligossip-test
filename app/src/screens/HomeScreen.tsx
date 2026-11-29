/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Luxury Home Screen (Live Metaverse Hub)
 * ══════════════════════════════════════════════════
 * High-end luxury interface for the Live Metaverse Hub:
 * 1. ✧ Live Community Stages ✧ (Real-time Socket.IO stages)
 * 2. ✦ The Sanctuaries · 9 Metaverse Worlds ✦
 * 3. 👑 High-Roller Stages (Top Value Rooms by gift valuation)
 *
 * Aesthetic: Deep Obsidian, Venetian Gold (#dfba73),
 * Frosted Glassmorphism, Tracked Haute-Couture Typography.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Animated,
  Dimensions,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { getRooms } from '../services/roomService';
import { getTopValueRooms } from '../services/userService';
import { connectSocket, onEvent, offEvent } from '../services/socketService';

const { width } = Dimensions.get('window');

// ── 9 Permanent Luxury Sanctuaries ──
const METAVERSE_WORLDS = [
  {
    id: 'lobby',
    name: 'The Galaxy Lobby',
    badge: 'GRAND SALON',
    type: 'Main Hangout Lounge',
    description: 'Chill, converse, and mingle with anime patrons before live shows',
    image: require('../metaverse/anime_image/room_lobby.jpg'),
    users: 154,
    maxUsers: 500,
    themeColor: '#dfba73',
  },
  {
    id: 'comedy',
    name: 'The Laugh Vault',
    badge: 'STAND-UP & ROASTS',
    type: 'Comedy Chamber',
    description: 'Exclusive open mic, crowd work battles & savage comedy sets',
    image: require('../metaverse/anime_image/room_comedy.jpg'),
    users: 28,
    maxUsers: 40,
    themeColor: '#e5a93c',
  },
  {
    id: 'dance',
    name: 'Galaverse Dance',
    badge: 'LIVE ORCHESTRA',
    type: 'Grand Ballroom',
    description: 'Synchronized animated sprite performances & live ballroom acoustics',
    image: require('../metaverse/anime_image/room_comedy.jpg'),
    users: 11,
    maxUsers: 50,
    themeColor: '#ff2d75',
  },
  {
    id: 'acoustic',
    name: 'Velvet Unplugged',
    badge: 'ACOUSTIC SUITE',
    type: 'Private Lounge',
    description: 'Intimate candlelight sessions, acoustic guitarists & indie vocalists',
    image: require('../metaverse/anime_image/room_acoustic.jpg'),
    users: 19,
    maxUsers: 40,
    themeColor: '#b372cf',
  },
  {
    id: 'dj',
    name: 'Rooftop Afterhours',
    badge: 'LO-FI & EDM',
    type: 'Penthouse Deck',
    description: 'Midnight beats, skyline skyline vistas & luxury lo-fi avatar dancefloor',
    image: require('../metaverse/anime_image/room_dj.jpg'),
    users: 35,
    maxUsers: 45,
    themeColor: '#00e5ff',
  },
  {
    id: 'truthdare',
    name: 'The Circle',
    badge: 'HIGH-STAKES',
    type: 'Chamber of Truth',
    description: '6 elite seats, 1 golden spinner. Pure candid confessions & daring feats',
    image: require('../metaverse/anime_image/room_vip.jpg'),
    users: 6,
    maxUsers: 6,
    themeColor: '#8b5cf6',
  },
  {
    id: 'runway',
    name: 'The Catwalk',
    badge: 'HAUTE COUTURE',
    type: 'Runway Arena',
    description: 'Haute couture runway walking, red-carpet paparazzi & live style scoring',
    image: require('../metaverse/anime_image/upperroom_runway.png'),
    users: 48,
    maxUsers: 100,
    themeColor: '#ff3366',
  },
  {
    id: 'vip',
    name: 'VIP Cinema',
    badge: 'MEMBERS ONLY',
    type: 'Private Screening Room',
    description: 'Synchronized cinema theater with velvet recliners & 4K private streaming',
    image: require('../metaverse/anime_image/room_vip.jpg'),
    users: 12,
    maxUsers: 15,
    themeColor: '#dfba73',
  },
  {
    id: 'spinbottle',
    name: 'Spin The Bottle',
    badge: 'DUO CHALLENGER',
    type: 'The Salon',
    description: 'Dual-end golden bottle selects Challenger & Target for duo roasts & dares',
    image: require('../metaverse/anime_image/dancefloor_2.png'),
    users: 8,
    maxUsers: 8,
    themeColor: '#f43f5e',
  },
];

const AVATAR_COLORS = ['#dfba73', '#b372cf', '#00e5ff'];
const AVATAR_INITIALS = ['L', 'S', 'V'];

interface HomeScreenProps {
  onJoinRoom: (roomId: string, roomName: string, roomData?: any) => void;
  onCreateRoom?: () => void;
}

export default function HomeScreen({ onJoinRoom, onCreateRoom }: HomeScreenProps) {
  const [liveRooms, setLiveRooms] = useState<any[]>([]);
  const [topRooms, setTopRooms] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Animations
  const headerFade = useRef(new Animated.Value(0)).current;
  const liveGlow = useRef(new Animated.Value(0.4)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const worldAnims = useRef(METAVERSE_WORLDS.map(() => new Animated.Value(0))).current;

  // ── Fetch data ──
  const fetchData = useCallback(async () => {
    try {
      const [roomRes, topRes] = await Promise.all([
        getRooms().catch(() => ({ success: false, rooms: [] })),
        getTopValueRooms().catch(() => ({ success: false, rooms: [] })),
      ]);

      if (roomRes.success && roomRes.rooms) {
        setLiveRooms(roomRes.rooms);
      }
      if (topRes.success && topRes.rooms) {
        setTopRooms(topRes.rooms);
      }
    } catch (e) {}
  }, []);

  // ── Socket.IO Real-time Connection ──
  useEffect(() => {
    connectSocket();
    fetchData();

    const onRoomCreated = (room: any) => {
      setLiveRooms((prev) => {
        if (prev.some((r) => r._id === room._id)) return prev;
        return [room, ...prev];
      });
    };

    const onRoomClosed = (data: any) => {
      setLiveRooms((prev) => prev.filter((r) => r._id !== data.roomId));
    };

    const onUserJoined = (data: any) => {
      setLiveRooms((prev) =>
        prev.map((r) => {
          if (r._id === data.roomId) {
            return {
              ...r,
              participantCount: data.participantCount || (r.participantCount || 0) + 1,
            };
          }
          return r;
        })
      );
    };

    const onUserLeft = (data: any) => {
      setLiveRooms((prev) =>
        prev.map((r) => {
          if (r._id === data.roomId) {
            return {
              ...r,
              participantCount: Math.max(
                0,
                (data.participantCount || (r.participantCount || 1) - 1)
              ),
            };
          }
          return r;
        })
      );
    };

    onEvent('room-created', onRoomCreated);
    onEvent('room-closed', onRoomClosed);
    onEvent('user-joined', onUserJoined);
    onEvent('user-left', onUserLeft);

    const interval = setInterval(fetchData, 30000);

    return () => {
      offEvent('room-created', onRoomCreated);
      offEvent('room-closed', onRoomClosed);
      offEvent('user-joined', onUserJoined);
      offEvent('user-left', onUserLeft);
      clearInterval(interval);
    };
  }, [fetchData]);

  // ── High-fashion Animations ──
  useEffect(() => {
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    METAVERSE_WORLDS.forEach((_, i) => {
      Animated.timing(worldAnims[i], {
        toValue: 1,
        duration: 500,
        delay: 150 + i * 70,
        useNativeDriver: true,
      }).start();
    });

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.6, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(liveGlow, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(liveGlow, { toValue: 0.4, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ═══ LUXURY HEADER ═══ */}
      <Animated.View style={[styles.header, { opacity: headerFade }]}>
        <View style={styles.headerLeft}>
          <View style={styles.emblemBadge}>
            <Text style={styles.emblemText}>☽</Text>
          </View>
        </View>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>GHIBLI GOSSIP</Text>
          <View style={styles.headerAccentRow}>
            <View style={styles.headerAccentLine} />
            <Text style={styles.headerAccentDiamond}>◈</Text>
            <View style={styles.headerAccentLine} />
          </View>
        </View>

        <View style={styles.headerRight}>
          <Animated.View style={[styles.liveHeaderPill, { opacity: liveGlow }]}>
            <Animated.View
              style={[styles.liveHeaderDotGlow, { transform: [{ scale: pulseAnim }] }]}
            />
            <View style={styles.liveHeaderDot} />
            <Text style={styles.liveHeaderText}>LIVE</Text>
          </Animated.View>
        </View>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#dfba73"
            colors={['#dfba73']}
          />
        }
      >
        {/* ═══════════════════════════════════════════ */}
        {/* ── 1. LIVE COMMUNITY BROADCAST STAGES ── */}
        {/* ═══════════════════════════════════════════ */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionHeaderTitleGroup}>
              <View style={styles.cyanIndicator} />
              <Text style={styles.sectionTitleCyan}>LIVE COMMUNITY STAGES</Text>
            </View>
            <View style={styles.liveCountPill}>
              <Text style={styles.liveCountPillText}>
                {liveRooms.length > 0 ? `${liveRooms.length} ACTIVE` : 'DISPATCH'}
              </Text>
            </View>
          </View>

          {liveRooms.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalScroll}
            >
              {liveRooms.map((room) => {
                const theme = room.themeColor || '#00e5ff';
                const pCount = room.participants?.length || room.participantCount || 1;
                const hostName = room.host?.name || 'Verified Host';

                return (
                  <View key={room._id} style={[styles.communityCard, { borderColor: theme + '50' }]}>
                    <View style={styles.communityCardGlow} />

                    <View style={styles.communityCardTop}>
                      <View style={[styles.communityTypeBadge, { borderColor: theme }]}>
                        <Text style={[styles.communityTypeBadgeText, { color: theme }]}>
                          {(room.type || 'SALON').toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.communityHostTag}>
                        <Text style={styles.communityHostDiamond}>◈</Text>
                        <Text style={styles.communityHostText}>{hostName}</Text>
                      </View>
                    </View>

                    <Text style={styles.communityRoomName} numberOfLines={1}>
                      {room.name}
                    </Text>

                    {room.description ? (
                      <Text style={styles.communityRoomDesc} numberOfLines={2}>
                        {room.description}
                      </Text>
                    ) : (
                      <Text style={styles.communityRoomDescMuted}>
                        Exclusive private broadcast room
                      </Text>
                    )}

                    <View style={styles.communityCardFooter}>
                      <View style={styles.communityMemberRow}>
                        <View style={styles.emeraldDot} />
                        <Text style={styles.communityMemberCount}>{pCount} inside</Text>
                      </View>

                      <TouchableOpacity
                        style={[styles.communityJoinBtn, { backgroundColor: theme }]}
                        onPress={() => onJoinRoom(room._id, room.name, room)}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.communityJoinBtnText}>JOIN STAGE ✧</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            /* Luxury Empty Stage Teaser */
            <View style={styles.emptyChamberBox}>
              <View style={styles.emptyChamberCrest}>
                <Text style={styles.emptyChamberCrestText}>◈</Text>
              </View>
              <Text style={styles.emptyChamberTitle}>PRIVATE STAGES AWAIT</Text>
              <Text style={styles.emptyChamberDesc}>
                Launch an exclusive live voice stage to broadcast, perform, and receive gifts.
              </Text>
              {onCreateRoom && (
                <TouchableOpacity
                  style={styles.emptyChamberBtn}
                  onPress={onCreateRoom}
                  activeOpacity={0.85}
                >
                  <Text style={styles.emptyChamberBtnText}>✦ HOST A LIVE STAGE ✦</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* ═══════════════════════════════════════════ */}
        {/* ── 2. METAVERSE WORLDS (THE 9 REALMS) ── */}
        {/* ═══════════════════════════════════════════ */}
        <View style={styles.section}>
          <View style={styles.metaverseHeaderCenter}>
            <Text style={styles.metaverseTitleGold}>✦ THE SANCTUARIES ✦</Text>
            <Text style={styles.metaverseSubtitle}>9 Permanent Metaverse Realms · 3D Immersive Spaces</Text>
          </View>

          {METAVERSE_WORLDS.map((room, index) => (
            <Animated.View
              key={room.id}
              style={[
                styles.sanctuaryCard,
                { opacity: worldAnims[index] },
              ]}
            >
              {/* Hero Artwork with Luxury Vignette */}
              <View style={styles.heroImageContainer}>
                <Image source={room.image} style={styles.heroImage} />
                <View style={styles.vignetteTop} />
                <View style={styles.vignetteBottom} />

                {/* Badge: Live Realm Indicator */}
                <Animated.View style={[styles.realmLiveBadge, { opacity: liveGlow }]}>
                  <Animated.View
                    style={[
                      styles.realmLiveDotGlow,
                      { transform: [{ scale: pulseAnim }] },
                    ]}
                  />
                  <View style={styles.realmLiveDot} />
                  <Text style={styles.realmLiveText}>LIVE REALM</Text>
                </Animated.View>

                {/* Badge: Category Tag */}
                <View style={styles.realmCategoryBadge}>
                  <Text style={styles.realmCategoryText}>{room.badge}</Text>
                </View>

                {/* Patron Count Overlay */}
                <View style={styles.patronOverlay}>
                  <View style={styles.avatarStack}>
                    {AVATAR_INITIALS.map((initial, i) => (
                      <View
                        key={i}
                        style={[
                          styles.miniAvatar,
                          {
                            backgroundColor: AVATAR_COLORS[i],
                            marginLeft: i > 0 ? -9 : 0,
                            zIndex: 3 - i,
                          },
                        ]}
                      >
                        <Text style={styles.miniAvatarText}>{initial}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={styles.patronCountText}>
                    {room.users} <Text style={styles.patronCountSub}>/ {room.maxUsers}</Text>
                  </Text>
                </View>
              </View>

              {/* Realm Dossier & Action */}
              <View style={styles.realmInfo}>
                <View style={styles.realmHeaderRow}>
                  <Text style={[styles.realmName, { color: room.themeColor }]}>
                    {room.name}
                  </Text>
                  <View style={[styles.themePill, { borderColor: room.themeColor + '40' }]}>
                    <Text style={[styles.themePillText, { color: room.themeColor }]}>
                      {room.type.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <Text style={styles.realmDescription}>{room.description}</Text>

                {/* Luxury Foil Action Button */}
                <TouchableOpacity
                  style={[
                    styles.enterBtn,
                    {
                      borderColor: room.themeColor,
                      backgroundColor: 'rgba(223, 186, 115, 0.08)',
                    },
                  ]}
                  activeOpacity={0.8}
                  onPress={() => onJoinRoom(room.id, room.name)}
                >
                  <Text style={[styles.enterBtnText, { color: room.themeColor }]}>
                    {room.id === 'vip' ? 'ENTER CINEMA SCREENING ✧' : 'ENTER SANCTUARY ✧'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          ))}
        </View>

        {/* ═══════════════════════════════════════════ */}
        {/* ── 3. TOP VALUE ROOMS (HIGH-ROLLERS) ── */}
        {/* ═══════════════════════════════════════════ */}
        {topRooms.length > 0 && (
          <View style={styles.section}>
            <View style={styles.metaverseHeaderCenter}>
              <Text style={styles.metaverseTitleGold}>👑 HIGH-ROLLER STAGES 👑</Text>
              <Text style={styles.metaverseSubtitle}>Ranked by audience volume & live gift valuation</Text>
            </View>

            {topRooms.map((room, index) => {
              const pCount = room.participants?.length || 0;
              const giftVal = room.totalGiftsReceived || 0;
              const hostName = room.host?.name || 'Verified Host';
              const isFirst = index === 0;

              return (
                <View
                  key={room._id}
                  style={[
                    styles.highRollerCard,
                    isFirst && styles.highRollerCardFirst,
                  ]}
                >
                  <View style={styles.highRollerRankContainer}>
                    <Text
                      style={[
                        styles.highRollerRankText,
                        isFirst && styles.highRollerRankGold,
                      ]}
                    >
                      {index === 0 ? '№ 1' : index === 1 ? '№ 2' : index === 2 ? '№ 3' : `№ ${index + 1}`}
                    </Text>
                  </View>

                  <View style={styles.highRollerDetails}>
                    <Text style={styles.highRollerRoomTitle} numberOfLines={1}>
                      {room.name}
                    </Text>
                    <Text style={styles.highRollerMeta}>
                      Host: {hostName} · {pCount} Patrons
                    </Text>
                  </View>

                  <View style={styles.highRollerActionBlock}>
                    <Text style={styles.highRollerValue}>◈ {giftVal} COINS</Text>
                    <TouchableOpacity
                      style={styles.highRollerJoinBtn}
                      onPress={() => onJoinRoom(room._id, room.name, room)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.highRollerJoinText}>ENTER ✧</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07070a',
  },

  // ── Luxury Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(7, 7, 10, 0.98)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.18)',
  },
  headerLeft: {
    width: 44,
    alignItems: 'flex-start',
  },
  emblemBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemText: {
    color: '#dfba73',
    fontSize: 16,
    fontWeight: '300',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#dfba73',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 5,
    textShadowColor: 'rgba(223, 186, 115, 0.35)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerAccentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  headerAccentLine: {
    width: 24,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
  },
  headerAccentDiamond: {
    color: '#dfba73',
    fontSize: 7,
    opacity: 0.8,
  },
  headerRight: {
    width: 44,
    alignItems: 'flex-end',
  },
  liveHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 59, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.35)',
  },
  liveHeaderDotGlow: {
    position: 'absolute',
    left: 7,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 59, 59, 0.35)',
  },
  liveHeaderDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#ff3b3b',
  },
  liveHeaderText: {
    color: '#ff3b3b',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },

  // ── Scroll ──
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },

  // ── Section Headers ──
  section: {
    marginBottom: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cyanIndicator: {
    width: 3,
    height: 12,
    borderRadius: 1.5,
    backgroundColor: '#00e5ff',
  },
  sectionTitleCyan: {
    fontSize: 12,
    fontWeight: '900',
    color: '#00e5ff',
    letterSpacing: 2,
  },
  liveCountPill: {
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  liveCountPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#00e5ff',
    letterSpacing: 1,
  },

  // ── Community Cards (Horizontal) ──
  horizontalScroll: {
    paddingRight: 16,
    gap: 14,
  },
  communityCard: {
    width: width * 0.74,
    backgroundColor: '#0e0e18',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    shadowColor: '#00e5ff',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    position: 'relative',
    overflow: 'hidden',
  },
  communityCardGlow: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0, 229, 255, 0.05)',
  },
  communityCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  communityTypeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  communityTypeBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  communityHostTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  communityHostDiamond: {
    color: '#dfba73',
    fontSize: 8,
  },
  communityHostText: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  communityRoomName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  communityRoomDesc: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    lineHeight: 17,
    marginBottom: 14,
  },
  communityRoomDescMuted: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.3)',
    fontStyle: 'italic',
    marginBottom: 14,
  },
  communityCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  communityMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emeraldDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ffaa',
  },
  communityMemberCount: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '600',
  },
  communityJoinBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  communityJoinBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#07070a',
    letterSpacing: 0.5,
  },

  // ── Empty Chamber Teaser ──
  emptyChamberBox: {
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(18, 18, 28, 0.5)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.15)',
  },
  emptyChamberCrest: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
  },
  emptyChamberCrestText: {
    color: '#dfba73',
    fontSize: 14,
  },
  emptyChamberTitle: {
    color: '#dfba73',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 4,
  },
  emptyChamberDesc: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 14,
  },
  emptyChamberBtn: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(223, 186, 115, 0.12)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  emptyChamberBtnText: {
    color: '#dfba73',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  // ── Metaverse Worlds Header ──
  metaverseHeaderCenter: {
    alignItems: 'center',
    marginVertical: 18,
  },
  metaverseTitleGold: {
    fontSize: 12,
    fontWeight: '900',
    color: '#dfba73',
    letterSpacing: 4,
  },
  metaverseSubtitle: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 11,
    letterSpacing: 0.5,
    marginTop: 4,
  },

  // ── Sanctuary Cards ──
  sanctuaryCard: {
    backgroundColor: '#0c0c14',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.2)',
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  heroImageContainer: {
    width: '100%',
    height: 190,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  vignetteTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  vignetteBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
    backgroundColor: 'rgba(12, 12, 20, 0.95)',
  },
  realmLiveBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 59, 0.35)',
  },
  realmLiveDotGlow: {
    position: 'absolute',
    left: 10,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 59, 59, 0.35)',
  },
  realmLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ff3b3b',
  },
  realmLiveText: {
    color: '#ff3b3b',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  realmCategoryBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
  },
  realmCategoryText: {
    color: '#dfba73',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  patronOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  avatarStack: {
    flexDirection: 'row',
  },
  miniAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#0c0c14',
  },
  miniAvatarText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#07070a',
  },
  patronCountText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  patronCountSub: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
    fontWeight: '500',
  },
  realmInfo: {
    padding: 18,
    gap: 8,
  },
  realmHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  realmName: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  themePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  themePillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  realmDescription: {
    color: 'rgba(255, 255, 255, 0.55)',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
    letterSpacing: 0.2,
  },
  enterBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderWidth: 1,
    shadowColor: '#dfba73',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  enterBtnText: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2.5,
  },

  // ── High-Roller Cards ──
  highRollerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(18, 18, 26, 0.7)',
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  highRollerCardFirst: {
    borderColor: 'rgba(223, 186, 115, 0.45)',
    backgroundColor: 'rgba(223, 186, 115, 0.06)',
  },
  highRollerRankContainer: {
    width: 38,
    alignItems: 'flex-start',
  },
  highRollerRankText: {
    fontSize: 14,
    fontWeight: '900',
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 1,
  },
  highRollerRankGold: {
    color: '#dfba73',
  },
  highRollerDetails: {
    flex: 1,
    marginLeft: 6,
  },
  highRollerRoomTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  highRollerMeta: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 11,
    marginTop: 3,
  },
  highRollerActionBlock: {
    alignItems: 'flex-end',
    gap: 6,
  },
  highRollerValue: {
    color: '#dfba73',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  highRollerJoinBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(223, 186, 115, 0.15)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  highRollerJoinText: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
