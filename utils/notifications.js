(function (global) {
  function createRenewalNotification(subscription, daysBefore) {
    if (!subscription) return;
    const title = "Subscription Renewal Reminder";
    const message = "Your " + subscription.name + " subscription renews in " + daysBefore + " days.";
    chrome.notifications.create("renewal:" + subscription.id, {
      type: "basic",
      iconUrl: "assets/icon128.png",
      title,
      message
    });
  }

  global.Notifications = {
    createRenewalNotification
  };
})(typeof self !== "undefined" ? self : window);

