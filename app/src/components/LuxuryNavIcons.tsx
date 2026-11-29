/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Luxury Navigation Icons
 * ══════════════════════════════════════════════════
 * Bespoke, minimalist geometric icons crafted with
 * high-fashion aesthetics (Gold, Obsidian, Hairline Strokes).
 * No cartoon emojis. Pure luxury design.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';

interface IconProps {
  active: boolean;
  color?: string;
  size?: number;
}

const GOLD = '#dfba73';
const GOLD_MUTED = '#a38446';
const INACTIVE = 'rgba(255, 255, 255, 0.35)';

/**
 * 1. HOME — Architectural Sanctuary Icon
 * Clean minimalist apex with a central illuminated pillar.
 */
export const LuxuryHomeIcon: React.FC<IconProps> = ({ active, color }) => {
  const tint = color || (active ? GOLD : INACTIVE);

  return (
    <View style={styles.iconBox}>
      {/* Roof Apex */}
      <View
        style={[
          styles.homeRoof,
          {
            borderColor: tint,
            borderTopWidth: 2,
            borderLeftWidth: 2,
          },
        ]}
      />
      {/* Sanctuary Base & Pillar */}
      <View style={[styles.homeBase, { borderColor: tint }]}>
        <View style={[styles.homeCore, { backgroundColor: active ? GOLD : 'transparent' }]} />
      </View>
    </View>
  );
};

/**
 * 2. SOCIAL FEED — Editorial Dual-Card Prism Icon
 * Minimalist cascading cards resembling haute-couture lookbooks.
 */
export const LuxuryFeedIcon: React.FC<IconProps> = ({ active, color }) => {
  const tint = color || (active ? GOLD : INACTIVE);

  return (
    <View style={styles.iconBox}>
      {/* Background card */}
      <View
        style={[
          styles.feedCardBack,
          {
            borderColor: active ? GOLD_MUTED : 'rgba(255, 255, 255, 0.18)',
          },
        ]}
      />
      {/* Foreground card */}
      <View
        style={[
          styles.feedCardFront,
          {
            borderColor: tint,
            backgroundColor: active ? 'rgba(223, 186, 115, 0.12)' : 'rgba(10, 10, 15, 0.9)',
          },
        ]}
      >
        <View style={[styles.feedCardLine, { backgroundColor: tint, width: 9 }]} />
        <View style={[styles.feedCardLine, { backgroundColor: tint, width: 6, opacity: 0.6 }]} />
      </View>
    </View>
  );
};

/**
 * 3. DISCOVER — Luxury Jeweler's Lens / Prism
 * Ultra-sleek hairline circular loupe with a 45° angled stem
 * and an illuminated floating diamond core.
 */
export const LuxuryDiscoverIcon: React.FC<IconProps> = ({ active, color }) => {
  const tint = color || (active ? GOLD : INACTIVE);

  return (
    <View style={styles.iconBox}>
      <View style={styles.lensContainer}>
        {/* Sleek Circular Loupe */}
        <View
          style={[
            styles.lensCircle,
            {
              borderColor: tint,
              backgroundColor: active ? 'rgba(223, 186, 115, 0.08)' : 'transparent',
            },
          ]}
        >
          {/* Centered micro diamond facet */}
          <View
            style={[
              styles.lensDiamondCore,
              {
                borderColor: tint,
                backgroundColor: active ? GOLD : 'transparent',
              },
            ]}
          />
        </View>

        {/* 45-degree Angled Slender Stem */}
        <View style={[styles.lensStem, { backgroundColor: tint }]} />
      </View>
    </View>
  );
};

/**
 * 4. CREATE — 24k Gold Sovereign Medallion
 * Elevated obsidian core with double gold beveled borders.
 */
export const LuxuryCreateIcon: React.FC = () => {
  return (
    <View style={styles.createMedallion}>
      {/* Inner Gold Bezel */}
      <View style={styles.createBezel}>
        {/* Slender Cross */}
        <View style={styles.crossV} />
        <View style={styles.crossH} />
      </View>
    </View>
  );
};

/**
 * 5. MENU — Haute-Couture Asymmetric Staggered Bars
 * Iconic luxury lifestyle drawer icon (19px, 11px, 16px lines).
 */
export const LuxuryMenuIcon: React.FC<IconProps> = ({ active, color }) => {
  const tint = color || (active ? GOLD : INACTIVE);

  return (
    <View style={[styles.iconBox, { justifyContent: 'center', alignItems: 'flex-start', paddingLeft: 4 }]}>
      <View style={[styles.menuLine, { width: 19, backgroundColor: tint }]} />
      <View style={[styles.menuLine, { width: 11, backgroundColor: tint, marginVertical: 3.5 }]} />
      <View style={[styles.menuLine, { width: 16, backgroundColor: tint }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  iconBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  // Home styles
  homeRoof: {
    width: 14,
    height: 14,
    transform: [{ rotate: '45deg' }],
    position: 'absolute',
    top: 3,
    borderTopLeftRadius: 2,
  },
  homeBase: {
    width: 15,
    height: 10,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    position: 'absolute',
    bottom: 4,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  homeCore: {
    width: 3.5,
    height: 5,
    borderTopLeftRadius: 1.5,
    borderTopRightRadius: 1.5,
  },

  // Feed styles
  feedCardBack: {
    width: 14,
    height: 17,
    borderWidth: 1.2,
    borderRadius: 3,
    position: 'absolute',
    top: 3,
    right: 4,
    transform: [{ rotate: '9deg' }],
  },
  feedCardFront: {
    width: 14,
    height: 17,
    borderWidth: 1.4,
    borderRadius: 3,
    position: 'absolute',
    bottom: 3,
    left: 4,
    padding: 2.5,
    justifyContent: 'center',
    gap: 2,
  },
  feedCardLine: {
    height: 1.5,
    borderRadius: 1,
  },

  // Discover styles (Jeweler's Prism / Luxury Loupe)
  lensContainer: {
    width: 24,
    height: 24,
    position: 'relative',
  },
  lensCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: 1,
    left: 1,
  },
  lensDiamondCore: {
    width: 4.5,
    height: 4.5,
    transform: [{ rotate: '45deg' }],
    borderWidth: 1,
  },
  lensStem: {
    position: 'absolute',
    bottom: 1.5,
    right: 1.5,
    width: 2,
    height: 7,
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }],
  },

  // Create Medallion styles
  createMedallion: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0c0c14',
    borderWidth: 1.5,
    borderColor: '#dfba73',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#dfba73',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 12,
  },
  createBezel: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#161522',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossV: {
    position: 'absolute',
    width: 2.2,
    height: 18,
    borderRadius: 1.5,
    backgroundColor: '#dfba73',
  },
  crossH: {
    position: 'absolute',
    width: 18,
    height: 2.2,
    borderRadius: 1.5,
    backgroundColor: '#dfba73',
  },

  // Menu styles
  menuLine: {
    height: 1.8,
    borderRadius: 1,
  },
});
