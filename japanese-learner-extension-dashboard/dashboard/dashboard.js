// dashboard.js — Full Dashboard Controller (Reviewed & Fixed)

(async function () {
  "use strict";

  // ============================
  // State
  // ============================

  var lessonsData = null;
  var settings = {};

  // Study state
  var studyModule = null;
  var studyCardIndex = 0;

  // Quiz state
  var quizModule = null;
  var quizQuestions = [];
  var quizIndex = 0;
  var quizScore = 0;
  var quizAnswers = [];
  var quizAnswered = false;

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
      console.warn("[Dashboard] TTS preload failed:", e);
    }

    setTimeout(function () {
      try {
        TTS.preloadVoices();
      } catch (e) {
        console.warn("[Dashboard] TTS retry failed:", e);
      }
    }, 500);

    settings = await StorageHelper.getSettings();
    await ThemeManager.init();
    applySettings();
    await loadLessons();
    await renderHome();
    await updateSidebarStats();
    detectOnlineStatus();
    bindEvents();
    checkTTSStatus();
  }

  // ============================
  // Settings
  // ============================

  function applySettings() {
    document.documentElement.setAttribute("data-fontsize", settings.fontSize);

    var themeSelect = $("#dash-setting-theme");
    if (themeSelect) {
      themeSelect.value = settings.theme;
    }

    var romajiCheck = $("#dash-setting-romaji");
    if (romajiCheck) {
      romajiCheck.checked = settings.showRomaji;
    }

    var fontSelect = $("#dash-setting-fontsize");
    if (fontSelect) {
      fontSelect.value = settings.fontSize;
    }

    updateDashThemeIcon();
  }

  function updateDashThemeIcon() {
    var theme = document.documentElement.getAttribute("data-theme");
    var icon = $("#dash-theme-icon");
    if (icon) {
      icon.textContent = theme === "dark" ? "☀️" : "🌙";
    }
  }

  function checkTTSStatus() {
    var statusEl = $("#tts-status-text");
    if (!statusEl) {
      return;
    }

    if (!("speechSynthesis" in window)) {
      statusEl.textContent = "❌ Speech synthesis not supported in this browser.";
      return;
    }

    if (typeof TTS !== "undefined" && TTS.hasJapaneseVoice()) {
      var voice = TTS._japaneseVoice;
      statusEl.textContent = "✅ Japanese voice available: " + (voice ? voice.name : "Unknown");
    } else {
      statusEl.textContent = "⚠️ No Japanese voice found. Install via Windows Settings → Language.";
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
          throw new Error("Fetch failed: " + response.status);
        }
        lessonsData = await response.json();
        await StorageHelper.set({ lessonsData: lessonsData });
      }
    } catch (err) {
      console.error("[Dashboard] Error loading lessons:", err);
      showDashToast("⚠️ Error loading lessons.");
      lessonsData = { modules: [] };
    }
  }

  // ============================
  // Online Status
  // ============================

  function detectOnlineStatus() {
    function update() {
      var online = navigator.onLine;
      var dot = $("#sidebar-online-dot");
      var label = $("#sidebar-online-label");
      if (dot) {
        dot.className = online ? "online-dot online" : "online-dot offline";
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
  // Sidebar Stats
  // ============================

  async function updateSidebarStats() {
    var progress = await StorageHelper.getProgress();
    var streak = await StorageHelper.updateStreak();

    var xpEl = $("#sidebar-xp");
    if (xpEl) {
      xpEl.textContent = progress.xp + " XP";
    }

    var streakEl = $("#sidebar-streak");
    if (streakEl) {
      streakEl.textContent = streak + " day streak";
    }
  }

  // ============================
  // View Navigation
  // ============================

  function showDashView(viewName) {
    var allViews = qsa(".dash-view");
    for (var i = 0; i < allViews.length; i++) {
      allViews[i].classList.remove("active");
    }

    var target = $("#dash-view-" + viewName);
    if (target) {
      target.classList.add("active");
    }

    // Update active nav item
    var navItems = qsa(".nav-item");
    for (var j = 0; j < navItems.length; j++) {
      navItems[j].classList.remove("active");
      if (navItems[j].getAttribute("data-view") === viewName) {
        navItems[j].classList.add("active");
      }
    }

    // Update topbar title
    var titles = {
      "home": "Home",
      "study": "Study",
      "quiz-hub": "Quiz Hub",
      "progress": "Progress",
      "settings": "Settings"
    };
    var topTitle = $("#topbar-title");
    if (topTitle) {
      topTitle.textContent = titles[viewName] || "Dashboard";
    }
  }

  // ============================
  // Home View
  // ============================

  async function renderHome() {
    var progress = await StorageHelper.getProgress();
    var streak = await StorageHelper.updateStreak();

    var xpEl = $("#home-total-xp");
    if (xpEl) {
      xpEl.textContent = progress.xp;
    }

    var streakEl = $("#home-streak");
    if (streakEl) {
      streakEl.textContent = streak;
    }

    var completedEl = $("#home-completed");
    if (completedEl) {
      completedEl.textContent = progress.completedLessons.length;
    }

    var totalCards = 0;
    if (lessonsData && lessonsData.modules) {
      for (var t = 0; t < lessonsData.modules.length; t++) {
        totalCards += lessonsData.modules[t].cards.length;
      }
    }
    var totalCardsEl = $("#home-total-cards");
    if (totalCardsEl) {
      totalCardsEl.textContent = totalCards;
    }

    // Greeting
    var hour = new Date().getHours();
    var greetText = "Welcome back!";
    if (hour < 12) {
      greetText = "Good morning! ☀️";
    } else if (hour < 18) {
      greetText = "Good afternoon! 🌤️";
    } else {
      greetText = "Good evening! 🌙";
    }

    var greetEl = $("#hero-greeting-text");
    if (greetEl) {
      greetEl.textContent = greetText;
    }

    // Module cards
    renderModuleGrid("home-module-list", progress, function (moduleId) {
      showDashView("study");
      openStudyModule(moduleId);
    });

    // Update last updated in settings
    var updateData = await StorageHelper.get(["lastUpdated"]);
    var luEl = $("#dash-last-updated");
    if (luEl) {
      if (updateData.lastUpdated) {
        luEl.textContent = "Last updated: " + new Date(updateData.lastUpdated).toLocaleString();
      } else {
        luEl.textContent = "Last updated: Never (using built-in lessons)";
      }
    }
  }

  // ============================
  // Shared Module Grid Renderer
  // ============================

  function renderModuleGrid(containerId, progress, onClickFn) {
    var container = $("#" + containerId);
    if (!container) {
      return;
    }
    container.innerHTML = "";

    if (!lessonsData || !lessonsData.modules) {
      return;
    }

    for (var i = 0; i < lessonsData.modules.length; i++) {
      (function (mod) {
        var totalCards = mod.cards.length;
        var cardProgress = progress.lessonProgress[mod.id] || 0;
        var isCompleted = progress.completedLessons.indexOf(mod.id) !== -1;
        var pct = isCompleted ? 100 : Math.round((cardProgress / totalCards) * 100);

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
        card.className = "home-module-card";
        card.innerHTML =
          '<div class="hmc-header">' +
            '<div class="hmc-icon">' + mod.icon + '</div>' +
            '<div class="hmc-info">' +
              '<h4>' + mod.title + '</h4>' +
              '<p>' + mod.description + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="hmc-meta">' +
            '<span class="hmc-count">' + totalCards + ' cards · ' + mod.quiz.length + ' questions</span>' +
            '<span class="hmc-status ' + statusClass + '">' + statusLabel + '</span>' +
          '</div>' +
          '<div class="hmc-progress">' +
            '<div class="hmc-progress-fill" style="width:' + pct + '%"></div>' +
          '</div>';

        var clicked = false;
        card.addEventListener("click", function () {
          if (clicked) {
            return;
          }
          clicked = true;
          onClickFn(mod.id);
          setTimeout(function () {
            clicked = false;
          }, 500);
        });

        container.appendChild(card);
      })(lessonsData.modules[i]);
    }
  }

  // ============================
  // Study View
  // ============================

  function openStudyModule(moduleId) {
    if (!lessonsData || !lessonsData.modules) {
      return;
    }

    studyModule = null;
    for (var i = 0; i < lessonsData.modules.length; i++) {
      if (lessonsData.modules[i].id === moduleId) {
        studyModule = lessonsData.modules[i];
        break;
      }
    }

    if (!studyModule) {
      return;
    }

    studyCardIndex = 0;

    var selectEl = $("#study-module-select");
    if (selectEl) {
      selectEl.style.display = "none";
    }

    var sessionEl = $("#study-session");
    if (sessionEl) {
      sessionEl.style.display = "block";
    }

    var titleEl = $("#study-module-title");
    if (titleEl) {
      titleEl.textContent = studyModule.title;
    }

    renderStudyCard();
  }

  function renderStudyCard() {
    if (!studyModule || !studyModule.cards || studyModule.cards.length === 0) {
      return;
    }

    var card = studyModule.cards[studyCardIndex];
    var total = studyModule.cards.length;

    var jpEl = $("#study-japanese");
    if (jpEl) {
      jpEl.textContent = card.japanese;
    }

    var romEl = $("#study-romaji");
    if (romEl) {
      romEl.textContent = card.romaji;
      if (settings.showRomaji) {
        romEl.className = "study-romaji";
      } else {
        romEl.className = "study-romaji hidden";
      }
    }

    var engEl = $("#study-english");
    if (engEl) {
      engEl.textContent = card.english;
    }

    var badgeEl = $("#study-type-badge");
    if (badgeEl) {
      badgeEl.textContent = card.type;
    }

    var counterEl = $("#study-card-counter");
    if (counterEl) {
      counterEl.textContent = (studyCardIndex + 1) + " / " + total;
    }

    var progressBar = $("#study-progress-bar");
    if (progressBar) {
      var pct = ((studyCardIndex + 1) / total) * 100;
      progressBar.style.width = pct + "%";
    }

    var flashcard = $("#study-flashcard");
    if (flashcard) {
      flashcard.classList.remove("flipped");
    }

    var quizBtn = $("#btn-study-to-quiz");
    if (quizBtn) {
      if (studyCardIndex === total - 1) {
        quizBtn.style.display = "block";
      } else {
        quizBtn.style.display = "none";
      }
    }

    var prevBtn = $("#btn-study-prev");
    if (prevBtn) {
      prevBtn.disabled = (studyCardIndex === 0);
    }

    StorageHelper.saveLessonProgress(studyModule.id, studyCardIndex + 1);
  }

  function closeStudySession() {
    studyModule = null;
    studyCardIndex = 0;

    var sessionEl = $("#study-session");
    if (sessionEl) {
      sessionEl.style.display = "none";
    }

    var selectEl = $("#study-module-select");
    if (selectEl) {
      selectEl.style.display = "block";
    }
  }

  async function renderStudyModuleList() {
    var progress = await StorageHelper.getProgress();
    renderModuleGrid("study-module-grid", progress, function (moduleId) {
      openStudyModule(moduleId);
    });
  }

  // ============================
  // Quiz Hub
  // ============================

  async function renderQuizHub() {
    var progress = await StorageHelper.getProgress();
    renderModuleGrid("quiz-hub-grid", progress, function (moduleId) {
      startModuleQuiz(moduleId);
    });
  }

  function findModuleById(moduleId) {
    if (!lessonsData || !lessonsData.modules) {
      return null;
    }
    for (var i = 0; i < lessonsData.modules.length; i++) {
      if (lessonsData.modules[i].id === moduleId) {
        return lessonsData.modules[i];
      }
    }
    return null;
  }

  function startModuleQuiz(moduleId) {
    var mod = findModuleById(moduleId);
    if (!mod || !mod.quiz || mod.quiz.length === 0) {
      showDashToast("No quiz available for this module.");
      return;
    }

    quizModule = mod;
    quizQuestions = mod.quiz.slice();
    quizIndex = 0;
    quizScore = 0;
    quizAnswers = [];
    quizAnswered = false;

    var selectEl = $("#quiz-hub-select");
    if (selectEl) {
      selectEl.style.display = "none";
    }

    var resultsEl = $("#quiz-results");
    if (resultsEl) {
      resultsEl.style.display = "none";
    }

    var activeEl = $("#quiz-active");
    if (activeEl) {
      activeEl.style.display = "block";
    }

    var titleEl = $("#dash-quiz-title");
    if (titleEl) {
      titleEl.textContent = mod.title + " Quiz";
    }

    renderDashQuizQuestion();
  }

  function startMixedQuiz() {
    if (!lessonsData || !lessonsData.modules) {
      return;
    }

    var allQuestions = [];
    for (var i = 0; i < lessonsData.modules.length; i++) {
      var mod = lessonsData.modules[i];
      if (mod.quiz) {
        for (var j = 0; j < mod.quiz.length; j++) {
          allQuestions.push(mod.quiz[j]);
        }
      }
    }

    if (allQuestions.length === 0) {
      showDashToast("No quiz questions available.");
      return;
    }

    // Fisher-Yates shuffle
    for (var k = allQuestions.length - 1; k > 0; k--) {
      var rand = Math.floor(Math.random() * (k + 1));
      var temp = allQuestions[k];
      allQuestions[k] = allQuestions[rand];
      allQuestions[rand] = temp;
    }

    quizModule = { title: "Mixed", id: "mixed", quiz: allQuestions };
    quizQuestions = allQuestions;
    quizIndex = 0;
    quizScore = 0;
    quizAnswers = [];
    quizAnswered = false;

    var selectEl = $("#quiz-hub-select");
    if (selectEl) {
      selectEl.style.display = "none";
    }

    var resultsEl = $("#quiz-results");
    if (resultsEl) {
      resultsEl.style.display = "none";
    }

    var activeEl = $("#quiz-active");
    if (activeEl) {
      activeEl.style.display = "block";
    }

    var titleEl = $("#dash-quiz-title");
    if (titleEl) {
      titleEl.textContent = "Mixed Quiz (All Modules)";
    }

    renderDashQuizQuestion();
  }

  function renderDashQuizQuestion() {
    if (!quizQuestions || quizQuestions.length === 0) {
      return;
    }

    quizAnswered = false;

    var q = quizQuestions[quizIndex];
    var total = quizQuestions.length;

    var counterEl = $("#dash-quiz-counter");
    if (counterEl) {
      counterEl.textContent = (quizIndex + 1) + " / " + total;
    }

    var progressBar = $("#dash-quiz-progress");
    if (progressBar) {
      var pct = ((quizIndex + 1) / total) * 100;
      progressBar.style.width = pct + "%";
    }

    var questionEl = $("#dash-quiz-question");
    if (questionEl) {
      questionEl.textContent = q.question;
    }

    var optionsContainer = $("#dash-quiz-options");
    if (!optionsContainer) {
      return;
    }
    optionsContainer.innerHTML = "";

    for (var i = 0; i < q.options.length; i++) {
      (function (optionText) {
        var btn = document.createElement("button");
        btn.className = "dash-quiz-option-btn";
        btn.textContent = optionText;
        btn.addEventListener("click", function () {
          handleDashAnswer(btn, optionText, q.answer, q.question);
        });
        optionsContainer.appendChild(btn);
      })(q.options[i]);
    }

    var feedbackEl = $("#dash-quiz-feedback");
    if (feedbackEl) {
      feedbackEl.style.display = "none";
      feedbackEl.textContent = "";
    }

    var nextBtn = $("#btn-dash-next-q");
    if (nextBtn) {
      nextBtn.style.display = "none";
    }
  }

  function handleDashAnswer(btnElement, selected, correct, question) {
    // Prevent double-click
    if (quizAnswered) {
      return;
    }
    quizAnswered = true;

    var optionsContainer = $("#dash-quiz-options");
    if (!optionsContainer) {
      return;
    }

    var allBtns = optionsContainer.querySelectorAll(".dash-quiz-option-btn");
    for (var i = 0; i < allBtns.length; i++) {
      allBtns[i].classList.add("disabled");
      allBtns[i].disabled = true;
      if (allBtns[i].textContent === correct) {
        allBtns[i].classList.add("correct");
      }
    }

    var isCorrect = (selected === correct);
    if (isCorrect) {
      quizScore++;
    }

    quizAnswers.push({
      question: question,
      selected: selected,
      correct: correct,
      isCorrect: isCorrect
    });

    var feedback = $("#dash-quiz-feedback");
    if (feedback) {
      feedback.style.display = "block";
      if (isCorrect) {
        feedback.className = "dash-quiz-feedback correct";
        feedback.textContent = "✅ Correct! Great job!";
      } else {
        btnElement.classList.add("wrong");
        feedback.className = "dash-quiz-feedback wrong";
        feedback.textContent = "❌ Incorrect. The answer is: " + correct;
      }
    }

    var nextBtn = $("#btn-dash-next-q");
    if (nextBtn) {
      nextBtn.style.display = "block";
    }
  }

  async function showDashQuizResults() {
    if (!quizQuestions || quizQuestions.length === 0) {
      return;
    }

    var total = quizQuestions.length;
    var percent = Math.round((quizScore / total) * 100);
    var earnedXP = quizScore * 10;

    var scoreEl = $("#dash-results-score");
    if (scoreEl) {
      scoreEl.textContent = "You scored " + quizScore + " / " + total + " (" + percent + "%)";
    }

    var xpEl = $("#dash-results-xp");
    if (xpEl) {
      xpEl.textContent = "+" + earnedXP + " XP earned!";
    }

    // Breakdown
    var breakdownEl = $("#dash-results-breakdown");
    if (breakdownEl) {
      breakdownEl.innerHTML = "";
      for (var i = 0; i < quizAnswers.length; i++) {
        var a = quizAnswers[i];
        var row = document.createElement("div");
        row.className = "results-breakdown-item";

        var leftSpan = document.createElement("span");
        leftSpan.textContent = (a.isCorrect ? "✅ " : "❌ ") + a.question;

        var rightSpan = document.createElement("span");
        if (a.isCorrect) {
          rightSpan.textContent = a.correct;
        } else {
          var strong = document.createElement("strong");
          strong.textContent = a.correct;
          rightSpan.appendChild(strong);
        }

        row.appendChild(leftSpan);
        row.appendChild(rightSpan);
        breakdownEl.appendChild(row);
      }
    }

    await StorageHelper.addXP(earnedXP);

    if (quizModule && quizModule.id && quizModule.id !== "mixed" && percent >= 80) {
      await StorageHelper.markLessonComplete(quizModule.id);
    }

    await updateSidebarStats();

    var activeEl = $("#quiz-active");
    if (activeEl) {
      activeEl.style.display = "none";
    }

    var resultsEl = $("#quiz-results");
    if (resultsEl) {
      resultsEl.style.display = "block";
    }
  }

  function resetQuizHub() {
    quizModule = null;
    quizQuestions = [];
    quizIndex = 0;
    quizScore = 0;
    quizAnswers = [];
    quizAnswered = false;

    var selectEl = $("#quiz-hub-select");
    if (selectEl) {
      selectEl.style.display = "block";
    }

    var activeEl = $("#quiz-active");
    if (activeEl) {
      activeEl.style.display = "none";
    }

    var resultsEl = $("#quiz-results");
    if (resultsEl) {
      resultsEl.style.display = "none";
    }
  }

  // ============================
  // Progress View
  // ============================

  async function renderProgressView() {
    var progress = await StorageHelper.getProgress();
    var streak = await StorageHelper.updateStreak();

    var xpEl = $("#prog-xp");
    if (xpEl) {
      xpEl.textContent = progress.xp;
    }

    var streakEl = $("#prog-streak");
    if (streakEl) {
      streakEl.textContent = streak;
    }

    var totalMods = 0;
    if (lessonsData && lessonsData.modules) {
      totalMods = lessonsData.modules.length;
    }
    var completedEl = $("#prog-completed");
    if (completedEl) {
      completedEl.textContent = progress.completedLessons.length + " / " + totalMods;
    }

    // Module breakdown
    var container = $("#progress-module-list");
    if (!container) {
      return;
    }
    container.innerHTML = "";

    if (!lessonsData || !lessonsData.modules) {
      return;
    }

    for (var i = 0; i < lessonsData.modules.length; i++) {
      var mod = lessonsData.modules[i];
      var totalCards = mod.cards.length;
      var cardProg = progress.lessonProgress[mod.id] || 0;
      var isComplete = progress.completedLessons.indexOf(mod.id) !== -1;
      var pct = isComplete ? 100 : Math.round((cardProg / totalCards) * 100);

      var statusClass = "not-started";
      var statusLabel = "Not Started";
      if (isComplete) {
        statusClass = "completed";
        statusLabel = "✓ Completed";
      } else if (cardProg > 0) {
        statusClass = "in-progress";
        statusLabel = "In Progress";
      }

      var row = document.createElement("div");
      row.className = "progress-module-row";
      row.innerHTML =
        '<div class="pmr-icon">' + mod.icon + '</div>' +
        '<div class="pmr-info">' +
          '<h4>' + mod.title + '</h4>' +
          '<div class="pmr-progress-bar">' +
            '<div class="pmr-progress-fill" style="width:' + pct + '%"></div>' +
          '</div>' +
          '<div class="pmr-stats">' +
            '<span>' + cardProg + ' / ' + totalCards + ' cards reviewed</span>' +
            '<span> · ' + pct + '%</span>' +
          '</div>' +
        '</div>' +
        '<div class="pmr-status">' +
          '<span class="pmr-status-label hmc-status ' + statusClass + '">' + statusLabel + '</span>' +
        '</div>';

      container.appendChild(row);
    }
  }

  // ============================
  // Random Card Modal
  // ============================

  function showRandomCard() {
    if (!lessonsData || !lessonsData.modules || lessonsData.modules.length === 0) {
      showDashToast("No cards available.");
      return;
    }

    var allCards = [];
    for (var i = 0; i < lessonsData.modules.length; i++) {
      var mod = lessonsData.modules[i];
      if (mod.cards) {
        for (var j = 0; j < mod.cards.length; j++) {
          allCards.push({ card: mod.cards[j], moduleName: mod.title });
        }
      }
    }

    if (allCards.length === 0) {
      showDashToast("No cards available.");
      return;
    }

    var randomIndex = Math.floor(Math.random() * allCards.length);
    var picked = allCards[randomIndex];
    var card = picked.card;

    var jpEl = $("#modal-japanese");
    if (jpEl) {
      jpEl.textContent = card.japanese;
    }

    var romEl = $("#modal-romaji");
    if (romEl) {
      romEl.textContent = card.romaji;
      if (settings.showRomaji) {
        romEl.className = "modal-romaji";
      } else {
        romEl.className = "modal-romaji hidden";
      }
    }

    var engEl = $("#modal-english");
    if (engEl) {
      engEl.textContent = card.english;
    }

    var typeEl = $("#modal-type");
    if (typeEl) {
      typeEl.textContent = card.type;
    }

    var modEl = $("#modal-module");
    if (modEl) {
      modEl.textContent = "From: " + picked.moduleName;
    }

    var modal = $("#random-card-modal");
    if (modal) {
      modal.style.display = "flex";
    }
  }

  function closeModal() {
    var modal = $("#random-card-modal");
    if (modal) {
      modal.style.display = "none";
    }
  }

  // ============================
  // Toast
  // ============================

  function showDashToast(message) {
    var toast = $("#dash-toast");
    if (!toast) {
      return;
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

    // ---------- Sidebar Navigation ----------
    var navItems = qsa(".nav-item");
    for (var n = 0; n < navItems.length; n++) {
      (function (navButton) {
        navButton.addEventListener("click", function () {
          var viewName = navButton.getAttribute("data-view");
          if (!viewName) {
            return;
          }

          showDashView(viewName);

          if (viewName === "home") {
            renderHome();
          } else if (viewName === "study") {
            closeStudySession();
            renderStudyModuleList();
          } else if (viewName === "quiz-hub") {
            resetQuizHub();
            renderQuizHub();
          } else if (viewName === "progress") {
            renderProgressView();
          } else if (viewName === "settings") {
            applySettings();
            checkTTSStatus();
          }
        });
      })(navItems[n]);
    }

    // ---------- Sidebar Toggle ----------
    var sidebarToggle = $("#btn-sidebar-toggle");
    if (sidebarToggle) {
      sidebarToggle.addEventListener("click", function () {
        var sidebar = $("#sidebar");
        if (sidebar) {
          sidebar.classList.toggle("collapsed");
        }
      });
    }

    // ---------- Theme Toggle (topbar) ----------
    var dashThemeBtn = $("#btn-dash-theme");
    if (dashThemeBtn) {
      dashThemeBtn.addEventListener("click", function () {
        ThemeManager.toggle().then(function (next) {
          settings.theme = next;
          updateDashThemeIcon();
          var themeSelect = $("#dash-setting-theme");
          if (themeSelect) {
            themeSelect.value = next;
          }
        });
      });
    }

    // ---------- Settings: Theme Dropdown ----------
    var themeSelect = $("#dash-setting-theme");
    if (themeSelect) {
      themeSelect.addEventListener("change", function (e) {
        var val = e.target.value;
        StorageHelper.set({ theme: val }).then(function () {
          settings.theme = val;
          ThemeManager.apply(val);
          updateDashThemeIcon();
        });
      });
    }

    // ---------- Settings: Romaji ----------
    var romajiCheck = $("#dash-setting-romaji");
    if (romajiCheck) {
      romajiCheck.addEventListener("change", function (e) {
        var val = e.target.checked;
        StorageHelper.set({ showRomaji: val }).then(function () {
          settings.showRomaji = val;
        });
      });
    }

    // ---------- Settings: Font Size ----------
    var fontSelect = $("#dash-setting-fontsize");
    if (fontSelect) {
      fontSelect.addEventListener("change", function (e) {
        var val = e.target.value;
        StorageHelper.set({ fontSize: val }).then(function () {
          settings.fontSize = val;
          document.documentElement.setAttribute("data-fontsize", val);
        });
      });
    }

    // ---------- Settings: Test TTS ----------
    var testTTSBtn = $("#btn-test-tts");
    if (testTTSBtn) {
      testTTSBtn.addEventListener("click", function () {
        TTS.speak("こんにちは。日本語の勉強を頑張りましょう。");
      });
    }

    // ---------- Settings: Reset Progress ----------
    var resetBtn = $("#btn-dash-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        var confirmed = confirm("Are you sure? This will delete all XP, streaks, and completion data permanently.");
        if (confirmed) {
          StorageHelper.resetProgress().then(function () {
            return updateSidebarStats();
          }).then(function () {
            return renderHome();
          }).then(function () {
            showDashToast("All progress has been reset.");
          });
        }
      });
    }

    // ---------- Settings: Check Updates ----------
    var checkUpdatesBtn = $("#btn-dash-check-updates");
    if (checkUpdatesBtn) {
      checkUpdatesBtn.addEventListener("click", function () {
        showDashToast("Checking for updates...");
        chrome.runtime.sendMessage({ action: "checkForUpdates" }, function (result) {
          if (chrome.runtime.lastError) {
            showDashToast("⚠️ Update failed. Using cached data.");
            return;
          }
          if (result && result.success) {
            loadLessons().then(function () {
              return renderHome();
            }).then(function () {
              showDashToast("✅ Lessons updated!");
            });
          } else {
            showDashToast("ℹ️ No updates available or offline.");
          }
        });
      });
    }

    // ---------- Quick Actions: Random Card ----------
    var qaRandom = $("#qa-random-card");
    if (qaRandom) {
      qaRandom.addEventListener("click", function () {
        showRandomCard();
      });
    }

    // ---------- Quick Actions: Check Updates ----------
    var qaUpdates = $("#qa-check-updates");
    if (qaUpdates) {
      qaUpdates.addEventListener("click", function () {
        showDashToast("Checking for updates...");
        chrome.runtime.sendMessage({ action: "checkForUpdates" }, function (result) {
          if (chrome.runtime.lastError) {
            showDashToast("⚠️ Failed.");
            return;
          }
          if (result && result.success) {
            loadLessons().then(function () {
              return renderHome();
            }).then(function () {
              showDashToast("✅ Updated!");
            });
          } else {
            showDashToast("ℹ️ No updates or offline.");
          }
        });
      });
    }

    // ---------- Quick Actions: Mixed Quiz ----------
    var qaMixed = $("#qa-all-quiz");
    if (qaMixed) {
      qaMixed.addEventListener("click", function () {
        showDashView("quiz-hub");
        startMixedQuiz();
      });
    }

    // ---------- Quick Actions: Reset ----------
    var qaReset = $("#qa-reset");
    if (qaReset) {
      qaReset.addEventListener("click", function () {
        var confirmed = confirm("Reset all progress?");
        if (confirmed) {
          StorageHelper.resetProgress().then(function () {
            return updateSidebarStats();
          }).then(function () {
            return renderHome();
          }).then(function () {
            showDashToast("Progress reset.");
          });
        }
      });
    }

    // ---------- Study: Flashcard Flip ----------
    var studyFlashcard = $("#study-flashcard");
    if (studyFlashcard) {
      studyFlashcard.addEventListener("click", function (e) {
        if (e.target.closest(".btn-speak-dash")) {
          return;
        }
        studyFlashcard.classList.toggle("flipped");
      });

      studyFlashcard.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          studyFlashcard.classList.toggle("flipped");
        }
      });
    }

    // ---------- Study: Speak ----------
    var studySpeakBtn = $("#btn-study-speak");
    if (studySpeakBtn) {
      studySpeakBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (studyModule && studyModule.cards && studyModule.cards[studyCardIndex]) {
          TTS.speak(studyModule.cards[studyCardIndex].japanese);
        }
      });
    }

    // ---------- Study: Previous Card ----------
    var studyPrev = $("#btn-study-prev");
    if (studyPrev) {
      studyPrev.addEventListener("click", function () {
        if (studyModule && studyCardIndex > 0) {
          studyCardIndex--;
          renderStudyCard();
        }
      });
    }

    // ---------- Study: Next Card ----------
    var studyNext = $("#btn-study-next");
    if (studyNext) {
      studyNext.addEventListener("click", function () {
        if (studyModule && studyModule.cards && studyCardIndex < studyModule.cards.length - 1) {
          studyCardIndex++;
          renderStudyCard();
        }
      });
    }

    // ---------- Study: Keyboard Navigation ----------
    document.addEventListener("keydown", function (e) {
      var studyView = $("#dash-view-study");
      if (!studyView || !studyView.classList.contains("active")) {
        return;
      }
      if (!studyModule || !studyModule.cards) {
        return;
      }

      if (e.key === "ArrowLeft" && studyCardIndex > 0) {
        studyCardIndex--;
        renderStudyCard();
      }
      if (e.key === "ArrowRight" && studyCardIndex < studyModule.cards.length - 1) {
        studyCardIndex++;
        renderStudyCard();
      }
    });

    // ---------- Study: Go to Quiz ----------
    var studyToQuiz = $("#btn-study-to-quiz");
    if (studyToQuiz) {
      studyToQuiz.addEventListener("click", function () {
        if (studyModule && studyModule.id) {
          showDashView("quiz-hub");
          startModuleQuiz(studyModule.id);
        }
      });
    }

    // ---------- Study: Back Button ----------
    var backStudy = $("#btn-back-study");
    if (backStudy) {
      backStudy.addEventListener("click", function () {
        closeStudySession();
      });
    }

    // ---------- Quiz Hub: Back Button ----------
    var backQuizHub = $("#btn-back-quiz-hub");
    if (backQuizHub) {
      backQuizHub.addEventListener("click", function () {
        resetQuizHub();
        renderQuizHub();
      });
    }

    // ---------- Quiz Hub: Mixed Quiz Button ----------
    var mixedBtn = $("#btn-mixed-quiz");
    if (mixedBtn) {
      mixedBtn.addEventListener("click", function () {
        startMixedQuiz();
      });
    }

    // ---------- Quiz: Next Question ----------
    var nextQBtn = $("#btn-dash-next-q");
    if (nextQBtn) {
      nextQBtn.addEventListener("click", function () {
        quizIndex++;
        if (quizIndex < quizQuestions.length) {
          renderDashQuizQuestion();
        } else {
          showDashQuizResults();
        }
      });
    }

    // ---------- Quiz: Retry ----------
    var retryBtn = $("#btn-dash-retry");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        if (!quizModule) {
          resetQuizHub();
          renderQuizHub();
          return;
        }
        if (quizModule.id === "mixed") {
          startMixedQuiz();
        } else {
          startModuleQuiz(quizModule.id);
        }
      });
    }

    // ---------- Quiz: Back to Hub from Results ----------
    var quizHomeBtn = $("#btn-dash-quiz-home");
    if (quizHomeBtn) {
      quizHomeBtn.addEventListener("click", function () {
        resetQuizHub();
        renderQuizHub();
      });
    }

    // ---------- Modal: Close ----------
    var modalCloseBtn = $("#btn-close-modal");
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener("click", function () {
        closeModal();
      });
    }

    var modalOverlay = $("#random-card-modal");
    if (modalOverlay) {
      modalOverlay.addEventListener("click", function (e) {
        if (e.target === modalOverlay) {
          closeModal();
        }
      });
    }

    // ---------- Modal: Speak ----------
    var modalSpeak = $("#btn-modal-speak");
    if (modalSpeak) {
      modalSpeak.addEventListener("click", function () {
        var jpEl = $("#modal-japanese");
        if (jpEl && jpEl.textContent) {
          TTS.speak(jpEl.textContent);
        }
      });
    }

    // ---------- Modal: Another Random ----------
    var anotherRandom = $("#btn-another-random");
    if (anotherRandom) {
      anotherRandom.addEventListener("click", function () {
        showRandomCard();
      });
    }
  }

  // ============================
  // Bootstrap
  // ============================

  init();

})();