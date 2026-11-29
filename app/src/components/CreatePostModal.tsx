/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Luxury Create Post / Story / Gossip Modal
 * ══════════════════════════════════════════════════
 * Supports Thought/Mood, real Android Gallery & Camera
 * photo uploads (with Cloudinary + live local preview),
 * 24h Story highlights, Interactive Polls & Confessions.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { getCurrentUser } from '../services/authService';
import { ALL_CHARACTERS } from '../services/userService';
import {
  capturePhotoWithCamera,
  PickedDevicePhoto,
  pickImageFromGallery,
  uploadFeedPhoto,
} from '../services/mediaService';
import {
  ComposerMode,
  FEED_PHOTO_PRESETS,
  FeedPost,
  FeedStory,
  PostKind,
  SANCTUARY_TAGS,
} from '../types/feed';

interface CreatePostModalProps {
  visible: boolean;
  initialMode?: ComposerMode;
  onClose: () => void;
  onPublish: (post: FeedPost) => void;
  onPublishStory: (story: FeedStory) => void;
}

const MOOD_CHIPS = [
  '✨ Vibing',
  '🔥 Spicy Take',
  '🎬 Movie Night',
  '🌙 Late Night',
  '🎭 Roast Mode',
  '🤫 Secret',
];

const MODE_OPTIONS: Array<{ id: ComposerMode; label: string }> = [
  { id: 'standard', label: '✦ Thought' },
  { id: 'photo', label: '◈ Photo' },
  { id: 'story', label: '◎ 24h Story' },
  { id: 'poll', label: '▤ Poll' },
  { id: 'anonymous', label: '◐ Anonymous' },
];

export default function CreatePostModal({
  visible,
  initialMode = 'standard',
  onClose,
  onPublish,
  onPublishStory,
}: CreatePostModalProps) {
  const [mode, setMode] = useState<ComposerMode>(initialMode);
  const [text, setText] = useState('');
  const [selectedMood, setSelectedMood] = useState<string>('✨ Vibing');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>('lobby');
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [pickedDevicePhoto, setPickedDevicePhoto] =
    useState<PickedDevicePhoto | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [pollOpts, setPollOpts] = useState<string[]>(['', '']);

  useEffect(() => {
    if (visible) {
      setMode(initialMode);
    }
  }, [visible, initialMode]);

  const resetForm = () => {
    setText('');
    setSelectedRoomId('');
    setCustomPhotoUrl('');
    setPickedDevicePhoto(null);
    setPollOpts(['', '']);
    setSelectedMood('✨ Vibing');
  };

  const handlePickFromGallery = async () => {
    const photo = await pickImageFromGallery();
    if (photo) {
      setPickedDevicePhoto(photo);
      setCustomPhotoUrl('');
    }
  };

  const handleCaptureCamera = async () => {
    const photo = await capturePhotoWithCamera();
    if (photo) {
      setPickedDevicePhoto(photo);
      setCustomPhotoUrl('');
    }
  };

  const resolveMediaForPublish = async (): Promise<{
    mediaSource: any;
    uploadedToCloud: boolean;
  }> => {
    if (pickedDevicePhoto) {
      const uploaded = await uploadFeedPhoto(pickedDevicePhoto);
      return {
        mediaSource: { uri: uploaded.uri },
        uploadedToCloud: uploaded.uploadedToCloud,
      };
    }
    if (customPhotoUrl.trim()) {
      return {
        mediaSource: { uri: customPhotoUrl.trim() },
        uploadedToCloud: true,
      };
    }
    return {
      mediaSource:
        FEED_PHOTO_PRESETS.find(p => p.id === selectedPhotoId)?.source ||
        FEED_PHOTO_PRESETS[0].source,
      uploadedToCloud: false,
    };
  };

  const handlePublish = async () => {
    if (isUploading) return;

    const cleanText = text.trim();
    const hasAttachedMedia =
      Boolean(pickedDevicePhoto) || Boolean(customPhotoUrl.trim());

    if (!cleanText && !hasAttachedMedia) {
      Alert.alert(
        mode === 'story' ? 'Story Caption or Photo Required' : 'Content Required',
        'Write something or pick a photo from your device.',
      );
      return;
    }

    if (mode === 'poll') {
      const validOpts = pollOpts.map(o => o.trim()).filter(Boolean);
      if (validOpts.length < 2) {
        Alert.alert('Poll Options Needed', 'Please enter at least 2 poll options.');
        return;
      }
    }

    setIsUploading(true);
    try {
      const user = getCurrentUser();
      const charEmoji =
        ALL_CHARACTERS.find(c => c.id === user.selectedCharacter)?.emoji || '✨';
      const roomTagObj = SANCTUARY_TAGS.find(r => r.id === selectedRoomId);
      const vipTier: 'NONE' | 'SILVER' | 'GOLD' | 'DIAMOND' =
        user.vipTier === 'SILVER' ||
        user.vipTier === 'GOLD' ||
        user.vipTier === 'DIAMOND'
          ? user.vipTier
          : 'NONE';

      if (mode === 'story') {
        const resolved = await resolveMediaForPublish();
        const newStory: FeedStory = {
          id: 'story_' + Date.now(),
          authorId: user._id,
          authorName: user.name.split(' ')[0] || 'You',
          authorHandle:
            '@' + (user.username || user.name.toLowerCase().replace(/\s+/g, '')),
          authorEmoji: charEmoji,
          vipTier,
          accent: '#dfba73',
          isLive: Boolean(roomTagObj),
          roomId: roomTagObj?.id,
          roomName: roomTagObj?.name,
          mediaImage: resolved.mediaSource,
          caption: cleanText || 'Shared a new Sanctuary moment ✧',
          mood: selectedMood,
          timeAgo: 'Just now',
          isSeen: false,
        };
        onPublishStory(newStory);
        resetForm();
        onClose();
        return;
      }

      const shouldAttachImage =
        mode === 'photo' || (mode === 'standard' && hasAttachedMedia);
      const resolvedImage = shouldAttachImage
        ? (await resolveMediaForPublish()).mediaSource
        : undefined;

      const isAnon = mode === 'anonymous';
      let kind: PostKind = 'post';
      if (isAnon) kind = 'anonymous';
      else if (mode === 'poll') kind = 'poll';
      else if (shouldAttachImage) kind = 'photo';

      const newPost: FeedPost = {
        id: 'post_' + Date.now(),
        kind,
        authorId: user._id,
        authorName: isAnon ? 'Anonymous' : user.name,
        authorHandle: isAnon
          ? '@hidden'
          : '@' + (user.username || user.name.toLowerCase().replace(/\s+/g, '')),
        authorEmoji: isAnon ? '🎭' : charEmoji,
        authorVipTier: vipTier,
        isAnonymous: isAnon,
        anonymousAlias: isAnon
          ? `Masked Spirit #${Math.floor(100 + Math.random() * 899)}`
          : undefined,
        isFollowing: true,
        timeAgo: 'Just now',
        mood: selectedMood,
        text: cleanText || 'Captured live ✧',
        image: resolvedImage,
        roomTag: roomTagObj
          ? { id: roomTagObj.id, name: roomTagObj.name, badge: roomTagObj.badge }
          : undefined,
        pollOptions:
          mode === 'poll'
            ? pollOpts
                .map(o => o.trim())
                .filter(Boolean)
                .map((label, idx) => ({
                  id: `opt_${Date.now()}_${idx}`,
                  label,
                  votes: 0,
                }))
            : undefined,
        votedOptionId: null,
        likes: 0,
        isLiked: false,
        isBookmarked: false,
        giftsCoins: 0,
        userReaction: null,
        reactions: { sakura: 0, tomato: 0, fire: 0, laugh: 0, crown: 0 },
        comments: [],
      };

      onPublish(newPost);
      resetForm();
      onClose();
    } finally {
      setIsUploading(false);
    }
  };

  const showDeviceAttachRow =
    mode === 'standard' || mode === 'photo' || mode === 'story';
  const showFullPresetGallery = mode === 'photo' || mode === 'story';

  const headerLabel =
    mode === 'anonymous'
      ? 'ANONYMOUS GOSSIP'
      : mode === 'story'
        ? '24H STORY'
        : 'CREATE POST';

  const ctaLabel = isUploading
    ? pickedDevicePhoto
      ? 'UPLOADING PHOTO…'
      : 'PUBLISHING…'
    : mode === 'anonymous'
      ? 'PUBLISH ANONYMOUSLY ✧'
      : mode === 'story'
        ? 'SHARE TO STORIES ✧'
        : 'PUBLISH TO FEED ✧';

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} disabled={isUploading}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{headerLabel}</Text>
          <TouchableOpacity
            style={[styles.publishTopBtn, isUploading && styles.disabledBtn]}
            onPress={handlePublish}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color="#07070a" />
            ) : (
              <Text style={styles.publishTopText}>POST ✧</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Mode Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modeRow}>
            {MODE_OPTIONS.map(m => {
              const active = mode === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.modeChip, active && styles.modeChipActive]}
                  onPress={() => setMode(m.id)}
                >
                  <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {mode === 'anonymous' && (
            <View style={styles.anonNotice}>
              <Text style={styles.anonNoticeText}>
                🎭 Your real name & character remain concealed behind a Masked Spirit alias.
              </Text>
            </View>
          )}

          {mode === 'story' && (
            <View style={styles.storyNotice}>
              <Text style={styles.storyNoticeText}>
                ◎ Appears live in the top 24h Stories strip across the society. Pick any device photo or Sanctuary backdrop below.
              </Text>
            </View>
          )}

          {/* Main Input */}
          <TextInput
            style={styles.textInput}
            placeholder={
              mode === 'anonymous'
                ? 'Drop a confession, secret, or spicy take anonymously...'
                : mode === 'poll'
                  ? 'Ask the society a question...'
                  : mode === 'story'
                    ? 'Add a caption to your 24h Sanctuary story...'
                    : "What's happening tonight? Or attach a photo below..."
            }
            placeholderTextColor="rgba(255,255,255,0.3)"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={320}
          />
          <Text style={styles.charCount}>{text.length} / 320</Text>

          {/* ═══ REAL DEVICE GALLERY & CAMERA ATTACHMENTS ═══ */}
          {showDeviceAttachRow && (
            <View style={styles.sectionBox}>
              <View style={styles.mediaHeaderRow}>
                <Text style={styles.sectionLabel}>
                  {showFullPresetGallery ? 'DEVICE PHOTO OR SCENE' : 'ATTACH PHOTO (OPTIONAL)'}
                </Text>
                <View style={styles.deviceBtnsRow}>
                  <TouchableOpacity
                    style={styles.galleryBtn}
                    onPress={handlePickFromGallery}
                  >
                    <Text style={styles.galleryBtnText}>📷 GALLERY</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.galleryBtn}
                    onPress={handleCaptureCamera}
                  >
                    <Text style={styles.galleryBtnText}>📸 CAMERA</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Selected Real Device Photo Live Preview */}
              {pickedDevicePhoto && (
                <View style={styles.pickedPreviewCard}>
                  <Image
                    source={{ uri: pickedDevicePhoto.uri }}
                    style={styles.pickedPreviewImg}
                    resizeMode="cover"
                  />
                  <View style={styles.pickedMetaRow}>
                    <Text style={styles.pickedMetaText} numberOfLines={1}>
                      ✦ Device Photo Ready
                      {pickedDevicePhoto.width && pickedDevicePhoto.height
                        ? ` (${pickedDevicePhoto.width}×${pickedDevicePhoto.height})`
                        : ''}
                    </Text>
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => setPickedDevicePhoto(null)}
                    >
                      <Text style={styles.removePhotoText}>Remove ✕</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Sanctuary Scenes + URL (shown in Photo & Story or if URL typed) */}
              {showFullPresetGallery && (
                <>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetRow}>
                    {FEED_PHOTO_PRESETS.map(p => {
                      const active =
                        selectedPhotoId === p.id &&
                        !customPhotoUrl.trim() &&
                        !pickedDevicePhoto;
                      return (
                        <TouchableOpacity
                          key={p.id}
                          style={[styles.presetCard, active && styles.presetCardActive]}
                          onPress={() => {
                            setSelectedPhotoId(p.id);
                            setCustomPhotoUrl('');
                            setPickedDevicePhoto(null);
                          }}
                        >
                          <Image source={p.source} style={styles.presetImg} />
                          <Text style={styles.presetLabel}>{p.label}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  <TextInput
                    style={styles.urlInput}
                    placeholder="Or paste an https:// image URL (optional)..."
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={customPhotoUrl}
                    onChangeText={val => {
                      setCustomPhotoUrl(val);
                      if (val.trim()) setPickedDevicePhoto(null);
                    }}
                    autoCapitalize="none"
                  />
                </>
              )}
            </View>
          )}

          {/* Poll Options */}
          {mode === 'poll' && (
            <View style={styles.sectionBox}>
              <Text style={styles.sectionLabel}>POLL OPTIONS</Text>
              {pollOpts.map((opt, idx) => (
                <TextInput
                  key={idx}
                  style={styles.pollInput}
                  placeholder={`Option ${idx + 1}`}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  value={opt}
                  onChangeText={val => {
                    const copy = [...pollOpts];
                    copy[idx] = val;
                    setPollOpts(copy);
                  }}
                  maxLength={60}
                />
              ))}
              {pollOpts.length < 4 && (
                <TouchableOpacity
                  style={styles.addOptionBtn}
                  onPress={() => setPollOpts([...pollOpts, ''])}
                >
                  <Text style={styles.addOptionText}>+ Add Option</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Mood Tags */}
          <Text style={styles.sectionLabel}>MOOD TAG</Text>
          <View style={styles.chipsWrap}>
            {MOOD_CHIPS.map(m => {
              const active = selectedMood === m;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.tagChip, active && styles.tagChipActive]}
                  onPress={() => setSelectedMood(m)}
                >
                  <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>{m}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Sanctuary Room Tag */}
          <Text style={[styles.sectionLabel, styles.roomSectionLabel]}>
            TAG A SANCTUARY ROOM (OPTIONAL)
          </Text>
          <View style={styles.chipsWrap}>
            <TouchableOpacity
              style={[styles.tagChip, selectedRoomId === '' && styles.tagChipActive]}
              onPress={() => setSelectedRoomId('')}
            >
              <Text style={[styles.tagChipText, selectedRoomId === '' && styles.tagChipTextActive]}>
                None
              </Text>
            </TouchableOpacity>
            {SANCTUARY_TAGS.map(r => {
              const active = selectedRoomId === r.id;
              return (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.tagChip, active && styles.tagChipActive]}
                  onPress={() => setSelectedRoomId(r.id)}
                >
                  <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>
                    {r.badge}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.publishFullBtn, isUploading && styles.disabledBtn]}
            onPress={handlePublish}
            activeOpacity={0.85}
            disabled={isUploading}
          >
            <Text style={styles.publishFullText}>{ctaLabel}</Text>
          </TouchableOpacity>

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07070a' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.18)',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: '#fff', fontSize: 16 },
  headerTitle: {
    color: '#dfba73',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 3,
  },
  publishTopBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#dfba73',
    minWidth: 72,
    alignItems: 'center',
  },
  disabledBtn: { opacity: 0.65 },
  publishTopText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  scrollContent: { padding: 18 },
  modeRow: { marginBottom: 16 },
  modeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginRight: 10,
  },
  modeChipActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
  },
  modeChipText: { color: 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: '700' },
  modeChipTextActive: { color: '#dfba73' },
  anonNotice: {
    backgroundColor: 'rgba(179, 114, 207, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(179, 114, 207, 0.35)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  anonNoticeText: { color: '#e3c6f2', fontSize: 12, lineHeight: 17 },
  storyNotice: {
    backgroundColor: 'rgba(0, 229, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.28)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  storyNoticeText: { color: '#b7f5ff', fontSize: 12, lineHeight: 17 },
  textInput: {
    minHeight: 104,
    backgroundColor: '#0e0e16',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.2)',
    padding: 16,
    color: '#fff',
    fontSize: 15,
    textAlignVertical: 'top',
  },
  charCount: {
    alignSelf: 'flex-end',
    color: 'rgba(255,255,255,0.3)',
    fontSize: 11,
    marginTop: 6,
    marginBottom: 14,
  },
  sectionBox: { marginBottom: 18 },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 8,
  },
  roomSectionLabel: { marginTop: 18 },
  deviceBtnsRow: { flexDirection: 'row', gap: 7 },
  galleryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    marginBottom: 6,
  },
  galleryBtnText: {
    color: '#f3d99f',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  pickedPreviewCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#dfba73',
    backgroundColor: '#0e0e18',
    overflow: 'hidden',
    marginBottom: 12,
  },
  pickedPreviewImg: {
    width: '100%',
    height: 190,
  },
  pickedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: 'rgba(7, 7, 11, 0.9)',
  },
  pickedMetaText: { color: '#00ffaa', fontSize: 11, fontWeight: '800', flex: 1 },
  removePhotoBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: 'rgba(255, 90, 90, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 90, 0.35)',
  },
  removePhotoText: { color: '#ff7a7a', fontSize: 10, fontWeight: '800' },

  presetRow: { marginBottom: 10 },
  presetCard: {
    width: 110,
    marginRight: 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#0e0e16',
  },
  presetCardActive: { borderColor: '#dfba73' },
  presetImg: { width: '100%', height: 68, resizeMode: 'cover' },
  presetLabel: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    padding: 6,
    textAlign: 'center',
  },
  urlInput: {
    backgroundColor: '#0e0e16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
  },
  pollInput: {
    backgroundColor: '#0e0e16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#fff',
    fontSize: 14,
    marginBottom: 8,
  },
  addOptionBtn: {
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(223, 186, 115, 0.35)',
  },
  addOptionText: { color: '#dfba73', fontSize: 12, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  tagChipActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderColor: '#dfba73',
  },
  tagChipText: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '600' },
  tagChipTextActive: { color: '#dfba73', fontWeight: '800' },
  publishFullBtn: {
    marginTop: 28,
    backgroundColor: '#dfba73',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  publishFullText: {
    color: '#07070a',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
  },
  bottomSpacer: { height: 40 },
});
