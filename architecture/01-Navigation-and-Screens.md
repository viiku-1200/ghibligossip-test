# 📱 Navigation & Screen Architecture

---

## 1. App Entry Flow (Locked)

```
🔐 LoginScreen (Luxury Gilded Portal Backdrop + Gold Stardust)
       │
       ├──► New User ──► 🧑‍🎤 CharacterSelectScreen (5 Free + 5 VIP Anime Personas)
       │                        │
       └──► Returning / Guest ──┴──► 🏛️ GalaVerseEntryScreen ("ENTER BACKSTAGE")
                                            │
                                            ▼
                                   💎 MainTabsScreen (5-Tab Hub)
```

---

## 2. Global Navigation Layout

### Top Header Blueprint (Future Target — Clean & Uncrowded)
To keep a normal mobile header readable without squeezing icons around the wide `GHIBLI GOSSIP` title:

```
┌──────────────────────────────────────────────┐
│  [ ◈ 500 ]      GHIBLI GOSSIP     [ 🔔 ] [ 💬 ] │
└──────────────────────────────────────────────┘
```
* **Left:** Coin Balance pill (`◈ 500`) — tapping opens Shop & Wallet.
* **Center:** `GHIBLI GOSSIP` crest/title.
* **Right:** Notifications (`🔔` with unread indicator) + Direct Messages (`💬` with unread indicator).
* *(Note: Current `HomeScreen.tsx` keeps its existing `☽` + `LIVE` header cleanly as-is until DMs & Notifications screens are built.)*

---

### Bottom 5-Tab Navigation Bar (`app/App.tsx` + `LuxuryNavIcons.tsx`)

Centered `+` medallion keeps symmetrical visual balance (`2 tabs left | center + | 2 tabs right`):

| Slot | Label | Luxury Icon | Screen / Behavior |
|---|---|---|---|
| **1** | **WORLDS** *(Home)* | Architectural Sanctuary | `HomeScreen` — Live Metaverse Hub (Rooms & Live Stages) |
| **2** | **FEED** | Editorial Dual-Card Prism | Social Feed (For You · Following · Anonymous Gossip) |
| **3 (Center)** | **+** *(Create)* | 24k Gold Sovereign Medallion | Action Sheet: Create Room · Create Post/Poll · Anonymous Confession · Add Story |
| **4** | **DISCOVER** | Jeweler's Loupe & Diamond | User Search · 1-on-1 Quick Vibe Match · Swipe Cards + Filters · People You May Know |
| **5** | **VAULT** *(Menu)* | Haute-Couture Staggered Bars | Slides out `MenuDrawer` from the right |

---

## 3. Screen-by-Screen Specifications

### Tab 1: 🏠 `WORLDS` (`HomeScreen.tsx` — Live Metaverse Hub)
**Current Layout (Keep Clean & Intact):**
1. **Live Community Stages:** Horizontal cards for user-created live rooms (followed creators prioritized when social follow ships).
2. **The Sanctuaries (9 Permanent Metaverse Worlds):**
   * `The Galaxy Lobby` (Main Hangout)
   * `The Laugh Vault` (Stand-Up Comedy & Roasts)
   * `Galaverse Dance` (Open Singing & Sprite Ballroom)
   * `Velvet Unplugged` (Acoustic Lounge)
   * `Rooftop Afterhours` (DJ / Lo-Fi Deck)
   * `The Circle` (Truth or Dare)
   * `The Catwalk` (Fashion Runway)
   * `VIP Cinema` (Synchronized Watch Party)
   * `Spin The Bottle` (Challenger vs. Target Game)
3. **High-Roller / Top Value Rooms:** Ranked by live audience + gift coin valuation.

**Future Layered Additions (To Add Later Without Breaking Current Design):**
* **Compact Empty-Stages Strip / Tonight's Events:** When 0 community rooms are live, optionally show upcoming scheduled show countdowns (*"9:00 PM Live Roast Battle — RSVP"*) so online users gather in one packed room instead of empty ones.
* **Top Live / Trending Rooms Visibility:** Surface top live/value rooms cleanly near the top (or via subtle top sub-filter pills: `All` · `Live Now` · `Top Value` · `Events`) so users don't have to scroll past all 9 cards to discover the hottest active room.
* **Small Visual Polish Queued:** Smooth bottom image fade on `HomeScreen` world cards (removing flat `vignetteBottom` seam), removing Android `elevation` inner-box artifact on transparent `enterBtn`, and widening `headerRight` so the top-right `LIVE` pill has breathing room.

---

### Tab 2: 📰 `FEED` (Social Layer)
* **Top Row:** Active Friends Currently Live in Rooms (1-tap jump to join them) + 24h Stories (once following is active).
* **Feed Sub-Tabs:**
  * **For You:** Trending posts, room highlights auto-posted from big shows, community polls.
  * **Following:** Chronological posts & live room alerts from followed users.
  * **🫣 Anonymous Gossip:** Identity-hidden confessions & hot takes with random anime masks (great standalone retention hook even when nobody is on voice).
* **Post Types & Engagement:** Photo, Video, Text Card, Mood, **Interactive Polls** (`"Tonight's Cinema Movie?"`), **Room Tag Links** (*"Posted from The Laugh Vault"*), animated Ghibli reactions, and coin gifts on posts.

---

### Tab 3: 🔍 `DISCOVER` (Connection Engine — Merged Search + Matching)
*Note: User search (`Find Users`) lives directly here instead of being buried inside the Menu drawer.*
* **Search Bar:** Instant search by `@username` or name.
* **3 Modes inside Discover:**
  1. **🎙️ Quick 1-on-1 Vibe Match:** 3-minute low-pressure blind text/voice icebreaker so shy users make 1 friend before walking into a group room together.
  2. **Swipe Cards:** Displays anime character + bio + recent posts + favorite rooms (`"Loves: Comedy, Cinema"`), with a filter toggle for **Make Friends** vs. **Vibe/Date Match** plus gender/age/room-interest filters.
  3. **People You May Know:** Suggested based on mutual friends and shared rooms visited.

---

### Tab 4 (Center): ➕ `CREATE` (Bottom Action Sheet)
Instead of jumping straight to `CreateRoomScreen`, tapping the center `+` medallion opens a sleek obsidian-and-gold bottom sheet:
1. **🎙️ Go Live (Create Room)** — *Checks verified login first; guests see a luxury "Members Only — Sign in to Host" prompt.*
2. **📷 Create Post / Poll** — Photo, video, text thought, mood, or community poll (with optional Room Tag).
3. **🫣 Anonymous Confession** — Quick post straight to the Anonymous Gossip tab.
4. **📖 Add Story** — 24-hour photo/clip with text overlay.

---

### Tab 5: ☰ `VAULT` (`MenuDrawer.tsx` — Right Sliding Drawer)
Focused strictly on personal identity, rewards, progression, and account controls (no duplicate Feed/Discover links):
1. **Header Card:** Selected anime character + name + VIP/Membership badge + coin balance + level tier.
2. **View Profile:** Anime character showcase, Charm Card (XP/Level), followers/following, bio, posts grid, badges.
3. **My Anime Character:** Change or unlock free/premium characters & outfits.
4. **Leaderboard:** 4 categories (`Top Gifter`, `Most Active`, `Most Liked`, `Popular`) across Weekly / Monthly / All Time.
5. **Shop & Memberships:** Coin balance, Daily Spin, Daily Missions, Characters, Avatar Frames/Entry Effects, Membership tiers.
6. **VIP Guest Pass (Invite Friends):** Invite link rewards (*cleaner Western naming than "Refer & Earn"*).
7. **Settings & Safety:** Privacy (who can DM me), audio settings, blocked users list, report history.
8. **Logout.**

---

### 📌 Overlay / Header Screens
* **💬 Direct Messages (DMs):** Text, images, voice notes, stickers, coin gifts, and **interactive Room Invite Cards** (*"Join The Laugh Vault · 23 online [JOIN NOW]"*) + private friend invite links.
* **🔔 Notifications Center:** New followers, likes/comments, gifts received, Discover matches, RSVP event reminders, room invites.
