/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Twilight Anime Login Screen (Option 3)
 * ══════════════════════════════════════════════════
 * Full-bleed twilight anime welcome hosts seamlessly blended into
 * deep obsidian velvet (#07070a) above a frosted dark-gold auth deck.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
  Alert,
  StatusBar,
  Platform,
} from 'react-native';
import {
  signInWithGoogle,
  signInAsGuest,
  configureGoogleSignIn,
} from '../services/authService';
import type { GhibliUser } from '../services/authService';

const { width, height } = Dimensions.get('window');
const HERO_HEIGHT = Math.round(height * 0.67);
const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) + 12 : 52;
const COMPACT_HEIGHT = height < 740;

const FADE_LAYERS = [
  { height: Math.round(HERO_HEIGHT * 0.44), opacity: 0.14 },
  { height: Math.round(HERO_HEIGHT * 0.37), opacity: 0.18 },
  { height: Math.round(HERO_HEIGHT * 0.31), opacity: 0.22 },
  { height: Math.round(HERO_HEIGHT * 0.25), opacity: 0.28 },
  { height: Math.round(HERO_HEIGHT * 0.19), opacity: 0.36 },
  { height: Math.round(HERO_HEIGHT * 0.13), opacity: 0.48 },
  { height: Math.round(HERO_HEIGHT * 0.08), opacity: 0.72 },
  { height: 18, opacity: 1 },
];

const FIREFLIES = [
  { id: 'f1', leftPct: 0.12, topPct: 0.22, size: 3.5, delay: 0, drift: -26 },
  { id: 'f2', leftPct: 0.86, topPct: 0.19, size: 4, delay: 700, drift: -30 },
  { id: 'f3', leftPct: 0.21, topPct: 0.41, size: 3, delay: 1400, drift: -22 },
  { id: 'f4', leftPct: 0.78, topPct: 0.38, size: 4.5, delay: 400, drift: -28 },
  { id: 'f5', leftPct: 0.08, topPct: 0.52, size: 3, delay: 1100, drift: -20 },
  { id: 'f6', leftPct: 0.9, topPct: 0.49, size: 3.5, delay: 1800, drift: -24 },
];

interface LoginScreenProps {
  onLoginSuccess: (user: GhibliUser, isNewUser: boolean) => void;
}

const TwilightFirefly = ({
  leftPct,
  topPct,
  size,
  delay,
  drift,
}: (typeof FIREFLIES)[number]) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 3200,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 3200,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  const opacity = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.14, 0.72, 0.14],
  });
  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, drift],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.firefly,
        {
          left: Math.round(width * leftPct),
          top: Math.round(height * topPct),
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    />
  );
};

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [statusText, setStatusText] = useState('');

  const heroBreath = useRef(new Animated.Value(1)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const contentSlide = useRef(new Animated.Value(22)).current;
  const pulseDot = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    configureGoogleSignIn();

    Animated.parallel([
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.spring(contentSlide, {
        toValue: 0,
        friction: 8,
        tension: 44,
        useNativeDriver: true,
      }),
    ]).start();

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heroBreath, {
          toValue: 1.035,
          duration: 7500,
          useNativeDriver: true,
        }),
        Animated.timing(heroBreath, {
          toValue: 1,
          duration: 7500,
          useNativeDriver: true,
        }),
      ]),
    );
    breathLoop.start();

    const dotLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseDot, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseDot, {
          toValue: 0.45,
          duration: 1400,
          useNativeDriver: true,
        }),
      ]),
    );
    dotLoop.start();

    return () => {
      breathLoop.stop();
      dotLoop.stop();
    };
  }, [contentFade, contentSlide, heroBreath, pulseDot]);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setStatusText('Connecting Google account...');

    try {
      const result = await signInWithGoogle();
      setStatusText(
        result.isNewUser
          ? 'Welcome to GhibliGossip'
          : `Welcome back, ${result.user.name}`,
      );

      setTimeout(() => {
        onLoginSuccess(result.user, result.isNewUser);
      }, 650);
    } catch (error: any) {
      setIsLoading(false);
      setStatusText('');
      if (error.message !== 'Sign-in cancelled') {
        Alert.alert(
          'Sign-In Failed',
          error.message || 'Something went wrong. Please try again.',
          [{ text: 'OK' }],
        );
      }
    }
  };

  const handleGuestSignIn = async () => {
    setIsLoading(true);
    setStatusText('Entering Sanctuary as Guest...');
    try {
      const res = await signInAsGuest();
      setTimeout(() => {
        onLoginSuccess(res.user, false);
      }, 500);
    } catch {
      setIsLoading(false);
      setStatusText('');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ═══ FULL-BLEED TWILIGHT ANIME HERO ARTWORK ═══ */}
      <View style={styles.heroWrap} pointerEvents="none">
        <Animated.Image
          source={require('../metaverse/anime_image/login_twilight_heroes.jpg')}
          style={[styles.heroImage, { transform: [{ scale: heroBreath }] }]}
        />

        {/* Subtle Top Scrim for Status Bar Legibility */}
        <View style={styles.topScrim} />
        <View style={styles.topScrimFeather} />

        {/* Overlapping Feather Fade into Deep Obsidian (#07070a) */}
        {FADE_LAYERS.map((layer, index) => (
          <View
            key={index}
            style={[
              styles.fadeLayer,
              {
                height: layer.height,
                backgroundColor: `rgba(7, 7, 10, ${layer.opacity})`,
              },
            ]}
          />
        ))}
      </View>

      {/* Subtle Warm Twilight Fireflies */}
      {FIREFLIES.map(fly => (
        <TwilightFirefly key={fly.id} {...fly} />
      ))}

      {/* ═══ TOP SUBTLE LOUNGE BADGE ═══ */}
      <View style={styles.topHeaderRow}>
        <View style={styles.loungeStatusPill}>
          <Animated.View style={[styles.emeraldDot, { opacity: pulseDot }]} />
          <Text style={styles.loungeStatusText}>Twilight Lounge Open</Text>
        </View>
      </View>

      {/* ═══ LOWER EDITORIAL BRAND + FROSTED AUTH DECK ═══ */}
      <Animated.View
        style={[
          styles.bottomContainer,
          {
            opacity: contentFade,
            transform: [{ translateY: contentSlide }],
          },
        ]}
      >
        <View style={styles.editorialHeader}>
          <Text style={styles.welcomeEyebrow}>WELCOME INSIDE</Text>
          <Text style={styles.brandTitle}>GHIBLI GOSSIP</Text>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerStar}>✧</Text>
            <View style={styles.dividerLine} />
          </View>

          <Text style={styles.tagline}>
            Cozy anime 3D rooms, live voice stages &amp; midnight secrets with friends.
          </Text>
        </View>

        {/* Frosted Obsidian & Gold Auth Deck */}
        <View style={styles.authDeck}>
          <View style={styles.deckTopGlint} pointerEvents="none" />

          <TouchableOpacity
            style={[styles.googleBtn, isLoading && styles.btnDisabled]}
            onPress={handleGoogleSignIn}
            disabled={isLoading}
            activeOpacity={0.86}
          >
            <View style={styles.googleSheen} pointerEvents="none" />
            {isLoading ? (
              <ActivityIndicator color="#07070a" size="small" />
            ) : (
              <View style={styles.googleInnerRow}>
                <View style={styles.googleBadge}>
                  <Text style={styles.googleG}>G</Text>
                </View>
                <Text style={styles.googleBtnText}>Continue with Google</Text>
                <View style={styles.bonusPill}>
                  <Text style={styles.bonusText}>+100</Text>
                </View>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.guestBtn, isLoading && styles.btnDisabled]}
            onPress={handleGuestSignIn}
            disabled={isLoading}
            activeOpacity={0.82}
          >
            <Text style={styles.guestBtnText}>Explore as Guest</Text>
          </TouchableOpacity>
        </View>

        {statusText !== '' ? (
          <Text style={styles.statusText}>{statusText}</Text>
        ) : (
          <Text style={styles.footerText}>
            Voice Stages  ·  3D Worlds  ·  Gossip Feed
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07070a',
    justifyContent: 'space-between',
  },

  // Hero Backdrop
  heroWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HERO_HEIGHT,
    overflow: 'hidden',
    backgroundColor: '#07070a',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: TOP_INSET + 32,
    backgroundColor: 'rgba(7, 7, 10, 0.38)',
  },
  topScrimFeather: {
    position: 'absolute',
    top: TOP_INSET + 32,
    left: 0,
    right: 0,
    height: 44,
    backgroundColor: 'rgba(7, 7, 10, 0.16)',
  },
  fadeLayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },

  // Firefly Motes
  firefly: {
    position: 'absolute',
    backgroundColor: '#f4d58d',
    shadowColor: '#dfba73',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },

  // Top Header
  topHeaderRow: {
    paddingTop: TOP_INSET,
    alignItems: 'center',
    zIndex: 5,
  },
  loungeStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(7, 7, 10, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.34)',
  },
  emeraldDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#34d399',
  },
  loungeStatusText: {
    color: '#f4dfb1',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Bottom Deck
  bottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: COMPACT_HEIGHT ? 22 : 34,
    zIndex: 6,
  },
  editorialHeader: {
    alignItems: 'center',
    marginBottom: COMPACT_HEIGHT ? 14 : 18,
  },
  welcomeEyebrow: {
    color: 'rgba(223, 186, 115, 0.88)',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 3.2,
    marginBottom: 4,
  },
  brandTitle: {
    color: '#dfba73',
    fontSize: COMPACT_HEIGHT ? 25 : 28,
    fontWeight: '900',
    letterSpacing: 4.5,
    textAlign: 'center',
    textShadowColor: 'rgba(223, 186, 115, 0.28)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 14,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 8,
  },
  dividerLine: {
    width: 34,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.42)',
  },
  dividerStar: {
    color: '#dfba73',
    fontSize: 11,
  },
  tagline: {
    color: 'rgba(255, 255, 255, 0.74)',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: 14,
  },

  // Frosted Auth Card
  authDeck: {
    backgroundColor: 'rgba(20, 19, 28, 0.92)',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.26)',
    padding: 14,
    gap: 10,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 12,
  },
  deckTopGlint: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  googleBtn: {
    width: '100%',
    minHeight: 50,
    backgroundColor: '#dfba73',
    borderRadius: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f5d996',
    shadowColor: '#dfba73',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.26,
    shadowRadius: 14,
    elevation: 6,
  },
  googleSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
    backgroundColor: 'rgba(248, 224, 166, 0.45)',
  },
  btnDisabled: {
    opacity: 0.65,
  },
  googleInnerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  googleBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontSize: 14,
    fontWeight: '900',
    color: '#4285F4',
  },
  googleBtnText: {
    color: '#07070a',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  bonusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(7, 7, 10, 0.14)',
  },
  bonusText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '800',
  },
  guestBtn: {
    width: '100%',
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestBtnText: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  statusText: {
    color: '#dfba73',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.42)',
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.4,
    textAlign: 'center',
    marginTop: 12,
  },
});
