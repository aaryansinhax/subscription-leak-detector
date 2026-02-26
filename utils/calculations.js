(function (global) {
  function calculateMonthlyTotal(subscriptions) {
    return (subscriptions || []).reduce((sum, sub) => {
      if (!sub || typeof sub.cost !== "number") return sum;
      if (sub.billingCycle === "yearly") return sum + sub.cost / 12;
      return sum + sub.cost;
    }, 0);
  }

  function calculateYearlyTotal(subscriptions) {
    return (subscriptions || []).reduce((sum, sub) => {
      if (!sub || typeof sub.cost !== "number") return sum;
      if (sub.billingCycle === "monthly") return sum + sub.cost * 12;
      return sum + sub.cost;
    }, 0);
  }

  function toUTCDateOnly(date) {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }

  function getUpcomingRenewals(subscriptions, days) {
    const limit = typeof days === "number" ? days : 30;
    const todayUTC = toUTCDateOnly(new Date());
    const todayMs = todayUTC.getTime();

    return (subscriptions || []).filter((sub) => {
      if (!sub || !sub.renewalDate) return false;
      const renewal = new Date(sub.renewalDate);
      if (Number.isNaN(renewal.getTime())) return false;
      const renewalUTC = toUTCDateOnly(renewal);
      const diffDays = Math.floor((renewalUTC.getTime() - todayMs) / 86400000);
      return diffDays >= 0 && diffDays <= limit;
    });
  }

  global.Calculations = {
    calculateMonthlyTotal,
    calculateYearlyTotal,
    getUpcomingRenewals
  };
})(typeof self !== "undefined" ? self : window);

