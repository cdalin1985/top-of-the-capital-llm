# Dynamic Project Roadmap & To-Do List

This document serves as a dynamic to-do list for the "Top of the Capital" project. It outlines the current tasks, future enhancements, and visual improvements planned to elevate the user experience.

## 🚀 Immediate Action Items (High Priority)

- [x] **Implement "Action Center" (The Dynamic To-Do List)**
  - A centralized dashboard component that aggregates all player tasks:
    - [x] Pending Challenges (Accept/Decline)
    - [x] Result Verification (Confirm/Dispute)
    - [x] Live Match Access
    - [x] Upcoming Scheduled Matches
  - *Status:* Implemented in `components/ActionCenter.tsx`.

- [ ] **Enhance Match Scheduling UX**
  - [ ] Add "Add to Calendar" button (Google/Apple Calendar integration).
  - [ ] Visual venue map in `ScheduleDrawer`.

- [ ] **Visual Polish & Animations**
  - [ ] Add "Confetti" explosion on Match Win confirmation.
  - [ ] Add smooth transition animations between Dashboard lists.
  - [ ] Enhance "Rank Change" notifications with visual flair.

## 🔮 Future Enhancements (Visual & UX)

### 1. Gamification
- **Badges/Achievements:** Display badges on profile (e.g., "Win Streak", "Giant Killer", "Venue Regular").
- **XP/Level System:** Visual progress bar for activity levels (separate from Ladder Rank).

### 2. Live Match Experience
- **Spectator Mode:** Allow other users to "watch" a match (see live score updates in real-time without refreshing).
- **Cheer/React:** Allow spectators to send emojis during live matches.

### 3. Data Visualization
- **Head-to-Head Stats:** When clicking a player, show history vs that specific player.
- **Win Rate Charts:** Simple sparkline graphs for last 10 matches.

### 4. Admin Tools
- **Bulk Notification:** Send push notifications to all players.
- **Venue Management:** Add/Remove venues via UI.

## 🛠 Technical Debt & Maintenance

- [ ] Add Error Boundary components for graceful failure handling.
- [ ] Optimize database queries for `DashboardClient` (fetching matches/profiles).
- [ ] Add End-to-End tests for the full "Challenge -> Schedule -> Result" flow.

---
*This list is dynamic. Update it as features are completed or new ideas emerge.*
