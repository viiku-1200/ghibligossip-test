/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Obsidian Vault Hub Modal
 * ══════════════════════════════════════════════════
 * Interactive full-featured Vault experience synced
 * purely on frontend across Home, Feed, Discover,
 * Coins, Character Personas, Leaderboards & Settings:
 * - Patron Sanctuary (Profile, Bio, Persona, Saved & Posts)
 * - Twilight Leaderboards (Patrons + Live Sanctuaries)
 * - Atelier & Coin Vault (Top-Ups, VIP Tiers, Personas)
 * - Invite & Rewards (Share Pass, Daily & Quest Claims)
 * - Sanctuary Preferences (Privacy, Audio, Account)
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  Image,
  Switch,
  Share,
  Alert,
} from 'react-native';
import {
  ALL_CHARACTERS,
  FREE_CHARACTERS,
  VIP_CHARACTERS,
} from '../services/userService';
import { FeedPost } from '../types/feed';
import { DISCOVER_PATRONS } from '../types/discover';

export type VaultScreenTab =
  | 'Profile'
  | 'Leaderboard'
  | 'Shop'
  | 'ReferEarn'
  | 'Settings';

export interface VaultPreferences {
  maskedDefault: boolean;
  autoMuteOnEntry: boolean;
  liveAlerts: boolean;
  showOnRadar: boolean;
}

interface VaultHubModalProps {
  visible: boolean;
  activeTab: VaultScreenTab;
  onChangeTab: (tab: VaultScreenTab) => void;
  onClose: () => void;
  userId: string;
  userName: string;
  userHandle: string;
  userBio: string;
  vipTier: string;
  selectedCharacterId: string;
  userCoins: number;
  giftsSentCoins: number;
  isGuest: boolean;
  feedPosts: FeedPost[];
  followedMap: Record<string, boolean>;
  preferences: VaultPreferences;
  onUpdatePreferences: (next: VaultPreferences) => void;
  onUpdateProfile: (patch: {
    name?: string;
    bio?: string;
    selectedCharacterId?: string;
  }) => void;
  onAddCoins: (amount: number, reason: string) => void;
  onUpgradeVip: (tier: 'SILVER' | 'GOLD' | 'DIAMOND', cost: number) => boolean;
  onToggleFollow: (patronId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onJoinRoom: (roomId: string, roomName: string, roomData?: any) => void;
  onOpenComposer: () => void;
  onLogout: () => void;
}

type ProfileSubTab = 'saved' | 'posts' | 'following';
type LeaderboardSubTab = 'patrons' | 'sanctuaries';

const VIP_RANK: Record<string, number> = {
  NONE: 0,
  PATRON: 0,
  VIP: 1,
  SILVER: 1,
  GOLD: 2,
  DIAMOND: 3,
};

const GOLDEN_DOOR_ART = require('../metaverse/anime_image/golden_door.jpg');
const ACOUSTIC_ART = require('../metaverse/anime_image/room_acoustic.jpg');

const SANCTUARY_RANKINGS = [
  {
    id: 'lobby',
    name: 'The Galaxy Lobby',
    badge: 'GRAND SALON',
    online: 154,
    charmPool: 48200,
    image: require('../metaverse/anime_image/room_lobby.jpg'),
  },
  {
    id: 'comedy',
    name: 'The Laugh Vault',
    badge: 'STAND-UP & ROASTS',
    online: 28,
    charmPool: 39600,
    image: require('../metaverse/anime_image/room_comedy.jpg'),
  },
  {
    id: 'runway',
    name: 'The Catwalk',
    badge: 'HAUTE COUTURE',
    online: 48,
    charmPool: 34900,
    image: require('../metaverse/anime_image/upperroom_runway.png'),
  },
  {
    id: 'dj',
    name: 'Rooftop Afterhours',
    badge: 'LO-FI & SYNTH',
    online: 35,
    charmPool: 29400,
    image: require('../metaverse/anime_image/room_dj.jpg'),
  },
  {
    id: 'acoustic',
    name: 'Velvet Unplugged',
    badge: 'ACOUSTIC SUITE',
    online: 19,
    charmPool: 25800,
    image: require('../metaverse/anime_image/room_acoustic.jpg'),
  },
  {
    id: 'vip',
    name: 'VIP Cinema',
    badge: '4K SCREENING',
    online: 12,
    charmPool: 22100,
    image: require('../metaverse/anime_image/room_vip.jpg'),
  },
];

const COIN_PACKS = [
  {
    id: 'pouch',
    title: 'Twilight Pouch',
    sub: 'Frontend Instant Credit',
    coins: 150,
    tag: 'STARTER',
  },
  {
    id: 'chest',
    title: 'Velvet Chest',
    sub: 'Best for Gifts & Duels',
    coins: 500,
    tag: 'POPULAR',
  },
  {
    id: 'sovereign',
    title: 'Sovereign Treasury',
    sub: 'Unlocks Diamond VIP Budget',
    coins: 1500,
    tag: 'ROYAL',
  },
];

const VIP_TIERS: Array<{
  tier: 'SILVER' | 'GOLD' | 'DIAMOND';
  label: string;
  cost: number;
  perks: string;
  unlocks: string;
}> = [
  {
    tier: 'SILVER',
    label: 'Silver Patron',
    cost: 250,
    perks: 'Silver Crest · Priority Stage Requests',
    unlocks: 'Unlocks 👑 Royal Host & 💃 Runway Model',
  },
  {
    tier: 'GOLD',
    label: 'Gold Sovereign',
    cost: 600,
    perks: 'Gold Aureole · All Cinema & Booth Perks',
    unlocks: 'Unlocks 🎧 DJ Master & 🎬 Movie Star',
  },
  {
    tier: 'DIAMOND',
    label: 'Diamond Archon',
    cost: 1200,
    perks: 'Diamond Halo · Top-Seat Spotlight',
    unlocks: 'Unlocks ✨ Mythic Spirit Persona',
  },
];

const NAV_TABS: Array<{ id: VaultScreenTab; label: string }> = [
  { id: 'Profile', label: 'Profile' },
  { id: 'Leaderboard', label: 'Rankings' },
  { id: 'Shop', label: 'Atelier' },
  { id: 'ReferEarn', label: 'Rewards' },
  { id: 'Settings', label: 'Settings' },
];

export default function VaultHubModal({
  visible,
  activeTab,
  onChangeTab,
  onClose,
  userId,
  userName,
  userHandle,
  userBio,
  vipTier,
  selectedCharacterId,
  userCoins,
  giftsSentCoins,
  isGuest,
  feedPosts,
  followedMap,
  preferences,
  onUpdatePreferences,
  onUpdateProfile,
  onAddCoins,
  onUpgradeVip,
  onToggleFollow,
  onToggleBookmark,
  onJoinRoom,
  onOpenComposer,
  onLogout,
}: VaultHubModalProps) {
  const [profileSub, setProfileSub] = useState<ProfileSubTab>('saved');
  const [leaderSub, setLeaderSub] = useState<LeaderboardSubTab>('patrons');
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(userName);
  const [draftBio, setDraftBio] = useState(userBio);
  const [dailyClaimed, setDailyClaimed] = useState(false);
  const [streakClaimed, setStreakClaimed] = useState(false);
  const [invitesCount, setInvitesCount] = useState(0);

  useEffect(() => {
    if (visible) {
      setDraftName(userName);
      setDraftBio(userBio);
    }
  }, [visible, userName, userBio]);

  const userRank = VIP_RANK[(vipTier || 'NONE').toUpperCase()] || 0;
  const activeChar =
    ALL_CHARACTERS.find(c => c.id === selectedCharacterId) || FREE_CHARACTERS[0];

  const savedPosts = useMemo(
    () => feedPosts.filter(p => p.isBookmarked),
    [feedPosts],
  );

  const myPosts = useMemo(
    () =>
      feedPosts.filter(
        p => p.authorId === userId || p.authorId === 'me' || p.authorName === userName,
      ),
    [feedPosts, userId, userName],
  );

  const followingPatrons = useMemo(
    () => DISCOVER_PATRONS.filter(p => Boolean(followedMap[p.id])),
    [followedMap],
  );

  const totalFollowedCount = useMemo(
    () => Object.values(followedMap).filter(Boolean).length,
    [followedMap],
  );

  const canClaimExplorer = totalFollowedCount >= 1 || savedPosts.length >= 1;

  const patronRankings = useMemo(() => {
    const myEarnedCoins = myPosts.reduce((sum, p) => sum + p.giftsCoins, 0);
    const myCharm = 320 + giftsSentCoins + myEarnedCoins;
    const youEntry = {
      id: userId,
      name: `${userName} (You)`,
      handle: userHandle,
      emoji: activeChar.emoji,
      vipTier: vipTier && vipTier !== 'NONE' ? vipTier : 'PATRON',
      charm: myCharm,
      followers: 12 + totalFollowedCount,
      activeRoom: undefined as { id: string; name: string } | undefined,
      isMe: true,
    };

    const others = DISCOVER_PATRONS.map(p => ({
      id: p.id,
      name: p.name,
      handle: p.handle,
      emoji: p.emoji,
      vipTier: p.vipTier,
      charm: p.giftsReceived,
      followers: p.followers + (followedMap[p.id] ? 1 : 0),
      activeRoom: p.activeRoom,
      isMe: false,
    }));

    return [youEntry, ...others].sort((a, b) => b.charm - a.charm);
  }, [
    myPosts,
    giftsSentCoins,
    userId,
    userName,
    userHandle,
    activeChar.emoji,
    vipTier,
    totalFollowedCount,
    followedMap,
  ]);

  const inviteCode = useMemo(() => {
    const clean = (userName || 'GHIBLI')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 5);
    const suffix = (userId.length * 37 + 109) % 900;
    return `${clean || 'VELVET'}-${100 + suffix}`;
  }, [userName, userId]);

  const isCharUnlocked = (charId: string, requiredTier?: string) => {
    if (!requiredTier) return true;
    return userRank >= (VIP_RANK[requiredTier] || 1);
  };

  const handleSaveProfile = () => {
    const cleanName = draftName.trim();
    if (!cleanName) {
      Alert.alert('Display Name', 'Please enter a patron display name.');
      return;
    }
    onUpdateProfile({ name: cleanName, bio: draftBio.trim() });
    setEditingProfile(false);
  };

  const handleSelectCharacter = (charId: string, reqTier?: string) => {
    if (!isCharUnlocked(charId, reqTier)) {
      Alert.alert(
        `${reqTier} Persona Locked`,
        `Upgrade to ${reqTier} VIP inside the Atelier Shop tab to unlock this persona.`,
        [
          { text: 'Not Now', style: 'cancel' },
          { text: 'Open Atelier', onPress: () => onChangeTab('Shop') },
        ],
      );
      return;
    }
    onUpdateProfile({ selectedCharacterId: charId });
  };

  const handleShareCode = async () => {
    try {
      await Share.share({
        message: `Join me inside GhibliGossip Twilight Salon ✧ Use code ${inviteCode} for +150 Coins!`,
      });
    } catch {
      Alert.alert('Invite Pass', `Your personal invite code is: ${inviteCode}`);
    }
  };

  const handleClaimDaily = () => {
    if (dailyClaimed) return;
    setDailyClaimed(true);
    onAddCoins(50, 'Daily Twilight Check-In');
  };

  const handleSimulateInvite = () => {
    setInvitesCount(prev => prev + 1);
    onAddCoins(150, `Referral Bonus (${inviteCode})`);
  };

  const handleClaimExplorer = () => {
    if (streakClaimed || !canClaimExplorer) return;
    setStreakClaimed(true);
    onAddCoins(75, 'Sanctuary Explorer Reward');
  };

  // ── SECTION 1: PATRON SANCTUARY (PROFILE) ──
  const renderProfileTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.tabBody}
    >
      {/* Profile Hero */}
      <View style={styles.profileHero}>
        <Image
          source={ACOUSTIC_ART}
          style={styles.profileBgImg}
          resizeMode="cover"
        />
        <View style={styles.profileScrim} />
        <View style={styles.cardTopGlint} />

        <View style={styles.profileTopRow}>
          <View style={styles.profileAvatarRing}>
            <Text style={styles.profileAvatarEmoji}>{activeChar.emoji}</Text>
          </View>
          <View style={styles.profileIdentityCol}>
            <View style={styles.profileNameLine}>
              <Text style={styles.profileName} numberOfLines={1}>
                {userName}
              </Text>
              <View style={styles.vipGoldPill}>
                <Text style={styles.vipGoldText}>
                  {vipTier && vipTier !== 'NONE' ? vipTier : 'PATRON'}
                </Text>
              </View>
            </View>
            <Text style={styles.profileHandle}>
              {userHandle} · {activeChar.name}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.editToggleBtn}
            onPress={() => setEditingProfile(prev => !prev)}
          >
            <Text style={styles.editToggleText}>
              {editingProfile ? 'CANCEL' : 'EDIT ✎'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.profileBio}>
          {userBio || 'Exploring midnight voice salons, music rooms & twilight secrets.'}
        </Text>

        {/* Live Metrics */}
        <View style={styles.profileStatsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{myPosts.length}</Text>
            <Text style={styles.statLabel}>POSTS</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{savedPosts.length}</Text>
            <Text style={styles.statLabel}>SAVED</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{totalFollowedCount}</Text>
            <Text style={styles.statLabel}>FOLLOWING</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statGoldValue}>◈ {giftsSentCoins}</Text>
            <Text style={styles.statLabel}>GIFTED</Text>
          </View>
        </View>
      </View>

      {/* Edit Studio */}
      {editingProfile && (
        <View style={styles.editCard}>
          <Text style={styles.cardEyebrow}>IDENTITY & PERSONA STUDIO</Text>

          <Text style={styles.fieldLabel}>DISPLAY NAME</Text>
          <TextInput
            style={styles.inputBox}
            value={draftName}
            onChangeText={setDraftName}
            placeholder="Your patron name"
            placeholderTextColor="rgba(255,255,255,0.35)"
            maxLength={28}
          />

          <Text style={styles.fieldLabel}>BIO</Text>
          <TextInput
            style={[styles.inputBox, styles.inputBio]}
            value={draftBio}
            onChangeText={setDraftBio}
            placeholder="Share your vibe or favorite sanctuaries..."
            placeholderTextColor="rgba(255,255,255,0.35)"
            multiline
            maxLength={140}
          />

          <Text style={styles.fieldLabel}>CHOOSE ACTIVE PERSONA</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.personaScroll}
          >
            {ALL_CHARACTERS.map(ch => {
              const selected = ch.id === selectedCharacterId;
              const unlocked = isCharUnlocked(ch.id, ch.requiredTier);
              return (
                <TouchableOpacity
                  key={ch.id}
                  style={[
                    styles.personaChip,
                    selected && styles.personaChipActive,
                    !unlocked && styles.personaChipLocked,
                  ]}
                  onPress={() => handleSelectCharacter(ch.id, ch.requiredTier)}
                >
                  <Text style={styles.personaEmoji}>{ch.emoji}</Text>
                  <Text
                    style={[
                      styles.personaName,
                      selected && styles.personaNameActive,
                    ]}
                  >
                    {ch.name}
                  </Text>
                  {!unlocked && (
                    <Text style={styles.personaLock}>{ch.requiredTier} 🔒</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity style={styles.primaryGoldBtn} onPress={handleSaveProfile}>
            <Text style={styles.primaryGoldText}>SAVE IDENTITY UPDATES</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Activity Sub-Tabs */}
      <View style={styles.segRail}>
        {[
          { id: 'saved' as ProfileSubTab, label: `Saved (${savedPosts.length})` },
          { id: 'posts' as ProfileSubTab, label: `Posts (${myPosts.length})` },
          { id: 'following' as ProfileSubTab, label: `Following (${totalFollowedCount})` },
        ].map(t => {
          const active = profileSub === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.segBtn, active && styles.segBtnActive]}
              onPress={() => setProfileSub(t.id)}
            >
              <Text style={[styles.segText, active && styles.segTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Sub-Tab Content */}
      {profileSub === 'saved' && (
        <View style={styles.listStack}>
          {savedPosts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyStar}>✧</Text>
              <Text style={styles.emptyTitle}>No Saved Posts Yet</Text>
              <Text style={styles.emptyDesc}>
                Bookmark any story or confession on the Social Feed to store it inside your Vault.
              </Text>
            </View>
          ) : (
            savedPosts.map(post => (
              <View key={post.id} style={styles.savedCard}>
                <View style={styles.savedTopRow}>
                  <Text style={styles.savedAuthor}>
                    {post.isAnonymous
                      ? `🎭 ${post.anonymousAlias || 'Masked Spirit'}`
                      : `${post.authorEmoji} ${post.authorName}`}
                  </Text>
                  <TouchableOpacity onPress={() => onToggleBookmark(post.id)}>
                    <Text style={styles.unsaveText}>Remove</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.savedBody} numberOfLines={3}>
                  {post.text}
                </Text>
                <View style={styles.savedFooter}>
                  <Text style={styles.savedMeta}>
                    ♥ {post.likes} · ◈ {post.giftsCoins}
                  </Text>
                  {post.roomTag && (
                    <TouchableOpacity
                      style={styles.miniRoomBtn}
                      onPress={() => {
                        onClose();
                        onJoinRoom(
                          post.roomTag!.id,
                          post.roomTag!.name,
                          post.roomTag!.roomData,
                        );
                      }}
                    >
                      <Text style={styles.miniRoomText}>
                        Enter {post.roomTag.name} →
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {profileSub === 'posts' && (
        <View style={styles.listStack}>
          {myPosts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyStar}>✧</Text>
              <Text style={styles.emptyTitle}>Share Your First Twilight Thought</Text>
              <Text style={styles.emptyDesc}>
                Posts, polls, and masked confessions you publish appear here with live reactions.
              </Text>
              <TouchableOpacity
                style={styles.emptyCtaBtn}
                onPress={() => {
                  onClose();
                  onOpenComposer();
                }}
              >
                <Text style={styles.emptyCtaText}>+ COMPOSE POST</Text>
              </TouchableOpacity>
            </View>
          ) : (
            myPosts.map(post => (
              <View key={post.id} style={styles.savedCard}>
                <View style={styles.savedTopRow}>
                  <Text style={styles.savedAuthor}>
                    {post.isAnonymous
                      ? `🎭 ${post.anonymousAlias}`
                      : `${post.authorEmoji} ${post.authorName}`}
                  </Text>
                  <Text style={styles.savedMeta}>{post.timeAgo}</Text>
                </View>
                <Text style={styles.savedBody}>{post.text}</Text>
                <Text style={styles.savedMeta}>
                  ♥ {post.likes} likes · 💬 {post.comments.length} · ◈ {post.giftsCoins} gifts
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {profileSub === 'following' && (
        <View style={styles.listStack}>
          {followingPatrons.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyStar}>✧</Text>
              <Text style={styles.emptyTitle}>No Patrons Followed Yet</Text>
              <Text style={styles.emptyDesc}>
                Follow creators on Social Feed, Swipe Deck, or 1-on-1 Twilight Salon.
              </Text>
            </View>
          ) : (
            followingPatrons.map(patron => (
              <View key={patron.id} style={styles.patronRowCard}>
                <View style={styles.patronRowLeft}>
                  <View style={styles.smallCrest}>
                    <Text style={styles.smallCrestEmoji}>{patron.emoji}</Text>
                  </View>
                  <View style={styles.patronInfoCol}>
                    <Text style={styles.patronRowName}>{patron.name}</Text>
                    <Text style={styles.patronRowSub}>
                      {patron.handle} · {patron.vibeTag}
                    </Text>
                  </View>
                </View>

                <View style={styles.patronActions}>
                  {patron.activeRoom && (
                    <TouchableOpacity
                      style={styles.miniRoomBtn}
                      onPress={() => {
                        onClose();
                        onJoinRoom(patron.activeRoom!.id, patron.activeRoom!.name);
                      }}
                    >
                      <Text style={styles.miniRoomText}>Join</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.followingPill}
                    onPress={() => onToggleFollow(patron.id)}
                  >
                    <Text style={styles.followingPillText}>Following</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );

  // ── SECTION 2: TWILIGHT LEADERBOARDS ──
  const renderLeaderboardTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.tabBody}
    >
      <View style={styles.bannerIntroCard}>
        <Text style={styles.cardEyebrow}>SOVEREIGN RANKINGS</Text>
        <Text style={styles.bannerTitle}>GhibliGossip Honor Roll</Text>
        <Text style={styles.bannerDesc}>
          Gift coins across Feed & Stages climb live charm rankings in real time.
        </Text>
      </View>

      <View style={styles.segRail}>
        {[
          { id: 'patrons' as LeaderboardSubTab, label: '👑 Top Patrons' },
          { id: 'sanctuaries' as LeaderboardSubTab, label: '🏛️ Top Sanctuaries' },
        ].map(t => {
          const active = leaderSub === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.segBtn, active && styles.segBtnActive]}
              onPress={() => setLeaderSub(t.id)}
            >
              <Text style={[styles.segText, active && styles.segTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {leaderSub === 'patrons' ? (
        <View style={styles.listStack}>
          {patronRankings.map((entry, idx) => {
            const rankNum = idx + 1;
            const isTopThree = rankNum <= 3;
            const isFollowed = Boolean(followedMap[entry.id]);

            return (
              <View
                key={entry.id}
                style={[
                  styles.leaderRow,
                  entry.isMe && styles.leaderRowMe,
                  rankNum === 1 && styles.leaderRowFirst,
                ]}
              >
                <View
                  style={[
                    styles.rankBadge,
                    isTopThree && styles.rankBadgeGold,
                  ]}
                >
                  <Text
                    style={[
                      styles.rankNumText,
                      isTopThree && styles.rankNumTextGold,
                    ]}
                  >
                    {rankNum}
                  </Text>
                </View>

                <View style={styles.smallCrest}>
                  <Text style={styles.smallCrestEmoji}>{entry.emoji}</Text>
                </View>

                <View style={styles.patronInfoCol}>
                  <View style={styles.profileNameLine}>
                    <Text style={styles.patronRowName} numberOfLines={1}>
                      {entry.name}
                    </Text>
                    <View style={styles.tinyTierPill}>
                      <Text style={styles.tinyTierText}>{entry.vipTier}</Text>
                    </View>
                  </View>
                  <Text style={styles.patronRowSub}>
                    ◈ {entry.charm.toLocaleString()} Charm · {entry.followers} Followers
                  </Text>
                </View>

                {!entry.isMe && (
                  <TouchableOpacity
                    style={[
                      styles.followMiniBtn,
                      isFollowed && styles.followingPill,
                    ]}
                    onPress={() => onToggleFollow(entry.id)}
                  >
                    <Text
                      style={[
                        styles.followMiniText,
                        isFollowed && styles.followingPillText,
                      ]}
                    >
                      {isFollowed ? 'Following' : '+ Follow'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.listStack}>
          {SANCTUARY_RANKINGS.map((room, idx) => (
            <TouchableOpacity
              key={room.id}
              style={styles.roomRankCard}
              activeOpacity={0.85}
              onPress={() => {
                onClose();
                onJoinRoom(room.id, room.name);
              }}
            >
              <Image
                source={room.image}
                style={styles.roomRankImg}
                resizeMode="cover"
              />
              <View style={styles.roomRankBody}>
                <View style={styles.roomRankTop}>
                  <Text style={styles.roomRankNumber}>#{idx + 1}</Text>
                  <Text style={styles.roomRankBadge}>{room.badge}</Text>
                </View>
                <Text style={styles.roomRankTitle}>{room.name}</Text>
                <Text style={styles.roomRankStats}>
                  ● {room.online} Online · ◈ {room.charmPool.toLocaleString()} Value
                </Text>
              </View>
              <View style={styles.enterPill}>
                <Text style={styles.enterPillText}>ENTER →</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );

  // ── SECTION 3: ATELIER & COIN SHOP ──
  const renderShopTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.tabBody}
    >
      {/* Balance Banner */}
      <View style={styles.treasuryCard}>
        <Image
          source={GOLDEN_DOOR_ART}
          style={styles.treasuryBg}
          resizeMode="cover"
        />
        <View style={styles.treasuryScrim} />
        <View style={styles.cardTopGlint} />

        <Text style={styles.cardEyebrow}>IMPERIAL TREASURY</Text>
        <Text style={styles.treasuryBalance}>◈ {userCoins} Coins</Text>
        <Text style={styles.treasurySub}>
          Current Tier: {vipTier && vipTier !== 'NONE' ? vipTier : 'PATRON'} · Active Persona: {activeChar.emoji} {activeChar.name}
        </Text>
      </View>

      {/* Instant Frontend Coin Packs */}
      <Text style={styles.groupHeading}>INSTANT COIN TOP-UP (FRONTEND PREVIEW)</Text>
      <View style={styles.listStack}>
        {COIN_PACKS.map(pack => (
          <View key={pack.id} style={styles.shopItemCard}>
            <View style={styles.shopLeftCol}>
              <Text style={styles.shopTag}>{pack.tag}</Text>
              <Text style={styles.shopTitle}>{pack.title}</Text>
              <Text style={styles.shopSub}>{pack.sub}</Text>
            </View>
            <TouchableOpacity
              style={styles.claimGoldBtn}
              onPress={() => onAddCoins(pack.coins, pack.title)}
            >
              <Text style={styles.claimGoldText}>+{pack.coins} ◈</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* VIP Tier Upgrades */}
      <Text style={styles.groupHeading}>VIP SANCTUARY MEMBERSHIPS</Text>
      <View style={styles.listStack}>
        {VIP_TIERS.map(item => {
          const alreadyOwned = userRank >= VIP_RANK[item.tier];
          return (
            <View key={item.tier} style={styles.vipCard}>
              <View style={styles.vipHeaderRow}>
                <Text style={styles.vipTierTitle}>✦ {item.label}</Text>
                <Text style={styles.vipCostTag}>◈ {item.cost}</Text>
              </View>
              <Text style={styles.vipPerks}>{item.perks}</Text>
              <Text style={styles.vipUnlocks}>{item.unlocks}</Text>
              <TouchableOpacity
                style={[
                  styles.vipBuyBtn,
                  alreadyOwned && styles.vipOwnedBtn,
                ]}
                disabled={alreadyOwned}
                onPress={() => {
                  const ok = onUpgradeVip(item.tier, item.cost);
                  if (!ok) {
                    Alert.alert(
                      'Need More Coins',
                      `You need ◈ ${item.cost} to unlock ${item.label}. Tap any Coin Pouch above to top up for testing!`,
                    );
                  }
                }}
              >
                <Text
                  style={[
                    styles.vipBuyText,
                    alreadyOwned && styles.vipOwnedText,
                  ]}
                >
                  {alreadyOwned
                    ? 'TIER UNLOCKED ✓'
                    : `UNLOCK ${item.tier} (◈ ${item.cost})`}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      {/* VIP Personas Gallery */}
      <Text style={styles.groupHeading}>ATELIER PERSONA LOCKER</Text>
      <View style={styles.personaLockerGrid}>
        {VIP_CHARACTERS.map(ch => {
          const unlocked = isCharUnlocked(ch.id, ch.requiredTier);
          const equipped = selectedCharacterId === ch.id;
          return (
            <TouchableOpacity
              key={ch.id}
              style={[
                styles.lockerTile,
                equipped && styles.lockerTileActive,
                !unlocked && styles.personaChipLocked,
              ]}
              onPress={() => handleSelectCharacter(ch.id, ch.requiredTier)}
            >
              <Text style={styles.lockerEmoji}>{ch.emoji}</Text>
              <Text style={styles.lockerName} numberOfLines={1}>
                {ch.name}
              </Text>
              <Text style={styles.lockerState}>
                {equipped
                  ? 'EQUIPPED'
                  : unlocked
                  ? 'TAP TO EQUIP'
                  : `${ch.requiredTier} 🔒`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );

  // ── SECTION 4: INVITE & REWARDS ──
  const renderReferTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.tabBody}
    >
      <View style={styles.invitePassCard}>
        <View style={styles.cardTopGlint} />
        <Text style={styles.cardEyebrow}>EXCLUSIVE PATRON PASS</Text>
        <Text style={styles.inviteCodeText}>{inviteCode}</Text>
        <Text style={styles.inviteSub}>
          Invite friends into Twilight Sanctuaries & earn +150 ◈ Coins per join.
        </Text>

        <View style={styles.inviteBtnsRow}>
          <TouchableOpacity style={styles.primaryGoldBtnHalf} onPress={handleShareCode}>
            <Text style={styles.primaryGoldText}>SHARE INVITE PASS ✧</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.outlineGoldBtnHalf}
            onPress={() =>
              Alert.alert('Code Copied ✧', `Share ${inviteCode} with friends!`)
            }
          >
            <Text style={styles.outlineGoldText}>COPY CODE</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.groupHeading}>TWILIGHT REWARD QUESTS</Text>
      <View style={styles.listStack}>
        <View style={styles.questCard}>
          <View style={styles.questInfo}>
            <Text style={styles.questTitle}>Daily Salon Check-In</Text>
            <Text style={styles.questDesc}>Claim your daily gilded coin stipend.</Text>
          </View>
          <TouchableOpacity
            style={[styles.claimGoldBtn, dailyClaimed && styles.claimedDoneBtn]}
            disabled={dailyClaimed}
            onPress={handleClaimDaily}
          >
            <Text
              style={[
                styles.claimGoldText,
                dailyClaimed && styles.claimedDoneText,
              ]}
            >
              {dailyClaimed ? 'CLAIMED ✓' : '+50 ◈'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.questCard}>
          <View style={styles.questInfo}>
            <Text style={styles.questTitle}>Social Circle Builder</Text>
            <Text style={styles.questDesc}>
              Follow 1+ patron or bookmark a post ({Math.min(1, totalFollowedCount + savedPosts.length)}/1).
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.claimGoldBtn,
              (!canClaimExplorer || streakClaimed) && styles.claimedDoneBtn,
            ]}
            disabled={!canClaimExplorer || streakClaimed}
            onPress={handleClaimExplorer}
          >
            <Text
              style={[
                styles.claimGoldText,
                (!canClaimExplorer || streakClaimed) && styles.claimedDoneText,
              ]}
            >
              {streakClaimed ? 'CLAIMED ✓' : canClaimExplorer ? '+75 ◈' : 'LOCKED'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.questCard}>
          <View style={styles.questInfo}>
            <Text style={styles.questTitle}>Friend Referral Bonus</Text>
            <Text style={styles.questDesc}>
              Simulated referral test ({invitesCount} joined via pass).
            </Text>
          </View>
          <TouchableOpacity
            style={styles.claimGoldBtn}
            onPress={handleSimulateInvite}
          >
            <Text style={styles.claimGoldText}>+150 ◈</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  // ── SECTION 5: SANCTUARY PREFERENCES ──
  const renderSettingsTab = () => {
    const togglePref = (key: keyof VaultPreferences) => {
      onUpdatePreferences({ ...preferences, [key]: !preferences[key] });
    };

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.tabBody}
      >
        <Text style={styles.groupHeading}>PRIVACY & SALON EXPERIENCE</Text>
        <View style={styles.listStack}>
          {[
            {
              key: 'maskedDefault' as const,
              title: 'Always Veil Confessions',
              desc: 'Default new posts & quick whispers to masked anonymity.',
            },
            {
              key: 'autoMuteOnEntry' as const,
              title: 'Enter Voice Stages Muted',
              desc: 'Mute microphone automatically when stepping into rooms.',
            },
            {
              key: 'liveAlerts' as const,
              title: 'Gossip & Gift Notifications',
              desc: 'Alert when followed patrons open a stage or send gifts.',
            },
            {
              key: 'showOnRadar' as const,
              title: 'Visible in Discover Hobby Radar',
              desc: 'Appear to patrons sharing your hobbies & languages.',
            },
          ].map(row => (
            <View key={row.key} style={styles.settingCard}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>{row.title}</Text>
                <Text style={styles.settingDesc}>{row.desc}</Text>
              </View>
              <Switch
                value={preferences[row.key]}
                onValueChange={() => togglePref(row.key)}
                trackColor={{
                  false: 'rgba(255,255,255,0.12)',
                  true: 'rgba(223, 186, 115, 0.5)',
                }}
                thumbColor={preferences[row.key] ? '#dfba73' : '#888'}
              />
            </View>
          ))}
        </View>

        <Text style={styles.groupHeading}>ACCOUNT & ACCESS</Text>
        <View style={styles.accountBox}>
          <Text style={styles.accountStatusTitle}>
            {isGuest ? 'Guest Patron Session' : 'Verified Google Patron'}
          </Text>
          <Text style={styles.accountStatusDesc}>
            {isGuest
              ? 'Frontend Vault edits persist across your active session. Link Google anytime to save cloud data.'
              : `Signed in as ${userName} (${userHandle}).`}
          </Text>
          <TouchableOpacity
            style={styles.logoutDangerBtn}
            onPress={() => {
              onClose();
              onLogout();
            }}
          >
            <Text style={styles.logoutDangerText}>
              {isGuest ? 'SWITCH TO GOOGLE SIGN-IN' : 'SIGN OUT OF GHIBLIGOSSIP'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.modalScreen}>
        {/* Obsidian Luxury Top Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeIconBtn} onPress={onClose}>
            <Text style={styles.closeIconText}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerEyebrow}>OBSIDIAN CONCIERGE</Text>
            <Text style={styles.headerTitle}>The Vault</Text>
          </View>

          <TouchableOpacity
            style={styles.headerCoinPill}
            onPress={() => onChangeTab('Shop')}
          >
            <Text style={styles.headerCoinText}>◈ {userCoins}</Text>
          </TouchableOpacity>
        </View>

        {/* Sub-Navigation Bar */}
        <View style={styles.navBarWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.navScrollContent}
          >
            {NAV_TABS.map(tab => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.navPill, active && styles.navPillActive]}
                  onPress={() => onChangeTab(tab.id)}
                >
                  <Text style={[styles.navText, active && styles.navTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Active Vault Content */}
        <View style={styles.bodyContainer}>
          {activeTab === 'Profile' && renderProfileTab()}
          {activeTab === 'Leaderboard' && renderLeaderboardTab()}
          {activeTab === 'Shop' && renderShopTab()}
          {activeTab === 'ReferEarn' && renderReferTab()}
          {activeTab === 'Settings' && renderSettingsTab()}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalScreen: { flex: 1, backgroundColor: '#07070a' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#090910',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.2)',
  },
  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIconText: {
    color: '#dfba73',
    fontSize: 22,
    fontWeight: '700',
    marginTop: -2,
  },
  headerCenter: { alignItems: 'center' },
  headerEyebrow: {
    color: 'rgba(223, 186, 115, 0.72)',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  headerTitle: { color: '#fffbf2', fontSize: 17, fontWeight: '900' },
  headerCoinPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
  },
  headerCoinText: { color: '#dfba73', fontSize: 12, fontWeight: '900' },

  navBarWrap: {
    backgroundColor: '#090910',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 9,
  },
  navScrollContent: { paddingHorizontal: 14, gap: 8 },
  navPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  navPillActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.18)',
    borderColor: '#dfba73',
  },
  navText: { color: 'rgba(255,255,255,0.62)', fontSize: 11.5, fontWeight: '800' },
  navTextActive: { color: '#f3d99f', fontWeight: '900' },

  bodyContainer: { flex: 1 },
  tabBody: { padding: 14, paddingBottom: 42, gap: 12 },
  groupHeading: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1.8,
    marginTop: 4,
    marginBottom: -2,
  },
  listStack: { gap: 9 },

  // Shared Glint & Eyebrow
  cardTopGlint: {
    position: 'absolute',
    top: 0,
    left: 26,
    right: 26,
    height: 1.5,
    backgroundColor: 'rgba(255, 232, 180, 0.48)',
  },
  cardEyebrow: {
    color: 'rgba(223, 186, 115, 0.82)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 4,
  },

  // Profile Hero
  profileHero: {
    backgroundColor: '#0d0d16',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.34)',
    padding: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  profileBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
    opacity: 0.22,
  },
  profileScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 8, 14, 0.82)',
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 10,
    zIndex: 2,
  },
  profileAvatarRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarEmoji: { fontSize: 27 },
  profileIdentityCol: { flex: 1 },
  profileNameLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  profileName: { color: '#fffbf2', fontSize: 17, fontWeight: '900', flexShrink: 1 },
  vipGoldPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(223, 186, 115, 0.18)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  vipGoldText: { color: '#dfba73', fontSize: 8.5, fontWeight: '900' },
  profileHandle: { color: 'rgba(255,255,255,0.58)', fontSize: 11, marginTop: 2 },
  editToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
  },
  editToggleText: { color: '#dfba73', fontSize: 9.5, fontWeight: '900' },
  profileBio: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 13,
    zIndex: 2,
  },
  profileStatsRow: { flexDirection: 'row', gap: 7, zIndex: 2 },
  statCard: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: 'rgba(7, 7, 12, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  statValue: { color: '#fffbf2', fontSize: 13, fontWeight: '900' },
  statGoldValue: { color: '#dfba73', fontSize: 13, fontWeight: '900' },
  statLabel: {
    color: 'rgba(255,255,255,0.44)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginTop: 2,
  },

  // Edit Studio
  editCard: {
    backgroundColor: '#0e0e18',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
    padding: 14,
  },
  fieldLabel: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
    marginBottom: 5,
    marginTop: 6,
  },
  inputBox: {
    backgroundColor: '#151524',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingHorizontal: 11,
    paddingVertical: 8,
    color: '#fff',
    fontSize: 13,
    marginBottom: 4,
  },
  inputBio: { minHeight: 56, textAlignVertical: 'top' },
  personaScroll: { gap: 8, paddingVertical: 6, marginBottom: 10 },
  personaChip: {
    width: 88,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#131320',
    alignItems: 'center',
  },
  personaChipActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
  },
  personaChipLocked: { opacity: 0.56 },
  personaEmoji: { fontSize: 22, marginBottom: 3 },
  personaName: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  personaNameActive: { color: '#f3d99f', fontWeight: '900' },
  personaLock: { color: '#dfba73', fontSize: 8.5, fontWeight: '800', marginTop: 2 },
  primaryGoldBtn: {
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  primaryGoldText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  // Segmented Rail
  segRail: {
    flexDirection: 'row',
    backgroundColor: '#0b0b12',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 3,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segBtnActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderColor: 'rgba(223, 186, 115, 0.55)',
  },
  segText: { color: 'rgba(255,255,255,0.56)', fontSize: 11, fontWeight: '700' },
  segTextActive: { color: '#f3d99f', fontWeight: '900' },

  // Saved / Post Cards
  emptyCard: {
    backgroundColor: '#0d0d16',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.18)',
    padding: 24,
    alignItems: 'center',
  },
  emptyStar: { color: '#dfba73', fontSize: 24, marginBottom: 6 },
  emptyTitle: { color: '#fffbf2', fontSize: 14.5, fontWeight: '900' },
  emptyDesc: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17.5,
    marginTop: 5,
  },
  emptyCtaBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#dfba73',
  },
  emptyCtaText: { color: '#07070a', fontSize: 10.5, fontWeight: '900' },

  savedCard: {
    backgroundColor: '#0d0d16',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    gap: 6,
  },
  savedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savedAuthor: { color: '#dfba73', fontSize: 12, fontWeight: '800' },
  unsaveText: { color: 'rgba(255,107,107,0.88)', fontSize: 10.5, fontWeight: '800' },
  savedBody: { color: 'rgba(255,255,255,0.85)', fontSize: 12.5, lineHeight: 17.5 },
  savedFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savedMeta: { color: 'rgba(255,255,255,0.46)', fontSize: 10.5 },
  miniRoomBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.35)',
  },
  miniRoomText: { color: '#00e5ff', fontSize: 10, fontWeight: '800' },

  patronRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0d0d16',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 11,
    gap: 8,
  },
  patronRowLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  smallCrest: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.2,
    borderColor: 'rgba(223, 186, 115, 0.55)',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallCrestEmoji: { fontSize: 18 },
  patronInfoCol: { flex: 1 },
  patronRowName: { color: '#fffbf2', fontSize: 13.5, fontWeight: '800' },
  patronRowSub: { color: 'rgba(255,255,255,0.52)', fontSize: 10.5, marginTop: 1 },
  patronActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  followingPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  followingPillText: { color: 'rgba(255,255,255,0.68)', fontSize: 10, fontWeight: '800' },

  // Leaderboards
  bannerIntroCard: {
    backgroundColor: '#0d0d16',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    padding: 14,
  },
  bannerTitle: { color: '#fffbf2', fontSize: 17, fontWeight: '900' },
  bannerDesc: { color: 'rgba(255,255,255,0.56)', fontSize: 11.5, marginTop: 3 },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#0d0d16',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 10,
  },
  leaderRowMe: {
    borderColor: '#00ffaa',
    backgroundColor: 'rgba(0, 255, 170, 0.06)',
  },
  leaderRowFirst: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeGold: { backgroundColor: '#dfba73' },
  rankNumText: { color: 'rgba(255,255,255,0.75)', fontSize: 11.5, fontWeight: '900' },
  rankNumTextGold: { color: '#07070a' },
  tinyTierPill: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  tinyTierText: { color: '#dfba73', fontSize: 8, fontWeight: '900' },
  followMiniBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: '#dfba73',
  },
  followMiniText: { color: '#07070a', fontSize: 10, fontWeight: '900' },

  roomRankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0d0d16',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.2)',
    padding: 10,
  },
  roomRankImg: { width: 58, height: 58, borderRadius: 12 },
  roomRankBody: { flex: 1 },
  roomRankTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  roomRankNumber: { color: '#dfba73', fontSize: 11, fontWeight: '900' },
  roomRankBadge: { color: 'rgba(223, 186, 115, 0.72)', fontSize: 8.5, fontWeight: '800', letterSpacing: 1 },
  roomRankTitle: { color: '#fffbf2', fontSize: 14, fontWeight: '900', marginTop: 1 },
  roomRankStats: { color: 'rgba(255,255,255,0.56)', fontSize: 10.5, marginTop: 2 },
  enterPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.35)',
  },
  enterPillText: { color: '#00e5ff', fontSize: 10, fontWeight: '900' },

  // Shop & VIP
  treasuryCard: {
    backgroundColor: '#0d0d16',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.38)',
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  treasuryBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    opacity: 0.22,
  },
  treasuryScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 8, 14, 0.8)',
  },
  treasuryBalance: { color: '#fffbf2', fontSize: 26, fontWeight: '900', zIndex: 2 },
  treasurySub: { color: 'rgba(223, 186, 115, 0.85)', fontSize: 11, marginTop: 4, zIndex: 2 },

  shopItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0d0d16',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
  },
  shopLeftCol: { flex: 1 },
  shopTag: { color: '#00ffaa', fontSize: 8.5, fontWeight: '900', letterSpacing: 1.4 },
  shopTitle: { color: '#fffbf2', fontSize: 14, fontWeight: '900', marginTop: 1 },
  shopSub: { color: 'rgba(255,255,255,0.5)', fontSize: 10.5, marginTop: 1 },
  claimGoldBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#dfba73',
  },
  claimGoldText: { color: '#07070a', fontSize: 11, fontWeight: '900' },

  vipCard: {
    backgroundColor: '#0e0e18',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.28)',
    padding: 13,
    gap: 4,
  },
  vipHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vipTierTitle: { color: '#f3d99f', fontSize: 14.5, fontWeight: '900' },
  vipCostTag: { color: '#dfba73', fontSize: 12, fontWeight: '900' },
  vipPerks: { color: 'rgba(255,255,255,0.75)', fontSize: 11.5 },
  vipUnlocks: { color: '#00e5ff', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  vipBuyBtn: {
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  vipOwnedBtn: {
    backgroundColor: 'rgba(0, 255, 170, 0.1)',
    borderWidth: 1,
    borderColor: '#00ffaa',
  },
  vipBuyText: { color: '#07070a', fontSize: 10.5, fontWeight: '900', letterSpacing: 1 },
  vipOwnedText: { color: '#00ffaa' },

  personaLockerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lockerTile: {
    width: '31.5%',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 13,
    backgroundColor: '#0d0d16',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  lockerTileActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
  },
  lockerEmoji: { fontSize: 24, marginBottom: 4 },
  lockerName: { color: '#fffbf2', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  lockerState: { color: '#dfba73', fontSize: 8.5, fontWeight: '900', marginTop: 2 },

  // Invite & Quests
  invitePassCard: {
    backgroundColor: '#0e0e18',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.36)',
    padding: 18,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  inviteCodeText: {
    color: '#fffbf2',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 3,
    marginVertical: 6,
  },
  inviteSub: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 14,
  },
  inviteBtnsRow: { flexDirection: 'row', gap: 8, width: '100%' },
  primaryGoldBtnHalf: {
    flex: 1.3,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  outlineGoldBtnHalf: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
    alignItems: 'center',
  },
  outlineGoldText: { color: '#dfba73', fontSize: 10.5, fontWeight: '900' },

  questCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#0d0d16',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
  },
  questInfo: { flex: 1 },
  questTitle: { color: '#fffbf2', fontSize: 13.5, fontWeight: '800' },
  questDesc: { color: 'rgba(255,255,255,0.52)', fontSize: 11, marginTop: 2 },
  claimedDoneBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  claimedDoneText: { color: 'rgba(255,255,255,0.45)' },

  // Settings
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#0d0d16',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 13,
  },
  settingInfo: { flex: 1 },
  settingTitle: { color: '#fffbf2', fontSize: 13, fontWeight: '800' },
  settingDesc: { color: 'rgba(255,255,255,0.52)', fontSize: 11, marginTop: 2 },

  accountBox: {
    backgroundColor: '#0e0e18',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    padding: 15,
  },
  accountStatusTitle: { color: '#f3d99f', fontSize: 14, fontWeight: '900' },
  accountStatusDesc: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 4,
    marginBottom: 14,
  },
  logoutDangerBtn: {
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 80, 80, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 80, 80, 0.3)',
    alignItems: 'center',
  },
  logoutDangerText: { color: '#ff7b7b', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
});
