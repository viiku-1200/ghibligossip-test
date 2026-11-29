/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Obsidian & Gold Velvet Vault Drawer
 * ══════════════════════════════════════════════════
 * Right-side concierge drawer synced with live coins,
 * active character crest, VIP tier, following count,
 * and saved bookmarks.
 */

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ScrollView,
  Image,
} from 'react-native';
import { signOut } from '../services/authService';
import { ALL_CHARACTERS } from '../services/userService';

export type VaultDestination =
  | 'Profile'
  | 'FindUsers'
  | 'Leaderboard'
  | 'Shop'
  | 'ReferEarn'
  | 'Settings';

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(width * 0.78, 320);
const GOLDEN_DOOR_ART = require('../metaverse/anime_image/golden_door.jpg');

interface MenuDrawerProps {
  visible: boolean;
  userName: string;
  userHandle: string;
  vipTier: string;
  selectedCharacterId: string;
  userCoins: number;
  followingCount: number;
  savedCount: number;
  isGuest: boolean;
  onClose: () => void;
  onNavigate: (screen: VaultDestination) => void;
  onLogout: () => void;
}

interface VaultMenuItem {
  id: string;
  label: string;
  sublabel: string;
  glyph: string;
  screen: VaultDestination;
}

const VAULT_MENU_ITEMS: VaultMenuItem[] = [
  {
    id: 'profile',
    label: 'Patron Sanctuary',
    sublabel: 'Profile, Avatar & Saved Posts',
    glyph: '🎭',
    screen: 'Profile',
  },
  {
    id: 'leaderboard',
    label: 'Twilight Leaderboards',
    sublabel: 'Top Patrons & Sanctuaries',
    glyph: '👑',
    screen: 'Leaderboard',
  },
  {
    id: 'shop',
    label: 'Atelier & Coin Vault',
    sublabel: 'Coins, VIP Tiers & Personas',
    glyph: '◈',
    screen: 'Shop',
  },
  {
    id: 'findUsers',
    label: 'Discover Patrons',
    sublabel: 'Find Spirits & Live Rooms',
    glyph: '⌕',
    screen: 'FindUsers',
  },
  {
    id: 'refer',
    label: 'Invite & Rewards',
    sublabel: 'Daily Check-In & Referral Coins',
    glyph: '✧',
    screen: 'ReferEarn',
  },
  {
    id: 'settings',
    label: 'Sanctuary Settings',
    sublabel: 'Veil, Voice & Account Status',
    glyph: '⚙',
    screen: 'Settings',
  },
];

export default function MenuDrawer({
  visible,
  userName,
  userHandle,
  vipTier,
  selectedCharacterId,
  userCoins,
  followingCount,
  savedCount,
  isGuest,
  onClose,
  onNavigate,
  onLogout,
}: MenuDrawerProps) {
  const slideAnim = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(DRAWER_WIDTH);
      backdropAnim.setValue(0);
    }
  }, [visible, slideAnim, backdropAnim]);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      // Proceed with local session reset on guest or offline logout
    }
    onClose();
    onLogout();
  };

  if (!visible) return null;

  const charMeta = ALL_CHARACTERS.find(c => c.id === selectedCharacterId);
  const displayAvatar =
    charMeta?.emoji || (userName ? userName.charAt(0).toUpperCase() : '✧');
  const cleanTier = vipTier && vipTier !== 'NONE' ? vipTier : 'PATRON';

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
        <TouchableOpacity
          style={styles.backdropTouch}
          onPress={onClose}
          activeOpacity={1}
        />
      </Animated.View>

      <Animated.View
        style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}
      >
        <ScrollView
          contentContainerStyle={styles.drawerContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Clipped Luxury Identity Card */}
          <View style={styles.identityCard}>
            <Image
              source={GOLDEN_DOOR_ART}
              style={styles.identityBgImg}
              resizeMode="cover"
            />
            <View style={styles.identityScrim} />
            <View style={styles.cardTopGlint} />

            <View style={styles.identityTopRow}>
              <Text style={styles.vaultEyebrow}>THE VELVET VAULT</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.userProfileRow}>
              <View style={styles.avatarRing}>
                <Text style={styles.avatarGlyph}>{displayAvatar}</Text>
              </View>
              <View style={styles.userCol}>
                <Text style={styles.userName} numberOfLines={1}>
                  {userName || 'Ghibli Patron'}
                </Text>
                <Text style={styles.userHandle} numberOfLines={1}>
                  {userHandle} · {isGuest ? 'Guest Pass' : 'Verified'}
                </Text>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>✦ {cleanTier}</Text>
                </View>
              </View>
            </View>

            {/* Live App Metrics */}
            <View style={styles.metricsRow}>
              <TouchableOpacity
                style={styles.metricBox}
                onPress={() => {
                  onClose();
                  onNavigate('Shop');
                }}
              >
                <Text style={styles.metricGoldValue}>◈ {userCoins}</Text>
                <Text style={styles.metricLabel}>COINS</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.metricBox}
                onPress={() => {
                  onClose();
                  onNavigate('Profile');
                }}
              >
                <Text style={styles.metricValue}>{followingCount}</Text>
                <Text style={styles.metricLabel}>FOLLOWING</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.metricBox}
                onPress={() => {
                  onClose();
                  onNavigate('Profile');
                }}
              >
                <Text style={styles.metricValue}>{savedCount}</Text>
                <Text style={styles.metricLabel}>SAVED</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionLabel}>CONCIERGE SUITE</Text>

          {/* Luxury Menu Navigation Rows */}
          <View style={styles.menuList}>
            {VAULT_MENU_ITEMS.map(item => {
              const badgeCount =
                item.screen === 'Profile' && savedCount > 0
                  ? `${savedCount}`
                  : item.screen === 'Shop'
                  ? `◈ ${userCoins}`
                  : null;

              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.menuItem}
                  onPress={() => {
                    onClose();
                    onNavigate(item.screen);
                  }}
                  activeOpacity={0.72}
                >
                  <View style={styles.menuGlyphBox}>
                    <Text style={styles.menuGlyph}>{item.glyph}</Text>
                  </View>

                  <View style={styles.menuTextCol}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    <Text style={styles.menuSub} numberOfLines={1}>
                      {item.sublabel}
                    </Text>
                  </View>

                  {badgeCount && (
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{badgeCount}</Text>
                    </View>
                  )}

                  <Text style={styles.menuArrow}>›</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.75}
          >
            <Text style={styles.logoutText}>
              {isGuest ? 'Switch to Google / Sign Out' : 'Leave Sanctuary · Sign Out'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.versionText}>GHIBLI GOSSIP · OBSIDIAN EDITION</Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  backdropTouch: { flex: 1 },
  drawer: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#07070c',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(223, 186, 115, 0.28)',
    shadowColor: '#000',
    shadowOffset: { width: -8, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 22,
    elevation: 22,
  },
  drawerContent: {
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 34,
  },

  // Clipped Luxury Identity Banner
  identityCard: {
    backgroundColor: '#0d0d16',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.34)',
    padding: 14,
    marginBottom: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  identityBgImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 195,
    opacity: 0.22,
  },
  identityScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 8, 14, 0.82)',
  },
  cardTopGlint: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.5,
    backgroundColor: 'rgba(255, 232, 180, 0.5)',
  },
  identityTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    zIndex: 2,
  },
  vaultEyebrow: {
    color: 'rgba(223, 186, 115, 0.82)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: { color: '#dfba73', fontSize: 12, fontWeight: '900' },

  userProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 13,
    zIndex: 2,
  },
  avatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.8,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGlyph: { color: '#f3d99f', fontSize: 24, fontWeight: '900' },
  userCol: { flex: 1 },
  userName: { color: '#fffbf2', fontSize: 16, fontWeight: '900' },
  userHandle: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 10.5,
    marginTop: 1,
    marginBottom: 5,
  },
  tierBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 7,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.5)',
  },
  tierBadgeText: {
    color: '#dfba73',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 1,
  },

  metricsRow: {
    flexDirection: 'row',
    gap: 6,
    zIndex: 2,
  },
  metricBox: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 11,
    backgroundColor: 'rgba(7, 7, 12, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
  },
  metricGoldValue: { color: '#dfba73', fontSize: 12, fontWeight: '900' },
  metricValue: { color: '#fffbf2', fontSize: 12, fontWeight: '900' },
  metricLabel: {
    color: 'rgba(255,255,255,0.44)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
  },

  sectionLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 9,
    marginLeft: 2,
  },
  menuList: { gap: 7 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0d0d16',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 11,
    paddingVertical: 11,
  },
  menuGlyphBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuGlyph: { color: '#dfba73', fontSize: 15, fontWeight: '800' },
  menuTextCol: { flex: 1 },
  menuLabel: { color: '#f8f2e4', fontSize: 13.5, fontWeight: '800' },
  menuSub: { color: 'rgba(255,255,255,0.48)', fontSize: 10, marginTop: 1 },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  countBadgeText: { color: '#dfba73', fontSize: 9.5, fontWeight: '900' },
  menuArrow: { color: 'rgba(223, 186, 115, 0.5)', fontSize: 19, fontWeight: '300' },

  divider: {
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    marginVertical: 16,
  },
  logoutBtn: {
    paddingVertical: 12,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 80, 80, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 80, 80, 0.25)',
    alignItems: 'center',
  },
  logoutText: { color: '#ff7a7a', fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  versionText: {
    color: 'rgba(223, 186, 115, 0.35)',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 18,
  },
});
