# Enhancement Plan for Japanese Learner Extension

## Based on donkuri/japanese-resources Immersion Methodology

**Extension:** Japanese Learner Extension Dashboard Toyota v1.1.11
**Architecture:** Chrome Extension (Manifest V3)
**Entry Point:** background.js

---

## Table of Contents

- [Tier 1: High Feasibility / Quick Wins](#tier-1-high-feasibility--quick-wins)
- [Tier 2: Medium Feasibility / High Value](#tier-2-medium-feasibility--high-value)
- [Tier 3: Lower Feasibility / High Impact](#tier-3-lower-feasibility--high-impact)
- [Suggested Implementation Roadmap](#suggested-implementation-roadmap)
- [Architecture Considerations](#architecture-considerations)

---

## Tier 1: High Feasibility / Quick Wins

These align directly with existing architecture and require minimal refactoring.

### 1. Hiragana and Katakana Drill Modules

- **Feasibility:** ★★★★★
- **Effort:** Low
- **Description:** Add dedicated writing system practice modules to `lessons.json`. The current flashcard and quiz engine already supports this format.

### 2. Spaced Repetition (SRS) Algorithm

- **Feasibility:** ★★★★★
- **Effort:** Low to Medium
- **Description:** Implement a basic SM-2 or Leitner-box algorithm inside `storage.js` to schedule card reviews. Donkuri emphasizes Anki-style SRS as a core pillar of the immersion method.

### 3. Kaishi 1.5k Vocabulary Deck Integration

- **Feasibility:** ★★★★★
- **Effort:** Low
- **Description:** Import the community-tested Kaishi 1.5k beginner deck directly into `lessons.json` as a structured module. This is one of donkuri's top recommendations for new learners.

### 4. Dark and Light Theme Refinement

- **Feasibility:** ★★★★★
- **Effort:** Low
- **Description:** The CSS already supports `data-theme="dark"`. Expand with additional high-contrast and OLED-friendly themes for improved accessibility.

### 5. Romaji Toggle Improvement

- **Feasibility:** ★★★★★
- **Effort:** Low
- **Description:** Strengthen the existing `updateRomajiVisibility()` in `popup.js` to allow progressive romaji removal as the user advances. This follows a core immersion principle of reducing reliance on romanized text.

### 6. Font Size for Japanese Characters

- **Feasibility:** ★★★★★
- **Effort:** Low
- **Description:** Leverage the existing `--font-jp-size` CSS variable with `[data-fontsize]` selectors to let users customize kanji and kana display size for readability.

---

## Tier 2: Medium Feasibility / High Value

These require moderate development but deliver significant learning impact aligned with donkuri's immersion philosophy.

### 7. Sentence Mining Cards

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** Allow users to create custom flashcards from sentences they encounter during immersion. Add a mining input form to the dashboard with fields for:
  - Japanese sentence
  - Reading
  - Translation
  - Source reference

### 8. Grammar Reference Module

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** Build a structured grammar guide section within the dashboard. Donkuri recommends resources like Tae Kim's Grammar Guide. A simplified version could be embedded directly in the extension.

### 9. Kanji Breakdown Display

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** For vocabulary cards, show component radicals and stroke order information. This aligns with donkuri's kanji learning resources and helps learners understand character composition.

### 10. Progress Analytics Dashboard

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** Expand `renderProgressView()` in `dashboard.js` with detailed charts showing:
  - Daily review streaks
  - Cards learned over time
  - Accuracy rates per module
  - Weak card identification

### 11. Multiple TTS Voice Options

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** Extend `tts.js` to let users select from available Japanese TTS voices and adjust speech rate. This is critical for listening comprehension training.

### 12. Lesson Difficulty Tiers

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** Tag cards in `lessons.json` with JLPT levels (N5 through N1) and allow filtering by proficiency level. Donkuri organizes resources by proficiency level.

### 13. Offline Content Packs

- **Feasibility:** ★★★★☆
- **Effort:** Medium
- **Description:** Since the manifest already describes the extension as offline-capable, create downloadable lesson packs stored in `chrome.storage.local` for truly offline immersion study.

---

## Tier 3: Lower Feasibility / High Impact

These are more ambitious but would transform the extension into a full immersion-learning platform.

### 14. Yomitan-Style Popup Dictionary

- **Feasibility:** ★★★☆☆
- **Effort:** High
- **Description:** Implement a content-script-based hover dictionary that shows definitions when users hover over Japanese text on any webpage. This mirrors Yomitan, one of donkuri's most recommended tools.

### 15. Immersion Timer and Logger

- **Feasibility:** ★★★☆☆
- **Effort:** High
- **Description:** Add a tracker that logs time spent reading Japanese content in the browser. Donkuri heavily emphasizes tracking immersion hours as a measure of progress.

### 16. Pitch Accent Annotations

- **Feasibility:** ★★★☆☆
- **Effort:** High
- **Description:** Display pitch accent patterns on vocabulary cards. This is an advanced feature highlighted in donkuri's resources for developing proper pronunciation.

### 17. Conjugation Drill Engine

- **Feasibility:** ★★★☆☆
- **Effort:** High
- **Description:** Build an interactive verb and adjective conjugation practice module with timed drills and scoring.

### 18. Reading Practice with Furigana Toggle

- **Feasibility:** ★★★☆☆
- **Effort:** High
- **Description:** Embed short Japanese reading passages with toggleable furigana (ruby text) above kanji. This is a common immersion-learning technique for building reading fluency.

### 19. Community Deck Import and Export

- **Feasibility:** ★★☆☆☆
- **Effort:** Very High
- **Description:** Allow users to import and export Anki-compatible `.apkg` or `.csv` decks. This bridges the gap with the wider Anki ecosystem that donkuri resources rely on.

### 20. Handwriting Recognition for Kanji

- **Feasibility:** ★★☆☆☆
- **Effort:** Very High
- **Description:** Integrate a canvas-based kanji drawing input with recognition feedback for writing practice.

---

## Suggested Implementation Roadmap

### Phase 1 — Foundation (v1.2.x)

- **Target Items:** 1 through 6 from Tier 1
- **Focus Areas:**
  - Enrich `lessons.json` with Hiragana, Katakana, and Kaishi 1.5k content
  - Implement basic SRS scheduling in `storage.js`
  - Refine theme and font size options
  - Improve romaji toggle for progressive removal
- **Estimated Timeline:** 2 to 4 weeks

### Phase 2 — Immersion Tools (v1.3.x)

- **Target Items:** 7 through 13 from Tier 2
- **Focus Areas:**
  - Sentence mining interface in `dashboard.js`
  - Grammar reference module
  - Enhanced progress analytics in `renderProgressView()`
  - JLPT-level tagging and filtering
  - Multiple TTS voice support
  - Offline content packs
- **Estimated Timeline:** 4 to 8 weeks

### Phase 3 — Advanced Platform (v2.0.x)

- **Target Items:** 14 through 20 from Tier 3
- **Focus Areas:**
  - Add `content_scripts` to `manifest.json` for webpage integration
  - Dictionary popup on hover
  - Immersion timer and logging
  - Reading passages with furigana toggle
  - Conjugation drills
  - Pitch accent display
  - Deck import and export
  - Handwriting recognition
- **Estimated Timeline:** 8 to 16 weeks

---

## Architecture Considerations

### SRS Engine

- Should be implemented as a new utility file (`utils/srs.js`) to keep concerns separated from `storage.js`.
- The SM-2 algorithm or Leitner-box system should be self-contained and testable independently.

### Content Scripts

- Tier 3 features such as the dictionary popup and immersion timer require adding `content_scripts` permission to `manifest.json`.
- This changes the extension's security profile and requires careful review of host permissions.

### Data Growth

- As `lessons.json` expands with Kaishi 1.5k and grammar content, consider splitting into multiple JSON files per module category.
- Example structure:
  - `data/hiragana.json`
  - `data/katakana.json`
  - `data/kaishi-1500.json`
  - `data/grammar.json`

### State Management

- As complexity grows beyond Phase 2, consider adopting a lightweight reactive state pattern.
- The current DOM-query-driven approach in `dashboard.js` (29 functions) and `popup.js` (19 functions) may become difficult to maintain at scale.

### Testing

- Introduce unit tests before Phase 2 begins.
- Priority areas for test coverage:
  - SRS algorithm correctness
  - Progress calculation logic
  - Storage read and write operations
  - Card rendering and quiz scoring

### Accessibility

- Ensure all new modules support screen readers.
- Maintain proper ARIA labels on interactive elements.
- Test TTS functionality across different browser and OS combinations.

---

## Summary

This enhancement plan prioritizes the donkuri immersion methodology by emphasizing spaced repetition, vocabulary acquisition, native content engagement, and progressive removal of learning aids like romaji. All recommendations respect the current extension's Manifest V3 architecture and offline-capable design while providing a clear path toward a comprehensive immersion-learning platform.
