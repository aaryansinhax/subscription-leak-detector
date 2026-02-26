(function (global) {
  function parsePrice(text) {
    if (!text) return null;
    const match = text.replace(/,/g, "").match(/([$€£])\s*(\d+(?:\.\d+)?)/);
    if (!match) return null;
    return {
      currencySymbol: match[1],
      value: parseFloat(match[2])
    };
  }

  function findPlanName(node) {
    if (!node) return "";
    const heading = node.closest("section, div")?.querySelector("h1, h2, h3, h4");
    if (heading && heading.textContent) return heading.textContent.trim();
    return "";
  }

  function detectBillingCycle(text) {
    const lowered = (text || "").toLowerCase();
    if (lowered.includes("/year") || lowered.includes("per year") || lowered.includes("annual")) return "yearly";
    if (lowered.includes("/month") || lowered.includes("per month") || lowered.includes("monthly")) return "monthly";
    return "monthly";
  }

  function detectPricingFromPage() {
    const candidates = Array.from(document.querySelectorAll("body *"))
      .filter((el) => el.children.length === 0 && el.textContent && /[$€£]/.test(el.textContent));

    for (const el of candidates) {
      const text = el.textContent.trim();
      if (!text) continue;
      if (!/[$€£]\s*\d/.test(text)) continue;
      const price = parsePrice(text);
      if (!price) continue;

      const planName = findPlanName(el) || document.title || "Detected Plan";
      const billingCycle = detectBillingCycle(text);

      return {
        name: planName,
        cost: price.value,
        billingCycle,
        currencySymbol: price.currencySymbol,
        website: window.location.origin
      };
    }

    return null;
  }

  global.Detection = {
    detectPricingFromPage
  };
})(typeof self !== "undefined" ? self : window);

