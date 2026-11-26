(() => {
  const STORAGE_KEY = "displayMode";
  const FORMAT_KEY = "clockFormat";
  const ENABLED_KEY = "enabled";
  const TIME_ZONE_KEY = "targetTimeZone";
  const DEFAULT_MODE = "original-local";
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "OPTION", "SELECT", "CODE", "PRE"]);
  let mode = DEFAULT_MODE;
  let clockFormat = "24";
  let enabled = true;
  let targetTimeZone = "system";
  let observer;

  // Matches explicit timezone-bearing clock times and ISO-like date/time strings.
  // Examples: 13:00 UTC, 1.30 PM GMT+2, 2026-11-24T13:00:00Z, 13:00 +0300
  const TIME_PATTERN = /(?<![\w])(?:(\d{4})-(\d{2})-(\d{2})[T ])?(\d{1,2})[:.](\d{2})(?::(\d{2}))?\s*(AM|PM)?\s*(UTC\s*[+-]\s*\d{1,2}(?::?\d{2})?|GMT\s*[+-]\s*\d{1,2}(?::?\d{2})?|[+-]\d{2}:?\d{2}|UTC|GMT|Z)(?![\w])/gi;

  function parseOffset(zone) {
    const normalized = zone.toUpperCase().replace(/\s/g, "");
    const match = normalized.match(/^(?:UTC|GMT)?([+-])(\d{1,2})(?::?(\d{2}))?$/);
    if (!match) return 0;
    const hours = Number(match[2]);
    const minutes = Number(match[3] || 0);
    if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return null;
    return (match[1] === "+" ? 1 : -1) * (hours * 60 + minutes);
  }

  function makeDate(match) {
    const [, year, month, day, rawHour, rawMinute, rawSecond, meridiem, zone] = match;
    let hour = Number(rawHour);
    const minute = Number(rawMinute);
    const second = Number(rawSecond || 0);
    if (minute > 59 || second > 59) return null;
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      hour = (hour % 12) + (meridiem.toUpperCase() === "PM" ? 12 : 0);
    } else if (hour > 23) {
      return null;
    }
    const offset = parseOffset(zone);
    if (offset === null) return null;

    const base = year
      ? new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), hour, minute, second))
      : new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate(), hour, minute, second));
    if (!Number.isFinite(base.getTime())) return null;
    if (year && (base.getUTCFullYear() !== Number(year) || base.getUTCMonth() !== Number(month) - 1 || base.getUTCDate() !== Number(day))) return null;
    // A positive zone offset is ahead of UTC, so subtract it to get the instant.
    return new Date(base.getTime() - offset * 60_000);
  }

  function localLabel(date, hasDate) {
    const hourCycle = clockFormat === "12" ? "h12" : "h23";
    const opts = hasDate
      ? { dateStyle: "medium", timeStyle: "short", hourCycle }
      : { hour: "numeric", minute: "2-digit", hourCycle };
    if (targetTimeZone !== "system") opts.timeZone = targetTimeZone;
    return new Intl.DateTimeFormat(undefined, opts).format(date);
  }

  function convertTextNode(node, original) {
    TIME_PATTERN.lastIndex = 0;
    const wrapper = document.createElement("span");
    wrapper.dataset.vibetimeRoot = "";
    wrapper.dataset.vibetimeSource = original;
    let cursor = 0;
    let found = false;
    let match;
    while ((match = TIME_PATTERN.exec(original))) {
      const date = makeDate(match);
      if (!date) continue;
      found = true;
      wrapper.append(document.createTextNode(original.slice(cursor, match.index)));
      const local = localLabel(date, Boolean(match[1]));
      const converted = document.createElement("span");
      converted.className = "vibetime-converted";
      converted.tabIndex = 0;
      setImportant(converted, {
        position: "relative", display: "inline-block", padding: "0.08em 0.34em",
        border: "1px solid #2cc2a4", "border-radius": "0.42em", background: "#1e465f",
        color: "#9cf0dc", "font-family": "inherit", "font-size": "inherit",
        "font-weight": "600", "line-height": "1.45", "white-space": "nowrap",
        cursor: "help", "box-shadow": "0 1px 3px rgb(10 34 43 / 22%)"
      });
      const originalTime = document.createTextNode(match[0]);
      const localTime = document.createTextNode(local);
      const popup = document.createElement("span");
      popup.className = "vibetime-hover-panel";
      popup.setAttribute("aria-hidden", "true");
      setImportant(popup, {
        display: "none", position: "fixed", "z-index": "2147483647",
        width: "190px", height: "90px", "box-sizing": "border-box",
        border: "1px solid #2cc2a4", "border-radius": "10px", background: "#1e465f",
        "box-shadow": "0 8px 24px rgb(0 0 0 / 28%)", "pointer-events": "none"
      });
      const showPanel = () => {
        const rect = converted.getBoundingClientRect();
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - 198));
        const top = rect.bottom + 6 + 96 <= window.innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - 96);
        setImportant(popup, { display: "block", left: `${left}px`, top: `${top}px` });
        if (!popup.isConnected) document.body.append(popup);
      };
      const hidePanel = () => popup.remove();
      converted.addEventListener("pointerenter", showPanel);
      converted.addEventListener("pointerleave", hidePanel);
      converted.addEventListener("focus", showPanel);
      converted.addEventListener("blur", hidePanel);
      converted.append(localTime, popup);
      if (mode === "converted-only") wrapper.append(converted);
      else if (mode === "local-original") wrapper.append(converted, document.createTextNode(" ("), originalTime, document.createTextNode(")"));
      else wrapper.append(originalTime, document.createTextNode(" ("), converted, document.createTextNode(")"));
      cursor = match.index + match[0].length;
    }
    if (!found) return false;
    wrapper.append(document.createTextNode(original.slice(cursor)));
    node.replaceWith(wrapper);
    return true;
  }

  function setImportant(element, properties) {
    for (const [name, value] of Object.entries(properties)) element.style.setProperty(name, value, "important");
  }

  function processTextNode(node) {
    if (!enabled || !node || !node.isConnected) return;
    convertTextNode(node, node.nodeValue);
  }

  function isSkipped(node) {
    let parent = node.parentElement;
    while (parent) {
      if (SKIP_TAGS.has(parent.tagName) || parent.isContentEditable || parent.closest("[data-vibetime-root]") || parent.getAttribute("aria-hidden") === "true") return true;
      parent = parent.parentElement;
    }
    return false;
  }

  function scan(root) {
    if (!enabled || !root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      if (!isSkipped(root)) processTextNode(root);
      return;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return isSkipped(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    // Replacing a text node while TreeWalker is traversing can make it skip
    // later siblings. Snapshot the candidates first, then transform them.
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) textNodes.push(node);
    for (const textNode of textNodes) processTextNode(textNode);
  }

  function restoreAndRescan() {
    // Restore original text before applying updated settings or turning off.
    for (const wrapper of document.querySelectorAll("[data-vibetime-root]")) {
      wrapper.replaceWith(document.createTextNode(wrapper.dataset.vibetimeSource || ""));
    }
    if (enabled) scan(document.body || document.documentElement);
  }

  chrome.storage.sync.get({ [STORAGE_KEY]: DEFAULT_MODE, [FORMAT_KEY]: "24", [ENABLED_KEY]: true, [TIME_ZONE_KEY]: "system" }, (settings) => {
    mode = normalizeMode(settings[STORAGE_KEY]);
    clockFormat = settings[FORMAT_KEY] === "12" ? "12" : "24";
    enabled = settings[ENABLED_KEY] !== false;
    targetTimeZone = settings[TIME_ZONE_KEY] || "system";
    if (enabled) scan(document.body || document.documentElement);
    observer = new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.type === "characterData") processTextNode(change.target);
        else for (const added of change.addedNodes) scan(added);
      }
    });
    observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || (!changes[STORAGE_KEY] && !changes[FORMAT_KEY] && !changes[ENABLED_KEY] && !changes[TIME_ZONE_KEY])) return;
    if (changes[STORAGE_KEY]) mode = normalizeMode(changes[STORAGE_KEY].newValue);
    if (changes[FORMAT_KEY]) clockFormat = changes[FORMAT_KEY].newValue === "12" ? "12" : "24";
    if (changes[ENABLED_KEY]) enabled = changes[ENABLED_KEY].newValue !== false;
    if (changes[TIME_ZONE_KEY]) targetTimeZone = changes[TIME_ZONE_KEY].newValue || "system";
    restoreAndRescan();
  });

  function normalizeMode(value) {
    if (value === "converted-only" || value === "replace") return "converted-only";
    if (value === "local-original") return "local-original";
    return DEFAULT_MODE;
  }
})();


