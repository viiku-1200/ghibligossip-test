/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Luxury Social Feed Screen
 * ══════════════════════════════════════════════════
 * Hybrid Social Feed connecting 24h Stories, posts, polls,
 * and anonymous gossip directly to live Metaverse Sanctuaries.
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  StatusBar,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  Share,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { getCurrentUser } from '../services/authService';
import {
  ComposerMode,
  FeedFilterType,
  FeedPost,
  FeedStory,
  FeedTabType,
  GHIBLI_REACTIONS,
  GhibliReactionMeta,
  PATRON_DIRECTORY,
  PatronProfile,
  ReactionKey,
} from '../types/feed';
import StoryViewerModal from '../components/StoryViewerModal';
import PatronPreviewModal from '../components/PatronPreviewModal';
import {
  GhibliReactionDock,
  GhibliReactionShower,
  ReactionBurstEvent,
} from '../components/GhibliReactionSystem';

interface SocialFeedScreenProps {
  posts: FeedPost[];
  stories: FeedStory[];
  activeFeedTab: FeedTabType;
  onChangeFeedTab: (tab: FeedTabType) => void;
  onJoinRoom: (roomId: string, roomName: string, roomData?: any) => void;
  onOpenComposer: (mode?: ComposerMode) => void;
  onMarkStorySeen: (storyId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onToggleFollow: (authorId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onReactPost: (postId: string, key: ReactionKey) => void;
  onAddComment: (postId: string, text: string, isAnonymousPost: boolean) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onSendPostGift: (postId: string, coins: number, giftName: string) => void;
  onHidePost: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  userCoins: number;
  unreadNotificationsCount: number;
  unreadDmCount: number;
  onOpenNotifications: () => void;
  onOpenDMs: (initialPeer?: PatronProfile | null) => void;
}

const POST_GIFTS = [
  { id: 'sakura', emoji: '🌸', name: 'Sakura Shower', coins: 10 },
  { id: 'star', emoji: '⭐', name: 'Shooting Star', coins: 25 },
  { id: 'flame', emoji: '🔥', name: 'Dragon Flame', coins: 50 },
  { id: 'crown', emoji: '👑', name: 'Imperial Crown', coins: 100 },
  { id: 'diamond', emoji: '💎', name: 'Diamond Aura', coins: 500 },
];

const FOR_YOU_FILTERS: Array<{ id: FeedFilterType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'highlight', label: 'Highlights' },
  { id: 'poll', label: 'Polls' },
  { id: 'photo', label: 'Photos' },
];

/** Minimalist hairline notification bell crafted with pure Views */
function LuxuryBellIcon({ unreadCount }: { unreadCount: number }) {
  return (
    <View style={iconStyles.box}>
      <View style={iconStyles.bellBody} />
      <View style={iconStyles.bellRim} />
      <View style={iconStyles.bellDot} />
      {unreadCount > 0 && <View style={iconStyles.unreadDotGold} />}
    </View>
  );
}

/** Minimalist hairline message bubble crafted with pure Views */
function LuxuryDmIcon({ unreadCount }: { unreadCount: number }) {
  return (
    <View style={iconStyles.box}>
      <View style={iconStyles.dmBox}>
        <View style={iconStyles.dmLine} />
      </View>
      <View style={iconStyles.dmTail} />
      {unreadCount > 0 && <View style={iconStyles.unreadDot} />}
    </View>
  );
}

/** Crisp monochrome speech bubble for post footer */
function LuxuryCommentIcon() {
  return (
    <View style={iconStyles.commentWrap}>
      <View style={iconStyles.commentBubble} />
      <View style={iconStyles.commentTail} />
    </View>
  );
}

export default function SocialFeedScreen({
  posts,
  stories,
  activeFeedTab,
  onChangeFeedTab,
  onJoinRoom,
  onOpenComposer,
  onMarkStorySeen,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onVotePoll,
  onReactPost,
  onAddComment,
  onToggleCommentLike,
  onSendPostGift,
  onHidePost,
  onDeletePost,
  userCoins,
  unreadNotificationsCount,
  unreadDmCount,
  onOpenNotifications,
  onOpenDMs,
}: SocialFeedScreenProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FeedFilterType>('all');
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [giftPostId, setGiftPostId] = useState<string | null>(null);
  const [openPickerPostId, setOpenPickerPostId] = useState<string | null>(null);
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);
  const [previewPatron, setPreviewPatron] = useState<{
    profile: PatronProfile;
    postId: string;
  } | null>(null);

  const [floatingBurst, setFloatingBurst] = useState<{
    postId: string;
    event: ReactionBurstEvent;
  } | null>(null);

  const lastTapRef = useRef<{ postId: string; time: number }>({ postId: '', time: 0 });
  const currentUser = getCurrentUser();

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  const showFloatingBurst = useCallback(
    (postId: string, emoji: string, accent?: string) => {
      setFloatingBurst({
        postId,
        event: { id: Date.now(), emoji, accent },
      });
    },
    [],
  );

  const triggerReaction = (post: FeedPost, meta: GhibliReactionMeta) => {
    const isRemoving = post.userReaction === meta.key;
    onReactPost(post.id, meta.key);
    setOpenPickerPostId(null);
    if (!isRemoving) {
      showFloatingBurst(post.id, meta.emoji, meta.accent);
    }
  };

  const handleCardDoubleTap = (post: FeedPost) => {
    const now = Date.now();
    if (
      lastTapRef.current.postId === post.id &&
      now - lastTapRef.current.time < 280
    ) {
      if (!post.isLiked) {
        onToggleLike(post.id);
      }
      showFloatingBurst(post.id, '♥', '#ff4d6d');
      lastTapRef.current = { postId: '', time: 0 };
    } else {
      lastTapRef.current = { postId: post.id, time: now };
    }
  };

  const openAuthorPreview = (post: FeedPost) => {
    if (post.isAnonymous) {
      setPreviewPatron({
        postId: post.id,
        profile: {
          id: post.authorId,
          name: post.anonymousAlias || 'Masked Spirit',
          handle: '@hidden',
          emoji: '🎭',
          vipTier: 'NONE',
          bio: '',
          favRooms: [],
          followers: 0,
          following: 0,
          giftsReceived: 0,
          isAnonymous: true,
        },
      });
      return;
    }

    const dir = PATRON_DIRECTORY[post.authorId];
    const profile: PatronProfile = dir
      ? { ...dir, isFollowing: post.isFollowing }
      : {
          id: post.authorId,
          name: post.authorName,
          handle: post.authorHandle,
          emoji: post.authorEmoji,
          vipTier: post.authorVipTier,
          bio: 'Active member of the GhibliGossip metaverse society.',
          favRooms: post.roomTag ? [post.roomTag.name] : ['The Galaxy Lobby'],
          followers: 128,
          following: 64,
          giftsReceived: post.giftsCoins,
          activeRoom: post.roomTag
            ? { id: post.roomTag.id, name: post.roomTag.name }
            : undefined,
          isFollowing: post.isFollowing,
        };

    setPreviewPatron({ postId: post.id, profile });
  };

  const handleSharePost = async (post: FeedPost) => {
    try {
      const authorLabel = post.isAnonymous
        ? post.anonymousAlias || 'Anonymous'
        : post.authorName;
      await Share.share({
        message: `☽ GhibliGossip — ${authorLabel}: "${post.text}"`,
      });
    } catch {}
  };

  const handlePostMenu = (post: FeedPost) => {
    const isOwnPost = post.authorId === currentUser._id;

    if (isOwnPost) {
      Alert.alert('Manage Your Post', 'Remove this post from the Social Feed?', [
        {
          text: 'Delete Post',
          style: 'destructive',
          onPress: () => onDeletePost(post.id),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }

    Alert.alert(
      'Post Options',
      post.isAnonymous
        ? 'Manage this anonymous post'
        : `Manage post by ${post.authorName}`,
      [
        {
          text: 'Report Content',
          style: 'destructive',
          onPress: () => {
            onHidePost(post.id);
            Alert.alert(
              'Reported & Hidden',
              'Thank you. Our moderation team has received this report.',
            );
          },
        },
        {
          text: 'Hide This Post',
          onPress: () => onHidePost(post.id),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    );
  };

  // Filter posts according to active sub-tab and category pill
  const visiblePosts = posts.filter(p => {
    if (activeFeedTab === 'anonymous') return p.isAnonymous;
    if (activeFeedTab === 'following') return !p.isAnonymous && p.isFollowing;
    if (activeFilter !== 'all') return p.kind === activeFilter;
    return true;
  });

  const activeCommentPost = posts.find(p => p.id === commentPostId) || null;

  // Keep PatronPreview follow state synced when user toggles Follow inside modal
  const syncedPreviewPatron = previewPatron
    ? {
        ...previewPatron.profile,
        isFollowing:
          posts.find(p => p.authorId === previewPatron.profile.id)?.isFollowing ??
          previewPatron.profile.isFollowing,
      }
    : null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ═══ LUXURY FEED HEADER ═══ */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.coinBadge}
          activeOpacity={0.75}
          onPress={() =>
            Alert.alert(
              'Ghibli Coins Vault',
              `Available Balance: ◈ ${userCoins} Coins\n\nSend gifts on posts or live stages. Full Shop & Daily Missions unlock in Sprint 6.`,
            )
          }
        >
          <Text style={styles.coinDiamond}>◈</Text>
          <Text style={styles.coinAmount}>{userCoins}</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>GHIBLI GOSSIP</Text>
          <View style={styles.headerAccentRow}>
            <View style={styles.headerLine} />
            <Text style={styles.headerSub}>SOCIAL FEED</Text>
            <View style={styles.headerLine} />
          </View>
        </View>

        <View style={styles.headerRightIcons}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={onOpenNotifications}
          >
            <LuxuryBellIcon unreadCount={unreadNotificationsCount} />
            {unreadNotificationsCount > 0 && (
              <View style={styles.headerCountBadge}>
                <Text style={styles.headerCountText}>
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => onOpenDMs(null)}
          >
            <LuxuryDmIcon unreadCount={unreadDmCount} />
            {unreadDmCount > 0 && (
              <View style={styles.headerCountBadgeEmerald}>
                <Text style={styles.headerCountText}>
                  {unreadDmCount > 9 ? '9+' : unreadDmCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ═══ SUB-TABS: FOR YOU | FOLLOWING | ANONYMOUS ═══ */}
      <View style={styles.subTabBar}>
        {[
          { id: 'forYou', label: 'FOR YOU' },
          { id: 'following', label: 'FOLLOWING' },
          { id: 'anonymous', label: '◐ ANONYMOUS' },
        ].map(tab => {
          const active = activeFeedTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.subTab}
              onPress={() => onChangeFeedTab(tab.id as FeedTabType)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.subTabText,
                  active && styles.subTabTextActive,
                  tab.id === 'anonymous' && active && styles.subTabAnonText,
                ]}
              >
                {tab.label}
              </Text>
              {active && (
                <View
                  style={[
                    styles.subTabIndicator,
                    tab.id === 'anonymous' && styles.subTabAnonIndicator,
                  ]}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => {
          if (openPickerPostId) setOpenPickerPostId(null);
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#dfba73"
            colors={['#dfba73']}
          />
        }
      >
        {/* ═══ 24H STORIES & LIVE PATRONS STRIP ═══ */}
        {activeFeedTab !== 'anonymous' && (
          <View style={styles.liveStripSection}>
            <View style={styles.liveStripHeader}>
              <View style={styles.emeraldDot} />
              <Text style={styles.liveStripTitle}>STORIES & LIVE SANCTUARIES</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.liveStripScroll}
            >
              {/* Add Story Tile */}
              <TouchableOpacity
                style={styles.patronCard}
                onPress={() => onOpenComposer('story')}
                activeOpacity={0.8}
              >
                <View style={styles.addStoryRing}>
                  <Text style={styles.addStoryPlus}>+</Text>
                </View>
                <Text style={styles.patronName} numberOfLines={1}>
                  Your Story
                </Text>
                <View style={styles.addStoryPill}>
                  <Text style={styles.addStoryPillText}>ADD 24H</Text>
                </View>
              </TouchableOpacity>

              {/* Live / Active Stories */}
              {stories.map((story, idx) => (
                <TouchableOpacity
                  key={story.id}
                  style={styles.patronCard}
                  onPress={() => setStoryViewerIndex(idx)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.patronRing,
                      story.isSeen ? styles.patronRingSeen : styles.patronRingGold,
                    ]}
                  >
                    <Text style={styles.patronEmoji}>{story.authorEmoji}</Text>
                    {story.isLive && (
                      <View style={styles.storyLiveTag}>
                        <Text style={styles.storyLiveTagText}>LIVE</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.patronName,
                      story.isSeen && styles.patronNameSeen,
                    ]}
                    numberOfLines={1}
                  >
                    {story.authorName}
                  </Text>
                  {story.roomName ? (
                    <View style={styles.patronRoomPill}>
                      <Text style={styles.patronRoomText} numberOfLines={1}>
                        {story.roomName}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ═══ CATEGORY FILTER PILLS (FOR YOU ONLY) ═══ */}
        {activeFeedTab === 'forYou' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FOR_YOU_FILTERS.map(f => {
              const selected = activeFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.filterPill, selected && styles.filterPillActive]}
                  onPress={() => setActiveFilter(f.id)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      selected && styles.filterPillTextActive,
                    ]}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Anonymous Banner */}
        {activeFeedTab === 'anonymous' && (
          <View style={styles.anonHeaderBanner}>
            <Text style={styles.anonBannerTitle}>◐ ANONYMOUS GOSSIP WALL</Text>
            <Text style={styles.anonBannerDesc}>
              Unfiltered confessions & secret hot takes behind masked anime spirits.
            </Text>
            <TouchableOpacity
              style={styles.anonPostCta}
              onPress={() => onOpenComposer('anonymous')}
            >
              <Text style={styles.anonPostCtaText}>+ CONFESS ANONYMOUSLY ✧</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ═══ EMPTY STATE ═══ */}
        {visiblePosts.length === 0 && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyEmoji}>✧</Text>
            <Text style={styles.emptyTitle}>
              {activeFeedTab === 'following'
                ? 'Your Following Feed Is Quiet'
                : 'No Posts In This Filter'}
            </Text>
            <Text style={styles.emptyDesc}>
              {activeFeedTab === 'following'
                ? 'Follow creators on For You or tap any Patron avatar to connect.'
                : 'Switch back to All to browse everything happening tonight.'}
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => {
                if (activeFeedTab === 'following') {
                  onChangeFeedTab('forYou');
                } else {
                  setActiveFilter('all');
                }
              }}
            >
              <Text style={styles.emptyBtnText}>
                {activeFeedTab === 'following' ? 'EXPLORE FOR YOU ✧' : 'SHOW ALL POSTS ✧'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ═══ FEED POST CARDS ═══ */}
        {visiblePosts.map(post => {
          const totalPollVotes = post.pollOptions
            ? post.pollOptions.reduce((sum, o) => sum + o.votes, 0)
            : 0;
          const isOwnPost = post.authorId === currentUser._id;
          const hasImageHighlightOverlay = Boolean(
            post.image && post.kind === 'highlight' && post.roomTag,
          );
          const pickerOpen = openPickerPostId === post.id;

          return (
            <View
              key={post.id}
              style={[
                styles.postCard,
                post.kind === 'highlight' && styles.postCardHighlight,
                post.isAnonymous && styles.postCardAnon,
              ]}
            >
              {/* Multi-Particle Ghibli Reaction Shower */}
              <GhibliReactionShower
                burst={floatingBurst?.postId === post.id ? floatingBurst.event : null}
              />

              {/* Author Header (Tappable for Mini Profile) */}
              <View style={styles.postHeader}>
                <TouchableOpacity
                  style={styles.authorLeft}
                  activeOpacity={0.75}
                  onPress={() => openAuthorPreview(post)}
                >
                  <View
                    style={[
                      styles.authorAvatar,
                      post.isAnonymous && styles.authorAvatarAnon,
                    ]}
                  >
                    <Text style={styles.authorAvatarEmoji}>{post.authorEmoji}</Text>
                  </View>
                  <View style={styles.authorMeta}>
                    <View style={styles.authorNameRow}>
                      <Text style={styles.authorName} numberOfLines={1}>
                        {post.isAnonymous
                          ? post.anonymousAlias || 'Masked Spirit'
                          : post.authorName}
                      </Text>
                      {!post.isAnonymous && post.authorVipTier !== 'NONE' && (
                        <View style={styles.vipMiniTag}>
                          <Text style={styles.vipMiniText}>{post.authorVipTier}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.authorTime}>
                      {post.isAnonymous ? 'Hidden Identity' : post.authorHandle} ·{' '}
                      {post.timeAgo}
                    </Text>
                  </View>
                </TouchableOpacity>

                <View style={styles.headerActionsRight}>
                  {!post.isAnonymous && !isOwnPost && (
                    <TouchableOpacity
                      style={[
                        styles.followBtn,
                        post.isFollowing && styles.followingBtn,
                      ]}
                      onPress={() => onToggleFollow(post.authorId)}
                    >
                      <Text
                        style={[
                          styles.followBtnText,
                          post.isFollowing && styles.followingBtnText,
                        ]}
                      >
                        {post.isFollowing ? 'Following' : '+ Follow'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.moreBtn}
                    onPress={() => handlePostMenu(post)}
                  >
                    <Text style={styles.moreBtnText}>⋯</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Mood + Sanctuary Tag (Hide top room pill when image already carries ENTER CTA) */}
              {(post.mood || (post.roomTag && !hasImageHighlightOverlay)) && (
                <View style={styles.badgeRow}>
                  {post.mood ? (
                    <View style={styles.moodPill}>
                      <Text style={styles.moodPillText}>{post.mood}</Text>
                    </View>
                  ) : null}
                  {post.roomTag && !hasImageHighlightOverlay ? (
                    <TouchableOpacity
                      style={styles.roomTagPill}
                      onPress={() =>
                        onJoinRoom(
                          post.roomTag!.id,
                          post.roomTag!.name,
                          post.roomTag!.roomData,
                        )
                      }
                      activeOpacity={0.8}
                    >
                      <Text style={styles.roomTagText}>
                        {post.roomTag.badge} ✧
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}

              {/* Double-Tap to Like Wrapper around Copy & Media */}
              <Pressable onPress={() => handleCardDoubleTap(post)}>
                <Text style={styles.postText}>{post.text}</Text>

                {post.image && (
                  <View style={styles.mediaBox}>
                    <Image source={post.image} style={styles.mediaImage} />
                    {hasImageHighlightOverlay && post.roomTag && (
                      <TouchableOpacity
                        style={styles.highlightOverlayBtn}
                        onPress={() =>
                          onJoinRoom(
                            post.roomTag!.id,
                            post.roomTag!.name,
                            post.roomTag!.roomData,
                          )
                        }
                        activeOpacity={0.85}
                      >
                        <Text style={styles.highlightOverlayText}>
                          ENTER {post.roomTag.name.toUpperCase()} ✧
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </Pressable>

              {/* Interactive Poll */}
              {post.pollOptions && post.pollOptions.length > 0 && (
                <View style={styles.pollContainer}>
                  {post.pollOptions.map(opt => {
                    const hasVoted = Boolean(post.votedOptionId);
                    const isChoice = post.votedOptionId === opt.id;
                    const pct =
                      totalPollVotes > 0
                        ? Math.round((opt.votes / totalPollVotes) * 100)
                        : 0;

                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[
                          styles.pollOption,
                          isChoice && styles.pollOptionSelected,
                        ]}
                        onPress={() => onVotePoll(post.id, opt.id)}
                        activeOpacity={0.8}
                      >
                        {hasVoted && (
                          <View
                            style={[
                              styles.pollFill,
                              { width: `${pct}%` },
                              isChoice && styles.pollFillSelected,
                            ]}
                          />
                        )}
                        <Text
                          style={[
                            styles.pollOptionLabel,
                            isChoice && styles.pollOptionLabelSelected,
                          ]}
                        >
                          {opt.label}
                        </Text>
                        {hasVoted && (
                          <Text style={styles.pollPctText}>{pct}%</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                  <Text style={styles.pollTotalText}>
                    {totalPollVotes} votes · Tap an option to vote
                  </Text>
                </View>
              )}

              {/* 5 Ghibli Reactions + Hold ♡ Floating Dock */}
              <View style={styles.reactionSection}>
                <View style={styles.reactionRow}>
                  {GHIBLI_REACTIONS.map(item => {
                    const isMine = post.userReaction === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.reactionChip,
                          isMine && styles.reactionChipActive,
                        ]}
                        onPress={() => triggerReaction(post, item)}
                        activeOpacity={0.75}
                      >
                        <Text
                          style={[
                            styles.reactionEmoji,
                            item.key === 'tomato' && styles.tomatoEmoji,
                          ]}
                        >
                          {item.emoji}
                        </Text>
                        <Text
                          style={[
                            styles.reactionCount,
                            isMine && styles.reactionCountActive,
                          ]}
                        >
                          {post.reactions[item.key]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <GhibliReactionDock
                  visible={pickerOpen}
                  activeReaction={post.userReaction}
                  onSelect={meta => triggerReaction(post, meta)}
                />
              </View>

              {/* Clean 5-Item Luxury Footer (Tap ♡ to Like · Hold ♡ for Ghibli Dock) */}
              <View style={styles.postFooter}>
                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={() => {
                    if (!post.isLiked) {
                      showFloatingBurst(post.id, '♥', '#ff4d6d');
                    }
                    onToggleLike(post.id);
                  }}
                  onLongPress={() =>
                    setOpenPickerPostId(pickerOpen ? null : post.id)
                  }
                  delayLongPress={220}
                >
                  <Text
                    style={[
                      styles.footerIcon,
                      post.isLiked && styles.footerIconLiked,
                    ]}
                  >
                    {post.isLiked ? '♥' : '♡'}
                  </Text>
                  <Text
                    style={[
                      styles.footerLabel,
                      post.isLiked && styles.footerLabelLiked,
                    ]}
                  >
                    {post.likes}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={() => setCommentPostId(post.id)}
                >
                  <LuxuryCommentIcon />
                  <Text style={styles.footerLabel}>{post.comments.length}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={() => setGiftPostId(post.id)}
                >
                  <Text style={[styles.footerIcon, styles.goldTintText]}>◈</Text>
                  <Text style={[styles.footerLabel, styles.goldTintText]}>
                    {post.giftsCoins}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={() => handleSharePost(post)}
                >
                  <Text style={styles.footerIcon}>↗</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={() => onToggleBookmark(post.id)}
                >
                  <Text
                    style={[
                      styles.footerIcon,
                      post.isBookmarked && styles.goldTintText,
                    ]}
                  >
                    {post.isBookmarked ? '★' : '☆'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        <View style={styles.scrollBottomSpacer} />
      </ScrollView>

      {/* ═══ FULL-SCREEN 24H STORY VIEWER ═══ */}
      <StoryViewerModal
        visible={storyViewerIndex !== null}
        stories={stories}
        initialIndex={storyViewerIndex ?? 0}
        onClose={() => setStoryViewerIndex(null)}
        onMarkSeen={onMarkStorySeen}
        onJoinRoom={onJoinRoom}
      />

      {/* ═══ PATRON PROFILE PREVIEW SHEET ═══ */}
      <PatronPreviewModal
        visible={Boolean(previewPatron)}
        patron={syncedPreviewPatron}
        isOwnProfile={previewPatron?.profile.id === currentUser._id}
        onClose={() => setPreviewPatron(null)}
        onToggleFollow={onToggleFollow}
        onJoinRoom={onJoinRoom}
        onSendGiftPress={() => {
          if (previewPatron) {
            setGiftPostId(previewPatron.postId);
          }
        }}
        onMessagePress={() => {
          if (syncedPreviewPatron && !syncedPreviewPatron.isAnonymous) {
            onOpenDMs(syncedPreviewPatron);
          }
        }}
      />

      {/* ═══ COMMENTS MODAL SHEET ═══ */}
      <Modal
        visible={Boolean(activeCommentPost)}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentPostId(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setCommentPostId(null)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>COMMENTS</Text>

            <ScrollView style={styles.commentsList} keyboardShouldPersistTaps="handled">
              {activeCommentPost?.comments.length === 0 ? (
                <Text style={styles.noCommentsText}>
                  No replies yet. Start the conversation ✧
                </Text>
              ) : (
                activeCommentPost?.comments.map(c => (
                  <View key={c.id} style={styles.commentRow}>
                    <View style={styles.commentBadge}>
                      <Text style={styles.commentBadgeText}>{c.authorBadge}</Text>
                    </View>
                    <View style={styles.commentBody}>
                      <Text style={styles.commentAuthor}>
                        {c.authorName}{' '}
                        <Text style={styles.commentTime}>· {c.timeAgo}</Text>
                      </Text>
                      <Text style={styles.commentText}>{c.text}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.commentLikeBtn}
                      onPress={() => onToggleCommentLike(activeCommentPost.id, c.id)}
                    >
                      <Text
                        style={[
                          styles.commentLikeHeart,
                          c.isLiked && styles.commentLikeHeartActive,
                        ]}
                      >
                        {c.isLiked ? '♥' : '♡'}
                      </Text>
                      {c.likes > 0 && (
                        <Text style={styles.commentLikeCount}>{c.likes}</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder={
                  activeCommentPost?.isAnonymous
                    ? 'Reply behind your Masked Spirit alias...'
                    : 'Write a reply...'
                }
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={commentText}
                onChangeText={setCommentText}
              />
              <TouchableOpacity
                style={styles.commentSendBtn}
                onPress={() => {
                  if (!activeCommentPost || !commentText.trim()) return;
                  onAddComment(
                    activeCommentPost.id,
                    commentText.trim(),
                    activeCommentPost.isAnonymous,
                  );
                  setCommentText('');
                }}
              >
                <Text style={styles.commentSendText}>SEND</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ═══ GIFT COINS MODAL SHEET ═══ */}
      <Modal
        visible={Boolean(giftPostId)}
        transparent
        animationType="fade"
        onRequestClose={() => setGiftPostId(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setGiftPostId(null)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>BESTOW A GIFT</Text>
            <Text style={styles.giftBalanceHint}>
              Your Balance: ◈ {userCoins} Coins
            </Text>

            <View style={styles.giftGrid}>
              {POST_GIFTS.map(gift => (
                <TouchableOpacity
                  key={gift.id}
                  style={styles.giftCard}
                  onPress={() => {
                    if (!giftPostId) return;
                    if (userCoins < gift.coins) {
                      Alert.alert(
                        'Insufficient Coins',
                        'Collect daily login or shop coins to send this gift.',
                      );
                      return;
                    }
                    onSendPostGift(giftPostId, gift.coins, gift.name);
                    setGiftPostId(null);
                  }}
                >
                  <Text style={styles.giftEmoji}>{gift.emoji}</Text>
                  <Text style={styles.giftName}>{gift.name}</Text>
                  <Text style={styles.giftCost}>◈ {gift.coins}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  bellBody: {
    width: 12,
    height: 12,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: '#dfba73',
  },
  bellRim: {
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#dfba73',
  },
  bellDot: {
    width: 4,
    height: 2.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    backgroundColor: '#dfba73',
  },
  dmBox: {
    width: 16,
    height: 13,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#dfba73',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmLine: {
    width: 7,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: '#dfba73',
  },
  dmTail: {
    position: 'absolute',
    bottom: 3,
    left: 5,
    width: 4,
    height: 4,
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#dfba73',
    backgroundColor: '#07070a',
    transform: [{ rotate: '-20deg' }],
  },
  unreadDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: '#00e5ff',
  },
  unreadDotGold: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: '#dfba73',
  },
  commentWrap: {
    width: 18,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  commentBubble: {
    width: 15,
    height: 12,
    borderRadius: 4,
    borderWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  commentTail: {
    position: 'absolute',
    bottom: 0.5,
    left: 3.5,
    width: 4,
    height: 4,
    borderLeftWidth: 1.4,
    borderBottomWidth: 1.4,
    borderColor: 'rgba(255,255,255,0.65)',
    backgroundColor: '#0c0c14',
    transform: [{ rotate: '-25deg' }],
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07070a' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(7, 7, 10, 0.98)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(223, 186, 115, 0.16)',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    minWidth: 66,
  },
  coinDiamond: { color: '#dfba73', fontSize: 11 },
  coinAmount: { color: '#dfba73', fontSize: 12, fontWeight: '900' },
  headerCenter: { alignItems: 'center' },
  headerTitle: {
    color: '#dfba73',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 4,
  },
  headerAccentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  headerLine: {
    width: 14,
    height: 1,
    backgroundColor: 'rgba(223, 186, 115, 0.35)',
  },
  headerSub: {
    color: 'rgba(223, 186, 115, 0.7)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 2,
  },
  headerRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 66,
    justifyContent: 'flex-end',
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#dfba73',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1,
    borderColor: '#07070a',
  },
  headerCountBadgeEmerald: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#00ffaa',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1,
    borderColor: '#07070a',
  },
  headerCountText: {
    color: '#07070a',
    fontSize: 9,
    fontWeight: '900',
  },

  // Sub-tabs
  subTabBar: {
    flexDirection: 'row',
    backgroundColor: '#09090f',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  subTab: {
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
    position: 'relative',
  },
  subTabText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  subTabTextActive: { color: '#dfba73' },
  subTabIndicator: {
    position: 'absolute',
    bottom: 0,
    width: '55%',
    height: 2,
    backgroundColor: '#dfba73',
    borderRadius: 1,
  },

  // Scroll
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },

  // Stories & Live Strip
  liveStripSection: { marginBottom: 2 },
  liveStripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },
  emeraldDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00ffaa',
  },
  liveStripTitle: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  liveStripScroll: { gap: 12 },
  patronCard: { width: 76, alignItems: 'center' },
  addStoryRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  addStoryPlus: { color: '#dfba73', fontSize: 24, fontWeight: '300', marginTop: -2 },
  addStoryPill: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  addStoryPillText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 8,
    fontWeight: '800',
  },
  patronRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    backgroundColor: '#10101a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    position: 'relative',
  },
  patronEmoji: { fontSize: 24 },
  storyLiveTag: {
    position: 'absolute',
    bottom: -4,
    backgroundColor: '#00e5ff',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#07070a',
  },
  storyLiveTagText: {
    color: '#07070a',
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  patronName: { color: '#fff', fontSize: 11, fontWeight: '700' },
  patronRoomPill: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(223, 186, 115, 0.12)',
  },
  patronRoomText: { color: '#dfba73', fontSize: 8, fontWeight: '800' },

  // Filter Pills
  filterRow: { gap: 8, paddingBottom: 2 },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterPillActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderColor: '#dfba73',
  },
  filterPillText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '700',
  },
  filterPillTextActive: { color: '#dfba73', fontWeight: '800' },

  // Anonymous Banner
  anonHeaderBanner: {
    backgroundColor: 'rgba(179, 114, 207, 0.1)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(179, 114, 207, 0.3)',
    padding: 16,
    alignItems: 'center',
  },
  anonBannerTitle: {
    color: '#e3c6f2',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 4,
  },
  anonBannerDesc: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 12,
  },
  anonPostCta: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(179, 114, 207, 0.2)',
    borderWidth: 1,
    borderColor: '#b372cf',
  },
  anonPostCtaText: {
    color: '#f2e1fb',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  // Empty State
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 38,
    paddingHorizontal: 20,
    backgroundColor: '#0c0c14',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.15)',
  },
  emptyEmoji: { fontSize: 32, color: '#dfba73', marginBottom: 10 },
  emptyTitle: { color: '#dfba73', fontSize: 15, fontWeight: '800', marginBottom: 6 },
  emptyDesc: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dfba73',
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
  },
  emptyBtnText: {
    color: '#dfba73',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  // Post Card
  postCard: {
    backgroundColor: '#0c0c14',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.16)',
    padding: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  postCardHighlight: { borderColor: 'rgba(0, 229, 255, 0.35)' },
  postCardAnon: { borderColor: 'rgba(179, 114, 207, 0.3)' },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  authorLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  authorAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(223, 186, 115, 0.1)',
    borderWidth: 1.2,
    borderColor: 'rgba(223, 186, 115, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarAnon: {
    backgroundColor: 'rgba(179, 114, 207, 0.14)',
    borderColor: 'rgba(179, 114, 207, 0.45)',
  },
  authorAvatarEmoji: { fontSize: 20 },
  authorMeta: { flex: 1 },
  authorNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorName: { color: '#fff', fontSize: 14, fontWeight: '800' },
  vipMiniTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: 'rgba(223, 186, 115, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.45)',
  },
  vipMiniText: { color: '#dfba73', fontSize: 8, fontWeight: '900' },
  authorTime: { color: 'rgba(255,255,255,0.38)', fontSize: 11, marginTop: 1 },
  headerActionsRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  followBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(223, 186, 115, 0.12)',
    borderWidth: 1,
    borderColor: '#dfba73',
  },
  followingBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.2)',
  },
  followBtnText: { color: '#dfba73', fontSize: 10, fontWeight: '800' },
  followingBtnText: { color: 'rgba(255,255,255,0.6)' },
  moreBtn: { paddingHorizontal: 6, paddingVertical: 4 },
  moreBtnText: { color: 'rgba(255,255,255,0.45)', fontSize: 18, fontWeight: '700' },

  // Badges
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  moodPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  moodPillText: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '700' },
  roomTagPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.35)',
  },
  roomTagText: { color: '#00e5ff', fontSize: 10, fontWeight: '800' },

  // Post Body
  postText: {
    color: '#f2f2f7',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  mediaBox: {
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    position: 'relative',
  },
  mediaImage: { width: '100%', height: 185, resizeMode: 'cover' },
  highlightOverlayBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(7, 7, 10, 0.88)',
    borderWidth: 1,
    borderColor: '#00e5ff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  highlightOverlayText: {
    color: '#00e5ff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },

  // Polls
  pollContainer: { gap: 8, marginBottom: 12 },
  pollOption: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  pollOptionSelected: { borderColor: '#dfba73' },
  pollFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  pollFillSelected: { backgroundColor: 'rgba(223, 186, 115, 0.18)' },
  pollOptionLabel: { color: '#fff', fontSize: 13, fontWeight: '600', flex: 1 },
  pollOptionLabelSelected: { color: '#dfba73', fontWeight: '800' },
  pollPctText: { color: '#dfba73', fontSize: 12, fontWeight: '900', marginLeft: 8 },
  pollTotalText: { color: 'rgba(255,255,255,0.35)', fontSize: 11 },

  // 5 Ghibli Reactions
  reactionSection: { marginBottom: 12 },
  reactionRow: {
    flexDirection: 'row',
    gap: 7,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  reactionEmoji: { fontSize: 16 },
  tomatoEmoji: { fontSize: 18 },
  reactionCount: { color: 'rgba(255,255,255,0.68)', fontSize: 12, fontWeight: '700' },

  // Footer
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  footerIcon: { color: 'rgba(255,255,255,0.65)', fontSize: 16 },
  footerIconLiked: { color: '#ff4d6d' },
  footerLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 12, fontWeight: '700' },
  footerLabelLiked: { color: '#ff4d6d' },

  // Modals (Comments & Gifts)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: { flex: 1 },
  modalSheet: {
    backgroundColor: '#0c0c14',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1.5,
    borderColor: 'rgba(223, 186, 115, 0.35)',
    padding: 20,
    paddingBottom: 30,
    maxHeight: '75%',
  },
  modalHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(223, 186, 115, 0.4)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    color: '#dfba73',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 14,
  },
  commentsList: { maxHeight: 280, marginBottom: 12 },
  noCommentsText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 24,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 10,
  },
  commentBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(223, 186, 115, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentBadgeText: { fontSize: 15 },
  commentBody: { flex: 1 },
  commentAuthor: { color: '#fff', fontSize: 12, fontWeight: '800', marginBottom: 2 },
  commentTime: { color: 'rgba(255,255,255,0.35)', fontWeight: '500' },
  commentText: { color: 'rgba(255,255,255,0.78)', fontSize: 13, lineHeight: 18 },
  commentLikeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingTop: 2,
  },
  commentLikeHeart: { color: 'rgba(255,255,255,0.4)', fontSize: 14 },
  commentLikeCount: { color: 'rgba(255,255,255,0.45)', fontSize: 10, fontWeight: '700' },
  commentInputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  commentInput: {
    flex: 1,
    backgroundColor: '#141422',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 13,
  },
  commentSendBtn: {
    backgroundColor: '#dfba73',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  commentSendText: {
    color: '#07070a',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  giftBalanceHint: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 16,
  },
  giftGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  giftCard: {
    width: '30%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(223, 186, 115, 0.25)',
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  giftEmoji: { fontSize: 26, marginBottom: 6 },
  giftName: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 4,
  },
  giftCost: { color: '#dfba73', fontSize: 11, fontWeight: '900' },
  subTabAnonText: { color: '#cfa0eb' },
  subTabAnonIndicator: { backgroundColor: '#b372cf' },
  patronRingSeen: { borderColor: 'rgba(255,255,255,0.22)' },
  patronRingGold: { borderColor: '#dfba73' },
  patronNameSeen: { color: 'rgba(255,255,255,0.55)' },
  reactionChipActive: {
    backgroundColor: 'rgba(223, 186, 115, 0.14)',
    borderColor: '#dfba73',
  },
  reactionCountActive: { color: '#f5e1b8', fontWeight: '900' },
  goldTintText: { color: '#dfba73' },
  scrollBottomSpacer: { height: 32 },
  commentLikeHeartActive: { color: '#ff4d6d' },
});
