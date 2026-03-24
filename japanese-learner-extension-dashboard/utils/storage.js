// utils/storage.js — Storage helper utilities

const StorageHelper = {
  async get(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (result) => {
        resolve(result);
      });
    });
  },

  async set(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, () => {
        resolve();
      });
    });
  },

  async getSettings() {
    const result = await this.get(["theme", "showRomaji", "fontSize"]);
    return {
      theme: result.theme || "system",
      showRomaji: result.showRomaji !== undefined ? result.showRomaji : true,
      fontSize: result.fontSize || "medium"
    };
  },

  async getProgress() {
    const result = await this.get(["xp", "streak", "lastActiveDate", "completedLessons", "lessonProgress"]);
    return {
      xp: result.xp || 0,
      streak: result.streak || 0,
      lastActiveDate: result.lastActiveDate || null,
      completedLessons: result.completedLessons || [],
      lessonProgress: result.lessonProgress || {}
    };
  },

  async addXP(points) {
    const { xp } = await this.get(["xp"]);
    const newXP = (xp || 0) + points;
    await this.set({ xp: newXP });
    return newXP;
  },

  async updateStreak() {
    const { streak, lastActiveDate } = await this.get(["streak", "lastActiveDate"]);
    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
    let newStreak = streak || 0;

    if (lastActiveDate === today) {
      return newStreak;
    } else if (lastActiveDate === yesterday) {
      newStreak += 1;
    } else {
      newStreak = 1;
    }

    await this.set({ streak: newStreak, lastActiveDate: today });
    return newStreak;
  },

  async markLessonComplete(lessonId) {
    const { completedLessons } = await this.get(["completedLessons"]);
    const list = completedLessons || [];
    if (!list.includes(lessonId)) {
      list.push(lessonId);
      await this.set({ completedLessons: list });
    }
    return list;
  },

  async saveLessonProgress(lessonId, cardIndex) {
    const { lessonProgress } = await this.get(["lessonProgress"]);
    const progress = lessonProgress || {};
    progress[lessonId] = cardIndex;
    await this.set({ lessonProgress: progress });
  },

  async resetProgress() {
    await this.set({
      xp: 0,
      streak: 0,
      lastActiveDate: null,
      completedLessons: [],
      lessonProgress: {}
    });
  }
};