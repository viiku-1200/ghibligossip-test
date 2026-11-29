/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Obsidian Live Notification Center
 * ══════════════════════════════════════════════════
 * Interactive notification hub with category filters,
 * unread gold glow cards, Mark All Read, and 1-tap
 * routing into DMs, Social Feed, or Sanctuary rooms.
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
} from 'react-native';
import { NotificationItem, NotificationKind } from '../types/social';

type NotificationFilter = 'all' | 'unread' | 'activity' | 'social' | 'invites';

interface NotificationCenterModalProps {
  visible: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onPressNotification: (item: NotificationItem) => void;
}

const FILTER_CHIPS: Array<{ id: NotificationFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'invites', label: 'Invites & DMs' },
  { id: 'social', label: 'Gifts & Follows' },
  { id: 'activity', label: 'Likes & Replies' },
];

function getKindLabel(type: NotificationKind): string {
  switch (type) {
    case 'room_invite':
      return 'SANCTUARY INVITE';
    case 'dm':
      return 'DIRECT MESSAGE';
    case 'gift':
      return 'CHARM GIFT';
    case 'follow':
      return 'NEW FOLLOWER';
    case 'comment':
      return 'COMMENT';
    case 'like':
    case 'reaction':
      return 'FEED REACTION';
    default:
      return 'SOCIETY ALERT';
  }
}

function getKindRingStyle(type: NotificationKind) {
  switch (type) {
    case 'room_invite':
      return styles.ringEmerald;
    case 'gift':
      return styles.ringAmber;
    case 'follow':
      return styles.ringSky;
    case 'comment':
      return styles.ringViolet;
    case 'like':
    case 'reaction':
      return styles.ringRose;
    default:
      return styles.ringGold;
  }
}

function getKindTextStyle(type: NotificationKind) {
  switch (type) {
    case 'room_invite':
      return styles.textEmerald;
    case 'gift':
      return styles.textAmber;
    case 'follow':
      return styles.textSky;
    case 'comment':
      return styles.textViolet;
    case 'like':
    case 'reaction':
      return styles.textRose;
    default:
      return styles.textGold;
  }
}

export default function NotificationCenterModal({
  visible,
  notifications,
  onClose,
  onMarkAllRead,
  onPressNotification,
}: NotificationCenterModalProps) {
  const [filter, setFilter] = useState<NotificationFilter>('all');

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.isRead).length,
    [notifications],
  );

  const filtered = useMemo(() => {
    return notifications.filter(item => {
      if (filter === 'unread') return !item.isRead;
      if (filter === 'invites') {
        return item.type === 'room_invite' || item.type === 'dm';
      }
      if (filter === 'social') {
        return item.type === 'gift' || item.type === 'follow';
      }
      if (filter === 'activity') {
        return (
          item.type === 'like' ||
          item.type === 'comment' ||
          item.type === 'reaction'
        );
      }
      return true;
    });
  }, [notifications, filter]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconCircle} onPress={onClose}>
            <Text style={styles.iconGlyph}>✕</Text>
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>NOTIFICATIONS</Text>
            <Text style={styles.headerSub}>
              {unreadCount > 0
                ? `${unreadCount} UNREAD WHISPERS`
                : 'ALL CAUGHT UP ✧'}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.markReadBtn,
              unreadCount === 0 && styles.markReadBtnDisabled,
            ]}
            onPress={onMarkAllRead}
            disabled={unreadCount === 0}
          >
            <Text style={styles.markReadText}>MARK READ</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
          contentContainerStyle={styles.filterContent}
        >
          {FILTER_CHIPS.map(chip => {
            const active = filter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setFilter(chip.id)}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Notifications Stream */}
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {filtered.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>🔔</Text>
              <Text style={styles.emptyTitle}>Quiet in the Sanctuary</Text>
              <Text style={styles.emptySub}>
                New likes, replies, gifts, follows, and room invites appear here in real time.
              </Text>
            </View>
          ) : (
            filtered.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.notifCard,
                  !item.isRead && styles.notifCardUnread,
                ]}
                onPress={() => onPressNotification(item)}
                activeOpacity={0.82}
              >
                {!item.isRead && <View style={styles.unreadStripe} />}

                <View style={[styles.avatarRing, getKindRingStyle(item.type)]}>
                  <Text style={styles.avatarEmoji}>{item.actorEmoji}</Text>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardMetaRow}>
                    <Text style={[styles.kindBadge, getKindTextStyle(item.type)]}>
                      {getKindLabel(item.type)}
                    </Text>
                    <Text style={styles.timeText}>{item.timeAgo}</Text>
                  </View>

                  <Text style={styles.titleText}>{item.title}</Text>
                  {item.body ? (
                    <Text style={styles.bodyText} numberOfLines={2}>
                      {item.body}
                    </Text>
                  ) : null}

                  {item.roomTag && (
                    <View style={styles.roomChip}>
                      <Text style={styles.roomChipText}>
                        ENTER {item.roomTag.name.toUpperCase()} ✧
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07070a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.16)',
    backgroundColor: '#0b0b12',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: {
    color: '#dfba73',
    fontSize: 16,
    fontWeight: '700',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#f5e1b8',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 2,
  },
  markReadBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  markReadBtnDisabled: {
    opacity: 0.4,
  },
  markReadText: {
    color: '#dfba73',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1,
  },
  filterBar: {
    maxHeight: 54,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  filterContent: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: '#0e0e16',
  },
  filterPillActive: {
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
  },
  filterText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#f5e1b8',
    fontWeight: '900',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 34,
  },
  emptyCard: {
    backgroundColor: '#0c0c14',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 28,
    alignItems: 'center',
    marginTop: 18,
  },
  emptyEmoji: {
    fontSize: 30,
    marginBottom: 8,
  },
  emptyTitle: {
    color: '#f5e1b8',
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: '#0c0c14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 14,
    marginBottom: 10,
    overflow: 'hidden',
  },
  notifCardUnread: {
    backgroundColor: '#12111b',
    borderColor: 'rgba(223, 186, 115, 0.4)',
  },
  unreadStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: '#dfba73',
  },
  avatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarEmoji: {
    fontSize: 20,
  },
  cardBody: {
    flex: 1,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  kindBadge: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  timeText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
  },
  titleText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
    lineHeight: 18,
  },
  bodyText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  roomChip: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 255, 170, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 170, 0.4)',
  },
  roomChipText: {
    color: '#00ffaa',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  ringEmerald: { borderColor: '#00ffaa' },
  ringAmber: { borderColor: '#f59e0b' },
  ringSky: { borderColor: '#38bdf8' },
  ringViolet: { borderColor: '#c084fc' },
  ringRose: { borderColor: '#fb7185' },
  ringGold: { borderColor: '#dfba73' },
  textEmerald: { color: '#00ffaa' },
  textAmber: { color: '#f59e0b' },
  textSky: { color: '#38bdf8' },
  textViolet: { color: '#c084fc' },
  textRose: { color: '#fb7185' },
  textGold: { color: '#dfba73' },
});
