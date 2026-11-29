/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Obsidian Direct Messages & Invites
 * ══════════════════════════════════════════════════
 * Full-featured 1-on-1 DM Lounge with:
 * - Conversation Inbox + Unread Badges + Search
 * - Quick Society Patron Directory Bar
 * - Real-time Text Messages & Typing Indicator
 * - Interactive Sanctuary Room Invite Cards
 */

import React, { useState, useMemo, useRef, useEffect, ComponentRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { PATRON_DIRECTORY, PatronProfile, SANCTUARY_TAGS } from '../types/feed';
import {
  buildConversationKey,
  DirectMessageItem,
  SanctuaryInvitePayload,
} from '../types/social';

interface DirectMessagesModalProps {
  visible: boolean;
  currentUserId: string;
  messages: DirectMessageItem[];
  initialPeer: PatronProfile | null;
  typingPeers: Record<string, boolean>;
  onClose: () => void;
  onSelectThread: (peerId: string) => void;
  onSendMessage: (params: {
    peer: PatronProfile;
    text: string;
    kind: 'text' | 'room_invite';
    roomInvite?: SanctuaryInvitePayload;
  }) => void;
  onTypingChange: (peerId: string, isTyping: boolean) => void;
  onJoinRoom: (roomId: string, roomName: string, roomData?: any) => void;
}

const QUICK_OPENERS = [
  'Drop into the Sanctuary tonight? ✨',
  'Your latest Feed post was elite 🔥',
  'Save me a velvet seat 🎟️',
];

function directoryEntryToPatron(p: Omit<PatronProfile, 'isFollowing'>): PatronProfile {
  return { ...p, isFollowing: false };
}

export default function DirectMessagesModal({
  visible,
  currentUserId,
  messages,
  initialPeer,
  typingPeers,
  onClose,
  onSelectThread,
  onSendMessage,
  onTypingChange,
  onJoinRoom,
}: DirectMessagesModalProps) {
  const [activePeer, setActivePeer] = useState<PatronProfile | null>(initialPeer);
  const [searchQuery, setSearchQuery] = useState('');
  const [draftText, setDraftText] = useState('');
  const [inviteTrayOpen, setInviteTrayOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (visible) {
      setActivePeer(initialPeer || null);
      setInviteTrayOpen(false);
    }
  }, [visible, initialPeer]);

  useEffect(() => {
    if (visible && activePeer) {
      onSelectThread(activePeer.id);
    }
  }, [visible, activePeer, onSelectThread]);

  const knownPatrons = useMemo(() => {
    const map = new Map<string, PatronProfile>();
    Object.values(PATRON_DIRECTORY).forEach(entry => {
      if (entry.id !== currentUserId) {
        map.set(entry.id, directoryEntryToPatron(entry));
      }
    });
    messages.forEach(msg => {
      const outgoing = msg.senderId === currentUserId;
      const peerId = outgoing ? msg.recipientId : msg.senderId;
      if (peerId === currentUserId || map.has(peerId)) return;
      map.set(peerId, {
        id: peerId,
        name: outgoing ? msg.recipientName : msg.senderName,
        handle: outgoing ? msg.recipientHandle : msg.senderHandle,
        emoji: outgoing ? msg.recipientEmoji : msg.senderEmoji,
        vipTier: (outgoing ? msg.recipientVipTier : msg.senderVipTier) as any || 'NONE',
        bio: 'GhibliGossip Sanctuary Patron',
        favRooms: ['The Galaxy Lobby'],
        followers: 42,
        following: 18,
        giftsReceived: 120,
      });
    });
    return Array.from(map.values());
  }, [messages, currentUserId]);

  const threads = useMemo(() => {
    const threadMap = new Map<
      string,
      {
        peer: PatronProfile;
        lastMessage: string;
        timeAgo: string;
        updatedAt: string;
        unreadCount: number;
      }
    >();

    messages.forEach(msg => {
      const outgoing = msg.senderId === currentUserId;
      const peerId = outgoing ? msg.recipientId : msg.senderId;
      if (peerId === currentUserId) return;

      const known =
        knownPatrons.find(p => p.id === peerId) ||
        {
          id: peerId,
          name: outgoing ? msg.recipientName : msg.senderName,
          handle: outgoing ? msg.recipientHandle : msg.senderHandle,
          emoji: outgoing ? msg.recipientEmoji : msg.senderEmoji,
          vipTier: 'NONE' as const,
          bio: '',
          favRooms: [],
          followers: 0,
          following: 0,
          giftsReceived: 0,
        };

      const preview =
        msg.kind === 'room_invite'
          ? `🎟️ Invite: ${msg.roomInvite?.roomName || 'Sanctuary'}`
          : msg.text;
      const unread = !outgoing && !msg.readBy.includes(currentUserId);
      const prev = threadMap.get(peerId);

      if (!prev) {
        threadMap.set(peerId, {
          peer: known,
          lastMessage: preview,
          timeAgo: msg.timeAgo,
          updatedAt: msg.createdAt,
          unreadCount: unread ? 1 : 0,
        });
      } else {
        const prevTs = new Date(prev.updatedAt).getTime();
        const msgTs = new Date(msg.createdAt).getTime();
        threadMap.set(peerId, {
          peer: prev.peer,
          lastMessage: msgTs >= prevTs ? preview : prev.lastMessage,
          timeAgo: msgTs >= prevTs ? msg.timeAgo : prev.timeAgo,
          updatedAt: msgTs >= prevTs ? msg.createdAt : prev.updatedAt,
          unreadCount: prev.unreadCount + (unread ? 1 : 0),
        });
      }
    });

    const q = searchQuery.trim().toLowerCase();
    return Array.from(threadMap.values())
      .filter(
        t =>
          !q ||
          t.peer.name.toLowerCase().includes(q) ||
          t.peer.handle.toLowerCase().includes(q) ||
          t.lastMessage.toLowerCase().includes(q),
      )
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
  }, [messages, currentUserId, knownPatrons, searchQuery]);

  const activeThreadMessages = useMemo(() => {
    if (!activePeer) return [];
    const targetConvId = buildConversationKey(currentUserId, activePeer.id);
    return messages
      .filter(m => m.conversationId === targetConvId)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
  }, [messages, activePeer, currentUserId]);

  const handleOpenPeer = (peer: PatronProfile) => {
    setActivePeer(peer);
    onSelectThread(peer.id);
    setInviteTrayOpen(false);
  };

  const handleDraftChange = (val: string) => {
    setDraftText(val);
    if (activePeer) {
      onTypingChange(activePeer.id, val.trim().length > 0);
    }
  };

  const handleSendText = () => {
    if (!activePeer || !draftText.trim()) return;
    onSendMessage({
      peer: activePeer,
      text: draftText.trim(),
      kind: 'text',
    });
    setDraftText('');
    onTypingChange(activePeer.id, false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const handleSendSanctuaryInvite = (room: {
    id: string;
    name: string;
    badge: string;
  }) => {
    if (!activePeer) return;
    onSendMessage({
      peer: activePeer,
      text: `Join me inside ${room.name}! Live velvet circle waiting ✧`,
      kind: 'room_invite',
      roomInvite: {
        roomId: room.id,
        roomName: room.name,
        badge: room.badge,
        note: 'Tap below to enter Sanctuary directly',
      },
    });
    setInviteTrayOpen(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* ═══ TOP BAR ═══ */}
        <View style={styles.header}>
          {activePeer ? (
            <TouchableOpacity
              style={styles.iconCircle}
              onPress={() => setActivePeer(null)}
            >
              <Text style={styles.iconGlyph}>←</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.iconCircle} onPress={onClose}>
              <Text style={styles.iconGlyph}>✕</Text>
            </TouchableOpacity>
          )}

          {activePeer ? (
            <View style={styles.peerHeaderCenter}>
              <View style={styles.peerTitleRow}>
                <Text style={styles.peerTitleEmoji}>{activePeer.emoji}</Text>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {activePeer.name}
                </Text>
                {activePeer.vipTier !== 'NONE' && (
                  <View style={styles.vipMiniBadge}>
                    <Text style={styles.vipMiniText}>{activePeer.vipTier}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.peerSubStatus}>
                {typingPeers[activePeer.id]
                  ? '✦ composing reply...'
                  : `${activePeer.handle} · Online in Sanctuary`}
              </Text>
            </View>
          ) : (
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>PRIVATE LOUNGE</Text>
              <Text style={styles.headerSub}>DIRECT MESSAGES & INVITES</Text>
            </View>
          )}

          {activePeer ? (
            <TouchableOpacity
              style={[
                styles.inviteHeaderBtn,
                inviteTrayOpen && styles.inviteHeaderBtnActive,
              ]}
              onPress={() => setInviteTrayOpen(prev => !prev)}
            >
              <Text
                style={[
                  styles.inviteHeaderBtnText,
                  inviteTrayOpen && styles.inviteHeaderBtnTextActive,
                ]}
              >
                INVITE 🎟️
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.closeTextBtn} onPress={onClose}>
              <Text style={styles.closeTextBtnLabel}>DONE</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ═══ VIEW 1: CONVERSATION INBOX ═══ */}
        {!activePeer ? (
          <ScrollView
            style={styles.inboxScroll}
            contentContainerStyle={styles.inboxContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.searchBox}>
              <Text style={styles.searchGlyph}>⌕</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search patrons or Sanctuary whispers..."
                placeholderTextColor="rgba(255,255,255,0.35)"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <Text style={styles.sectionLabel}>ONLINE SOCIETY PATRONS</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.patronStrip}
            >
              {knownPatrons.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.quickPatronCard}
                  onPress={() => handleOpenPeer(p)}
                  activeOpacity={0.8}
                >
                  <View style={styles.quickAvatarRing}>
                    <Text style={styles.quickAvatarEmoji}>{p.emoji}</Text>
                    <View style={styles.onlineDot} />
                  </View>
                  <Text style={styles.quickPatronName} numberOfLines={1}>
                    {p.name.split(' ')[0]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.sectionLabel}>CONVERSATIONS</Text>
            {threads.length === 0 ? (
              <View style={styles.emptyInboxCard}>
                <Text style={styles.emptyInboxIcon}>💬</Text>
                <Text style={styles.emptyInboxTitle}>No whispers yet</Text>
                <Text style={styles.emptyInboxSub}>
                  Tap any patron above to open a private velvet thread or send a Sanctuary invite.
                </Text>
              </View>
            ) : (
              threads.map(thread => (
                <TouchableOpacity
                  key={thread.peer.id}
                  style={[
                    styles.threadRow,
                    thread.unreadCount > 0 && styles.threadRowUnread,
                  ]}
                  onPress={() => handleOpenPeer(thread.peer)}
                  activeOpacity={0.82}
                >
                  <View style={styles.threadAvatarWrap}>
                    <Text style={styles.threadAvatarEmoji}>
                      {thread.peer.emoji}
                    </Text>
                    <View style={styles.onlineDot} />
                  </View>

                  <View style={styles.threadMiddle}>
                    <View style={styles.threadNameLine}>
                      <Text style={styles.threadName} numberOfLines={1}>
                        {thread.peer.name}
                      </Text>
                      <Text style={styles.threadTime}>{thread.timeAgo}</Text>
                    </View>
                    <View style={styles.threadPreviewLine}>
                      <Text
                        style={[
                          styles.threadPreview,
                          thread.unreadCount > 0 && styles.threadPreviewUnread,
                        ]}
                        numberOfLines={1}
                      >
                        {thread.lastMessage}
                      </Text>
                      {thread.unreadCount > 0 && (
                        <View style={styles.unreadCountPill}>
                          <Text style={styles.unreadCountText}>
                            {thread.unreadCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        ) : (
          /* ═══ VIEW 2: ACTIVE 1-ON-1 CHAT + SANCTUARY INVITES ═══ */
          <View style={styles.chatContainer}>
            {/* Collapsible Room Invite Drawer */}
            {inviteTrayOpen && (
              <View style={styles.inviteTray}>
                <Text style={styles.inviteTrayTitle}>
                  SEND INTERACTIVE SANCTUARY INVITE
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.inviteChipsScroll}
                >
                  {SANCTUARY_TAGS.map(room => (
                    <TouchableOpacity
                      key={room.id}
                      style={styles.inviteChip}
                      onPress={() => handleSendSanctuaryInvite(room)}
                    >
                      <Text style={styles.inviteChipText}>{room.badge} ✧</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <ScrollView
              ref={scrollRef}
              style={styles.messagesScroll}
              contentContainerStyle={styles.messagesContent}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() =>
                scrollRef.current?.scrollToEnd({ animated: false })
              }
            >
              {activeThreadMessages.length === 0 ? (
                <View style={styles.emptyChatBox}>
                  <Text style={styles.emptyChatAvatar}>{activePeer.emoji}</Text>
                  <Text style={styles.emptyChatTitle}>
                    Private Salon with {activePeer.name}
                  </Text>
                  <Text style={styles.emptyChatSub}>
                    Start a conversation below or invite {activePeer.name.split(' ')[0]} straight into a live Sanctuary.
                  </Text>
                  <View style={styles.quickOpenerList}>
                    {QUICK_OPENERS.map(line => (
                      <TouchableOpacity
                        key={line}
                        style={styles.quickOpenerPill}
                        onPress={() =>
                          onSendMessage({
                            peer: activePeer,
                            text: line,
                            kind: 'text',
                          })
                        }
                      >
                        <Text style={styles.quickOpenerText}>{line}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : (
                activeThreadMessages.map(msg => {
                  const isMine = msg.senderId === currentUserId;
                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.bubbleWrap,
                        isMine ? styles.bubbleWrapMine : styles.bubbleWrapPeer,
                      ]}
                    >
                      {msg.kind === 'room_invite' && msg.roomInvite ? (
                        <View
                          style={[
                            styles.inviteCard,
                            isMine ? styles.inviteCardMine : styles.inviteCardPeer,
                          ]}
                        >
                          <View style={styles.inviteCardTop}>
                            <Text style={styles.inviteCardBadge}>
                              {msg.roomInvite.badge}
                            </Text>
                            <View style={styles.inviteLivePill}>
                              <View style={styles.inviteLiveDot} />
                              <Text style={styles.inviteLiveLabel}>LIVE</Text>
                            </View>
                          </View>
                          <Text style={styles.inviteCardTitle}>
                            {msg.roomInvite.roomName}
                          </Text>
                          <Text style={styles.inviteCardCopy}>{msg.text}</Text>
                          <TouchableOpacity
                            style={styles.joinInviteBtn}
                            onPress={() => {
                              onClose();
                              onJoinRoom(
                                msg.roomInvite!.roomId,
                                msg.roomInvite!.roomName,
                              );
                            }}
                          >
                            <Text style={styles.joinInviteBtnText}>
                              JOIN {msg.roomInvite.roomName.toUpperCase()} ✧
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.msgBubble,
                            isMine ? styles.msgBubbleMine : styles.msgBubblePeer,
                          ]}
                        >
                          <Text
                            style={[
                              styles.msgText,
                              isMine && styles.msgTextMine,
                            ]}
                          >
                            {msg.text}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={[
                          styles.msgTimestamp,
                          isMine && styles.msgTimestampMine,
                        ]}
                      >
                        {msg.timeAgo}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>

            {/* Bottom Composer Bar */}
            <View style={styles.composerBar}>
              <TouchableOpacity
                style={styles.attachInviteBtn}
                onPress={() => setInviteTrayOpen(prev => !prev)}
              >
                <Text style={styles.attachInviteGlyph}>🎟️</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.msgInput}
                placeholder={`Message ${activePeer.name.split(' ')[0]}...`}
                placeholderTextColor="rgba(255,255,255,0.35)"
                value={draftText}
                onChangeText={handleDraftChange}
                onSubmitEditing={handleSendText}
                returnKeyType="send"
              />
              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  !draftText.trim() && styles.sendBtnDisabled,
                ]}
                onPress={handleSendText}
                disabled={!draftText.trim()}
              >
                <Text style={styles.sendBtnText}>SEND</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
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
    color: 'rgba(255,255,255,0.45)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 2,
  },
  closeTextBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
  },
  closeTextBtnLabel: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  peerHeaderCenter: {
    flex: 1,
    marginHorizontal: 12,
  },
  peerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  peerTitleEmoji: {
    fontSize: 16,
  },
  vipMiniBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
  },
  vipMiniText: {
    color: '#dfba73',
    fontSize: 8,
    fontWeight: '900',
  },
  peerSubStatus: {
    color: '#00ffaa',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  inviteHeaderBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  inviteHeaderBtnActive: {
    backgroundColor: '#dfba73',
  },
  inviteHeaderBtnText: {
    color: '#f5e1b8',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  inviteHeaderBtnTextActive: {
    color: '#07070a',
  },
  inboxScroll: {
    flex: 1,
  },
  inboxContent: {
    padding: 16,
    paddingBottom: 34,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0e0e16',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  searchGlyph: {
    color: '#dfba73',
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 13,
    paddingVertical: 11,
  },
  sectionLabel: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
    marginBottom: 10,
  },
  patronStrip: {
    gap: 12,
    paddingBottom: 18,
  },
  quickPatronCard: {
    alignItems: 'center',
    width: 68,
  },
  quickAvatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#12121b',
    borderWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  quickAvatarEmoji: {
    fontSize: 22,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#00ffaa',
    borderWidth: 2,
    borderColor: '#07070a',
  },
  quickPatronName: {
    color: '#e5e7eb',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyInboxCard: {
    backgroundColor: '#0d0d14',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 26,
    alignItems: 'center',
  },
  emptyInboxIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  emptyInboxTitle: {
    color: '#f5e1b8',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyInboxSub: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0c0c14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 13,
    marginBottom: 10,
  },
  threadRowUnread: {
    borderColor: 'rgba(223, 186, 115, 0.42)',
    backgroundColor: '#11101a',
  },
  threadAvatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  threadAvatarEmoji: {
    fontSize: 21,
  },
  threadMiddle: {
    flex: 1,
  },
  threadNameLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  threadName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
    marginRight: 8,
  },
  threadTime: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 10,
    fontWeight: '600',
  },
  threadPreviewLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  threadPreview: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 12,
    flex: 1,
    marginRight: 8,
  },
  threadPreviewUnread: {
    color: '#f5e1b8',
    fontWeight: '700',
  },
  unreadCountPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#dfba73',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadCountText: {
    color: '#07070a',
    fontSize: 10,
    fontWeight: '900',
  },
  chatContainer: {
    flex: 1,
  },
  inviteTray: {
    backgroundColor: '#0e0e16',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.25)',
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 14,
  },
  inviteTrayTitle: {
    color: '#dfba73',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  inviteChipsScroll: {
    gap: 8,
  },
  inviteChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  inviteChipText: {
    color: '#f5e1b8',
    fontSize: 11,
    fontWeight: '800',
  },
  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 20,
  },
  emptyChatBox: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyChatAvatar: {
    fontSize: 38,
    marginBottom: 10,
  },
  emptyChatTitle: {
    color: '#f5e1b8',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyChatSub: {
    color: 'rgba(255,255,255,0.52)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  quickOpenerList: {
    marginTop: 18,
    gap: 8,
    width: '100%',
  },
  quickOpenerPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
    backgroundColor: '#0e0e16',
    alignItems: 'center',
  },
  quickOpenerText: {
    color: '#dfba73',
    fontSize: 12,
    fontWeight: '700',
  },
  bubbleWrap: {
    marginBottom: 14,
    maxWidth: '84%',
  },
  bubbleWrapMine: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  bubbleWrapPeer: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  msgBubble: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    borderWidth: 1,
  },
  msgBubbleMine: {
    backgroundColor: 'rgba(223, 186, 115, 0.16)',
    borderColor: 'rgba(223, 186, 115, 0.45)',
    borderBottomRightRadius: 4,
  },
  msgBubblePeer: {
    backgroundColor: '#11111a',
    borderColor: 'rgba(255,255,255,0.1)',
    borderBottomLeftRadius: 4,
  },
  msgText: {
    color: '#eef2f6',
    fontSize: 13.5,
    lineHeight: 19,
  },
  msgTextMine: {
    color: '#fff8ea',
  },
  msgTimestamp: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 10,
    marginTop: 4,
  },
  msgTimestampMine: {
    textAlign: 'right',
  },
  inviteCard: {
    width: 256,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.2,
  },
  inviteCardMine: {
    backgroundColor: '#16130d',
    borderColor: 'rgba(223, 186, 115, 0.5)',
  },
  inviteCardPeer: {
    backgroundColor: '#0f121a',
    borderColor: 'rgba(0, 255, 170, 0.35)',
  },
  inviteCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  inviteCardBadge: {
    color: '#dfba73',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  inviteLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 255, 170, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  inviteLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ffaa',
  },
  inviteLiveLabel: {
    color: '#00ffaa',
    fontSize: 9,
    fontWeight: '900',
  },
  inviteCardTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 4,
  },
  inviteCardCopy: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  joinInviteBtn: {
    backgroundColor: '#dfba73',
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  joinInviteBtnText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(223, 186, 115, 0.16)',
    backgroundColor: '#0b0b12',
    gap: 8,
  },
  attachInviteBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachInviteGlyph: {
    fontSize: 18,
  },
  msgInput: {
    flex: 1,
    backgroundColor: '#12121b',
    color: '#fff',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 13.5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  sendBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 20,
    backgroundColor: '#dfba73',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendBtnText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
});
