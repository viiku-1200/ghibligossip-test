/**
 * ═══════════════════════════════════════════════════════
 * GhibliGossip — Main App Entry (Sprint 1)
 * ═══════════════════════════════════════════════════════
 * 5-Tab Bottom Navigation:
 *   🏠 Home (Live Metaverse Hub)
 *   📰 Social Feed
 *   🔍 Discover (Search, Swipe, 1-on-1 Vibe Match)
 *   ➕ Create (action sheet)
 *   ☰ Menu (side drawer)
 *
 * + CharacterSelect after first login
 * + All existing Metaverse room screens preserved
 */

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// ── Auth / Login Screen ──
import LoginScreen from './src/screens/LoginScreen';
import {
  configureGoogleSignIn,
  getCurrentUser,
  refreshSessionFromBackend,
  restoreSession,
  setCurrentUser,
  signOut,
  subscribeCurrentUser,
} from './src/services/authService';
import { ALL_CHARACTERS } from './src/services/userService';

// ── Screens ──
import CharacterSelectScreen from './src/screens/CharacterSelectScreen';
import HomeScreen from './src/screens/HomeScreen';
import SocialFeedScreen from './src/screens/SocialFeedScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import MenuDrawer, { VaultDestination } from './src/components/MenuDrawer';
import VaultHubModal, {
  VaultPreferences,
  VaultScreenTab,
} from './src/components/VaultHubModal';
import CreateActionSheet from './src/components/CreateActionSheet';
import CreatePostModal from './src/components/CreatePostModal';
import DirectMessagesModal from './src/components/DirectMessagesModal';
import NotificationCenterModal from './src/components/NotificationCenterModal';
import {
  ComposerMode,
  FeedPost,
  FeedStory,
  FeedTabType,
  INITIAL_FEED_POSTS,
  INITIAL_STORIES,
  PATRON_DIRECTORY,
  PatronProfile,
  ReactionKey,
} from './src/types/feed';
import {
  buildConversationKey,
  createInitialSeedMessages,
  createInitialSeedNotifications,
  DirectMessageItem,
  NotificationItem,
  SanctuaryInvitePayload,
} from './src/types/social';
import {
  fetchFeedAndStories,
  fetchNotifications,
  fetchThreadMessages,
  markNotificationsReadApi,
  persistFeedPost,
  persistFeedStory,
  pushNotificationApi,
  sendDirectMessageApi,
  syncPostComment,
  syncPostGift,
  syncPostLike,
  syncPostReaction,
  syncPostVote,
  syncStorySeen,
  syncVaultStateApi,
} from './src/services/syncService';
import {
  fetchDiscoverDirectory,
  followPatronApi,
} from './src/services/discoverService';

// ── Real-time Socket Connection ──
import {
  broadcastFeedPost,
  broadcastFeedStory,
  connectSocket,
  disconnectSocket,
  emitDmMessage,
  emitDmTyping,
  offEvent,
  onEvent,
  registerSocketUser,
} from './src/services/socketService';

// ── Luxury UI Navigation Icons ──
import {
  LuxuryHomeIcon,
  LuxuryFeedIcon,
  LuxuryDiscoverIcon,
  LuxuryCreateIcon,
  LuxuryMenuIcon,
} from './src/components/LuxuryNavIcons';

// ── Existing Screens ──
import CreateRoomScreen from './src/screens/CreateRoomScreen';
import LiveRoomScreen from './src/screens/LiveRoomScreen';

// ── Metaverse Screens ──
import GalaVerseEntryScreen from './src/metaverse/GalaVerseEntryScreen';
import RoomListScreen from './src/metaverse/RoomListScreen';
import MainLobbyScreen from './src/metaverse/MainLobbyScreen';
import LaughVaultScreen from './src/metaverse/LaughVaultScreen';
import GalaverseScreen from './src/metaverse/GalaverseScreen';
import LoungeScreen from './src/metaverse/LoungeScreen';
import TruthDareScreen from './src/metaverse/TruthDareScreen';
import FashionRunwayScreen from './src/metaverse/FashionRunwayScreen';
import VipCinemaScreen from './src/metaverse/VipCinemaScreen';
import SpinBottleScreen from './src/metaverse/SpinBottleScreen';

// ── Navigation Types ──
export type RootStackParamList = {
  Login: undefined;
  CharacterSelect: undefined;
  MainTabs: undefined;
  GalaVerseEntry: undefined;
  RoomList: undefined;
  CreateRoom: undefined;
  LiveRoom: { roomId: string; roomData?: any };
  MainLobby: undefined;
  LaughVault: undefined;
  GalaverseDance: undefined;
  TruthDare: undefined;
  FashionRunway: undefined;
  VipCinema: undefined;
  SpinBottle: undefined;
  Lounge: { roomId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

// Bridge allowing CreateRoom stack screen to prepend stage announcements into Social Feed
let pendingStageAnnouncements: FeedPost[] = [];
let stageFeedListener: ((post: FeedPost) => void) | null = null;

const publishStageAnnouncement = (post: FeedPost) => {
  if (stageFeedListener) {
    stageFeedListener(post);
  } else {
    pendingStageAnnouncements = [post, ...pendingStageAnnouncements];
  }
};

// ═══════════════════════════════════════════════════
// ── 5-TAB BOTTOM NAVIGATION COMPONENT ──
// ═══════════════════════════════════════════════════

function MainTabsScreen({ navigation }: any) {
  const currentUser = getCurrentUser();
  const [activeTab, setActiveTab] = useState<string>('home');
  const [activeFeedTab, setActiveFeedTab] = useState<FeedTabType>('forYou');
  const [menuVisible, setMenuVisible] = useState(false);
  const [vaultScreen, setVaultScreen] = useState<VaultScreenTab | null>(null);
  const [createSheetVisible, setCreateSheetVisible] = useState(false);
  const [createPostVisible, setCreatePostVisible] = useState(false);
  const [createPostMode, setCreatePostMode] = useState<ComposerMode>('standard');
  const [dmVisible, setDmVisible] = useState(false);
  const [dmInitialPeer, setDmInitialPeer] = useState<PatronProfile | null>(null);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [typingPeers, setTypingPeers] = useState<Record<string, boolean>>({});

  const [userName, setUserName] = useState<string>(currentUser.name || 'Ghibli Patron');
  const [userBio, setUserBio] = useState<string>(
    currentUser.bio || 'Exploring live 3D sanctuaries, voice salons & twilight gossip.',
  );
  const [vipTier, setVipTier] = useState<string>(currentUser.vipTier || 'NONE');
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>(
    currentUser.selectedCharacter || 'casual_boy',
  );
  const [giftsSentCoins, setGiftsSentCoins] = useState<number>(0);
  const [vaultPrefs, setVaultPrefs] = useState<VaultPreferences>({
    maskedDefault: false,
    autoMuteOnEntry: false,
    liveAlerts: true,
    showOnRadar: true,
  });

  const [feedPosts, setFeedPosts] = useState<FeedPost[]>(() => {
    if (pendingStageAnnouncements.length > 0) {
      const drained = [...pendingStageAnnouncements];
      pendingStageAnnouncements = [];
      return [...drained, ...INITIAL_FEED_POSTS];
    }
    return INITIAL_FEED_POSTS;
  });
  const [stories, setStories] = useState<FeedStory[]>(INITIAL_STORIES);
  const [dmMessages, setDmMessages] = useState<DirectMessageItem[]>(() =>
    createInitialSeedMessages(currentUser._id, currentUser.name || 'Ghibli Patron'),
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    createInitialSeedNotifications(currentUser._id),
  );
  const [userCoins, setUserCoins] = useState<number>(() => currentUser.coins ?? 500);
  const [followedMap, setFollowedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    INITIAL_FEED_POSTS.forEach(p => {
      if (!p.isAnonymous && p.isFollowing) {
        initial[p.authorId] = true;
      }
    });
    return initial;
  });
  const followedMapRef = useRef<Record<string, boolean>>(followedMap);
  followedMapRef.current = followedMap;

  const followingCount = useMemo(
    () => Object.values(followedMap).filter(Boolean).length,
    [followedMap],
  );
  const savedCount = useMemo(
    () => feedPosts.filter(p => p.isBookmarked).length,
    [feedPosts],
  );
  const userHandle = useMemo(() => {
    if (currentUser.username) {
      return currentUser.username.startsWith('@')
        ? currentUser.username
        : `@${currentUser.username}`;
    }
    const clean = (userName || 'patron').toLowerCase().replace(/[^a-z0-9]/g, '');
    return `@${clean || 'patron'}`;
  }, [currentUser.username, userName]);

  const syncedFeedPosts = useMemo(
    () =>
      feedPosts.map(p =>
        p.isAnonymous
          ? p
          : { ...p, isFollowing: Boolean(followedMap[p.authorId]) },
      ),
    [feedPosts, followedMap],
  );

  const unreadDmCount = useMemo(
    () =>
      dmMessages.filter(
        m => m.recipientId === currentUser._id && !m.readBy.includes(currentUser._id),
      ).length,
    [dmMessages, currentUser._id],
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter(n => !n.isRead).length,
    [notifications],
  );

  useEffect(() => {
    stageFeedListener = (post: FeedPost) => {
      setFeedPosts(prev => [post, ...prev]);
    };

    connectSocket();
    registerSocketUser(currentUser._id);

    const handleIncomingPost = (incomingPost: FeedPost) => {
      if (!incomingPost?.id) return;
      setFeedPosts(prev =>
        prev.some(p => p.id === incomingPost.id) ? prev : [incomingPost, ...prev],
      );
    };

    const handleUpdatedPost = (updatedPost: FeedPost) => {
      if (!updatedPost?.id) return;
      setFeedPosts(prev =>
        prev.map(p => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p)),
      );
    };

    const handleIncomingStory = (incomingStory: FeedStory) => {
      if (!incomingStory?.id) return;
      setStories(prev =>
        prev.some(s => s.id === incomingStory.id) ? prev : [incomingStory, ...prev],
      );
    };

    const handleIncomingDm = (incomingMsg: DirectMessageItem) => {
      if (!incomingMsg?.id) return;
      setDmMessages(prev =>
        prev.some(m => m.id === incomingMsg.id) ? prev : [...prev, incomingMsg],
      );
    };

    const handleDmTyping = (payload: { senderId?: string; isTyping?: boolean }) => {
      if (!payload?.senderId) return;
      setTypingPeers(prev => ({
        ...prev,
        [payload.senderId!]: Boolean(payload.isTyping),
      }));
    };

    const handleIncomingNotification = (incomingNotif: NotificationItem) => {
      if (!incomingNotif?.id) return;
      setNotifications(prev =>
        prev.some(n => n.id === incomingNotif.id) ? prev : [incomingNotif, ...prev],
      );
    };

    const handleFollowSync = (payload: { targetId?: string; isFollowing?: boolean }) => {
      if (!payload?.targetId) return;
      setFollowedMap(prev => ({
        ...prev,
        [payload.targetId!]: Boolean(payload.isFollowing),
      }));
    };

    onEvent('feed-post-created', handleIncomingPost);
    onEvent('feed-post-updated', handleUpdatedPost);
    onEvent('feed-story-created', handleIncomingStory);
    onEvent('dm-received', handleIncomingDm);
    onEvent('dm-typing', handleDmTyping);
    onEvent('notification-received', handleIncomingNotification);
    onEvent('user-follow-sync', handleFollowSync);

    let active = true;
    (async () => {
      const [remoteFeed, remoteNotifs, remoteDiscover] = await Promise.all([
        fetchFeedAndStories(),
        fetchNotifications(),
        fetchDiscoverDirectory(),
      ]);
      if (!active) return;

      if (remoteFeed?.posts && remoteFeed.posts.length > 0) {
        setFeedPosts(prev => {
          const remoteIds = new Set(remoteFeed.posts.map(p => p.id));
          return [...remoteFeed.posts, ...prev.filter(p => !remoteIds.has(p.id))];
        });
      }
      if (remoteFeed?.stories && remoteFeed.stories.length > 0) {
        setStories(prev => {
          const remoteIds = new Set(remoteFeed.stories.map(s => s.id));
          return [...remoteFeed.stories, ...prev.filter(s => !remoteIds.has(s.id))];
        });
      }
      if (remoteNotifs && remoteNotifs.length > 0) {
        setNotifications(prev => {
          const remoteIds = new Set(remoteNotifs.map(n => n.id));
          return [...remoteNotifs, ...prev.filter(n => !remoteIds.has(n.id))];
        });
      }
      if (remoteDiscover?.followingIds && remoteDiscover.followingIds.length > 0) {
        setFollowedMap(prev => {
          const next = { ...prev };
          remoteDiscover.followingIds.forEach(id => {
            next[id] = true;
          });
          return next;
        });
      }
    })();

    const unsubUser = subscribeCurrentUser(updated => {
      if (!updated) return;
      if (updated.name) setUserName(updated.name);
      if (updated.bio !== undefined) setUserBio(updated.bio || '');
      if (updated.vipTier) setVipTier(updated.vipTier);
      if (updated.selectedCharacter) setSelectedCharacterId(updated.selectedCharacter);
      if (typeof updated.coins === 'number') setUserCoins(updated.coins);
    });

    return () => {
      active = false;
      unsubUser();
      stageFeedListener = null;
      offEvent('feed-post-created', handleIncomingPost);
      offEvent('feed-post-updated', handleUpdatedPost);
      offEvent('feed-story-created', handleIncomingStory);
      offEvent('dm-received', handleIncomingDm);
      offEvent('dm-typing', handleDmTyping);
      offEvent('notification-received', handleIncomingNotification);
      offEvent('user-follow-sync', handleFollowSync);
    };
  }, [currentUser._id]);
  const sessionAnonAlias = useMemo(() => {
    const seed = (currentUser._id || 'spirit')
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return `Masked Spirit #${100 + (seed % 899)}`;
  }, [currentUser._id]);
  const isGuest =
    !currentUser ||
    currentUser._id?.startsWith('guest_') ||
    currentUser._id?.startsWith('host_') ||
    currentUser.googleId?.startsWith('guest_');

  // ── Room navigation handler ──
  const handleJoinRoom = useCallback((roomId: string, roomName: string, roomData?: any) => {
    switch (roomId) {
      case 'lobby':
        navigation.navigate('MainLobby');
        break;
      case 'comedy':
        navigation.navigate('LaughVault');
        break;
      case 'dance':
        navigation.navigate('GalaverseDance');
        break;
      case 'truthdare':
        navigation.navigate('TruthDare');
        break;
      case 'runway':
        navigation.navigate('FashionRunway');
        break;
      case 'vip':
        navigation.navigate('VipCinema');
        break;
      case 'spinbottle':
        navigation.navigate('SpinBottle');
        break;
      case 'acoustic':
      case 'dj':
        navigation.navigate('Lounge', { roomId });
        break;
      default:
        // Dynamic/community room
        navigation.navigate('LiveRoom', { roomId, roomData });
        break;
    }
  }, [navigation]);

  const handleRequestGoogleSignIn = useCallback(() => {
    const buttons: any[] = [
      { text: 'Not Now', style: 'cancel' },
      {
        text: 'Google Sign-In',
        onPress: () =>
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          }),
      },
    ];

    if (__DEV__) {
      buttons.unshift({
        text: 'Test Mode',
        onPress: () => navigation.navigate('CreateRoom'),
      });
    }

    Alert.alert(
      'Members Only',
      'Guest patrons can explore sanctuaries and browse the feed. Sign in with Google to host your own live stage and earn gifts.',
      buttons,
    );
  }, [navigation]);

  const handleCreateRoom = useCallback(() => {
    if (isGuest) {
      handleRequestGoogleSignIn();
      return;
    }
    navigation.navigate('CreateRoom');
  }, [navigation, isGuest, handleRequestGoogleSignIn]);

  const handleMenuNavigate = useCallback((screen: VaultDestination) => {
    if (screen === 'FindUsers') {
      setActiveTab('discover');
      return;
    }
    setVaultScreen(screen);
  }, []);

  const handleUpdateProfile = useCallback(
    (patch: { name?: string; bio?: string; selectedCharacterId?: string }) => {
      const latest = getCurrentUser();
      const nextName = patch.name !== undefined ? patch.name : userName;
      const nextBio = patch.bio !== undefined ? patch.bio : userBio;
      const nextChar =
        patch.selectedCharacterId !== undefined
          ? patch.selectedCharacterId
          : selectedCharacterId;

      setUserName(nextName);
      setUserBio(nextBio);
      setSelectedCharacterId(nextChar);
      setCurrentUser({
        ...latest,
        name: nextName,
        bio: nextBio,
        selectedCharacter: nextChar,
        hasSelectedCharacter: true,
      });
      syncVaultStateApi({
        name: nextName,
        bio: nextBio,
        selectedCharacter: nextChar,
      }).catch(() => {});
    },
    [userName, userBio, selectedCharacterId],
  );

  const handleAddCoins = useCallback((amount: number, reason: string) => {
    const latest = getCurrentUser();
    setUserCoins(prev => {
      const next = prev + amount;
      setCurrentUser({ ...latest, coins: next });
      syncVaultStateApi({ coins: next }).catch(() => {});
      return next;
    });
    Alert.alert('Vault Credited ✧', `+${amount} ◈ Coins added (${reason}).`);
  }, []);

  const handleUpgradeVip = useCallback(
    (tier: 'SILVER' | 'GOLD' | 'DIAMOND', cost: number) => {
      if (userCoins < cost) return false;
      const latest = getCurrentUser();
      const nextCoins = userCoins - cost;
      setUserCoins(nextCoins);
      setVipTier(tier);
      setCurrentUser({
        ...latest,
        coins: nextCoins,
        vipTier: tier,
        isVip: true,
      });
      syncVaultStateApi({ coins: nextCoins, vipTier: tier }).catch(() => {});
      Alert.alert(
        `${tier} VIP Activated ✧`,
        `You unlocked ${tier} privileges and personas inside The Vault!`,
      );
      return true;
    },
    [userCoins],
  );

  const handleLogout = useCallback(() => {
    signOut().catch(() => {});
    disconnectSocket();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  }, [navigation]);

  // ── Feed Interaction Handlers ──
  const handleToggleLike = useCallback((postId: string) => {
    setFeedPosts(prev =>
      prev.map(p =>
        p.id === postId
          ? {
              ...p,
              isLiked: !p.isLiked,
              likes: p.isLiked ? Math.max(0, p.likes - 1) : p.likes + 1,
            }
          : p,
      ),
    );
    syncPostLike(postId).catch(() => {});
  }, []);

  const handleToggleBookmark = useCallback((postId: string) => {
    setFeedPosts(prev =>
      prev.map(p =>
        p.id === postId ? { ...p, isBookmarked: !p.isBookmarked } : p,
      ),
    );
  }, []);

  const handleToggleFollow = useCallback(
    (authorId: string) => {
      const nextFollow = !followedMapRef.current[authorId];
      followedMapRef.current = { ...followedMapRef.current, [authorId]: nextFollow };
      setFollowedMap(prev => ({ ...prev, [authorId]: nextFollow }));

      followPatronApi(authorId, nextFollow)
        .then(res => {
          if (!res?.success && nextFollow) {
            return pushNotificationApi({
              recipientId: authorId,
              type: 'follow',
              title: `${userName} followed you`,
              body: 'Tap to inspect their Sanctuary profile',
              targetId: currentUser._id,
            });
          }
          return null;
        })
        .catch(() => {
          if (nextFollow) {
            pushNotificationApi({
              recipientId: authorId,
              type: 'follow',
              title: `${userName} followed you`,
              body: 'Tap to inspect their Sanctuary profile',
              targetId: currentUser._id,
            }).catch(() => {});
          }
        });
    },
    [userName, currentUser._id],
  );

  const handleVotePoll = useCallback((postId: string, optionId: string) => {
    setFeedPosts(prev =>
      prev.map(p => {
        if (p.id !== postId || !p.pollOptions || p.votedOptionId) return p;
        return {
          ...p,
          votedOptionId: optionId,
          pollOptions: p.pollOptions.map(opt =>
            opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt,
          ),
        };
      }),
    );
    syncPostVote(postId, optionId).catch(() => {});
  }, []);

  const handleReactPost = useCallback(
    (postId: string, key: ReactionKey) => {
      setFeedPosts(prev =>
        prev.map(p => {
          if (p.id !== postId) return p;
          const prevKey = p.userReaction || null;
          const nextReactions = { ...p.reactions };

          if (prevKey === key) {
            nextReactions[key] = Math.max(0, nextReactions[key] - 1);
            return { ...p, userReaction: null, reactions: nextReactions };
          }

          if (prevKey) {
            nextReactions[prevKey] = Math.max(0, nextReactions[prevKey] - 1);
          }
          nextReactions[key] = nextReactions[key] + 1;
          return { ...p, userReaction: key, reactions: nextReactions };
        }),
      );
      syncPostReaction(postId, key).catch(() => {});
    },
    [],
  );

  const handleAddComment = useCallback(
    (postId: string, text: string, isAnonymousPost: boolean) => {
      const user = getCurrentUser();
      const charEmoji =
        ALL_CHARACTERS.find(c => c.id === user.selectedCharacter)?.emoji || '✨';
      const authorDisplay = isAnonymousPost ? sessionAnonAlias : user.name;
      const authorBadge = isAnonymousPost ? '🎭' : charEmoji;
      setFeedPosts(prev =>
        prev.map(p =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: 'c_' + Date.now(),
                    authorName: authorDisplay,
                    authorBadge,
                    text,
                    timeAgo: 'Just now',
                    likes: 0,
                    isLiked: false,
                  },
                ],
              }
            : p,
        ),
      );
      syncPostComment(postId, text, authorDisplay, authorBadge).catch(() => {});
    },
    [sessionAnonAlias],
  );

  const handleToggleCommentLike = useCallback(
    (postId: string, commentId: string) => {
      setFeedPosts(prev =>
        prev.map(p =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.map(c =>
                  c.id === commentId
                    ? {
                        ...c,
                        isLiked: !c.isLiked,
                        likes: c.isLiked
                          ? Math.max(0, c.likes - 1)
                          : c.likes + 1,
                      }
                    : c,
                ),
              }
            : p,
        ),
      );
    },
    [],
  );

  const handleSendPostGift = useCallback(
    (postId: string, coins: number, giftName: string) => {
      const latest = getCurrentUser();
      setUserCoins(prev => {
        const next = Math.max(0, prev - coins);
        setCurrentUser({ ...latest, coins: next });
        return next;
      });
      setGiftsSentCoins(prev => prev + coins);
      setFeedPosts(prev =>
        prev.map(p =>
          p.id === postId ? { ...p, giftsCoins: p.giftsCoins + coins } : p,
        ),
      );
      syncPostGift(postId, coins, giftName).catch(() => {});
      Alert.alert('Gift Bestowed ✧', `You sent ${giftName} (◈ ${coins} coins).`);
    },
    [],
  );

  const handleBestowPatronGift = useCallback(
    (coins: number, patronName: string, giftName: string) => {
      const latest = getCurrentUser();
      setUserCoins(prev => {
        const next = Math.max(0, prev - coins);
        setCurrentUser({ ...latest, coins: next });
        syncVaultStateApi({ coins: next }).catch(() => {});
        return next;
      });
      setGiftsSentCoins(prev => prev + coins);
      Alert.alert(
        'Gift Bestowed ✧',
        `You sent ${giftName} (◈ ${coins} coins) to ${patronName}.`,
      );
    },
    [],
  );

  const handleHidePost = useCallback((postId: string) => {
    setFeedPosts(prev => prev.filter(p => p.id !== postId));
  }, []);

  const handleDeletePost = useCallback((postId: string) => {
    setFeedPosts(prev => prev.filter(p => p.id !== postId));
  }, []);

  const handlePublishPost = useCallback((newPost: FeedPost) => {
    setFeedPosts(prev => [newPost, ...prev]);
    broadcastFeedPost(newPost);
    persistFeedPost(newPost).catch(() => {});
    setActiveTab('social');
    setActiveFeedTab(newPost.isAnonymous ? 'anonymous' : 'forYou');
  }, []);

  const handlePublishStory = useCallback((newStory: FeedStory) => {
    setStories(prev => [newStory, ...prev]);
    broadcastFeedStory(newStory);
    persistFeedStory(newStory).catch(() => {});
    setActiveTab('social');
    setActiveFeedTab('forYou');
    Alert.alert('Story Published ✧', 'Your 24h story is now live in the top Stories ring.');
  }, []);

  const handleMarkStorySeen = useCallback((storyId: string) => {
    setStories(prev =>
      prev.map(s => (s.id === storyId ? { ...s, isSeen: true } : s)),
    );
    syncStorySeen(storyId).catch(() => {});
  }, []);

  const handleOpenComposer = useCallback((mode: ComposerMode = 'standard') => {
    setCreatePostMode(mode);
    setCreatePostVisible(true);
  }, []);

  const handleOpenDMs = useCallback((initialPeer?: PatronProfile | null) => {
    setDmInitialPeer(initialPeer || null);
    setDmVisible(true);
  }, []);

  const handleSelectDmThread = useCallback(
    async (peerId: string) => {
      const convId = buildConversationKey(currentUser._id, peerId);
      setDmMessages(prev =>
        prev.map(m =>
          m.conversationId === convId && !m.readBy.includes(currentUser._id)
            ? { ...m, readBy: [...m.readBy, currentUser._id] }
            : m,
        ),
      );
      const remoteMsgs = await fetchThreadMessages(peerId);
      if (remoteMsgs && remoteMsgs.length > 0) {
        setDmMessages(prev => {
          const remoteIds = new Set(remoteMsgs.map(m => m.id));
          return [...prev.filter(m => m.conversationId !== convId || !remoteIds.has(m.id)), ...remoteMsgs];
        });
      }
    },
    [currentUser._id],
  );

  const handleSendDmMessage = useCallback(
    (params: {
      peer: PatronProfile;
      text: string;
      kind: 'text' | 'room_invite';
      roomInvite?: SanctuaryInvitePayload;
    }) => {
      const latest = getCurrentUser();
      const charEmoji =
        ALL_CHARACTERS.find(c => c.id === latest.selectedCharacter)?.emoji || '✨';
      const newMsg: DirectMessageItem = {
        id: `dm_${Date.now()}_${Math.floor(100 + Math.random() * 899)}`,
        conversationId: buildConversationKey(latest._id, params.peer.id),
        senderId: latest._id,
        senderName: userName,
        senderHandle: userHandle,
        senderEmoji: charEmoji,
        senderVipTier: vipTier,
        recipientId: params.peer.id,
        recipientName: params.peer.name,
        recipientHandle: params.peer.handle,
        recipientEmoji: params.peer.emoji,
        recipientVipTier: params.peer.vipTier,
        kind: params.kind,
        text: params.text,
        roomInvite: params.roomInvite,
        readBy: [latest._id],
        timeAgo: 'Just now',
        createdAt: new Date().toISOString(),
      };

      setDmMessages(prev => [...prev, newMsg]);
      emitDmMessage(newMsg);
      sendDirectMessageApi({
        id: newMsg.id,
        senderId: newMsg.senderId,
        senderName: newMsg.senderName,
        senderHandle: newMsg.senderHandle,
        senderEmoji: newMsg.senderEmoji,
        senderVipTier: newMsg.senderVipTier,
        recipientId: newMsg.recipientId,
        recipientName: newMsg.recipientName,
        recipientHandle: newMsg.recipientHandle,
        recipientEmoji: newMsg.recipientEmoji,
        recipientVipTier: newMsg.recipientVipTier,
        kind: params.kind,
        text: params.text,
        roomInvite: params.roomInvite,
      }).catch(() => {});
    },
    [userName, userHandle, vipTier],
  );

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    markNotificationsReadApi().catch(() => {});
  }, []);

  const handlePressNotification = useCallback(
    (item: NotificationItem) => {
      setNotifications(prev =>
        prev.map(n => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      markNotificationsReadApi(item.id).catch(() => {});
      setNotificationsVisible(false);

      if (item.roomTag) {
        handleJoinRoom(item.roomTag.id, item.roomTag.name);
        return;
      }

      if (item.type === 'dm') {
        const entry = PATRON_DIRECTORY[item.actorId];
        const targetPeer: PatronProfile = entry
          ? { ...entry, isFollowing: Boolean(followedMap[entry.id]) }
          : {
              id: item.actorId,
              name: item.actorName,
              handle: item.actorHandle || '@patron',
              emoji: item.actorEmoji || '✨',
              vipTier: 'NONE',
              bio: 'GhibliGossip Sanctuary Patron',
              favRooms: ['The Galaxy Lobby'],
              followers: 10,
              following: 12,
              giftsReceived: 40,
            };
        handleOpenDMs(targetPeer);
        return;
      }

      setActiveTab('social');
    },
    [followedMap, handleJoinRoom, handleOpenDMs],
  );

  // ── Render active tab content ──
  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            onJoinRoom={handleJoinRoom}
            onCreateRoom={handleCreateRoom}
          />
        );

      case 'social':
        return (
          <SocialFeedScreen
            posts={syncedFeedPosts}
            stories={stories}
            activeFeedTab={activeFeedTab}
            onChangeFeedTab={setActiveFeedTab}
            onJoinRoom={handleJoinRoom}
            onOpenComposer={handleOpenComposer}
            onMarkStorySeen={handleMarkStorySeen}
            onToggleLike={handleToggleLike}
            onToggleBookmark={handleToggleBookmark}
            onToggleFollow={handleToggleFollow}
            onVotePoll={handleVotePoll}
            onReactPost={handleReactPost}
            onAddComment={handleAddComment}
            onToggleCommentLike={handleToggleCommentLike}
            onSendPostGift={handleSendPostGift}
            onHidePost={handleHidePost}
            onDeletePost={handleDeletePost}
            userCoins={userCoins}
            unreadNotificationsCount={unreadNotificationsCount}
            unreadDmCount={unreadDmCount}
            onOpenNotifications={() => setNotificationsVisible(true)}
            onOpenDMs={handleOpenDMs}
          />
        );

      case 'discover':
        return (
          <DiscoverScreen
            followedMap={followedMap}
            userCoins={userCoins}
            onToggleFollow={handleToggleFollow}
            onJoinRoom={handleJoinRoom}
            onBestowPatronGift={handleBestowPatronGift}
            onOpenDMs={handleOpenDMs}
          />
        );

      default:
        return null;
    }
  };

  const tabs = [
    { id: 'home', label: 'WORLDS', renderIcon: (active: boolean) => <LuxuryHomeIcon active={active} /> },
    { id: 'social', label: 'FEED', renderIcon: (active: boolean) => <LuxuryFeedIcon active={active} /> },
    { id: 'create', label: 'CREATE', renderIcon: () => <LuxuryCreateIcon /> },
    { id: 'discover', label: 'DISCOVER', renderIcon: (active: boolean) => <LuxuryDiscoverIcon active={active} /> },
    { id: 'menu', label: 'VAULT', renderIcon: (active: boolean) => <LuxuryMenuIcon active={active} /> },
  ];

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="light-content" />

      {/* Active Tab Content */}
      <View style={styles.contentArea}>
        {renderContent()}
      </View>

      {/* ═══ LUXURY 5-TAB BOTTOM BAR ═══ */}
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isCenter = tab.id === 'create';
          const isMenu = tab.id === 'menu';

          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, isCenter && styles.tabCenter]}
              onPress={() => {
                if (isMenu) {
                  setMenuVisible(true);
                } else if (isCenter) {
                  setCreateSheetVisible(true);
                } else {
                  setActiveTab(tab.id);
                }
              }}
              activeOpacity={0.7}
            >
              {isCenter ? (
                <View style={styles.createWrapper}>
                  {tab.renderIcon(false)}
                </View>
              ) : (
                <>
                  <View style={styles.tabIconWrapper}>
                    {tab.renderIcon(isActive)}
                  </View>
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                    {tab.label}
                  </Text>
                  {isActive && <View style={styles.tabActiveIndicator} />}
                </>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Center "+" Create Action Sheet */}
      <CreateActionSheet
        visible={createSheetVisible}
        isGuest={isGuest}
        onClose={() => setCreateSheetVisible(false)}
        onCreateRoom={handleCreateRoom}
        onCreatePost={() =>
          handleOpenComposer(vaultPrefs.maskedDefault ? 'anonymous' : 'standard')
        }
        onCreateStory={() => handleOpenComposer('story')}
        onCreatePoll={() => handleOpenComposer('poll')}
        onCreateAnonymous={() => handleOpenComposer('anonymous')}
        onRequestGoogleSignIn={handleRequestGoogleSignIn}
      />

      {/* Create Post / Story / Poll / Anonymous Confession Modal */}
      <CreatePostModal
        visible={createPostVisible}
        initialMode={createPostMode}
        onClose={() => setCreatePostVisible(false)}
        onPublish={handlePublishPost}
        onPublishStory={handlePublishStory}
      />

      {/* Menu Drawer Overlay */}
      <MenuDrawer
        visible={menuVisible}
        userName={userName}
        userHandle={userHandle}
        vipTier={vipTier}
        selectedCharacterId={selectedCharacterId}
        userCoins={userCoins}
        followingCount={followingCount}
        savedCount={savedCount}
        isGuest={isGuest}
        onClose={() => setMenuVisible(false)}
        onNavigate={handleMenuNavigate}
        onLogout={handleLogout}
      />

      {/* Full Interactive Vault Hub Modal */}
      <VaultHubModal
        visible={Boolean(vaultScreen)}
        activeTab={vaultScreen || 'Profile'}
        onChangeTab={tab => setVaultScreen(tab)}
        onClose={() => setVaultScreen(null)}
        userId={currentUser._id}
        userName={userName}
        userHandle={userHandle}
        userBio={userBio}
        vipTier={vipTier}
        selectedCharacterId={selectedCharacterId}
        userCoins={userCoins}
        giftsSentCoins={giftsSentCoins}
        isGuest={isGuest}
        feedPosts={syncedFeedPosts}
        followedMap={followedMap}
        preferences={vaultPrefs}
        onUpdatePreferences={setVaultPrefs}
        onUpdateProfile={handleUpdateProfile}
        onAddCoins={handleAddCoins}
        onUpgradeVip={handleUpgradeVip}
        onToggleFollow={handleToggleFollow}
        onToggleBookmark={handleToggleBookmark}
        onJoinRoom={handleJoinRoom}
        onOpenComposer={() =>
          handleOpenComposer(vaultPrefs.maskedDefault ? 'anonymous' : 'standard')
        }
        onLogout={handleLogout}
      />

      {/* Obsidian Direct Messages & Sanctuary Invite Modal */}
      <DirectMessagesModal
        visible={dmVisible}
        currentUserId={currentUser._id}
        messages={dmMessages}
        initialPeer={dmInitialPeer}
        typingPeers={typingPeers}
        onClose={() => setDmVisible(false)}
        onSelectThread={handleSelectDmThread}
        onSendMessage={handleSendDmMessage}
        onTypingChange={(peerId, isTyping) =>
          emitDmTyping(peerId, currentUser._id, isTyping)
        }
        onJoinRoom={handleJoinRoom}
      />

      {/* Live Notification Center Modal */}
      <NotificationCenterModal
        visible={notificationsVisible}
        notifications={notifications}
        onClose={() => setNotificationsVisible(false)}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onPressNotification={handlePressNotification}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════
// ── SCREEN WRAPPERS (preserved from original) ──
// ═══════════════════════════════════════════════════

function LoginWrapper({ navigation }: any) {
  return (
    <LoginScreen
      onLoginSuccess={(user: any, isNewUser: boolean) => {
        connectSocket();
        if (user?._id) {
          registerSocketUser(user._id);
        }

        if (isNewUser) {
          // New user → character selection first
          navigation.reset({
            index: 0,
            routes: [{ name: 'CharacterSelect' }],
          });
        } else {
          // Returning user → Grand Entrance Gate!
          navigation.reset({
            index: 0,
            routes: [{ name: 'GalaVerseEntry' }],
          });
        }
      }}
    />
  );
}

function CharacterSelectWrapper({ navigation }: any) {
  return (
    <CharacterSelectScreen
      onCharacterSelected={(_characterId: string) => {
        // Character chosen → Proceed through the Golden Entrance Gate!
        navigation.reset({
          index: 0,
          routes: [{ name: 'GalaVerseEntry' }],
        });
      }}
    />
  );
}

function GalaVerseEntryWrapper({ navigation }: any) {
  return (
    <GalaVerseEntryScreen
      onEnterBackstage={() => {
        // Enter the live 5-tab metaverse hub!
        navigation.navigate('MainTabs');
      }}
      onCreateRoom={() => navigation.navigate('CreateRoom')}
      onBack={() => {
        if (navigation.canGoBack()) {
          navigation.goBack();
        }
      }}
    />
  );
}

function MainLobbyWrapper({ navigation }: any) {
  return (
    <MainLobbyScreen
      onBack={() => navigation.goBack()}
      onShowRooms={() => navigation.navigate('RoomList')}
    />
  );
}

function LaughVaultWrapper({ navigation }: any) {
  return <LaughVaultScreen onBack={() => navigation.goBack()} />;
}

function GalaverseDanceWrapper({ navigation }: any) {
  return <GalaverseScreen onBack={() => navigation.goBack()} />;
}

function TruthDareWrapper({ navigation }: any) {
  return <TruthDareScreen onBack={() => navigation.goBack()} />;
}

function FashionRunwayWrapper({ navigation }: any) {
  return <FashionRunwayScreen onBack={() => navigation.goBack()} />;
}

function VipCinemaWrapper({ navigation }: any) {
  return <VipCinemaScreen onBack={() => navigation.goBack()} />;
}

function SpinBottleWrapper({ navigation }: any) {
  return <SpinBottleScreen onBack={() => navigation.goBack()} />;
}

function CreateRoomWrapper({ navigation }: any) {
  return (
    <CreateRoomScreen
      onRoomCreated={(room: any) => {
        navigation.replace('LiveRoom', { roomId: room._id, roomData: room });
      }}
      onAnnounceToFeed={publishStageAnnouncement}
      onBack={() => navigation.goBack()}
    />
  );
}

function LiveRoomWrapper({ navigation, route }: any) {
  return (
    <LiveRoomScreen
      roomId={route.params?.roomId}
      roomData={route.params?.roomData}
      onBack={() => navigation.goBack()}
    />
  );
}

function LoungeWrapper({ navigation, route }: any) {
  return (
    <LoungeScreen
      roomId={route.params?.roomId || 'acoustic'}
      onBack={() => navigation.goBack()}
    />
  );
}

// Legacy RoomList wrapper (kept for backward compatibility)
function RoomListWrapper({ navigation }: any) {
  return (
    <RoomListScreen
      onJoinRoom={(roomId: string, roomName: string, roomData?: any) => {
        switch (roomId) {
          case 'lobby': navigation.navigate('MainLobby'); break;
          case 'comedy': navigation.navigate('LaughVault'); break;
          case 'dance': navigation.navigate('GalaverseDance'); break;
          case 'truthdare': navigation.navigate('TruthDare'); break;
          case 'runway': navigation.navigate('FashionRunway'); break;
          case 'vip': navigation.navigate('VipCinema'); break;
          case 'spinbottle': navigation.navigate('SpinBottle'); break;
          case 'acoustic':
          case 'dj': navigation.navigate('Lounge', { roomId }); break;
          default: navigation.navigate('LiveRoom', { roomId, roomData }); break;
        }
      }}
      onCreateRoom={() => navigation.navigate('CreateRoom')}
      onBack={() => navigation.goBack()}
    />
  );
}

// ═══════════════════════════════════════════════════
// ── APP ROOT ──
// ═══════════════════════════════════════════════════

export default function App() {
  const [bootState, setBootState] = useState<{
    ready: boolean;
    initialRoute: keyof RootStackParamList;
  }>({
    ready: false,
    initialRoute: 'Login',
  });

  useEffect(() => {
    let active = true;
    configureGoogleSignIn();

    (async () => {
      const restored = await restoreSession();
      if (!active) return;

      if (restored.restored && restored.user) {
        connectSocket();
        registerSocketUser(restored.user._id);

        const needsCharacter =
          !restored.isGuest &&
          !restored.user.hasSelectedCharacter &&
          !restored.user.selectedCharacter;

        setBootState({
          ready: true,
          initialRoute: needsCharacter ? 'CharacterSelect' : 'MainTabs',
        });

        if (!restored.isGuest) {
          refreshSessionFromBackend()
            .then(refreshRes => {
              if (!active) return;
              if (refreshRes.status === 'invalid') {
                disconnectSocket();
                if (navigationRef.isReady()) {
                  navigationRef.reset({
                    index: 0,
                    routes: [{ name: 'Login' }],
                  });
                }
              }
            })
            .catch(() => {});
        }
        return;
      }

      setBootState({ ready: true, initialRoute: 'Login' });
    })();

    return () => {
      active = false;
    };
  }, []);

  if (!bootState.ready) {
    return (
      <View style={styles.bootSplash}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.bootEyebrow}>SANCTUARY EDITION</Text>
        <Text style={styles.bootTitle}>GHIBLI GOSSIP</Text>
        <ActivityIndicator
          color="#dfba73"
          size="small"
          style={styles.bootSpinner}
        />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar barStyle="light-content" />
      <Stack.Navigator
        initialRouteName={bootState.initialRoute}
        screenOptions={{
          headerShown: false,
          animation: 'fade_from_bottom',
          contentStyle: { backgroundColor: '#000' },
        }}
      >
        {/* Auth Flow */}
        <Stack.Screen name="Login" component={LoginWrapper} />
        <Stack.Screen name="CharacterSelect" component={CharacterSelectWrapper} />

        {/* The Golden Entrance Gate */}
        <Stack.Screen name="GalaVerseEntry" component={GalaVerseEntryWrapper} />

        {/* Main App (5-Tab Navigation) */}
        <Stack.Screen name="MainTabs" component={MainTabsScreen} />

        {/* Room Screens (overlay on top of tabs) */}
        <Stack.Screen name="RoomList" component={RoomListWrapper} />
        <Stack.Screen name="CreateRoom" component={CreateRoomWrapper} />
        <Stack.Screen name="LiveRoom" component={LiveRoomWrapper} />
        <Stack.Screen name="MainLobby" component={MainLobbyWrapper} />
        <Stack.Screen name="LaughVault" component={LaughVaultWrapper} />
        <Stack.Screen name="GalaverseDance" component={GalaverseDanceWrapper} />
        <Stack.Screen name="TruthDare" component={TruthDareWrapper} />
        <Stack.Screen name="FashionRunway" component={FashionRunwayWrapper} />
        <Stack.Screen name="VipCinema" component={VipCinemaWrapper} />
        <Stack.Screen name="SpinBottle" component={SpinBottleWrapper} />
        <Stack.Screen name="Lounge" component={LoungeWrapper} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ═══════════════════════════════════════════════════
// ── STYLES ──
// ═══════════════════════════════════════════════════

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#080808',
  },
  contentArea: {
    flex: 1,
  },

  // 5-Tab Bottom Bar (Luxury Design)
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(8, 8, 12, 0.97)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(223, 186, 115, 0.2)',
    paddingBottom: 24,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 14,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 4,
    position: 'relative',
  },
  tabCenter: {
    marginTop: -16,
  },
  tabIconWrapper: {
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabLabel: {
    color: 'rgba(255, 255, 255, 0.35)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  tabLabelActive: {
    color: '#dfba73',
    fontWeight: '900',
    textShadowColor: 'rgba(223, 186, 115, 0.4)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  tabActiveIndicator: {
    position: 'absolute',
    top: -8,
    width: 18,
    height: 2,
    backgroundColor: '#dfba73',
    borderRadius: 1,
    shadowColor: '#dfba73',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 5,
    elevation: 3,
  },
  createWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bootSplash: {
    flex: 1,
    backgroundColor: '#07070a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bootEyebrow: {
    color: 'rgba(223, 186, 115, 0.7)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 3,
    marginBottom: 8,
  },
  bootTitle: {
    color: '#dfba73',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 5,
  },
  bootSpinner: {
    marginTop: 22,
  },
});
