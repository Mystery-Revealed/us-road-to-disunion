# "Road to Disunion: Timeline Trials" — Build Specification
### Unit 6 Game · 8th Grade U.S. History · Sectionalism

**Purpose:** A build-ready spec to paste into Claude (Fable, Opus, Sonnet) to create the game, deploy on Render via GitHub, and embed in Wix. Shared Socket.IO engine, Teacher Command Center, standard workflow; this spec covers what's unique.

> **Reading-level rule (everything the student sees):** 8th grade content at a **5th grade reading level**. Short sentences, common words, define hard terms on first use. Does not apply to this spec itself.

> **Data method:** the **shared Socket.IO engine, solo mode** (server-authoritative, in-memory sessions, no database). Adapter: `usRoadToDisunion.js`. Quiz/arcade mapping per Standards §1: each event card = one step; each timeline gap = one choice.

> **The design's engine:** event cards from 1820–1860 fly in one at a time and must be dropped into the right gap on a growing timeline. Every correct snap adds a one-line "why it deepened the divide"; streaks unlock the era's strangest true stories (the loaded pistol on the Senate floor, the "Hit Him Again" canes). Sequencing *is* the content: students physically build the escalation from compromise to collapse (8.1A).

---

## 1. Game at a Glance

| Field | Value |
|---|---|
| **Title** | Road to Disunion: Timeline Trials |
| **Unit** | 6 — Sectionalism (1820–1860) |
| **TEKS** | 8.7B (sectionalism-era events and issues), 8.7E (provisions/effects of the major compromises), 8.1A (chronology: create and interpret timelines), 8.29B (interpret timelines/visuals) |
| **Pick** | **None — one class group** |
| **Type** | Solo sequencing knowledge game — 3 rounds × 5 card placements = **15 graded actions** |
| **Playtime** | 6–9 minutes; great warm-up or exit ticket |
| **Platform / tracking** | Shared engine solo mode; Teacher Command Center, class-wide accuracy; session-only data |
| **Art style** | Semi-realistic card art over a navy "war room" timeline table |

**One-sentence pitch:** Build the 40-year fuse from the Missouri Compromise to the edge of war, one snapped-in card at a time — and unlock the era's weirdest true stories by getting the order right.

**Winning vs. accuracy.** The clock and streaks are pure drama — **no speed bonus ever touches the grade** (Standards §1). Accuracy is placements: exact gap = 1, adjacent = 0.5, else 0, server-side.

---

## 2. Historical Content Bank

### 2.1 The spine (all dates the bank runs on)
1819 Missouri applies (11–11 Senate) · **1820 Missouri Compromise** (Missouri slave + Maine free + 36°30′ line; Jefferson's "fire bell in the night") · 1828 Tariff of Abominations · 1830 Jefferson Day toasts (Jackson: "Our Federal Union: It must be preserved!" / Calhoun: "The Union: Next to our liberty, the most dear!") · **1831 first issue of Garrison's *Liberator*** · 1832–33 Nullification Crisis and Compromise Tariff · 1836 gag rule (J.Q. Adams fights it 8 years; falls 1844) · **1845 Texas annexation** (delayed a decade by the slave-state question) · 1846 war with Mexico begins; Wilmot Proviso proposed · 1848 gold discovered; Seneca Falls Convention · **1850 Compromise of 1850** (Douglas passes it in five pieces after Clay's omnibus fails; the new Fugitive Slave Act; Foote draws a loaded revolver on Benton — "Stand out of the way and let the assassin fire!") · **1852 *Uncle Tom's Cabin*** (Stowe makes slavery's cruelty a Northern household topic) · 1854 **Kansas-Nebraska Act** (repeals 36°30′; popular sovereignty; Whigs die, Republicans born; Douglas's burning-effigies joke) · 1854 **Gadsden Purchase** (desert bought for a southern railroad route from Santa Anna, he of the captured prosthetic leg) · 1854 Anthony Burns marched to the docks through Boston's black-crepe streets · 1855 Border Ruffians vote illegally in Kansas · **1856 "Bleeding Kansas" peaks** (Sacking of Lawrence; "Beecher's Bibles"; John Brown's retaliatory killings at Pottawatomie — named, not detailed) · **1856 Caning of Charles Sumner** (Preston Brooks beats Sumner unconscious at his desk; Southerners mail Brooks replacement canes inscribed "Hit Him Again"; Sumner's empty desk becomes a Northern symbol) · **1857 Dred Scott** (Taney: Black Americans can never be citizens; Congress can't ban slavery in territories — the Missouri Compromise retroactively unconstitutional) · 1858 Lincoln–Douglas debates · 1859 John Brown's raid at Harpers Ferry · 1860 Lincoln elected; South Carolina secedes.

### 2.2 Vocabulary (define on first use)
- **Timeline / chronology** — events in time order.
- **Compromise** — a deal where both sides give something up.
- **Popular sovereignty** — settlers voting on slavery themselves.
- **Secession** — a state leaving the Union.

## 3. Core Mechanics
- **Meter (0–100, start 50): Union Strain ⚡** — climbs as darker cards land; pure atmosphere (the table's crack widens with it). The streak counter and per-card 25-second sand timer are client flourishes; a lapsed timer auto-submits "I'm not sure" (scores 0, never ends the run).
- **Structure:** 3 rounds × 5 placements = **15 graded actions**. Round 1 "Warnings" draws 5 from Pool A (1819–1845); Round 2 "Bargains" from Pool B (1846–1854); Round 3 "The Breaking" from Pool C (1854–1860). Two anchors per round are pre-placed so gaps are meaningful; each incoming card offers the current gaps as choices (`choiceIndex` = gap index).
- **Scoring:** exact gap = right; adjacent gap = partial; else wrong. On any miss the card slides to its true slot and shows its divideLine — automatic review.
- **Streak unlocks (ungraded):** 3 correct in a row opens a "Strange But True" vault card (Section 4.3).
- **Endings by accuracy:** "Master Chronicler" (≥80) / "Apprentice Archivist" (50–79) / "Shuffled Deck" (<50), plus the assembled full timeline as a shareable end screen with the closing line: *Every card bought time. None of them solved the problem underneath: slavery.*

## 4. Reference Content — the Answer Key

### 4.1 Bank spec
**24 event cards** in three pools (8 per pool; each run draws 5, so runs vary). Each card: `{ id, title, year, pool, difficulty, divideLine, art }` — `divideLine` is the one-sentence "why it deepened the divide," in the game's clipped newsroom voice. Anchors (pre-placed, not drawn): R1 — Missouri Compromise (1820), Texas annexation (1845); R2 — war with Mexico (1846), Kansas-Nebraska (1854); R3 — Kansas-Nebraska (1854), Lincoln elected (1860).

### 4.2 Ten fully worked sample cards (Fable matches this voice for the rest)

| # | Card (year, pool) | divideLine |
|---|---|---|
| 1 | **Missouri Compromise** (1820, A — anchor) | "Missouri slave, Maine free, a line at 36°30′ — balance saved, problem postponed. Jefferson heard 'a fire bell in the night.'" |
| 2 | **The *Liberator* launches** (1831, A) | "Garrison prints page one and promises 'I will be heard' — abolition now has a megaphone the South can't ignore." |
| 3 | **Nullification Crisis** (1832, A) | "South Carolina declares a federal law void. This round it's a tariff. Keep the idea in view." |
| 4 | **Texas annexation** (1845, A — anchor) | "Delayed ten years because Texas meant slave-state weight — then admitted anyway, and Mexico reaches for its sword." |
| 5 | **Wilmot Proviso proposed** (1846, B) | "A Pennsylvania congressman moves to ban slavery in any land won from Mexico. It fails — and redraws politics by section, not by party." |
| 6 | **Compromise of 1850** (1850, B) | "California free; a harsher Fugitive Slave Act as the price. Clay's last deal — passed in five pieces by Stephen Douglas after tempers turned deadly." |
| 7 | ***Uncle Tom's Cabin* published** (1852, B) | "Stowe's novel puts slavery's cruelty in Northern parlors; the South bans it. Both reactions deepen the trench." |
| 8 | **Kansas-Nebraska Act** (1854, B/C — anchor) | "Douglas erases the 36°30′ line for railroad votes. Settlers will 'vote' on slavery — with rifles inbound." |
| 9 | **Caning of Charles Sumner** (1856, C) | "A senator beaten unconscious at his desk for an anti-slavery speech. When words fail in the Capitol itself, what's left?" |
| 10 | **Dred Scott decision** (1857, C) | "The Court rules Black Americans can never be citizens and Congress can't stop slavery's spread — compromise itself declared unconstitutional." |

**Remaining 14 cards for Fable, same voice, using Section 2.1's facts:** Missouri applies (1819, A); Tariff of Abominations (1828, A); Jefferson Day toasts (1830, A); gag rule begins (1836, A); war with Mexico (1846, B — anchor); gold discovered (1848, B); Seneca Falls (1848, B); Anthony Burns returned (1854, B); Gadsden Purchase (1854, B); Border Ruffians vote (1855, C); Bleeding Kansas peaks (1856, C); Lincoln–Douglas debates (1858, C); Harpers Ferry (1859, C); Lincoln elected & South Carolina secedes (1860, C — anchor). Rules: ≤22 words per divideLine; every line answers "why did the divide deepen?"; violence factual, never vivid; slavery named plainly where it is the issue (it usually is).

### 4.3 "Strange But True" vault cards (streak rewards, ungraded — 5)
1. **The pistol on the Senate floor (1850):** Mississippi's Henry Foote drew a loaded revolver on Thomas Hart Benton mid-debate. Benton roared, "Stand out of the way and let the assassin fire!"
2. **"Hit Him Again" (1856):** admirers mailed Preston Brooks replacement canes engraved with the words — while the North kept Sumner's empty desk as an accusation.
3. **Burning effigies (1854):** Douglas joked he could travel from Washington to Chicago by the light of his own burning effigies.
4. **"Beecher's Bibles" (1855–56):** crates labeled "Bibles" shipped to Kansas held Sharps rifles, blessed by a famous preacher.
5. **Santa Anna's leg (1854):** the Gadsden Purchase was negotiated with the Mexican president whose prosthetic leg U.S. soldiers had captured in 1847 — while he ate a chicken lunch.

## 5. Screens & UI Flow
1. **Title** — a long navy map table, cards scattered, one gold timeline rail. 2. **How-to** (drag to a gap; adjacent = half credit; clock is drama only — say so). 3. **Round loop** — timeline rail across mid-screen with anchor cards seated; incoming card slides in from the right with its art and title (year hidden); gaps pulse steel-blue; drop → verdict: Deep green snap-flash and the divideLine ticker (right), gold shimmer (partial, with "one gap off" note), or the card auto-glides to its true slot with the line read out (wrong). Union Strain crack creeps along the table edge. 4. **Vault interstitials** on streaks. 5. **End screen** — the completed 1820–1860 timeline, ending tier, closing line, replay button (new draws from the pools). Union Blue: navy table, white cards, steel-blue gaps, crimson reserved for wrong flashes and the crack; **no tan/parchment UI** (aged paper may appear inside card illustrations only).

## 6. Engine Integration
- **Adapter:** `server/src/games/usRoadToDisunion.js` via `createStepGame`; `gameId: 'us-road-to-disunion'`; mode **solo**; no variants; `totalActions: 15`; meters `{ unionStrain: 50 }`.
- **Draw variation:** the adapter builds each session's 15 steps at match start by sampling 5 cards per pool and computing gap-choice arrays against the anchors; verdicts (exact/adjacent/other) are computed into each step's choices server-side at build time, so the client stays a dumb renderer. This is a step-list *generator* — same factory contract, dynamic list (flag for Opus; no engine change, just an adapter-level build function).
- Timer lapse maps to a reserved final choice ("I'm not sure," verdict wrong) so the server never needs a timeout concept.
- Register in `games/index.js`; repo `us-road-to-disunion`.

## 7. Visual & Audio Assets (Higgsfield MCP)
**Art direction:** *Semi-realistic historical vignette illustration, 1820–1860 America, cool light, dignified, no gore, no text/logos; 4:3 card crops from 16:9 masters.*

| # | Asset | Prompt sketch |
|---|---|---|
| 1 | Title/hero | "A long map table in a dark navy war room, a glowing timeline rail stretching across it, scattered event cards, one hairline crack in the tabletop." |
| 2 | Card art set A (8) | Era vignettes: the Senate chamber 1820; a printing press run at night; Charleston customs house; a Texas flag rising. |
| 3 | Card art set B (8) | "Gold pans in a cold California river"; "five bills stacked on a Senate desk"; "a novel open by lamplight, a reader's stunned face"; "a rail-route map across the plains." |
| 4 | Card art set C (8) | "An empty Senate desk with a single black drape"; "a courtroom's marble severity"; "two debaters on a prairie platform before a torch-lit crowd"; "a Kansas prairie under storm light — no violence shown." |
| 5 | Vault card frame | "An engraved brass vault door, slightly open, warm light inside." |
| 6 | *(Optional)* ambience | Ticking clock under a low string drone; a paper *snap* on correct placement. Muted by default. |

## 8. Model Workflow
Standard order. Deltas: **Fable-heavy** — 24 cards' titles + divideLines + 5 vault cards in one consistent clipped voice (the biggest text lift in this game). **Opus:** the adapter's dynamic step-builder (pool sampling + gap math) and the adjacent-gap partial verdicts. **Sonnet:** drag-drop feel, snap animations, the crack, timer as pure theater.

## 9. Teacher Command Center
Standard, one class-wide group. PDF: Students (Name · Status · Accuracy %) + class accuracy. Footer: **"Made for 8th Grade U.S. History · TEKS 8.7B, 8.7E, 8.1A, 8.29B."**

## 10. Build Checklist & Test Plan (delta)
- [ ] 24-card bank complete; every date verified against Section 2.1; anchors seat correctly per round
- [ ] Gap math: exact = 1, adjacent = 0.5, other = 0; all-right = 100%, all-wrong = 0% verified across random draws
- [ ] Timer lapse scores 0 via the reserved choice and never crashes a step; **no speed bonus in accuracy** (test fast vs. slow perfect runs = same grade)
- [ ] Misses auto-review: card glides to true slot and shows its divideLine
- [ ] Vault cards trigger on 3-streaks only; ungraded
- [ ] Replay produces different draws; accuracy still computes on 15 actions
- [ ] Palette check: crimson only on wrong/crack; zero tan surfaces

## 11. Teacher / Sensitivity Notes
Several cards carry violence (Sumner, Bleeding Kansas, Harpers Ferry). Rule: the *fact* is named, the *wound* is never described or illustrated — Sumner's card art is the empty desk with black drape, Kansas is a storm-lit prairie, Pottawatomie is named in one clause without detail. The vault's dark-comic artifacts ("Hit Him Again" canes, the pistol) are presented as evidence that political norms were collapsing — each vault card ends with that point, not with a laugh. divideLines about slavery name it plainly (Standards §10.2); *Uncle Tom's Cabin* and Dred Scott cards center enslaved people's humanity, not just political fallout. The closing line keeps the unit thesis honest: the fuse was slavery, not "sectional bad manners."

---
*Companion to The Compromiser, North to Freedom, Tariff Tug-of-War, and the four Unit 6 apps. Shared engine, Union Blue palette, same GitHub → Render/Pages → Wix workflow.*
