/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Ghibli Reaction Dock & Particle Shower
 * ══════════════════════════════════════════════════
 * Signature labeled reaction dock (long-press ♡)
 * and 60fps multi-particle Ghibli shower animation.
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { GHIBLI_REACTIONS, GhibliReactionMeta, ReactionKey } from '../types/feed';

export interface ReactionBurstEvent {
  id: number;
  emoji: string;
  accent?: string;
}

interface GhibliReactionShowerProps {
  burst: ReactionBurstEvent | null;
  bottomOffset?: number;
}

const PARTICLE_VECTORS = [
  { x: -66, y: -92, rot: '-18deg', peakScale: 1.2, isSpark: false },
  { x: -34, y: -135, rot: '12deg', peakScale: 1.05, isSpark: true },
  { x: -10, y: -112, rot: '-8deg', peakScale: 1.55, isSpark: false },
  { x: 18, y: -146, rot: '16deg', peakScale: 1.35, isSpark: false },
  { x: 46, y: -105, rot: '-14deg', peakScale: 1.0, isSpark: true },
  { x: 68, y: -128, rot: '20deg', peakScale: 1.2, isSpark: false },
];

/**
 * Multi-particle upward Ghibli shower overlay driven by a single native-driver
 * Animated.Value so bursts run smoothly with zero timer churn.
 */
export function GhibliReactionShower({
  burst,
  bottomOffset = 88,
}: GhibliReactionShowerProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!burst) return;
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 820,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [burst, progress]);

  if (!burst) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.showerContainer, { bottom: bottomOffset }]}
    >
      {PARTICLE_VECTORS.map((p, idx) => {
        const startRatio = idx * 0.04;
        const midRatio = Math.min(0.45, startRatio + 0.25);

        return (
          <Animated.Text
            key={`${burst.id}_${idx}`}
            style={[
              styles.showerParticle,
              p.isSpark && { color: burst.accent || '#dfba73', fontSize: 18 },
              {
                opacity: progress.interpolate({
                  inputRange: [0, startRatio, midRatio, 1],
                  outputRange: [0, 0, 1, 0],
                }),
                transform: [
                  {
                    translateX: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [p.x * 0.2, p.x],
                    }),
                  },
                  {
                    translateY: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, p.y],
                    }),
                  },
                  {
                    scale: progress.interpolate({
                      inputRange: [0, midRatio, 1],
                      outputRange: [0.4, p.peakScale, 0.85],
                    }),
                  },
                  { rotate: p.rot },
                ],
              },
            ]}
          >
            {p.isSpark ? '✦' : burst.emoji}
          </Animated.Text>
        );
      })}
    </View>
  );
}

interface GhibliReactionDockProps {
  visible: boolean;
  activeReaction?: ReactionKey | null;
  onSelect: (meta: GhibliReactionMeta) => void;
}

/**
 * Floating obsidian & gold Ghibli Reaction Dock showing glowing mood orbs
 * and crisp labels (Sakura, Tomato, Savage, Haha, Royal).
 */
export function GhibliReactionDock({
  visible,
  activeReaction,
  onSelect,
}: GhibliReactionDockProps) {
  const dockAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      dockAnim.setValue(0);
      Animated.spring(dockAnim, {
        toValue: 1,
        friction: 7,
        tension: 95,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, dockAnim]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.dockWrap,
        {
          opacity: dockAnim,
          transform: [
            {
              translateY: dockAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
            {
              scale: dockAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.92, 1],
              }),
            },
          ],
        },
      ]}
    >
      {GHIBLI_REACTIONS.map(item => {
        const isActive = activeReaction === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.dockItem}
            activeOpacity={0.75}
            onPress={() => onSelect(item)}
          >
            <View
              style={[
                styles.dockOrb,
                { borderColor: isActive ? item.accent : 'rgba(255,255,255,0.14)' },
                isActive && styles.dockOrbActive,
              ]}
            >
              <Text
                style={[
                  styles.dockEmoji,
                  item.key === 'tomato' && styles.dockEmojiLarge,
                ]}
              >
                {item.emoji}
              </Text>
            </View>
            <Text
              style={[
                styles.dockLabel,
                isActive && { color: item.accent, fontWeight: '900' },
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  showerContainer: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 60,
  },
  showerParticle: {
    position: 'absolute',
    fontSize: 30,
  },
  dockWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#12121e',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.42)',
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  dockItem: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  dockOrb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockOrbActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    transform: [{ scale: 1.08 }],
  },
  dockEmoji: {
    fontSize: 22,
  },
  dockEmojiLarge: {
    fontSize: 24,
  },
  dockLabel: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
