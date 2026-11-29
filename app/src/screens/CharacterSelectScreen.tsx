/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Character Selection Screen
 * ══════════════════════════════════════════════════
 * Full-screen anime character picker shown after first login.
 * 5 free characters + VIP locked preview.
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  ScrollView,
} from 'react-native';
import { selectCharacter, FREE_CHARACTERS, VIP_CHARACTERS, CharacterInfo } from '../services/userService';
import { getCurrentUser, setCurrentUser } from '../services/authService';

const { width, height } = Dimensions.get('window');

interface CharacterSelectScreenProps {
  onCharacterSelected: (characterId: string) => void;
  onSkip?: () => void;
}

export default function CharacterSelectScreen({ onCharacterSelected, onSkip }: CharacterSelectScreenProps) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const cardAnims = useRef(
    [...FREE_CHARACTERS, ...VIP_CHARACTERS].map(() => new Animated.Value(0))
  ).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Title entrance
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();

    // Staggered card entrance
    const allChars = [...FREE_CHARACTERS, ...VIP_CHARACTERS];
    allChars.forEach((_, i) => {
      Animated.timing(cardAnims[i], {
        toValue: 1,
        duration: 400,
        delay: 300 + i * 100,
        useNativeDriver: true,
      }).start();
    });

    // Pulse for selected card
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleConfirm = async () => {
    if (!selectedId) return;
    setIsSubmitting(true);
    try {
      await selectCharacter(selectedId);
    } catch (e) {
      // Continue even if API fails — character stored locally
    }
    const existing = getCurrentUser();
    setCurrentUser({
      ...existing,
      selectedCharacter: selectedId,
      hasSelectedCharacter: true,
    });
    setIsSubmitting(false);
    onCharacterSelected(selectedId);
  };

  const renderCharacterCard = (char: CharacterInfo, index: number) => {
    const isSelected = selectedId === char.id;
    const isLocked = char.isVip;

    return (
      <Animated.View
        key={char.id}
        style={[
          { opacity: cardAnims[index], transform: [{ scale: isSelected ? pulseAnim : 1 }] },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.characterCard,
            isSelected && styles.characterCardSelected,
            isLocked && styles.characterCardLocked,
          ]}
          onPress={() => !isLocked && setSelectedId(char.id)}
          activeOpacity={isLocked ? 1 : 0.7}
          disabled={isLocked}
        >
          {/* Selection indicator */}
          {isSelected && (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>✓</Text>
            </View>
          )}

          {/* Lock icon for VIP */}
          {isLocked && (
            <View style={styles.lockBadge}>
              <Text style={styles.lockBadgeText}>🔒</Text>
            </View>
          )}

          {/* Character emoji (large) */}
          <View style={[styles.characterEmoji, isSelected && styles.characterEmojiSelected]}>
            <Text style={styles.characterEmojiText}>{char.emoji}</Text>
          </View>

          {/* Name */}
          <Text style={[styles.characterName, isSelected && styles.characterNameSelected]}>
            {char.name}
          </Text>

          {/* Description */}
          <Text style={styles.characterDesc} numberOfLines={2}>
            {char.description}
          </Text>

          {/* VIP tier label */}
          {isLocked && char.requiredTier && (
            <View style={styles.vipRequired}>
              <Text style={styles.vipRequiredText}>
                {char.requiredTier} VIP
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background gradient effect */}
      <View style={styles.bgGlow} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.subtitle}>CHOOSE YOUR</Text>
          <Text style={styles.title}>ANIME CHARACTER</Text>
          <View style={styles.titleAccent} />
          <Text style={styles.description}>
            This character represents you in rooms, your profile, and discover cards
          </Text>
        </Animated.View>

        {/* Free Characters Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>✦ FREE CHARACTERS ✦</Text>
        </View>

        <View style={styles.characterGrid}>
          {FREE_CHARACTERS.map((char, i) => renderCharacterCard(char, i))}
        </View>

        {/* VIP Characters Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: '#d4af37' }]}>👑 VIP CHARACTERS 👑</Text>
          <Text style={styles.sectionSubtitle}>Unlock with VIP membership</Text>
        </View>

        <View style={styles.characterGrid}>
          {VIP_CHARACTERS.map((char, i) => renderCharacterCard(char, i + FREE_CHARACTERS.length))}
        </View>

        {/* Spacer */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom action bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.confirmBtn, !selectedId && styles.confirmBtnDisabled]}
          onPress={handleConfirm}
          disabled={!selectedId || isSubmitting}
          activeOpacity={0.8}
        >
          <Text style={[styles.confirmBtnText, !selectedId && styles.confirmBtnTextDisabled]}>
            {isSubmitting ? 'SETTING UP...' : selectedId ? `SELECT ${FREE_CHARACTERS.find(c => c.id === selectedId)?.name?.toUpperCase() || selectedId.toUpperCase()}` : 'CHOOSE A CHARACTER'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const CARD_WIDTH = (width - 48 - 12) / 2;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080808',
  },
  bgGlow: {
    position: 'absolute',
    top: -100,
    left: width / 2 - 200,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: 'rgba(212, 175, 55, 0.04)',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 60,
  },

  // Header
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 4,
    marginBottom: 8,
  },
  title: {
    color: '#d4af37',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: 'rgba(212, 175, 55, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  titleAccent: {
    width: 60,
    height: 2,
    backgroundColor: '#d4af37',
    marginTop: 12,
    borderRadius: 1,
    opacity: 0.6,
  },
  description: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 20,
    paddingHorizontal: 20,
  },

  // Section
  sectionHeader: {
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 3,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: 'rgba(212, 175, 55, 0.5)',
    marginTop: 4,
  },

  // Grid
  characterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    marginBottom: 24,
  },

  // Character Card
  characterCard: {
    width: CARD_WIDTH,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    position: 'relative',
  },
  characterCardSelected: {
    borderColor: '#d4af37',
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    shadowColor: '#d4af37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  characterCardLocked: {
    opacity: 0.5,
    borderColor: 'rgba(212, 175, 55, 0.2)',
  },

  // Selected badge
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#d4af37',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  selectedBadgeText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
  },

  // Lock badge
  lockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
  },
  lockBadgeText: {
    fontSize: 16,
  },

  // Emoji
  characterEmoji: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  characterEmojiSelected: {
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderColor: 'rgba(212, 175, 55, 0.4)',
  },
  characterEmojiText: {
    fontSize: 30,
  },

  // Text
  characterName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  characterNameSelected: {
    color: '#d4af37',
  },
  characterDesc: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 15,
  },

  // VIP label
  vipRequired: {
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  vipRequiredText: {
    color: '#d4af37',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(8, 8, 8, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 175, 55, 0.15)',
    padding: 20,
    paddingBottom: 36,
  },
  confirmBtn: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: '#d4af37',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#d4af37',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  confirmBtnDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    shadowOpacity: 0,
    elevation: 0,
  },
  confirmBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  },
  confirmBtnTextDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
});
