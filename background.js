importScripts("utils/storage.js", "utils/calculations.js", "utils/notifications.js");

function daysInMonthUTC(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addMonthsUTC(date, months) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();
  const targetMonth = month + months;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const maxDay = daysInMonthUTC(targetYear, normalizedMonth);
  const nextDay = Math.min(day, maxDay);
  return new Date(Date.UTC(targetYear, normalizedMonth, nextDay));
}

function computeNextRenewal(subscription) {
  if (!subscription || !subscription.renewalDate) return null;
  const original = new Date(subscription.renewalDate);
  if (Number.isNaN(original.getTime())) return null;
  let renewal = new Date(Date.UTC(original.getUTCFullYear(), original.getUTCMonth(), original.getUTCDate()));
  const now = new Date();
  const nowUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  let iterations = 0;
  const increment = subscription.billingCycle === "yearly" ? 12 : 1;
  while (renewal.getTime() < nowUTC.getTime() && iterations < 24) {
    renewal = addMonthsUTC(renewal, increment);
    iterations += 1;
  }
  return renewal;
}

function scheduleReminder(subscription) {
  return StorageAPI.getSettings().then((settings) => {
    const daysBefore = settings.reminderDaysBefore || 3;
    const nextRenewal = computeNextRenewal(subscription);
    if (!nextRenewal) return;

    const reminderTime = nextRenewal.getTime() - daysBefore * 86400000;
    let scheduleAt = reminderTime;
    if (reminderTime <= Date.now()) {
      if (nextRenewal.getTime() <= Date.now()) return;
      scheduleAt = Date.now() + 1000;
    }

    chrome.alarms.create("subscription:" + subscription.id, {
      when: scheduleAt
    });

    if (subscription.renewalDate !== nextRenewal.toISOString()) {
      const updated = Object.assign({}, subscription, {
        renewalDate: nextRenewal.toISOString(),
        lastUpdated: new Date().toISOString()
      });
      StorageAPI.updateSubscription(updated);
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["settings", "subscriptions"], (data) => {
    if (!data.settings) {
      StorageAPI.saveSettings(StorageAPI.DEFAULT_SETTINGS);
    }
    if (!Array.isArray(data.subscriptions)) {
      chrome.storage.local.set({ subscriptions: [] });
    }
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const action = message && message.type;

  if (action === "GET_SUBSCRIPTIONS") {
    StorageAPI.getAllSubscriptions().then((subs) => sendResponse({ subscriptions: subs }));
    return true;
  }

  if (action === "ADD_SUBSCRIPTION") {
    StorageAPI.addSubscription(message.subscription).then((sub) => {
      scheduleReminder(sub);
      sendResponse({ subscription: sub });
    });
    return true;
  }

  if (action === "UPDATE_SUBSCRIPTION") {
    StorageAPI.updateSubscription(message.subscription).then((sub) => {
      chrome.alarms.clear("subscription:" + sub.id, () => scheduleReminder(sub));
      sendResponse({ subscription: sub });
    });
    return true;
  }

  if (action === "DELETE_SUBSCRIPTION") {
    StorageAPI.deleteSubscription(message.id).then(() => {
      chrome.alarms.clear("subscription:" + message.id);
      sendResponse({ success: true });
    });
    return true;
  }

  return false;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (!alarm || !alarm.name || !alarm.name.startsWith("subscription:")) return;
  const id = alarm.name.replace("subscription:", "");
  StorageAPI.getSubscriptionById(id).then((sub) => {
    if (!sub) return;
    StorageAPI.getSettings().then((settings) => {
      const daysBefore = settings.reminderDaysBefore || 3;
      Notifications.createRenewalNotification(sub, daysBefore);
      scheduleReminder(sub);
    });
  });
});

