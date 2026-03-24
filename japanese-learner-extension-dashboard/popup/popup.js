// popup.js — Main popup controller (Reviewed & Fixed)

(async function () {
  "use strict";

  // ============================
  // State
  // ============================

  let lessonsData = null;
  let currentModule = null;
  let currentCardIndex = 0;
  let currentQuizIndex = 0;
  let quizScore = 0;
  let settings = {};

  // ============================
  // DOM Helpers
  // ============================

  function $(sel) {
    return document.querySelector(sel);
  }

  function qsa(sel) {
    return document.querySelectorAll(sel);
  }

  // ============================
  // Init
  // ============================

  async function init() {
    try {
      await TTS.preloadVoices();
    } catch (e) {
      console.warn("[JapaneseLearner] TTS voice preload failed:", e);
    }

    // Retry voice loading after short delay (Edge popup quirk)
    setTimeout(async () => {
      try {
        await TTS.preloadVoices();
      } catch (e) {
        console.warn("[JapaneseLearner] TTS retry failed:", e);
      }
    }, 500);

    settings = await StorageHelper.getSettings();
    await ThemeManager.init();
    applySettings();
    await loadLessons();
    await renderModules();
    await updateStatsBar();
    detectOnlineStatus();
    bindEvents();
  }

  // ============================
  // Settings Application
  // ============================

  function applySettings() {
    document.documentElement.setAttribute("data-fontsize", settings.fontSize);

    var themeSelect = $("#setting-theme");
    if (themeSelect) {
      themeSelect.value = settings.theme;
    }

    var romajiCheckbox = $("#setting-romaji");
    if (romajiCheckbox) {
      romajiCheckbox.checked = settings.showRomaji;
    }

    var fontSizeSelect = $("#setting-fontsize");
    if (fontSizeSelect) {
      fontSizeSelect.value = settings.fontSize;
    }

    updateThemeIcon();
  }

  function updateThemeIcon() {
    var theme = document.documentElement.getAttribute("data-theme");
    var icon = $("#theme-icon");
    if (icon) {
      icon.textContent = theme === "dark" ? "☀️" : "🌙";
    }
  }

  // ============================
  // Lesson Loading
  // ============================

  async function loadLessons() {
    try {
      var stored = await StorageHelper.get(["lessonsData"]);
      if (stored.lessonsData && stored.lessonsData.modules) {
        lessonsData = stored.lessonsData;
      } else {
        var url = chrome.runtime.getURL("data/lessons.json");
        var response = await fetch(url);
        if (!response.ok) {
          throw new Error("Failed to fetch lessons.json: " + response.status);
        }
        lessonsData = await response.json();
        await StorageHelper.set({ lessonsData: lessonsData });
      }
    } catch (err) {
      console.error("[JapaneseLearner] Error loading lessons:", err);
      showToast("⚠️ Error loading lessons. Please reload.");
      lessonsData = { modules: [] };
    }
  }

  // ============================
  // Module Rendering
  // ============================

  async function renderModules() {
    var container = $("#module-list");
    if (!container) return;

    container.innerHTML = "";
    var progress = await StorageHelper.getProgress();

    if (!lessonsData || !lessonsData.modules) {
      container.innerHTML = '<p style="text-align:center;color:var(--text-secondary);">No lessons available.</p>';
      return;
    }

    for (var i = 0; i < lessonsData.modules.length; i++) {
      var mod = lessonsData.modules[i];
      var totalCards = mod.cards.length;
      var cardProgress = progress.lessonProgress[mod.id] || 0;
      var isCompleted = progress.completedLessons.indexOf(mod.id) !== -1;
      var progressPercent = isCompleted ? 100 : Math.round((cardProgress / totalCards) * 100);

      var statusClass = "not-started";
      var statusLabel = "Start";
      if (isCompleted) {
        statusClass = "completed";
        statusLabel = "✓ Done";
      } else if (cardProgress > 0) {
        statusClass = "in-progress";
        statusLabel = "Continue";
      }

      var card = document.createElement("div");
      card.className = "module-card";
      card.setAttribute("data-module-id", mod.id);
      card.innerHTML =
        '<div class="module-card-header">' +
          '<div class="module-icon">' + mod.icon + "</div>" +
          '<div class="module-info">' +
            "<h3>" + mod.title + "</h3>" +
            "<p>" + mod.description + "</p>" +
          "</div>" +
        "</div>" +
        '<div class="module-meta">' +
          '<span class="module-card-count">' + totalCards + " cards · " + mod.quiz.length + " quiz questions</span>" +
          '<span class="module-status ' + statusClass + '">' + statusLabel + "</span>" +
        "</div>" +
        '<div class="module-progress-bar">' +
          '<div class="module-progress-fill" style="width: ' + progressPercent + '%"></div>' +
        "</div>";

      card.addEventListener("click", (function (moduleId) {
        return function () {
          openModule(moduleId);
        };
      })(mod.id));

      container.appendChild(card);
    }

    // Show last updated
    var updateData = await StorageHelper.get(["lastUpdated"]);
    var lastUpdatedEl = $("#last-updated-info");
    if (lastUpdatedEl) {
      if (updateData.lastUpdated) {
        lastUpdatedEl.textContent = "Last lesson update: " + new Date(updateData.lastUpdated).toLocaleString();
      } else {
        lastUpdatedEl.textContent = "Last lesson update: Never (using built-in lessons)";
      }
    }
  }

  // ============================
  // Stats
  // ============================

  async function updateStatsBar() {
    var progress = await StorageHelper.getProgress();
    var streak = await StorageHelper.updateStreak();

    var xpDisplay = $("#xp-display");
    if (xpDisplay) {
      xpDisplay.textContent = progress.xp + " XP";
    }

    var streakDisplay = $("#streak-display");
    if (streakDisplay) {
      streakDisplay.textContent = streak + " day streak";
    }
  }

  function detectOnlineStatus() {
    function update() {
      var online = navigator.onLine;
      var dot = $("#online-indicator");
      var label = $("#online-label");

      if (dot) {
        dot.className = online ? "online-dot online" : "online-dot offline";
        dot.title = online ? "Online" : "Offline";
      }
      if (label) {
        label.textContent = online ? "Online" : "Offline";
      }
    }

    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
  }

  // ============================
  // Navigation
  // ============================

  function showView(viewName) {
    var allViews = qsa(".view");
    for (var i = 0; i < allViews.length; i++) {
      allViews[i].classList.remove("active");
    }

    var target = $("#view-" + viewName);
    if (target) {
      target.classList.add("active");
    }
  }

  // ============================
  // Flashcard Logic
  // ============================

  function openModule(moduleId) {
    if (!lessonsData || !lessonsData.modules) return;

    currentModule = null;
    for (var i = 0; i < lessonsData.modules.length; i++) {
      if (lessonsData.modules[i].id === moduleId) {
        currentModule = lessonsData.modules[i];
        break;
      }
    }

    if (!currentModule) return;

    currentCardIndex = 0;
    renderCard();
    showView("flashcard");
  }

  function renderCard() {
    if (!currentModule || !currentModule.cards || currentModule.cards.length === 0) return;

    var card = currentModule.cards[currentCardIndex];
    var total = currentModule.cards.length;

    var jpEl = $("#card-japanese");
    if (jpEl) {
      jpEl.textContent = card.japanese;
    }

    var romajiEl = $("#card-romaji");
    if (romajiEl) {
      romajiEl.textContent = card.romaji;
      if (settings.showRomaji) {
        romajiEl.className = "card-romaji";
      } else {
        romajiEl.className = "card-romaji hidden";
      }
    }

    var engEl = $("#card-english");
    if (engEl) {
      engEl.textContent = card.english;
    }

    var badgeEl = $("#card-type-badge");
    if (badgeEl) {
      badgeEl.textContent = card.type;
    }

    var counterEl = $("#card-counter");
    if (counterEl) {
      counterEl.textContent = (currentCardIndex + 1) + " / " + total;
    }

    var progressBar = $("#card-progress-bar");
    if (progressBar) {
      var progressPct = ((currentCardIndex + 1) / total) * 100;
      progressBar.style.width = progressPct + "%";
    }

    // Remove flip state
    var flashcard = $("#flashcard");
    if (flashcard) {
      flashcard.classList.remove("flipped");
    }

    // Show quiz button on last card
    var quizBtn = $("#btn-start-quiz");
    if (quizBtn) {
      if (currentCardIndex === total - 1) {
        quizBtn.style.display = "block";
      } else {
        quizBtn.style.display = "none";
      }
    }

    // Disable prev on first card
    var prevBtn = $("#btn-prev-card");
    if (prevBtn) {
      prevBtn.disabled = (currentCardIndex === 0);
    }

    // Save progress
    StorageHelper.saveLessonProgress(currentModule.id, currentCardIndex + 1);
  }

  function updateRomajiVisibility() {
    var romajiEl = $("#card-romaji");
    if (romajiEl) {
      if (settings.showRomaji) {
        romajiEl.className = "card-romaji";
      } else {
        romajiEl.className = "card-romaji hidden";
      }
    }
  }

  // ============================
  // Quiz Logic
  // ============================

  function startQuiz() {
    if (!currentModule || !currentModule.quiz || currentModule.quiz.length === 0) {
      showToast("No quiz available for this module.");
      return;
    }

    currentQuizIndex = 0;
    quizScore = 0;
    renderQuizQuestion();
    showView("quiz");
  }

  function renderQuizQuestion() {
    if (!currentModule || !currentModule.quiz) return;

    var quiz = currentModule.quiz;
    var q = quiz[currentQuizIndex];
    var total = quiz.length;

    var counterEl = $("#quiz-counter");
    if (counterEl) {
      counterEl.textContent = (currentQuizIndex + 1) + " / " + total;
    }

    var progressBar = $("#quiz-progress-bar");
    if (progressBar) {
      var pct = ((currentQuizIndex + 1) / total) * 100;
      progressBar.style.width = pct + "%";
    }

    var questionEl = $("#quiz-question");
    if (questionEl) {
      questionEl.textContent = q.question;
    }

    var optionsContainer = $("#quiz-options");
    if (!optionsContainer) return;

    optionsContainer.innerHTML = "";

    for (var i = 0; i < q.options.length; i++) {
      (function (optionText) {
        var btn = document.createElement("button");
        btn.className = "quiz-option-btn";
        btn.textContent = optionText;
        btn.addEventListener("click", function () {
          handleAnswer(btn, optionText, q.answer);
        });
        optionsContainer.appendChild(btn);
      })(q.options[i]);
    }

    var feedbackEl = $("#quiz-feedback");
    if (feedbackEl) {
      feedbackEl.style.display = "none";
    }

    var nextBtn = $("#btn-next-question");
    if (nextBtn) {
      nextBtn.style.display = "none";
    }
  }

  function handleAnswer(btnElement, selected, correct) {
    var optionsContainer = $("#quiz-options");
    if (!optionsContainer) return;

    var allBtns = optionsContainer.querySelectorAll(".quiz-option-btn");
    for (var i = 0; i < allBtns.length; i++) {
      allBtns[i].classList.add("disabled");
      allBtns[i].disabled = true;
      if (allBtns[i].textContent === correct) {
        allBtns[i].classList.add("correct");
      }
    }

    var feedback = $("#quiz-feedback");
    if (feedback) {
      feedback.style.display = "block";

      if (selected === correct) {
        quizScore++;
        feedback.className = "quiz-feedback correct";
        feedback.textContent = "✅ Correct! Great job!";
      } else {
        btnElement.classList.add("wrong");
        feedback.className = "quiz-feedback wrong";
        feedback.textContent = "❌ Incorrect. The answer is: " + correct;
      }
    }

    var nextBtn = $("#btn-next-question");
    if (nextBtn) {
      nextBtn.style.display = "block";
    }
  }

  async function showResults() {
    if (!currentModule || !currentModule.quiz) return;

    var total = currentModule.quiz.length;
    var percent = Math.round((quizScore / total) * 100);
    var earnedXP = quizScore * 10;

    var scoreEl = $("#results-score");
    if (scoreEl) {
      scoreEl.textContent = "You scored " + quizScore + " / " + total + " (" + percent + "%)";
    }

    var xpEl = $("#results-xp");
    if (xpEl) {
      xpEl.textContent = "+" + earnedXP + " XP earned!";
    }

    await StorageHelper.addXP(earnedXP);

    if (percent >= 80) {
      await StorageHelper.markLessonComplete(currentModule.id);
    }

    await updateStatsBar();
    showView("results");
  }

  // ============================
  // Toast Notification
  // ============================

  function showToast(message) {
    var toast = $(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(function () {
      toast.classList.remove("show");
    }, 2500);
  }

  // ============================
  // Event Bindings
  // ============================

  function bindEvents() {
    // ---------- Theme toggle ----------
    var themeToggle = $("#btn-theme-toggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", async function () {
        var next = await ThemeManager.toggle();
        settings.theme = next;
        updateThemeIcon();
      });
    }

    // ---------- Settings view ----------
    var settingsBtn = $("#btn-settings");
    if (settingsBtn) {
      settingsBtn.addEventListener("click", function () {
        showView("settings");
      });
    }

    var backFromSettings = $("#btn-back-from-settings");
    if (backFromSettings) {
      backFromSettings.addEventListener("click", async function () {
        await renderModules();
        showView("modules");
      });
    }

    // ---------- Theme setting dropdown ----------
    var themeSelect = $("#setting-theme");
    if (themeSelect) {
      themeSelect.addEventListener("change", async function (e) {
        var val = e.target.value;
        await StorageHelper.set({ theme: val });
        settings.theme = val;
        ThemeManager.apply(val);
        updateThemeIcon();
      });
    }

    // ---------- Romaji setting ----------
    var romajiCheckbox = $("#setting-romaji");
    if (romajiCheckbox) {
      romajiCheckbox.addEventListener("change", async function (e) {
        var val = e.target.checked;
        await StorageHelper.set({ showRomaji: val });
        settings.showRomaji = val;
        updateRomajiVisibility();
      });
    }

    // ---------- Font size setting ----------
    var fontSizeSelect = $("#setting-fontsize");
    if (fontSizeSelect) {
      fontSizeSelect.addEventListener("change", async function (e) {
        var val = e.target.value;
        await StorageHelper.set({ fontSize: val });
        settings.fontSize = val;
        document.documentElement.setAttribute("data-fontsize", val);
      });
    }

    // ---------- Reset progress ----------
    var resetBtn = $("#btn-reset-progress");
    if (resetBtn) {
      resetBtn.addEventListener("click", async function () {
        var confirmed = confirm("Are you sure you want to reset all progress? This cannot be undone.");
        if (confirmed) {
          await StorageHelper.resetProgress();
          await updateStatsBar();
          await renderModules();
          showToast("Progress has been reset.");
        }
      });
    }

    // ---------- Check for updates ----------
    var updateBtn = $("#btn-check-updates");
    if (updateBtn) {
      updateBtn.addEventListener("click", async function () {
        showToast("Checking for updates...");
        try {
          var result = await chrome.runtime.sendMessage({ action: "checkForUpdates" });
          if (result && result.success) {
            await loadLessons();
            await renderModules();
            showToast("✅ Lessons updated successfully!");
          } else {
            showToast("ℹ️ No updates available or offline.");
          }
        } catch (err) {
          console.warn("[JapaneseLearner] Update check error:", err);
          showToast("⚠️ Update check failed. Using cached lessons.");
        }
      });
    }

    // ---------- Open dashboard ----------
    var dashboardBtn = $("#btn-open-dashboard");
    if (dashboardBtn) {
      dashboardBtn.addEventListener("click", function () {
        chrome.tabs.create({ url: chrome.runtime.getURL("dashboard/dashboard.html") });
      });
    }

    // ---------- Flashcard flip ----------
    var flashcard = $("#flashcard");
    if (flashcard) {
      flashcard.addEventListener("click", function (e) {
        if (e.target.closest(".btn-speak")) return;
        flashcard.classList.toggle("flipped");
      });

      flashcard.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          flashcard.classList.toggle("flipped");
        }
      });
    }

    // ---------- Speak button ----------
    var speakBtn = $("#btn-speak");
    if (speakBtn) {
      speakBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (currentModule && currentModule.cards && currentModule.cards[currentCardIndex]) {
          TTS.speak(currentModule.cards[currentCardIndex].japanese);
        }
      });
    }

    // ---------- Card navigation ----------
    var prevBtn = $("#btn-prev-card");
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        if (currentModule && currentCardIndex > 0) {
          currentCardIndex--;
          renderCard();
        }
      });
    }

    var nextBtn = $("#btn-next-card");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (currentModule && currentCardIndex < currentModule.cards.length - 1) {
          currentCardIndex++;
          renderCard();
        }
      });
    }

    // ---------- Keyboard navigation for cards ----------
    document.addEventListener("keydown", function (e) {
      var flashcardView = $("#view-flashcard");
      if (!flashcardView || !flashcardView.classList.contains("active")) return;
      if (!currentModule || !currentModule.cards) return;

      if (e.key === "ArrowLeft" && currentCardIndex > 0) {
        currentCardIndex--;
        renderCard();
      }
      if (e.key === "ArrowRight" && currentCardIndex < currentModule.cards.length - 1) {
        currentCardIndex++;
        renderCard();
      }
    });

    // ---------- Start quiz ----------
    var startQuizBtn = $("#btn-start-quiz");
    if (startQuizBtn) {
      startQuizBtn.addEventListener("click", function () {
        startQuiz();
      });
    }

    // ---------- Back from flashcard ----------
    var backToModules = $("#btn-back-to-modules");
    if (backToModules) {
      backToModules.addEventListener("click", async function () {
        await renderModules();
        showView("modules");
      });
    }

    // ---------- Back from quiz ----------
    var backToCards = $("#btn-back-to-cards");
    if (backToCards) {
      backToCards.addEventListener("click", function () {
        showView("flashcard");
      });
    }

    // ---------- Next quiz question ----------
    var nextQuestionBtn = $("#btn-next-question");
    if (nextQuestionBtn) {
      nextQuestionBtn.addEventListener("click", function () {
        currentQuizIndex++;
        if (currentModule && currentModule.quiz && currentQuizIndex < currentModule.quiz.length) {
          renderQuizQuestion();
        } else {
          showResults();
        }
      });
    }

    // ---------- Retry quiz ----------
    var retryBtn = $("#btn-retry-quiz");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        startQuiz();
      });
    }

    // ---------- Results home ----------
    var resultsHome = $("#btn-results-home");
    if (resultsHome) {
      resultsHome.addEventListener("click", async function () {
        await renderModules();
        showView("modules");
      });
    }
  }

  // ============================
  // Bootstrap
  // ============================

  init();

})();