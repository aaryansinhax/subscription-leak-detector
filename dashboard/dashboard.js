let currentSettings = { currency: "USD" };

function formatCurrency(value, currency) {
  const symbolMap = { USD: "$", EUR: "€", GBP: "£" };
  const symbol = symbolMap[currency] || "$";
  return symbol + value.toFixed(2);
}

function normalizeMonthlyCost(sub) {
  if (sub.billingCycle === "yearly") return sub.cost / 12;
  return sub.cost;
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

function renderTable(subscriptions) {
  const body = document.getElementById("subscription-body");
  body.innerHTML = "";
  subscriptions.forEach((sub) => {
    const row = document.createElement("tr");

    const name = document.createElement("td");
    name.textContent = sub.name;
    row.appendChild(name);

    const cost = document.createElement("td");
    cost.textContent = formatCurrency(sub.cost, currentSettings.currency);
    row.appendChild(cost);

    const cycle = document.createElement("td");
    cycle.textContent = sub.billingCycle;
    row.appendChild(cycle);

    const renewal = document.createElement("td");
    renewal.textContent = sub.renewalDate ? sub.renewalDate.slice(0, 10) : "-";
    row.appendChild(renewal);

    const category = document.createElement("td");
    category.textContent = sub.category || "Uncategorized";
    row.appendChild(category);

    const website = document.createElement("td");
    website.textContent = sub.website || "";
    row.appendChild(website);

    const actions = document.createElement("td");
    actions.className = "actions-cell";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => editSubscription(sub));

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteSubscription(sub.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    row.appendChild(actions);

    body.appendChild(row);
  });
}

function renderChart(subscriptions) {
  const canvas = document.getElementById("category-chart");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const totals = {};
  subscriptions.forEach((sub) => {
    const key = (sub.category || "Uncategorized").trim() || "Uncategorized";
    totals[key] = (totals[key] || 0) + normalizeMonthlyCost(sub);
  });

  const entries = Object.entries(totals);
  const totalValue = entries.reduce((sum, [, value]) => sum + value, 0);
  const legend = document.getElementById("category-legend");
  legend.innerHTML = "";

  if (!entries.length || totalValue === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px Segoe UI";
    ctx.fillText("No data yet", 110, 100);
    return;
  }

  const colors = ["#38bdf8", "#f97316", "#22c55e", "#a855f7", "#facc15", "#ef4444"];
  let startAngle = -Math.PI / 2;

  entries.forEach(([category, value], index) => {
    const sliceAngle = (value / totalValue) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(160, 100);
    ctx.arc(160, 100, 80, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length];
    ctx.fill();

    const item = document.createElement("li");
    item.textContent = category + " · " + formatCurrency(value, currentSettings.currency) + "/mo";
    item.style.background = colors[index % colors.length] + "22";
    item.style.color = "#1f2937";
    legend.appendChild(item);

    startAngle += sliceAngle;
  });
}

function renderNameChart(subscriptions) {
  const canvas = document.getElementById("name-chart");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const totals = {};
  subscriptions.forEach((sub) => {
    const key = (sub.name || "Unnamed").trim() || "Unnamed";
    totals[key] = (totals[key] || 0) + normalizeMonthlyCost(sub);
  });

  const entries = Object.entries(totals);
  const totalValue = entries.reduce((sum, [, value]) => sum + value, 0);
  const legend = document.getElementById("name-legend");
  legend.innerHTML = "";

  if (!entries.length || totalValue === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px Segoe UI";
    ctx.fillText("No data yet", 110, 100);
    return;
  }

  const colors = ["#0ea5e9", "#f97316", "#22c55e", "#e879f9", "#facc15", "#fb7185", "#6366f1"];
  let startAngle = -Math.PI / 2;

  entries.forEach(([name, value], index) => {
    const sliceAngle = (value / totalValue) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(160, 100);
    ctx.arc(160, 100, 80, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length];
    ctx.fill();

    const item = document.createElement("li");
    item.textContent = name + " · " + formatCurrency(value, currentSettings.currency) + "/mo";
    item.style.background = colors[index % colors.length] + "22";
    item.style.color = "#1f2937";
    legend.appendChild(item);

    startAngle += sliceAngle;
  });
}

function editSubscription(subscription) {
  const name = prompt("Name", subscription.name);
  if (!name) return;
  const costInput = prompt("Cost", subscription.cost);
  const cost = parseFloat(costInput);
  if (Number.isNaN(cost)) return;
  const billingCycle = prompt("Billing cycle (monthly/yearly)", subscription.billingCycle) || subscription.billingCycle;
  const renewalDate = prompt("Renewal date (YYYY-MM-DD)", subscription.renewalDate?.slice(0, 10) || "");
  const category = prompt("Category", subscription.category || "Uncategorized") || subscription.category;
  const website = prompt("Website", subscription.website || "") || subscription.website;

  const updated = Object.assign({}, subscription, {
    name: name.trim(),
    cost,
    billingCycle: billingCycle === "yearly" ? "yearly" : "monthly",
    renewalDate: renewalDate ? new Date(renewalDate + "T00:00:00Z").toISOString() : subscription.renewalDate,
    category: category || "Uncategorized",
    website,
    lastUpdated: new Date().toISOString()
  });

  chrome.runtime.sendMessage({ type: "UPDATE_SUBSCRIPTION", subscription: updated }, () => {
    loadDashboard();
  });
}

function deleteSubscription(id) {
  if (!confirm("Delete this subscription?")) return;
  chrome.runtime.sendMessage({ type: "DELETE_SUBSCRIPTION", id }, () => {
    loadDashboard();
  });
}

function loadDashboard() {
  Promise.all([StorageAPI.getAllSubscriptions(), StorageAPI.getSettings()])
    .then(([subs, settings]) => {
      currentSettings = settings || currentSettings;
      renderUpcoming(subs);
      renderTable(subs);
      renderChart(subs);
      renderNameChart(subs);
    });
}

document.addEventListener("DOMContentLoaded", () => {
  loadDashboard();
  document.getElementById("refresh").addEventListener("click", loadDashboard);
});

