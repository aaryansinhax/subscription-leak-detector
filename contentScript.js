(function () {
  if (document.getElementById("sld-track-button")) return;

  const detected = window.Detection && window.Detection.detectPricingFromPage
    ? window.Detection.detectPricingFromPage()
    : null;

  if (!detected) return;

  const button = document.createElement("button");
  button.id = "sld-track-button";
  button.textContent = "Track This Subscription";
  button.style.position = "fixed";
  button.style.bottom = "20px";
  button.style.right = "20px";
  button.style.zIndex = "9999";
  button.style.padding = "12px 16px";
  button.style.borderRadius = "10px";
  button.style.border = "none";
  button.style.background = "#111827";
  button.style.color = "#ffffff";
  button.style.fontFamily = "system-ui, sans-serif";
  button.style.cursor = "pointer";
  button.style.boxShadow = "0 8px 20px rgba(0,0,0,0.2)";

  button.addEventListener("click", () => {
    const now = new Date();
    const subscription = {
      id: crypto.randomUUID(),
      name: detected.name || document.title || "Detected Plan",
      cost: detected.cost || 0,
      billingCycle: detected.billingCycle || "monthly",
      renewalDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString(),
      category: "Detected",
      website: detected.website || window.location.origin,
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };

    chrome.runtime.sendMessage({ type: "ADD_SUBSCRIPTION", subscription }, () => {
      button.textContent = "Tracked";
      button.disabled = true;
      button.style.opacity = "0.7";
    });
  });

  document.body.appendChild(button);
})();

