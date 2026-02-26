(function (global) {
  const STORAGE_KEY = "subscriptions";
  const SETTINGS_KEY = "settings";
  const DEFAULT_SETTINGS = {
    reminderDaysBefore: 3,
    currency: "USD"
  };

  function getAllSubscriptions() {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (data) => {
        resolve(data[STORAGE_KEY] || []);
      });
    });
  }

  function getSubscriptionById(id) {
    return getAllSubscriptions().then((subs) => subs.find((s) => s.id === id) || null);
  }

  function addSubscription(subscription) {
    return getAllSubscriptions().then((subs) => {
      const duplicate = subs.find(
        (s) => s.name === subscription.name && s.website === subscription.website
      );
      if (duplicate) return duplicate;
      const next = subs.concat(subscription);
      return new Promise((resolve) => {
        chrome.storage.local.set({ [STORAGE_KEY]: next }, () => resolve(subscription));
      });
    });
  }

  function updateSubscription(subscription) {
    return getAllSubscriptions().then((subs) => {
      const next = subs.map((s) => (s.id === subscription.id ? subscription : s));
      return new Promise((resolve) => {
        chrome.storage.local.set({ [STORAGE_KEY]: next }, () => resolve(subscription));
      });
    });
  }

  function deleteSubscription(id) {
    return getAllSubscriptions().then((subs) => {
      const next = subs.filter((s) => s.id !== id);
      return new Promise((resolve) => {
        chrome.storage.local.set({ [STORAGE_KEY]: next }, () => resolve(true));
      });
    });
  }

  function saveSettings(settings) {
    return new Promise((resolve) => {
      const merged = Object.assign({}, DEFAULT_SETTINGS, settings || {});
      chrome.storage.local.set({ [SETTINGS_KEY]: merged }, () => resolve(merged));
    });
  }

  function getSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get([SETTINGS_KEY], (data) => {
        resolve(Object.assign({}, DEFAULT_SETTINGS, data[SETTINGS_KEY] || {}));
      });
    });
  }

  global.StorageAPI = {
    DEFAULT_SETTINGS,
    getAllSubscriptions,
    getSubscriptionById,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    saveSettings,
    getSettings
  };
})(typeof self !== "undefined" ? self : window);

