# 🇯🇵 日本語 Learner — Japanese for English Speakers

A lightweight, offline-capable browser extension that helps English speakers learn Japanese through interactive flashcards, quizzes, and audio pronunciation.

Built as an **MVP Proof of Concept** for Microsoft Edge and Google Chrome (Manifest V3).

---

## 📸 Features

### Core Learning
- **3 Learning Modules** — Hiragana Basics (46 characters), Essential Vocabulary (50 words), Common Phrases (20 phrases)
- **Interactive Flashcards** — Flip-style cards with Japanese, Romaji, and English translations
- **Audio Pronunciation** — Text-to-Speech powered Japanese pronunciation via the Web Speech API
- **Module Quizzes** — Multiple-choice quizzes with instant feedback after each lesson
- **Mixed Quiz Mode** — Randomized quiz pulling questions from all modules

### Progress & Gamification
- **XP Points** — Earn 10 XP per correct quiz answer
- **Daily Streak Tracking** — Maintain consecutive learning days
- **Per-Module Progress** — Track card review and completion status
- **Module Completion** — Modules marked complete when quiz score reaches 80% or above

### User Experience
- **Dark / Light / System Theme** — Toggle or follow system preference
- **Romaji Toggle** — Show or hide pronunciation guides
- **Adjustable Font Size** — Small, Medium, or Large Japanese character display
- **Keyboard Navigation** — Arrow keys to navigate cards, Enter/Space to flip
- **Online/Offline Detection** — Visual indicator with graceful offline fallback
- **Lesson Update Mechanism** — Check for new lesson content from a remote endpoint

### Two Interface Modes
- **Popup Panel** — Quick-access compact panel (400×550px) from the toolbar icon
- **Full Dashboard** — Comprehensive full-tab experience with sidebar navigation, progress charts, random card generator, and settings

---

## 📁 Project Structure
japanese-learner-extension/ ├── manifest.json # Extension manifest (Manifest V3) ├── background.js # Service worker for updates and messaging ├── popup/ │ ├── popup.html # Popup panel markup │ ├── popup.css # Popup styles (dark/light themes) │ └── popup.js # Popup logic and controllers ├── dashboard/ │ ├── dashboard.html # Full dashboard markup │ ├── dashboard.css # Dashboard styles (responsive, themed) │ └── dashboard.js # Dashboard logic and controllers ├── data/ │ └── lessons.json # All lesson content (3 modules, 116 cards, 15 quiz questions) ├── utils/ │ ├── storage.js # Chrome storage helper utilities │ ├── tts.js # Text-to-Speech helper with fallback │ └── theme.js # Theme management (dark/light/system) ├── icons/ │ ├── icon16.png # Toolbar icon (16x16) │ ├── icon48.png # Extension management icon (48x48) │ └── icon128.png # Store/install icon (128x128) ├── README.md # This file └── LICENSE.md # MIT License

---

## 🚀 Installation

### Prerequisites
- **Microsoft Edge** (version 88+) or **Google Chrome** (version 88+)
- **Windows 10/11** with Japanese language pack installed for TTS (see below)

### Steps

1. **Clone or download** this repository to your local machine.

2. **Create icon files** — Place valid PNG files named `icon16.png`, `icon48.png`, and `icon128.png` in the `icons/` folder. You can generate these from the included SVG template or use any icon generator.

3. **Open your browser's extension page:**
   - **Edge:** Navigate to `edge://extensions/`
   - **Chrome:** Navigate to `chrome://extensions/`

4. **Enable Developer Mode** — Toggle the developer mode switch (bottom-left in Edge, top-right in Chrome).

5. **Load the extension** — Click **"Load unpacked"** and select the `japanese-learner-extension/` root folder.

6. **Pin the extension** — Click the puzzle piece icon in the toolbar and pin **日本語 Learner** for easy access.

---

## 🔊 Setting Up Japanese Pronunciation

The extension uses the **Web Speech API** for pronunciation, which relies on voice packs installed on your operating system.

### Windows 10/11

1. Open **Settings** → **Time & Language** → **Language & Region**
2. Click **"Add a language"**
3. Search for **"Japanese (日本語)"**
4. Ensure **"Text-to-speech"** is checked during installation
5. **Restart your computer** after installation
6. Verify in the extension's Settings → TTS Voice Status should show ✅

### macOS

1. Open **System Settings** → **Accessibility** → **Spoken Content**
2. Click **"Manage Voices..."**
3. Download **Kyoko** or **Otoya** (Japanese voices)
4. Restart your browser

### Verification

Open browser DevTools (F12) → Console and run:

### speechSynthesis.getVoices().filter(v => v.lang.startsWith("ja"));

🛠️ Development
Modifying Lesson Content
Edit data/lessons.json to add or modify lessons. Each module follows this structure:

{
  "id": "unique-module-id",
  "title": "Module Title",
  "description": "Short description.",
  "icon": "🎌",
  "cards": [
    {
      "japanese": "日本語テキスト",
      "romaji": "nihongo tekisuto",
      "english": "English translation",
      "type": "word"
    }
  ],
  "quiz": [
    {
      "question": "Quiz question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Option A"
    }
  ]
}

# Connecting a Real Update Endpoint
1. Host your lessons.json file on a server or CDN
2. Update MOCK_UPDATE_URL in background.js with your URL
3. Ensure the JSON follows the same schema as data/lessons.json