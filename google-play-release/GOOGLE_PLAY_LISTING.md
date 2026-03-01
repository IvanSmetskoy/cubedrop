# CubeDrop - Google Play Store Listing

## App Info

- **Package Name:** com.cubedrop.puzzle
- **Version:** 1.0.0 (versionCode 1)
- **Category:** Games > Puzzle
- **Content Rating:** Everyone (IARC)
- **Default Language:** English (en-US)

---

## Store Listing

### App Name
CubeDrop

### Short Description (80 chars max)
Fun block puzzle game! Place shapes, clear lines, beat your high score!

### Full Description (4000 chars max)
CubeDrop is a beautifully designed block puzzle game that's easy to learn but hard to master!

Place colorful block shapes onto an 8x8 grid. Fill complete rows or columns to clear them and earn points. Plan your moves carefully — the game ends when no more pieces can fit!

FEATURES:
- Simple, addictive puzzle gameplay
- 39 unique block shapes to place
- Combo system — clear multiple lines at once for bonus points
- Streak multiplier — up to x4 for consecutive clears
- Bomb power-up — destroys a 3x3 area
- Rotate and Smash Row power-ups
- Undo move — fix your mistakes
- Daily Challenges with unique starting layouts
- Weekly Challenges with XP rewards
- Level & XP progression system
- 15 achievements to unlock
- 4 beautiful themes: Classic, Neon, Wood, Space
- Score Zones: Bronze, Silver, Gold, Diamond, Master
- Perfect Clear bonus for emptying the board
- Second Wind — continue after game over
- Adaptive difficulty — fair piece generation
- Offline play — no internet required
- Share your scores with friends

Download now and see how high you can score!

### Tags/Keywords
puzzle, block, tetris, brain, casual, offline, grid, strategy, match, lines

---

## Graphics Required

### App Icon
- 512x512 PNG (32-bit, alpha)
- Already generated, use the largest mipmap icon

### Feature Graphic
- 1024x500 PNG or JPG
- NEEDS TO BE CREATED: Dark background (#0a0a1a) with game title and colorful blocks

### Screenshots (min 2, max 8)
- Phone: min 320px, max 3840px, 16:9 or 9:16
- NEED TO CAPTURE:
  1. Main menu screen
  2. Gameplay with blocks on grid
  3. Combo/line clear moment
  4. Game Over with score
  5. Daily Challenge
  6. Achievements screen
  7. Settings with themes
  8. Score zones / level up

---

## Signing Info

### Keystore
- **File:** cubedrop-release.keystore
- **Alias:** blockblast
- **Password:** blockblast123
- **Validity:** 10,000 days

IMPORTANT: Change the password before production release!
IMPORTANT: Never lose this keystore — without it you cannot update the app!

### Google Play App Signing
Google Play manages the app signing key. Upload the AAB file and Google handles the rest.
If using Play App Signing, you'll upload your upload key (this keystore) during first submission.

---

## Privacy Policy
Required for apps with ads. Create a simple privacy policy page and host it.
Must include:
- What data is collected (analytics, ad identifiers)
- Use of Google AdMob for advertising
- No personal data collected
- Contact information

---

## AdMob Setup (BEFORE RELEASE)

### Current: TEST IDs (must be replaced!)
- App ID: ca-app-pub-3940256099942544~3347511713
- Banner: ca-app-pub-3940256099942544/6300978111
- Interstitial: ca-app-pub-3940256099942544/1033173712
- Rewarded: ca-app-pub-3940256099942544/5224354917

### Steps:
1. Go to https://admob.google.com
2. Create app "CubeDrop" (Android)
3. Create 3 ad units: Banner, Interstitial, Rewarded
4. Replace IDs in index.html (AdMob.IDS object)
5. Replace App ID in AndroidManifest.xml
6. Rebuild AAB

---

## Checklist Before Upload

- [ ] Replace AdMob test IDs with real ones
- [ ] Change keystore password
- [ ] Create Privacy Policy page (URL needed for store)
- [ ] Capture 4-8 screenshots on phone
- [ ] Create 1024x500 feature graphic
- [ ] Create 512x512 hi-res icon
- [ ] Fill IARC content rating questionnaire
- [ ] Set up Google Play Console account ($25 one-time fee)
- [ ] Create app in Play Console
- [ ] Upload AAB file
- [ ] Fill store listing (copy from above)
- [ ] Set pricing: Free
- [ ] Submit for review

---

## File List

| File | Purpose |
|------|---------|
| CubeDrop-v1.0.0.aab | Upload to Google Play Console |
| CubeDrop-v1.0.0.apk | For testing on devices |
| cubedrop-release.keystore | Signing key (KEEP SAFE!) |
| keystore.properties | Keystore credentials |
| GOOGLE_PLAY_LISTING.md | This file |
