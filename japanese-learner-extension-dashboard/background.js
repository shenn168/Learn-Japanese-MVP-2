// background.js — Service Worker for Japanese Learner Extension

const MOCK_UPDATE_URL = "https://raw.githubusercontent.com/mock/japanese-learner/main/lessons.json";

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    const defaults = {
      theme: "system",
      showRomaji: true,
      fontSize: "medium",
      xp: 0,
      streak: 0,
      lastActiveDate: null,
      completedLessons: [],
      lessonProgress: {},
      lessonsData: null,
      lastUpdated: null
    };
    await chrome.storage.local.set(defaults);
    console.log("[JapaneseLearner] Extension installed. Defaults set.");
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "checkForUpdates") {
    fetchLessonUpdates().then((result) => {
      sendResponse(result);
    }).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }

  if (message.action === "getOnlineStatus") {
    sendResponse({ online: true });
    return false;
  }
});

async function fetchLessonUpdates() {
  try {
    const response = await fetch(MOCK_UPDATE_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Network response was not ok");
    const data = await response.json();
    await chrome.storage.local.set({
      lessonsData: data,
      lastUpdated: new Date().toISOString()
    });
    return { success: true, message: "Lessons updated successfully." };
  } catch (error) {
    console.warn("[JapaneseLearner] Update fetch failed, using cached data.", error);
    return { success: false, error: error.message };
  }
}