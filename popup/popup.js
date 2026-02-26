function formatCurrency(value, currency) {
  const symbolMap = { USD: "$", EUR: "€", GBP: "£" };
  const symbol = symbolMap[currency] || "$";
  return symbol + value.toFixed(2);
}

function createSubscriptionFromForm() {
  const name = document.getElementById("name").value.trim();
  const cost = parseFloat(document.getElementById("cost").value);
  const billingCycle = document.getElementById("billingCycle").value;
  const renewalInput = document.getElementById("renewalDate").value;
  const category = document.getElementById("category").value.trim() || "Uncategorized";
  const website = document.getElementById("website").value.trim();

  if (!name || Number.isNaN(cost)) return null;

  const now = new Date();
  const renewalDate = renewalInput
    ? new Date(renewalInput + "T00:00:00Z")
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  return {
    id: crypto.randomUUID(),
    name,
    cost,
    billingCycle,
    renewalDate: renewalDate.toISOString(),
    category,
    website,
    createdAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  };
}

function renderUpcoming(subscriptions) {
  const list = document.getElementById("upcoming-list");
  list.innerHTML = "";
  const upcoming = Calculations.getUpcomingRenewals(subscriptions, 30);
  if (!upcoming.length) {
    const item = document.createElement("li");
    item.textContent = "No renewals in the next 30 days.";
    list.appendChild(item);
    return;
  }
  upcoming.forEach((sub) => {
    const item = document.createElement("li");
    const date = new Date(sub.renewalDate);
    item.textContent = sub.name + " · " + date.toISOString().slice(0, 10);
    list.appendChild(item);
  });
}

function renderTotals(subscriptions, currency) {
  const monthlyTotal = Calculations.calculateMonthlyTotal(subscriptions);
  const yearlyTotal = Calculations.calculateYearlyTotal(subscriptions);
  document.getElementById("monthly-total").textContent = formatCurrency(monthlyTotal, currency);
  document.getElementById("yearly-total").textContent = formatCurrency(yearlyTotal, currency);
}

function refresh() {
  return Promise.all([StorageAPI.getAllSubscriptions(), StorageAPI.getSettings()])
    .then(([subs, settings]) => {
      renderTotals(subs, settings.currency);
      renderUpcoming(subs);
    });
}

document.addEventListener("DOMContentLoaded", () => {
  refresh();

  document.getElementById("open-dashboard").addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("dashboard/dashboard.html") });
  });

  document.getElementById("add-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const message = document.getElementById("form-message");
    const subscription = createSubscriptionFromForm();
    if (!subscription) {
      message.textContent = "Please provide a name and valid cost.";
      return;
    }

    chrome.runtime.sendMessage({ type: "ADD_SUBSCRIPTION", subscription }, () => {
      message.textContent = "Subscription added.";
      event.target.reset();
      refresh();
    });
  });
});

