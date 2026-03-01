# Subway Surfers -- Visual Design & Rendering Reference Document

This document captures a detailed analysis of Subway Surfers' visual design, game mechanics,
and rendering approach for the purpose of building a 2D canvas game with pseudo-3D perspective.

---

## 1. Camera Perspective

**Type:** Third-person chase camera, positioned behind and above the character.

**Angle:** The camera sits at approximately 20-30 degrees above horizontal, looking downward
at the character's back. This is NOT isometric and NOT top-down. It is a classic "over-the-shoulder"
elevated chase cam that gives the player a clear view of the track ahead while still showing
the character prominently.

**Key camera behaviors:**
- The camera is Z-axis locked -- it does NOT move up when the character jumps. The character
  rises within the frame while the camera stays at its fixed height. This is critical for the
  characteristic feel.
- The camera does NOT fully track the character laterally during lane switches. It follows with
  a slight delay and limited offset, creating a subtle parallax/lag effect. The camera
  essentially snaps softly between lane-aligned positions rather than rigidly following.
- The camera maintains a fixed distance behind the character at all times.
- The vanishing point of the track is positioned in the upper-center of the screen,
  approximately 30-35% down from the top of the screen.

**For 2D canvas recreation:**
- Use a single vanishing point positioned at roughly (canvas_width / 2, canvas_height * 0.30).
- All parallel lines (track edges, lane dividers, rail lines) converge toward this point.
- Objects scale from large (at screen bottom) to small (at vanishing point) following
  perspective projection math.

---

## 2. Character Position on Screen

**Vertical position:** The character is positioned in the lower third of the screen, roughly
at the 65-75% mark from the top of the screen. The character's feet are at approximately
75-80% screen height, with the head at approximately 55-60% screen height.

**Horizontal position:** Centered in whichever lane the character currently occupies. With
three lanes, the center lane aligns with the screen center. Left and right lanes are
offset by one lane-width to either side.

**Character screen size:**
- The character takes up approximately 15-18% of the screen width.
- The character takes up approximately 20-25% of the screen height.
- The character is roughly 70-80% of a single lane's width at their screen position.
  This gives clearance on either side so you can visually see the lane boundaries.

**For 2D canvas recreation:**
- Draw the character as a fixed sprite/shape at a fixed screen position.
- The character does NOT move forward -- the world moves TOWARD the character.
- Lane switching slides the character horizontally with an easing animation.

---

## 3. Lane Switching

**Number of lanes:** Always exactly 3 lanes.

**Switching mechanic:**
- Triggered by left/right swipe (mobile) or left/right arrow key.
- The character slides horizontally from one lane to the adjacent lane.
- The slide animation takes approximately 200-300ms.
- Uses an ease-out curve (fast start, gentle deceleration into target lane).
- The character has a slight body lean/tilt during the slide for visual flair.

**Mid-air lane switching:** Players CAN switch lanes while airborne. The horizontal
slide happens independently of vertical position, so you can jump and lane-switch
simultaneously.

**Double lane switch:** Swiping twice quickly allows switching two lanes (left-to-right
or right-to-left). The character passes through the middle lane.

**Camera during switch:** The camera follows with a slight delay/dampening, creating
a minor parallax effect where the world appears to shift slightly as the camera catches up.

**For 2D canvas recreation:**
- Track current lane as integer: 0 (left), 1 (center), 2 (right).
- Animate character X position using lerp or easing function toward target lane X.
- Apply a slight rotation/skew to the character sprite during the transition.

---

## 4. Road/Track Design

**Track structure:**
- The track represents railroad/subway tracks running straight into the distance.
- Three parallel lanes, each wide enough to fit a train car or the running character.
- The total track width spans roughly 60-70% of the screen width at the character's position
  (bottom of screen), narrowing to near-zero at the vanishing point.

**Lane dividers:**
- Defined by railroad rails -- pairs of parallel metal lines running into the distance.
- Between the lanes, there are railway sleepers/ties (wooden cross-beams) perpendicular
  to the direction of travel.
- The rails are subtle dark grey/silver metallic lines.
- Sleepers are brown/dark brown wooden planks.

**Ground between/around rails:**
- The ground is primarily grey-brown gravel/ballast, the typical crushed rock surface
  of railroad beds.
- The texture is kept simple and low-detail in the game's cartoon style.
- The ground appears to RUSH toward the player at speed, creating the forward-motion illusion.

**Depth/perspective conveyance:**
- Parallel lines converge to vanishing point (strongest depth cue).
- Sleepers/ties get closer together and thinner as they recede into distance.
- Objects shrink with distance following perspective projection.
- Atmospheric haze/fog in the far distance slightly washes out colors.
- Buildings and structures on either side of the track also converge.

**Track edges:**
- The track is bordered by walls, fences, buildings, or platform edges depending on
  the World Tour location.
- These side elements provide strong parallax scrolling at the edges of the screen,
  reinforcing the sense of speed.

**For 2D canvas recreation:**
- Draw the track as a trapezoid: wide at the bottom of the screen, narrow at the
  vanishing point.
- Lane dividers are lines from bottom-of-screen positions converging to the vanishing point.
- Sleepers are horizontal lines across the track, spaced further apart at the bottom
  and compressed together near the top (perspective foreshortening).
- Animate sleepers scrolling downward (toward player) to create the running-forward illusion.
- Side elements scroll past using parallax at different rates based on apparent distance.

---

## 5. Color Palette

**Official Subway Surfers brand colors:**

| Color Name      | Hex Code  | RGB             | Usage                          |
|-----------------|-----------|-----------------|--------------------------------|
| Electric Red    | #E31902   | (227, 25, 2)    | Logo, UI accents, danger       |
| Mellow Apricot  | #F7BE76   | (247, 190, 118) | Warm highlights, coins         |
| Shandy (Yellow) | #FFED6D   | (255, 237, 109) | Coins, score popups, alerts    |
| Diamond (Cyan)  | #C6FEFE   | (198, 254, 254) | Sky, ice, light accents        |
| Electric Blue   | #6AEEFD   | (106, 238, 253) | Sky, UI elements, powerups     |
| Pigment Blue    | #354093   | (53, 64, 147)   | Dark accents, deep UI backing  |

**General visual tone:**
- Extremely vibrant and saturated -- the game uses a cel-shaded / flat-shaded cartoon style.
- High contrast between the character, obstacles, and background.
- Colors are bright and "poppy" -- designed to be eye-catching on small mobile screens.
- Each World Tour edition shifts the palette to match the featured city, but the core
  vibrancy and saturation level remains consistent.

**Environmental colors:**
- Sky: Gradient from Electric Blue to lighter Diamond/cyan at horizon.
- Ground/tracks: Warm grey-brown (#8B7D6B to #6B5B4B range).
- Rails: Silver/dark grey (#A0A0A0 to #707070).
- Trains: Varies by location, typically 2-3 bold colors per train design.
  Common palette: greens, reds, blues, yellows, with white and grey metallic accents.
- Buildings: Muted versions of the city's theme colors, providing a contrasting backdrop
  that does not compete with gameplay elements.
- Coins: Bright gold/yellow (#FFD700 to #FFED6D), with a shiny reflection highlight.
- Character: Bold, saturated outfit colors that stand out against the track.

**For 2D canvas recreation:**
- Use HSL color space for easier management of saturation and brightness.
- Keep gameplay elements (character, coins, obstacles) at high saturation (70-100%).
- Keep background elements at lower saturation (30-50%) to create visual hierarchy.
- Apply a subtle gradient to the sky background.
- Use bright yellow (#FFED6D) for score/coin counter.

---

## 6. Object Scaling (Perspective)

**How objects appear at different distances:**
- Objects at the bottom of the screen (closest to player) are at full size.
- Objects further up the screen (further away) are progressively smaller.
- The scaling follows a perspective projection formula:
  `apparent_size = actual_size * (camera_distance / (camera_distance + object_distance))`
- Objects at the vanishing point approach zero size.

**Specific elements:**

**Trains:**
- Full size at player position: roughly 1 lane wide, 3-4x the character height for a car.
- Trains in the distance appear as small colored rectangles converging to the vanishing point.
- Trains can be stationary or moving toward the player (oncoming).

**Coins:**
- Appear as small golden circles/discs.
- At the player's position: approximately 30-40% of the character's width.
- Coins are arranged in patterns: straight lines along a lane, arcs for jumping paths,
  or chevron patterns indicating lane changes.
- Coins shrink smoothly as they appear in the distance and grow as they approach.
- Coins rotate (spin) with a simple animation, showing a reflective glint.

**Barriers/obstacles:**
- Low barriers (roll under): approximately character-waist height.
- High barriers (jump over): approximately character-knee height.
- Full barriers: character height, spanning one lane.
- All obstacles follow the same perspective scaling as they approach.

**Appearance sequence:**
- Objects first appear as tiny shapes near the vanishing point.
- They grow and separate as they "approach" the player.
- At the player's Z-depth, they are at their maximum visual size.
- After passing the player (if not collided), they would continue off-screen below.

**For 2D canvas recreation:**
- Define a Z-depth system (0 = vanishing point, 1 = player position).
- Scale all objects: `scale = baseSize * (z / maxZ)` where z increases toward the player.
- Position objects on screen: Y position interpolates from vanishing point Y to screen bottom.
- X position interpolates from vanishing point X toward the lane's bottom-screen X position.
- Draw objects back-to-front (painter's algorithm) -- distant objects first.

---

## 7. UI / HUD Layout

**The game runs in PORTRAIT orientation.**

**Top area (top 10% of screen):**
- **Top-left corner:** Coin counter with a small coin icon followed by the accumulated count.
  Uses bold, rounded sans-serif font. White or yellow text with a dark drop shadow for readability.
- **Top-right area:** Score/distance counter. Large, bold white numbers. The score multiplier
  value (e.g., "x5") appears just to the LEFT of the score, typically in a colored badge/pill.

**During gameplay, the HUD is minimal:**
- No health bar (one-hit death).
- No minimap.
- No complex UI overlays during active gameplay.
- Power-up indicators appear as icons at the top when active (e.g., magnet, x2 multiplier,
  jetpack status).

**Pause button:** Small, top-left or top-right, semi-transparent. Unobtrusive.

**Game Over screen:**
- Appears after death with a slide-up animation.
- Shows: final score, coins collected, distance, high score comparison.
- Prominent "Play Again" button.
- Option to continue with a key or by watching an ad.

**Score animation:**
- The score counter continuously increments during gameplay (tied to distance).
- Coin collection triggers a brief scale-up "pop" animation on the coin counter.
- Score multiplier changes trigger a visual flourish.

**For 2D canvas recreation:**
- Reserve the top ~10% of the canvas for HUD elements.
- Left-align coin counter, right-align score.
- Use a bold, clean font (e.g., system bold or a loaded web font).
- Render HUD LAST (on top of all game elements).
- Add subtle text shadow: `ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 4;`

---

## 8. Ground Texture / Speed Feel

**How speed is conveyed:**
- The primary speed cue is the GROUND SCROLLING downward (toward the player). Railroad
  sleepers/ties rush past at increasing speed as the game accelerates.
- At low speed, individual sleepers are clearly visible and spaced apart.
- At high speed, sleepers blur together, and the interval between them appears to compress.
- Side-of-track elements (walls, fences, buildings, poles, signs) streak past in peripheral
  vision, providing strong lateral speed cues.

**Ground rendering approach:**
- The ground is a simple flat-shaded surface in the game's cartoon style.
- No complex textures -- the "texture" of gravel/ballast is implied by a flat grey-brown color
  with occasional variation.
- The wooden sleepers provide the rhythmic visual marker that sells the speed.
- Rail lines running into the distance provide the perspective convergence that sells the depth.

**Additional speed effects:**
- The game subtly increases the field of view or zooms slightly at higher speeds,
  amplifying the sense of velocity.
- Speed lines or slight motion blur are NOT heavily used -- the game relies on object
  scrolling speed instead.
- Coins and obstacles approach faster, giving an indirect speed cue.
- The inspector/dog chasing from behind also provides a contextual speed reference.

**For 2D canvas recreation:**
- Draw horizontal lines (sleepers) across the track at regular Z-intervals.
- As they scroll toward the player, they space further apart (perspective) and thicken.
- Increase the scroll speed over time to simulate acceleration.
- Side objects (poles, walls) scroll at their distance-appropriate parallax rate.
- Use a subtle color gradient on the ground: lighter near the vanishing point (atmospheric
  perspective), slightly darker/warmer near the player.
- For extra juice: at very high speeds, add faint semi-transparent speed lines along the
  sides of the track.

---

## 9. Character Proportions

**Art style:** Cartoon / chibi-influenced proportions. NOT realistic.

**Proportions:**
- Head is slightly oversized relative to body (approximately 1:4 or 1:3.5 head-to-body ratio,
  compared to realistic 1:7.5).
- Stocky, slightly exaggerated limbs -- short legs relative to torso.
- Large hands and feet for visual readability at small screen sizes.
- The character is "stubby" and expressive -- designed for clear silhouette readability.

**Relative to lanes:**
- The character occupies roughly 70-80% of a single lane's width at their screen position.
- The character's height is approximately 1.5-2x the lane width at their position.
- This means the character is tall and narrow within their lane, leaving visible clearance
  on both sides.

**Animation states:**
- **Running:** Exaggerated arm/leg pumping, slight forward lean. Bouncy, energetic cycle.
- **Jumping:** Arms up, knees tucked at peak. Squash on takeoff, stretch at peak, squash on
  landing.
- **Rolling/ducking:** Body compresses to roughly half height, tucked into a ball.
- **Lane switching:** Slight body lean in the direction of movement.
- **Death:** Dramatic stumble, ragdoll-style fall, or collision impact with brief pause before
  game-over screen.

**For 2D canvas recreation:**
- If using simple shapes: rounded rectangle body, circle head, rectangle limbs.
- Character width: approximately 0.75 * lane_width_at_player_position.
- Character height: approximately 1.5 * lane_width_at_player_position (or roughly 20-22%
  of screen height).
- Use bright, saturated colors for the character to contrast with the grey-brown track.
- Implement at minimum: idle/run pose, jump pose, roll pose, and death pose.
- Squash-and-stretch on jump/land is critical for game feel.

---

## Summary: Key Measurements for 2D Canvas Implementation

| Parameter                        | Approximate Value                             |
|----------------------------------|-----------------------------------------------|
| Screen orientation               | Portrait (9:16 or similar)                    |
| Vanishing point Y                | ~30% from top of screen                       |
| Vanishing point X                | Center of screen (50%)                        |
| Character Y position (feet)      | ~75-80% from top of screen                    |
| Character height                 | ~20-22% of screen height                      |
| Character width                  | ~70-80% of lane width at player position      |
| Track width at bottom            | ~60-70% of screen width                       |
| Track width at vanishing point   | ~0-5% of screen width (converges)             |
| Number of lanes                  | 3                                             |
| Lane switch duration             | ~200-300ms with ease-out                      |
| HUD region                       | Top ~10% of screen                            |
| Score position                   | Top-right                                     |
| Coin counter position            | Top-left                                      |
| Ground scroll direction          | Top-to-bottom (toward player)                 |

---

## Sources Consulted

- SchemeColor.com - Subway Surfers Color Scheme (hex color values)
- Subway Surfers Wiki (Fandom) - Obstacles, Trains, Environments pages
- Game World Observer - Subway Surfers Gameplay Analysis
- Unreal Engine Forums - Subway Surfers camera recreation discussion
- Multiple WebGL clone repositories on GitHub (RohanChacko, VAIBHAV-2303, eeshadutta)
- Game UI Database - Subway Surfers UI reference screenshots
- Subway Surfers official help center
- Various gameplay analysis articles and tutorials
