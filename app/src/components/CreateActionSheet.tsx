/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Backstage Studio Create Sheet
 * ══════════════════════════════════════════════════
 * Hero Live Stage banner with atmospheric Sanctuary artwork,
 * 3-column Quick Studio bento tiles (Story · Post · Poll),
 * and an Anonymous Gossip Vault strip.
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Animated,
  Image,
} from 'react-native';

interface CreateActionSheetProps {
  visible: boolean;
  isGuest: boolean;
  onClose: () => void;
  onCreateRoom: () => void;
  onCreatePost: () => void;
  onCreateStory: () => void;
  onCreatePoll: () => void;
  onCreateAnonymous: () => void;
  onRequestGoogleSignIn: () => void;
}

const HERO_BACKDROP = require('../metaverse/anime_image/golden_door.jpg');

/** Crisp studio microphone emblem for Launch Live Stage */
function LuxuryMicIcon() {
  return (
    <View style={iconStyles.box}>
      <View style={iconStyles.micCapsule} />
      <View style={iconStyles.micCradle} />
      <View style={iconStyles.micStem} />
      <View style={iconStyles.micBase} />
    </View>
  );
}

/** Concentric Story lens emblem for Add 24h Story */
function LuxuryStoryLensIcon() {
  return (
    <View style={iconStyles.box}>
      <View style={iconStyles.storyOuter}>
        <View style={iconStyles.storyInner} />
      </View>
      <View style={iconStyles.storySpark} />
    </View>
  );
}

/** Hairline horizontal bar-chart icon for Live Poll */
function LuxuryPollIcon() {
  return (
    <View style={iconStyles.pollBox}>
      <View style={iconStyles.pollBarLong} />
      <View style={iconStyles.pollBarShort} />
      <View style={iconStyles.pollBarMid} />
    </View>
  );
}

/** Masquerade mask crest for Anonymous Gossip */
function LuxuryMaskIcon() {
  return (
    <View style={iconStyles.box}>
      <View style={iconStyles.maskBody}>
        <View style={iconStyles.maskEyeLeft} />
        <View style={iconStyles.maskEyeRight} />
      </View>
    </View>
  );
}

export default function CreateActionSheet({
  visible,
  isGuest,
  onClose,
  onCreateRoom,
  onCreatePost,
  onCreateStory,
  onCreatePoll,
  onCreateAnonymous,
  onRequestGoogleSignIn,
}: CreateActionSheetProps) {
  const slideAnim = useRef(new Animated.Value(380)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      slideAnim.setValue(380);
      pulseAnim.setValue(0);
      return;
    }

    Animated.spring(slideAnim, {
      toValue: 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();

    return () => pulseLoop.stop();
  }, [visible, slideAnim, pulseAnim]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}
        >
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.titleRow}>
            <View style={styles.titleDecoRow}>
              <View style={styles.titleLine} />
              <Text style={styles.title}>BACKSTAGE STUDIO</Text>
              <View style={styles.titleLine} />
            </View>
            <Text style={styles.subtitle}>Step onto the stage or drop into the feed</Text>
          </View>

          {/* ═══ 1. HERO BANNER: LAUNCH LIVE STAGE ═══ */}
          <TouchableOpacity
            style={styles.heroCard}
            activeOpacity={0.85}
            onPress={() => {
              onClose();
              if (isGuest) {
                onRequestGoogleSignIn();
              } else {
                onCreateRoom();
              }
            }}
          >
            <Image source={HERO_BACKDROP} style={styles.heroBgImage} />
            <View style={styles.heroScrim} />

            <View style={styles.heroInner}>
              <View style={styles.heroMicWrap}>
                <Animated.View
                  style={[
                    styles.heroPulseRing,
                    {
                      opacity: pulseAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.65, 0],
                      }),
                      transform: [
                        {
                          scale: pulseAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.38],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <View style={styles.heroMicOrb}>
                  <LuxuryMicIcon />
                </View>
              </View>

              <View style={styles.heroTextCol}>
                <View style={styles.heroBadgeRow}>
                  <Text style={styles.heroEyebrow}>REAL-TIME AUDIO STAGE</Text>
                  {isGuest ? (
                    <View style={styles.lockPill}>
                      <Text style={styles.lockPillText}>MEMBERS ONLY</Text>
                    </View>
                  ) : (
                    <View style={styles.livePill}>
                      <View style={styles.liveDot} />
                      <Text style={styles.livePillText}>GO LIVE</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.heroTitle}>Launch Live Stage</Text>
                <Text style={styles.heroDesc}>
                  Host voice lounges, comedy roasts, music decks & private rooms
                </Text>
              </View>

              <View style={styles.heroArrowCircle}>
                <Text style={styles.heroArrowText}>›</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* ═══ 2. BENTO 3-TILE QUICK STUDIO ═══ */}
          <View style={styles.bentoRow}>
            {/* Tile 1: 24h Story */}
            <TouchableOpacity
              style={[styles.bentoTile, styles.bentoCyan]}
              activeOpacity={0.8}
              onPress={() => {
                onClose();
                onCreateStory();
              }}
            >
              <View style={styles.bentoAccentCyan} />
              <View style={[styles.bentoIconOrb, styles.bentoOrbCyan]}>
                <LuxuryStoryLensIcon />
              </View>
              <Text style={styles.bentoTitle}>24h Story</Text>
              <Text style={styles.bentoSub}>Top highlight</Text>
            </TouchableOpacity>

            {/* Tile 2: Share Post / Photo */}
            <TouchableOpacity
              style={[styles.bentoTile, styles.bentoGold]}
              activeOpacity={0.8}
              onPress={() => {
                onClose();
                onCreatePost();
              }}
            >
              <View style={styles.bentoAccentGold} />
              <View style={[styles.bentoIconOrb, styles.bentoOrbGold]}>
                <Text style={styles.bentoStarGlyph}>✦</Text>
              </View>
              <Text style={styles.bentoTitle}>Post</Text>
              <Text style={styles.bentoSub}>Note or photo</Text>
            </TouchableOpacity>

            {/* Tile 3: Direct Live Poll */}
            <TouchableOpacity
              style={[styles.bentoTile, styles.bentoCoral]}
              activeOpacity={0.8}
              onPress={() => {
                onClose();
                onCreatePoll();
              }}
            >
              <View style={styles.bentoAccentCoral} />
              <View style={[styles.bentoIconOrb, styles.bentoOrbCoral]}>
                <LuxuryPollIcon />
              </View>
              <Text style={styles.bentoTitle}>Live Poll</Text>
              <Text style={styles.bentoSub}>Crowd vote</Text>
            </TouchableOpacity>
          </View>

          {/* ═══ 3. ANONYMOUS GOSSIP VAULT STRIP ═══ */}
          <TouchableOpacity
            style={styles.anonCard}
            activeOpacity={0.82}
            onPress={() => {
              onClose();
              onCreateAnonymous();
            }}
          >
            <View style={styles.anonOrb}>
              <LuxuryMaskIcon />
            </View>
            <View style={styles.anonTextCol}>
              <Text style={styles.anonTitle}>Anonymous Gossip Vault</Text>
              <Text style={styles.anonDesc}>
                Spill secrets behind a Masked Spirit identity
              </Text>
            </View>
            <View style={styles.anonPill}>
              <Text style={styles.anonPillText}>CONFESS ✧</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.cancelText}>CLOSE</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const iconStyles = StyleSheet.create({
  box: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  micCapsule: {
    width: 8,
    height: 11,
    borderRadius: 4,
    borderWidth: 1.6,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.25)',
    marginBottom: -4,
  },
  micCradle: {
    width: 14,
    height: 7,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: '#dfba73',
  },
  micStem: {
    width: 1.6,
    height: 3,
    backgroundColor: '#dfba73',
  },
  micBase: {
    width: 8,
    height: 1.6,
    borderRadius: 1,
    backgroundColor: '#dfba73',
  },
  storyOuter: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    borderWidth: 1.7,
    borderColor: '#00e5ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#00e5ff',
    backgroundColor: 'rgba(0, 229, 255, 0.25)',
  },
  storySpark: {
    position: 'absolute',
    top: 1.5,
    right: 1.5,
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#00e5ff',
  },
  pollBox: {
    width: 19,
    height: 18,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  pollBarLong: {
    width: 18,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#ff8a65',
  },
  pollBarShort: {
    width: 10,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255, 138, 101, 0.65)',
  },
  pollBarMid: {
    width: 14,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#ff8a65',
  },
  maskBody: {
    width: 22,
    height: 12,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    borderWidth: 1.6,
    borderColor: '#cfa0eb',
    backgroundColor: 'rgba(179, 114, 207, 0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 2,
  },
  maskEyeLeft: {
    width: 4.5,
    height: 2.2,
    borderRadius: 1,
    backgroundColor: '#f2e1fb',
    transform: [{ rotate: '14deg' }],
  },
  maskEyeRight: {
    width: 4.5,
    height: 2.2,
    borderRadius: 1,
    backgroundColor: '#f2e1fb',
    transform: [{ rotate: '-14deg' }],
  },
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.74)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#090910',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.38)',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 30,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  titleRow: {
    alignItems: 'center',
    marginBottom: 16,
  },
  titleDecoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  titleLine: {
    width: 20,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.35)',
  },
  title: {
    color: '#dfba73',
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 3.5,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 11.5,
    marginTop: 4,
  },

  // Hero Live Stage Banner
  heroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(223, 186, 115, 0.48)',
    marginBottom: 12,
    position: 'relative',
  },
  heroBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    opacity: 0.34,
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 10, 18, 0.68)',
  },
  heroInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 14,
  },
  heroMicWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroPulseRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#dfba73',
  },
  heroMicOrb: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1.2,
    borderColor: 'rgba(223, 186, 115, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextCol: {
    flex: 1,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 3,
  },
  heroEyebrow: {
    color: 'rgba(223, 186, 115, 0.78)',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  lockPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
  },
  lockPillText: {
    color: '#dfba73',
    fontSize: 7.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(0, 229, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.45)',
  },
  liveDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#00ffaa',
  },
  livePillText: {
    color: '#00e5ff',
    fontSize: 7.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 2,
  },
  heroDesc: {
    color: 'rgba(255, 255, 255, 0.62)',
    fontSize: 11.5,
    lineHeight: 15,
  },
  heroArrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroArrowText: {
    color: '#dfba73',
    fontSize: 18,
    fontWeight: '400',
    marginTop: -2,
  },

  // 3-Column Bento Studio Tiles
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  bentoTile: {
    flex: 1,
    backgroundColor: '#10101b',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  bentoCyan: { borderColor: 'rgba(0, 229, 255, 0.28)' },
  bentoGold: { borderColor: 'rgba(223, 186, 115, 0.32)' },
  bentoCoral: { borderColor: 'rgba(255, 138, 101, 0.3)' },
  bentoAccentCyan: {
    position: 'absolute',
    top: 0,
    left: '22%',
    right: '22%',
    height: 2,
    backgroundColor: '#00e5ff',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  bentoAccentGold: {
    position: 'absolute',
    top: 0,
    left: '22%',
    right: '22%',
    height: 2,
    backgroundColor: '#dfba73',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  bentoAccentCoral: {
    position: 'absolute',
    top: 0,
    left: '22%',
    right: '22%',
    height: 2,
    backgroundColor: '#ff8a65',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  bentoIconOrb: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  bentoOrbCyan: {
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderColor: 'rgba(0, 229, 255, 0.35)',
  },
  bentoOrbGold: {
    backgroundColor: 'rgba(223, 186, 115, 0.12)',
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  bentoOrbCoral: {
    backgroundColor: 'rgba(255, 138, 101, 0.1)',
    borderColor: 'rgba(255, 138, 101, 0.35)',
  },
  bentoStarGlyph: {
    color: '#dfba73',
    fontSize: 21,
    fontWeight: '700',
  },
  bentoTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  bentoSub: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 10.5,
  },

  // Anonymous Gossip Vault Strip
  anonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(179, 114, 207, 0.09)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(179, 114, 207, 0.36)',
    padding: 13,
    gap: 12,
    marginBottom: 8,
  },
  anonOrb: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(179, 114, 207, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(179, 114, 207, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  anonTextCol: {
    flex: 1,
  },
  anonTitle: {
    color: '#f2e1fb',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  anonDesc: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 11,
  },
  anonPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(179, 114, 207, 0.22)',
    borderWidth: 1,
    borderColor: '#b372cf',
  },
  anonPillText: {
    color: '#f2e1fb',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },

  cancelBtn: {
    marginTop: 4,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
