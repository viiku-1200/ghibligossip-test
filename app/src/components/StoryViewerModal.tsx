/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Full-Screen 24h Story Viewer
 * ══════════════════════════════════════════════════
 * Displays luxury Sanctuary stories with auto-advance
 * progress bars, tap left/right navigation, floating
 * reactions, and 1-tap room jump CTA.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  Animated,
  StatusBar,
} from 'react-native';
import { FeedStory } from '../types/feed';
import { GhibliReactionShower, ReactionBurstEvent } from './GhibliReactionSystem';

interface StoryViewerModalProps {
  visible: boolean;
  stories: FeedStory[];
  initialIndex: number;
  onClose: () => void;
  onMarkSeen: (storyId: string) => void;
  onJoinRoom: (roomId: string, roomName: string) => void;
}

const STORY_DURATION_MS = 5500;
const QUICK_REACTIONS = [
  { emoji: '🌸', accent: '#ff85b3' },
  { emoji: '🍅', accent: '#ff5252' },
  { emoji: '🔥', accent: '#ff7b3d' },
  { emoji: '👑', accent: '#ffd166' },
];

export default function StoryViewerModal({
  visible,
  stories,
  initialIndex,
  onClose,
  onMarkSeen,
  onJoinRoom,
}: StoryViewerModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [burstEvent, setBurstEvent] = useState<ReactionBurstEvent | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const activeStory = stories[currentIndex] || null;

  useEffect(() => {
    if (visible) {
      setCurrentIndex(Math.max(0, Math.min(initialIndex, stories.length - 1)));
    }
  }, [visible, initialIndex, stories.length]);

  const goToNext = useCallback(() => {
    if (currentIndex + 1 < stories.length) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    } else {
      progressAnim.setValue(0);
    }
  }, [currentIndex, progressAnim]);

  const activeStoryId = activeStory?.id;
  const onMarkSeenRef = useRef(onMarkSeen);
  onMarkSeenRef.current = onMarkSeen;
  const goToNextRef = useRef(goToNext);
  goToNextRef.current = goToNext;

  useEffect(() => {
    if (!visible || !activeStoryId) return;

    onMarkSeenRef.current(activeStoryId);
    progressAnim.setValue(0);

    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: STORY_DURATION_MS,
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (finished) {
        goToNextRef.current();
      }
    });

    return () => anim.stop();
  }, [visible, activeStoryId, progressAnim]);

  const triggerBurst = (emoji: string, accent: string) => {
    setBurstEvent({ id: Date.now(), emoji, accent });
  };

  if (!activeStory) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Background Media */}
        <Image source={activeStory.mediaImage} style={styles.bgImage} />
        <View style={styles.topScrim} />
        <View style={styles.bottomScrim} />

        {/* Progress Bars */}
        <View style={styles.progressRow}>
          {stories.map((s, idx) => {
            const widthInterpolated =
              idx === currentIndex
                ? progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  })
                : idx < currentIndex
                  ? '100%'
                  : '0%';

            return (
              <View key={s.id} style={styles.progressTrack}>
                <Animated.View
                  style={[styles.progressFill, { width: widthInterpolated }]}
                />
              </View>
            );
          })}
        </View>

        {/* Story Author Header */}
        <View style={styles.headerRow}>
          <View style={styles.authorLeft}>
            <View style={[styles.avatarRing, { borderColor: activeStory.accent }]}>
              <Text style={styles.avatarEmoji}>{activeStory.authorEmoji}</Text>
            </View>
            <View>
              <View style={styles.nameRow}>
                <Text style={styles.authorName}>{activeStory.authorName}</Text>
                {activeStory.vipTier !== 'NONE' && (
                  <View style={styles.vipPill}>
                    <Text style={styles.vipText}>{activeStory.vipTier}</Text>
                  </View>
                )}
                {activeStory.isLive && (
                  <View style={styles.livePill}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>LIVE</Text>
                  </View>
                )}
              </View>
              <Text style={styles.timeText}>
                {activeStory.authorHandle} · {activeStory.timeAgo}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Tap Zones (Prev / Next) */}
        <View style={styles.tapZones}>
          <TouchableOpacity style={styles.tapHalf} activeOpacity={1} onPress={goToPrev} />
          <TouchableOpacity style={styles.tapHalf} activeOpacity={1} onPress={goToNext} />
        </View>

        {/* Multi-Particle Ghibli Reaction Shower */}
        <GhibliReactionShower burst={burstEvent} bottomOffset={150} />

        {/* Bottom Caption + Quick Reactions + Room CTA */}
        <View style={styles.bottomArea}>
          <View style={styles.moodBadge}>
            <Text style={styles.moodText}>{activeStory.mood}</Text>
          </View>

          <Text style={styles.captionText}>{activeStory.caption}</Text>

          <View style={styles.actionRow}>
            <View style={styles.reactStrip}>
              {QUICK_REACTIONS.map(r => (
                <TouchableOpacity
                  key={r.emoji}
                  style={styles.reactBtn}
                  onPress={() => triggerBurst(r.emoji, r.accent)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.reactEmoji}>{r.emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {activeStory.roomId && activeStory.roomName && (
              <TouchableOpacity
                style={styles.joinRoomBtn}
                onPress={() => {
                  onClose();
                  onJoinRoom(activeStory.roomId!, activeStory.roomName!);
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.joinRoomText}>
                  ENTER {activeStory.roomName.toUpperCase()} ✧
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050508' },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 180,
    backgroundColor: 'rgba(5, 5, 8, 0.58)',
  },
  bottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 260,
    backgroundColor: 'rgba(5, 5, 8, 0.78)',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 48,
    paddingHorizontal: 14,
  },
  progressTrack: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#dfba73',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  authorLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.8,
    backgroundColor: 'rgba(10, 10, 16, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 18 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorName: { color: '#fff', fontSize: 14, fontWeight: '800' },
  vipPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: 'rgba(223, 186, 115, 0.2)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  vipText: { color: '#dfba73', fontSize: 8, fontWeight: '900' },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: 'rgba(0, 229, 255, 0.2)',
    borderWidth: 1,
    borderColor: '#00e5ff',
  },
  liveDot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#00ffaa' },
  liveText: { color: '#00e5ff', fontSize: 8, fontWeight: '900' },
  timeText: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 1 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  tapZones: {
    flex: 1,
    flexDirection: 'row',
  },
  tapHalf: { flex: 1 },
  bottomArea: {
    paddingHorizontal: 18,
    paddingBottom: 38,
  },
  moodBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    marginBottom: 8,
  },
  moodText: { color: '#dfba73', fontSize: 11, fontWeight: '800' },
  captionText: {
    color: '#ffffff',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reactStrip: { flexDirection: 'row', gap: 9 },
  reactBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reactEmoji: { fontSize: 21 },
  joinRoomBtn: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  joinRoomText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
