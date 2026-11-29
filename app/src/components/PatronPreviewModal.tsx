/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Patron Profile Preview Sheet
 * ══════════════════════════════════════════════════
 * Quick luxury card shown when tapping any author on the
 * Social Feed. Displays character crest, VIP tier, bio,
 * favorite rooms, Follow sync, and Join Live Room CTA.
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import { PatronProfile } from '../types/feed';

interface PatronPreviewModalProps {
  visible: boolean;
  patron: PatronProfile | null;
  isOwnProfile: boolean;
  onClose: () => void;
  onToggleFollow: (authorId: string) => void;
  onJoinRoom: (roomId: string, roomName: string) => void;
  onSendGiftPress: () => void;
  onMessagePress?: () => void;
}

export default function PatronPreviewModal({
  visible,
  patron,
  isOwnProfile,
  onClose,
  onToggleFollow,
  onJoinRoom,
  onSendGiftPress,
  onMessagePress,
}: PatronPreviewModalProps) {
  if (!patron) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          {patron.isAnonymous ? (
            <View style={styles.anonBox}>
              <View style={styles.anonCircle}>
                <Text style={styles.avatarEmoji}>🎭</Text>
              </View>
              <Text style={styles.patronName}>{patron.name}</Text>
              <Text style={styles.patronHandle}>Masked Identity · Gossip Vault</Text>
              <Text style={styles.anonNotice}>
                Real identity, followers, and anime persona remain encrypted behind an anonymous mask.
              </Text>
              <TouchableOpacity style={styles.closeFullBtn} onPress={onClose}>
                <Text style={styles.closeFullText}>CLOSE</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.topRow}>
                <View style={styles.avatarRing}>
                  <Text style={styles.avatarEmoji}>{patron.emoji}</Text>
                </View>

                <View style={styles.identityCol}>
                  <View style={styles.nameRow}>
                    <Text style={styles.patronName}>{patron.name}</Text>
                    {patron.vipTier !== 'NONE' && (
                      <View style={styles.vipPill}>
                        <Text style={styles.vipText}>{patron.vipTier}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.patronHandle}>{patron.handle}</Text>
                </View>
              </View>

              <Text style={styles.bio}>{patron.bio}</Text>

              {/* Current Mood, Looking For & Languages */}
              {(patron.currentMoodLabel || patron.lookingForLabel || (patron.languages && patron.languages.length > 0)) && (
                <View style={styles.vibeMetaRow}>
                  {patron.currentMoodLabel && (
                    <View style={styles.moodTagChip}>
                      <Text style={styles.moodTagText}>{patron.currentMoodLabel}</Text>
                    </View>
                  )}
                  {patron.lookingForLabel && (
                    <View style={styles.lookingTagChip}>
                      <Text style={styles.lookingTagText}>{patron.lookingForLabel}</Text>
                    </View>
                  )}
                  {patron.languages && patron.languages.length > 0 && (
                    <View style={styles.langTagChip}>
                      <Text style={styles.langTagText}>🌐 {patron.languages.join(' · ')}</Text>
                    </View>
                  )}
                </View>
              )}

              {/* Hobbies & Talents */}
              {patron.hobbies && patron.hobbies.length > 0 && (
                <View style={styles.hobbyRow}>
                  {patron.hobbies.map(hobby => (
                    <View key={hobby} style={styles.hobbyChip}>
                      <Text style={styles.hobbyChipText}>{hobby}</Text>
                    </View>
                  ))}
                </View>
              )}

              {patron.favoriteAnime && (
                <Text style={styles.animeFavLine}>
                  ✦ Comfort Anime: {patron.favoriteAnime}
                </Text>
              )}

              {/* Social Metrics */}
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{patron.followers}</Text>
                  <Text style={styles.statLabel}>FOLLOWERS</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{patron.following}</Text>
                  <Text style={styles.statLabel}>FOLLOWING</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statValue, styles.statValueGold]}>
                    ◈ {patron.giftsReceived}
                  </Text>
                  <Text style={styles.statLabel}>CHARM VALUE</Text>
                </View>
              </View>

              {/* Favorite Sanctuaries */}
              {patron.favRooms.length > 0 && (
                <View style={styles.favRow}>
                  {patron.favRooms.map(room => (
                    <View key={room} style={styles.favChip}>
                      <Text style={styles.favText}>✦ {room}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Action Buttons */}
              <View style={styles.ctaRow}>
                {!isOwnProfile && (
                  <TouchableOpacity
                    style={[styles.followBtn, patron.isFollowing && styles.followingBtn]}
                    onPress={() => onToggleFollow(patron.id)}
                  >
                    <Text
                      style={[
                        styles.followBtnText,
                        patron.isFollowing && styles.followingBtnText,
                      ]}
                    >
                      {patron.isFollowing ? 'FOLLOWING ✓' : '+ FOLLOW'}
                    </Text>
                  </TouchableOpacity>
                )}

                {!isOwnProfile && onMessagePress && (
                  <TouchableOpacity
                    style={styles.dmCtaBtn}
                    onPress={() => {
                      onClose();
                      onMessagePress();
                    }}
                  >
                    <Text style={styles.dmCtaText}>💬 MESSAGE</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.giftBtn}
                  onPress={() => {
                    onClose();
                    onSendGiftPress();
                  }}
                >
                  <Text style={styles.giftBtnText}>◈ GIFT</Text>
                </TouchableOpacity>
              </View>

              {patron.activeRoom && (
                <TouchableOpacity
                  style={styles.roomCta}
                  onPress={() => {
                    onClose();
                    onJoinRoom(patron.activeRoom!.id, patron.activeRoom!.name);
                  }}
                >
                  <Text style={styles.roomCtaText}>
                    MEET IN {patron.activeRoom.name.toUpperCase()} ✧
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: '#0c0c14',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    padding: 20,
    paddingBottom: 34,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 18,
  },
  anonBox: { alignItems: 'center', paddingVertical: 8 },
  anonCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: '#b372cf',
    backgroundColor: 'rgba(179, 114, 207, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  anonNotice: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 10,
    marginBottom: 18,
  },
  closeFullBtn: {
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  closeFullText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  avatarRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 28 },
  identityCol: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  patronName: { color: '#fff', fontSize: 17, fontWeight: '900' },
  vipPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(223, 186, 115, 0.18)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  vipText: { color: '#dfba73', fontSize: 9, fontWeight: '900' },
  patronHandle: { color: 'rgba(255,255,255,0.45)', fontSize: 12, marginTop: 2 },
  bio: { color: 'rgba(255,255,255,0.78)', fontSize: 13, lineHeight: 19, marginBottom: 12 },
  vibeMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  moodTagChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  moodTagText: { color: '#dfba73', fontSize: 10, fontWeight: '800' },
  lookingTagChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.35)',
  },
  lookingTagText: { color: '#00e5ff', fontSize: 10, fontWeight: '800' },
  langTagChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  langTagText: { color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '700' },
  hobbyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  hobbyChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  hobbyChipText: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '700' },
  animeFavLine: {
    color: 'rgba(223, 186, 115, 0.8)',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 14,
  },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 10,
    alignItems: 'center',
  },
  statValue: { color: '#fff', fontSize: 14, fontWeight: '900' },
  statValueGold: { color: '#dfba73' },
  statLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
  favRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  favChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
  },
  favText: { color: '#dfba73', fontSize: 11, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  followBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#dfba73',
    alignItems: 'center',
  },
  followingBtn: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  followBtnText: { color: '#07070a', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  followingBtnText: { color: '#fff' },
  giftBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    alignItems: 'center',
  },
  giftBtnText: { color: '#dfba73', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  dmCtaBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 170, 0.45)',
    backgroundColor: 'rgba(0, 255, 170, 0.12)',
    alignItems: 'center',
  },
  dmCtaText: { color: '#00ffaa', fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  roomCta: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.45)',
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    alignItems: 'center',
  },
  roomCtaText: { color: '#00e5ff', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
});
