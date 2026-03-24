// utils/tts.js — Text-to-Speech helper with improved fallback

var TTS = {
  _voicesLoaded: false,
  _japaneseVoice: null,

  speak: function (text, lang) {
    lang = lang || "ja-JP";

    if (!("speechSynthesis" in window)) {
      console.warn("[TTS] Speech synthesis not supported.");
      TTS._showVoiceWarning("Your browser does not support speech synthesis.");
      return;
    }

    window.speechSynthesis.cancel();

    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.85;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Try to use cached Japanese voice
    if (TTS._japaneseVoice) {
      utterance.voice = TTS._japaneseVoice;
    } else {
      // Attempt to find one now
      var voices = window.speechSynthesis.getVoices();
      var jpVoice = TTS._findJapaneseVoice(voices);
      if (jpVoice) {
        TTS._japaneseVoice = jpVoice;
        utterance.voice = jpVoice;
      } else {
        console.warn("[TTS] No Japanese voice found. Attempting with lang tag only.");
        TTS._showVoiceWarning(
          "No Japanese voice installed. Go to Windows Settings → Time & Language → Language & Region → Add Japanese with Text-to-Speech enabled, then restart your browser."
        );
      }
    }

    utterance.onerror = function (event) {
      console.error("[TTS] Speech error:", event.error);
    };

    window.speechSynthesis.speak(utterance);
  },

  preloadVoices: function () {
    return new Promise(function (resolve) {
      if (!("speechSynthesis" in window)) {
        resolve([]);
        return;
      }

      var voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        TTS._cacheJapaneseVoice(voices);
        TTS._voicesLoaded = true;
        resolve(voices);
      } else {
        window.speechSynthesis.onvoiceschanged = function () {
          var loadedVoices = window.speechSynthesis.getVoices();
          TTS._cacheJapaneseVoice(loadedVoices);
          TTS._voicesLoaded = true;
          resolve(loadedVoices);
        };

        // Timeout fallback in case onvoiceschanged never fires
        setTimeout(function () {
          if (!TTS._voicesLoaded) {
            var fallbackVoices = window.speechSynthesis.getVoices();
            TTS._cacheJapaneseVoice(fallbackVoices);
            TTS._voicesLoaded = true;
            resolve(fallbackVoices);
          }
        }, 2000);
      }
    });
  },

  _findJapaneseVoice: function (voices) {
    if (!voices || voices.length === 0) return null;

    // Priority: prefer Microsoft Neural voices, then any Japanese voice
    var priorities = ["Nanami", "Ayumi", "Haruka", "Ichiro", "Kyoko", "Otoya"];

    for (var p = 0; p < priorities.length; p++) {
      for (var v = 0; v < voices.length; v++) {
        if (voices[v].name.indexOf(priorities[p]) !== -1) {
          return voices[v];
        }
      }
    }

    // Fallback: any voice with ja language
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].lang === "ja-JP" || voices[i].lang.indexOf("ja") === 0) {
        return voices[i];
      }
    }

    return null;
  },

  _cacheJapaneseVoice: function (voices) {
    var found = TTS._findJapaneseVoice(voices);
    if (found) {
      TTS._japaneseVoice = found;
      console.log("[TTS] Japanese voice found:", found.name, found.lang);
    } else {
      console.warn("[TTS] No Japanese voice available on this system.");
    }
  },

  hasJapaneseVoice: function () {
    return TTS._japaneseVoice !== null;
  },

  _showVoiceWarning: function (message) {
    var existing = document.querySelector(".tts-warning-toast");
    if (existing) {
      existing.remove();
    }

    var toast = document.createElement("div");
    toast.className = "tts-warning-toast";
    toast.style.cssText =
      "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);" +
      "max-width:360px;padding:12px 18px;background:#1D1D1F;color:#FFF;" +
      "font-size:0.75rem;line-height:1.4;border-radius:12px;z-index:9999;" +
      "box-shadow:0 8px 30px rgba(0,0,0,0.3);text-align:center;";
    toast.textContent = message;

    var closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
    closeBtn.style.cssText =
      "position:absolute;top:4px;right:8px;background:none;border:none;" +
      "color:#FFF;font-size:0.85rem;cursor:pointer;padding:2px 6px;";
    closeBtn.addEventListener("click", function () {
      toast.remove();
    });

    toast.style.position = "fixed";
    toast.appendChild(closeBtn);
    document.body.appendChild(toast);

    setTimeout(function () {
      if (toast.parentNode) {
        toast.remove();
      }
    }, 10000);
  }
};