/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Luxury 2D & 3D Create Stage Screen
 * ══════════════════════════════════════════════════
 * Supports BOTH:
 *   • 2D Voice Stage (free Clubhouse-style audio + chat)
 *   • 3D Metaverse Stage (5 Free + 4 VIP Membership 3D worlds
 *     with full anime backdrop & animated Draggable Audience)
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { createRoom } from '../services/roomService';
import { getCurrentUser } from '../services/authService';
import { ALL_CHARACTERS } from '../services/userService';
import { FeedPost } from '../types/feed';
import {
  canUserHost3DStage,
  FREE_2D_STAGES,
  METAVERSE_3D_STAGES,
  RoomFormat,
  Stage3DMeta,
} from '../types/stages';
import type { AudienceMode } from '../metaverse/galaverse/AudienceControlsPanel';

const QUICK_STAGE_TITLES = [
  'Midnight Confessions',
  'Roast Open Mic',
  'Lo-Fi & Tea',
  'Unpopular Takes',
  'Ghibli Watch Party',
];

const CAPACITY_PRESETS = [10, 25, 50, 100, 250];

const CROWD_VIBES: Array<{ id: AudienceMode; label: string }> = [
  { id: 'auto', label: '✨ Auto Mix' },
  { id: 'dance', label: '💃 Dance' },
  { id: 'cheer', label: '👏 Cheer' },
  { id: 'drink', label: '🍸 Chill' },
];

interface CreateRoomScreenProps {
  onRoomCreated: (room: any) => void;
  onAnnounceToFeed?: (post: FeedPost) => void;
  onBack: () => void;
}

export default function CreateRoomScreen({
  onRoomCreated,
  onAnnounceToFeed,
  onBack,
}: CreateRoomScreenProps) {
  const [roomFormat, setRoomFormat] = useState<RoomFormat>('3d');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selected2DType, setSelected2DType] = useState('chat');
  const [selected3DTemplate, setSelected3DTemplate] = useState('lobby');
  const [crowdVibe, setCrowdVibe] = useState<AudienceMode>('auto');
  const [maxParticipants, setMaxParticipants] = useState(50);
  const [isPrivate, setIsPrivate] = useState(false);
  const [announceOnFeed, setAnnounceOnFeed] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const currentUser = getCurrentUser();
  const isGuestUser =
    !currentUser ||
    currentUser._id?.startsWith('guest_') ||
    currentUser._id?.startsWith('host_') ||
    currentUser.googleId?.startsWith('guest_');

  const active2DMeta =
    FREE_2D_STAGES.find(t => t.key === selected2DType) || FREE_2D_STAGES[0];
  const active3DMeta =
    METAVERSE_3D_STAGES.find(s => s.templateId === selected3DTemplate) ||
    METAVERSE_3D_STAGES[0];

  const free3DStages = METAVERSE_3D_STAGES.filter(s => !s.isVip);
  const vip3DStages = METAVERSE_3D_STAGES.filter(s => s.isVip);

  const previewAccent =
    roomFormat === '3d' ? active3DMeta.accent : active2DMeta.accent;
  const previewBackdrop =
    roomFormat === '3d' ? active3DMeta.backdrop : active2DMeta.backdrop;
  const previewStageName =
    roomFormat === '3d' ? active3DMeta.name : active2DMeta.label;
  const previewIcon =
    roomFormat === '3d' ? active3DMeta.icon : active2DMeta.icon;

  const charEmoji =
    ALL_CHARACTERS.find(c => c.id === currentUser?.selectedCharacter)?.emoji || '✨';

  const handleSelect3DStage = (stage: Stage3DMeta) => {
    const unlocked = canUserHost3DStage(
      currentUser?.vipTier,
      isGuestUser,
      stage.requiredVipTier,
    );

    if (unlocked) {
      setSelected3DTemplate(stage.templateId);
      setMaxParticipants(stage.defaultCap);
      return;
    }

    const buttons: any[] = [{ text: 'Close', style: 'cancel' }];
    if (__DEV__) {
      buttons.push({
        text: 'Unlock in Test Mode',
        onPress: () => {
          setSelected3DTemplate(stage.templateId);
          setMaxParticipants(stage.defaultCap);
        },
      });
    }

    Alert.alert(
      `👑 ${stage.requiredVipTier} VIP Stage`,
      `Hosting inside "${stage.name}" requires ${stage.requiredVipTier} VIP Membership.\n\nFree users can still enter any public VIP room as audience.`,
      buttons,
    );
  };

  const emitFeedAnnouncement = (room: any) => {
    if (!onAnnounceToFeed || !announceOnFeed || isPrivate) return;

    const vipTier: 'NONE' | 'SILVER' | 'GOLD' | 'DIAMOND' =
      currentUser?.vipTier === 'SILVER' ||
      currentUser?.vipTier === 'GOLD' ||
      currentUser?.vipTier === 'DIAMOND'
        ? currentUser.vipTier
        : 'NONE';

    const formatTag = roomFormat === '3d' ? '3D METAVERSE' : 'VOICE STAGE';

    const announcementPost: FeedPost = {
      id: 'post_stage_' + Date.now(),
      kind: 'highlight',
      authorId: currentUser._id,
      authorName: currentUser.name,
      authorHandle:
        '@' +
        (currentUser.username ||
          currentUser.name.toLowerCase().replace(/\s+/g, '')),
      authorEmoji: charEmoji,
      authorVipTier: vipTier,
      isAnonymous: false,
      isFollowing: true,
      timeAgo: 'Just now',
      mood: `${previewIcon} ${previewStageName} · ${formatTag}`,
      text:
        description.trim() ||
        `Just opened "${room.name}" in ${previewStageName} — join now!`,
      image: previewBackdrop,
      roomTag: {
        id: room._id,
        name: room.name,
        badge: `${previewIcon} ${room.name} · LIVE`,
        roomData: room,
      },
      likes: 0,
      isLiked: false,
      isBookmarked: false,
      giftsCoins: 0,
      userReaction: null,
      reactions: { sakura: 0, tomato: 0, fire: 0, laugh: 0, crown: 0 },
      comments: [],
    };

    onAnnounceToFeed(announcementPost);
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Stage Name Required', 'Give your live stage a name before launching.');
      return;
    }

    const effectiveType =
      roomFormat === '3d' ? active3DMeta.roomType : active2DMeta.key;

    const stageMetaPayload = {
      roomFormat,
      sceneTemplate: roomFormat === '3d' ? active3DMeta.templateId : undefined,
      audienceMode: roomFormat === '3d' ? crowdVibe : undefined,
      requiredVipTier:
        roomFormat === '3d' ? active3DMeta.requiredVipTier : 'NONE',
    };

    if (__DEV__ && isGuestUser) {
      const code = isPrivate
        ? Math.random().toString(36).substring(2, 8).toUpperCase()
        : undefined;
      const previewRoom = {
        _id: 'dev_room_' + Date.now(),
        name: name.trim(),
        type: effectiveType,
        description: description.trim(),
        host: currentUser,
        coHosts: [],
        participants: [{ user: currentUser, role: 'speaker', isMuted: false }],
        micQueue: [],
        maxParticipants,
        isPrivate,
        roomCode: code,
        status: 'live',
        themeColor: previewAccent,
        isHost: true,
        ...stageMetaPayload,
        createdAt: new Date().toISOString(),
      };
      emitFeedAnnouncement(previewRoom);
      const codeMsg = code ? `\n\nInvite Code: ${code}` : '';
      Alert.alert(
        `${roomFormat === '3d' ? '🏛️ 3D' : '🎙️ 2D'} Stage Ready (Test Mode)`,
        `"${name.trim()}" is open locally.${codeMsg}`,
        [{ text: 'Enter Stage ✧', onPress: () => onRoomCreated(previewRoom) }],
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await createRoom({
        name: name.trim(),
        type: effectiveType,
        description: description.trim(),
        maxParticipants,
        isPrivate,
        themeColor: previewAccent,
      });

      if (result.success) {
        const enrichedRoom = {
          ...result.room,
          ...stageMetaPayload,
          isHost: true,
        };
        emitFeedAnnouncement(enrichedRoom);
        const codeMsg =
          isPrivate && result.room?.roomCode
            ? `\n\nInvite Code: ${result.room.roomCode}`
            : '';
        Alert.alert(
          'Stage Live ✧',
          `"${name.trim()}" (${roomFormat.toUpperCase()}) is now broadcasting.${codeMsg}`,
          [{ text: 'Enter Stage ✧', onPress: () => onRoomCreated(enrichedRoom) }],
        );
      } else {
        Alert.alert('Error', 'Failed to create room. Try again.');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  };

  const render3DCard = (stage: Stage3DMeta) => {
    const active = selected3DTemplate === stage.templateId;
    const isUnlocked = canUserHost3DStage(
      currentUser?.vipTier,
      isGuestUser,
      stage.requiredVipTier,
    );

    return (
      <TouchableOpacity
        key={stage.templateId}
        style={[
          styles.stage3DCard,
          active && {
            borderColor: stage.accent,
            backgroundColor: stage.accent + '14',
          },
        ]}
        onPress={() => handleSelect3DStage(stage)}
        activeOpacity={0.82}
      >
        <Image source={stage.backdrop} style={styles.stage3DThumb} />
        <View style={styles.stage3DScrim} />

        <View style={styles.stage3DTop}>
          <Text style={styles.stage3DIcon}>{stage.icon}</Text>
          {stage.isVip ? (
            <View
              style={[
                styles.vipTierPill,
                isUnlocked && styles.vipTierPillUnlocked,
              ]}
            >
              <Text style={styles.vipTierText}>
                {isUnlocked ? `👑 ${stage.requiredVipTier}` : `🔒 ${stage.requiredVipTier}`}
              </Text>
            </View>
          ) : (
            <View style={styles.freePill}>
              <Text style={styles.freePillText}>FREE 3D</Text>
            </View>
          )}
        </View>

        <View>
          <Text style={styles.stage3DName} numberOfLines={1}>
            {stage.name}
          </Text>
          <Text style={styles.stage3DSub} numberOfLines={1}>
            {stage.sub}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      {/* ═══ LUXURY HEADER ═══ */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.75}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>LAUNCH STAGE</Text>
          <View style={styles.headerAccentRow}>
            <View style={styles.headerLine} />
            <Text style={styles.headerSub}>2D & 3D BACKSTAGE</Text>
            <View style={styles.headerLine} />
          </View>
        </View>

        <View style={styles.headerRightBadge}>
          <View style={styles.emeraldDot} />
          <Text style={styles.headerRightText}>{roomFormat.toUpperCase()}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ═══ 1. FORMAT SWITCHER: 2D SIMPLE VS 3D METAVERSE ═══ */}
        <Text style={styles.sectionLabel}>CHOOSE STAGE FORMAT</Text>
        <View style={styles.formatGrid}>
          <TouchableOpacity
            style={[
              styles.formatCard,
              roomFormat === '2d' && styles.formatCardActive2D,
            ]}
            onPress={() => setRoomFormat('2d')}
            activeOpacity={0.82}
          >
            <Text style={styles.formatEmoji}>🎙️</Text>
            <View style={styles.formatBadgeRow}>
              <Text
                style={[
                  styles.formatTitle,
                  roomFormat === '2d' && styles.formatTitleActive,
                ]}
              >
                2D Voice Stage
              </Text>
              <View style={styles.freeTagMini}>
                <Text style={styles.freeTagMiniText}>FREE</Text>
              </View>
            </View>
            <Text style={styles.formatSub}>Fast audio chat · Light & instant</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.formatCard,
              roomFormat === '3d' && styles.formatCardActive3D,
            ]}
            onPress={() => setRoomFormat('3d')}
            activeOpacity={0.82}
          >
            <Text style={styles.formatEmoji}>🏛️</Text>
            <View style={styles.formatBadgeRow}>
              <Text
                style={[
                  styles.formatTitle,
                  roomFormat === '3d' && styles.formatTitleActive,
                ]}
              >
                3D Metaverse
              </Text>
              <View style={styles.crowdTagMini}>
                <Text style={styles.crowdTagMiniText}>3D CROWD</Text>
              </View>
            </View>
            <Text style={styles.formatSub}>Anime room + animated audience</Text>
          </TouchableOpacity>
        </View>

        {/* ═══ 2. REAL-TIME STAGE PREVIEW CARD ═══ */}
        <Text style={styles.sectionLabel}>LIVE STAGE PREVIEW</Text>
        <View style={[styles.previewCard, { borderColor: previewAccent + '75' }]}>
          <Image
            source={previewBackdrop}
            style={[
              styles.previewImage,
              roomFormat === '2d' && styles.previewImageMuted,
            ]}
          />
          <View style={styles.previewScrim} />

          <View style={styles.previewTopRow}>
            <View style={styles.previewLivePill}>
              <View style={styles.liveDotRed} />
              <Text style={styles.previewLiveText}>
                {roomFormat === '3d' ? '3D METAVERSE · ON AIR' : '2D AUDIO · ON AIR'}
              </Text>
            </View>

            <View
              style={[
                styles.previewAccessPill,
                isPrivate && styles.previewPrivatePill,
              ]}
            >
              <Text
                style={[
                  styles.previewAccessText,
                  isPrivate && styles.previewPrivateText,
                ]}
              >
                {isPrivate ? '🔒 PRIVATE VAULT' : '✦ OPEN SANCTUARY'}
              </Text>
            </View>
          </View>

          <View style={styles.previewBottom}>
            <View style={styles.previewTitleWrap}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {name.trim() || 'Your Live Stage Title'}
              </Text>
              <Text style={styles.previewMeta} numberOfLines={1}>
                {charEmoji} {currentUser?.name || 'Patron'} · {previewStageName}
                {roomFormat === '3d' ? ' · 5 Animated 3D Patrons' : ''}
              </Text>
            </View>

            <View style={styles.previewCapBadge}>
              <Text style={styles.previewCapText}>1 / {maxParticipants}</Text>
            </View>
          </View>
        </View>

        {/* ═══ 3. STAGE NAME + QUICK IDEAS ═══ */}
        <View style={styles.labelRow}>
          <Text style={styles.sectionLabel}>STAGE NAME</Text>
          <Text style={styles.charCounter}>{name.length} / 40</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Name your live stage..."
          placeholderTextColor="rgba(255,255,255,0.32)"
          value={name}
          onChangeText={setName}
          maxLength={40}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickTitleRow}
        >
          {QUICK_STAGE_TITLES.map(idea => (
            <TouchableOpacity
              key={idea}
              style={styles.quickChip}
              onPress={() => setName(idea)}
              activeOpacity={0.75}
            >
              <Text style={styles.quickChipText}>✦ {idea}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ═══ 4A. 2D STAGE VIBES (IF 2D SELECTED) ═══ */}
        {roomFormat === '2d' && (
          <>
            <Text style={styles.sectionLabel}>SELECT 2D AUDIO VIBE</Text>
            <View style={styles.vibeGrid}>
              {FREE_2D_STAGES.map(type => {
                const active = selected2DType === type.key;
                return (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.vibeCard,
                      active && {
                        borderColor: type.accent,
                        backgroundColor: type.accent + '14',
                      },
                    ]}
                    onPress={() => setSelected2DType(type.key)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.vibeCardTop}>
                      <Text
                        style={[
                          styles.vibeIcon,
                          active && { color: type.accent },
                        ]}
                      >
                        {type.icon}
                      </Text>
                      <View
                        style={[
                          styles.vibeDot,
                          {
                            backgroundColor: active
                              ? type.accent
                              : 'rgba(255,255,255,0.14)',
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.vibeLabel, active && styles.textWhite]}>
                      {type.label}
                    </Text>
                    <Text style={styles.vibeSub}>{type.sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* ═══ 4B. 3D METAVERSE WORLDS (5 FREE + 4 VIP) ═══ */}
        {roomFormat === '3d' && (
          <>
            <Text style={styles.sectionLabel}>FREE 3D METAVERSE ROOMS (5 OPEN TO ALL)</Text>
            <View style={styles.stage3DGrid}>{free3DStages.map(render3DCard)}</View>

            <View style={styles.vipHeaderRow}>
              <Text style={styles.vipSectionLabel}>👑 VIP MEMBERSHIP 3D ROOMS (4 EXCLUSIVE)</Text>
              <Text style={styles.vipHintText}>VIP Hosts</Text>
            </View>
            <View style={styles.stage3DGrid}>{vip3DStages.map(render3DCard)}</View>

            <Text style={styles.sectionLabel}>3D CROWD ENERGY</Text>
            <View style={styles.capRow}>
              {CROWD_VIBES.map(v => {
                const selected = crowdVibe === v.id;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.capPill, selected && styles.capPillActive]}
                    onPress={() => setCrowdVibe(v.id)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.crowdPillText,
                        selected && styles.capPillTextActive,
                      ]}
                    >
                      {v.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {/* ═══ 5. SEAT CAPACITY PRESETS ═══ */}
        <Text style={styles.sectionLabel}>STAGE CAPACITY</Text>
        <View style={styles.capRow}>
          {CAPACITY_PRESETS.map(cap => {
            const selected = maxParticipants === cap;
            return (
              <TouchableOpacity
                key={cap}
                style={[styles.capPill, selected && styles.capPillActive]}
                onPress={() => setMaxParticipants(cap)}
                activeOpacity={0.75}
              >
                <Text
                  style={[styles.capPillText, selected && styles.capPillTextActive]}
                >
                  {cap}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ═══ 6. ACCESS MODE: OPEN VS PRIVATE VAULT ═══ */}
        <Text style={styles.sectionLabel}>PRIVACY & INVITES</Text>
        <View style={styles.accessGrid}>
          <TouchableOpacity
            style={[styles.accessCard, !isPrivate && styles.accessCardActive]}
            onPress={() => setIsPrivate(false)}
            activeOpacity={0.8}
          >
            <Text style={[styles.accessTitle, !isPrivate && styles.accessTitleActive]}>
              ✦ Open Sanctuary
            </Text>
            <Text style={styles.accessDesc}>Listed live on Home for anyone to join</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.accessCard, isPrivate && styles.accessCardPrivate]}
            onPress={() => setIsPrivate(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.accessTitle, isPrivate && styles.accessTitlePrivate]}>
              🔒 Private Vault
            </Text>
            <Text style={styles.accessDesc}>Generates a secret 6-char invite code</Text>
          </TouchableOpacity>
        </View>

        {/* ═══ 7. ANNOUNCE ON SOCIAL FEED TOGGLE ═══ */}
        <TouchableOpacity
          style={[styles.announceRow, isPrivate && styles.announceRowDisabled]}
          activeOpacity={0.8}
          disabled={isPrivate}
          onPress={() => setAnnounceOnFeed(prev => !prev)}
        >
          <View style={styles.announceTextWrap}>
            <Text style={styles.announceTitle}>Announce on Social Feed</Text>
            <Text style={styles.announceDesc}>
              {isPrivate
                ? 'Private vaults stay unlisted from public feeds'
                : 'Auto-drops a highlight card with an ENTER button'}
            </Text>
          </View>
          <View
            style={[
              styles.switchTrack,
              announceOnFeed && !isPrivate && styles.switchTrackActive,
            ]}
          >
            <View
              style={[
                styles.switchThumb,
                announceOnFeed && !isPrivate && styles.switchThumbActive,
              ]}
            />
          </View>
        </TouchableOpacity>

        {/* ═══ 8. OPTIONAL DESCRIPTION ═══ */}
        <Text style={styles.sectionLabel}>STAGE DESCRIPTION (OPTIONAL)</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          placeholder="Set the tone or rules for tonight's stage..."
          placeholderTextColor="rgba(255,255,255,0.32)"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={120}
        />

        {/* ═══ 9. LAUNCH CTA ═══ */}
        <TouchableOpacity
          style={[styles.launchBtn, isLoading && styles.launchBtnDisabled]}
          onPress={handleCreate}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color="#07070a" />
          ) : (
            <Text style={styles.launchBtnText}>
              {roomFormat === '3d'
                ? 'LAUNCH 3D METAVERSE STAGE ✧'
                : 'LAUNCH 2D VOICE STAGE ✧'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07070a' },
  textWhite: { color: '#ffffff' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.18)',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 24, color: '#dfba73', marginTop: -3, fontWeight: '300' },
  headerCenter: { alignItems: 'center' },
  headerTitle: {
    color: '#dfba73',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 3.5,
  },
  headerAccentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  headerLine: {
    width: 12,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.35)',
  },
  headerSub: {
    color: 'rgba(223, 186, 115, 0.72)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  headerRightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.35)',
    backgroundColor: 'rgba(0, 229, 255, 0.09)',
  },
  emeraldDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#00e5ff' },
  headerRightText: { color: '#00e5ff', fontSize: 9, fontWeight: '900', letterSpacing: 1 },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { padding: 18, paddingBottom: 48 },

  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 9,
  },
  charCounter: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 10,
    marginBottom: 9,
  },

  // Format Switcher (2D vs 3D)
  formatGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  formatCard: {
    flex: 1,
    backgroundColor: '#0e0e18',
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 12,
  },
  formatCardActive2D: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  formatCardActive3D: {
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
  },
  formatEmoji: { fontSize: 22, marginBottom: 6 },
  formatBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginBottom: 3,
  },
  formatTitle: { color: 'rgba(255,255,255,0.8)', fontSize: 12.5, fontWeight: '900' },
  formatTitleActive: { color: '#ffffff' },
  freeTagMini: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(223, 186, 115, 0.2)',
  },
  freeTagMiniText: { color: '#dfba73', fontSize: 7.5, fontWeight: '900' },
  crowdTagMini: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(0, 229, 255, 0.2)',
  },
  crowdTagMiniText: { color: '#00e5ff', fontSize: 7.5, fontWeight: '900' },
  formatSub: { color: 'rgba(255,255,255,0.45)', fontSize: 10.5 },

  // Live Preview Card
  previewCard: {
    height: 140,
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    padding: 14,
    marginBottom: 18,
    backgroundColor: '#0d0d16',
  },
  previewImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    opacity: 0.62,
  },
  previewImageMuted: { opacity: 0.25 },
  previewScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 7, 12, 0.5)',
  },
  previewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 109, 0.6)',
  },
  liveDotRed: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ff4d6d' },
  previewLiveText: { color: '#ff8da1', fontSize: 8.5, fontWeight: '900', letterSpacing: 0.8 },
  previewAccessPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  previewPrivatePill: { borderColor: 'rgba(179, 114, 207, 0.6)' },
  previewAccessText: { color: '#dfba73', fontSize: 8.5, fontWeight: '800', letterSpacing: 0.7 },
  previewPrivateText: { color: '#e3c6f2' },
  previewBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  previewTitleWrap: { flex: 1 },
  previewTitle: { color: '#ffffff', fontSize: 17, fontWeight: '900', marginBottom: 2 },
  previewMeta: { color: 'rgba(255,255,255,0.78)', fontSize: 11, fontWeight: '600' },
  previewCapBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(7, 7, 10, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  previewCapText: { color: '#dfba73', fontSize: 11, fontWeight: '900' },

  // Inputs
  input: {
    backgroundColor: '#0e0e18',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.24)',
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
    color: '#ffffff',
    marginBottom: 10,
  },
  inputMultiline: {
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  quickTitleRow: { gap: 8, paddingBottom: 18 },
  quickChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.28)',
  },
  quickChipText: { color: '#dfba73', fontSize: 11, fontWeight: '700' },

  // 2D Grid
  vibeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  vibeCard: {
    width: '48.4%',
    backgroundColor: '#0e0e18',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    padding: 12,
  },
  vibeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  vibeIcon: { fontSize: 18, color: 'rgba(255,255,255,0.75)' },
  vibeDot: { width: 7, height: 7, borderRadius: 3.5 },
  vibeLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13.5, fontWeight: '800', marginBottom: 2 },
  vibeSub: { color: 'rgba(255,255,255,0.42)', fontSize: 11 },

  // 3D Stage Catalog Cards
  stage3DGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  stage3DCard: {
    width: '48.4%',
    height: 104,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    padding: 11,
    justifyContent: 'space-between',
    backgroundColor: '#0e0e18',
    position: 'relative',
  },
  stage3DThumb: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    opacity: 0.48,
  },
  stage3DScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 7, 12, 0.56)',
  },
  stage3DTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stage3DIcon: { fontSize: 18 },
  freePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.45)',
  },
  freePillText: { color: '#00e5ff', fontSize: 7.5, fontWeight: '900', letterSpacing: 0.5 },
  vipTierPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(223, 186, 115, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.6)',
  },
  vipTierPillUnlocked: {
    backgroundColor: 'rgba(223, 186, 115, 0.35)',
  },
  vipTierText: { color: '#dfba73', fontSize: 7.5, fontWeight: '900', letterSpacing: 0.5 },
  stage3DName: { color: '#ffffff', fontSize: 13.5, fontWeight: '900' },
  stage3DSub: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5 },
  vipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  vipSectionLabel: {
    color: '#ffd166',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  vipHintText: {
    color: 'rgba(255, 209, 102, 0.65)',
    fontSize: 9.5,
    fontWeight: '700',
  },

  // Capacity & Crowd Pills
  capRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  capPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#0e0e18',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  capPillActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderColor: '#dfba73',
  },
  capPillText: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '700' },
  crowdPillText: { color: 'rgba(255,255,255,0.68)', fontSize: 11, fontWeight: '700' },
  capPillTextActive: { color: '#dfba73', fontWeight: '900' },

  // Access Grid
  accessGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  accessCard: {
    flex: 1,
    backgroundColor: '#0e0e18',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 12,
  },
  accessCardActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  accessCardPrivate: {
    borderColor: '#b372cf',
    backgroundColor: 'rgba(179, 114, 207, 0.12)',
  },
  accessTitle: { color: 'rgba(255,255,255,0.75)', fontSize: 12.5, fontWeight: '800', marginBottom: 4 },
  accessTitleActive: { color: '#dfba73' },
  accessTitlePrivate: { color: '#e3c6f2' },
  accessDesc: { color: 'rgba(255,255,255,0.42)', fontSize: 11, lineHeight: 15 },

  // Announce Toggle Row
  announceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0e0e18',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    padding: 13,
    marginBottom: 20,
    gap: 12,
  },
  announceRowDisabled: {
    opacity: 0.45,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  announceTextWrap: { flex: 1 },
  announceTitle: { color: '#ffffff', fontSize: 13.5, fontWeight: '800', marginBottom: 2 },
  announceDesc: { color: 'rgba(255,255,255,0.48)', fontSize: 11 },
  switchTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  switchTrackActive: { backgroundColor: '#dfba73' },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  switchThumbActive: { backgroundColor: '#07070a', alignSelf: 'flex-end' },

  // Launch CTA
  launchBtn: {
    backgroundColor: '#dfba73',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#dfba73',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  launchBtnDisabled: { opacity: 0.6 },
  launchBtnText: {
    color: '#07070a',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
});
