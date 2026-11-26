const formatRadios = [...document.querySelectorAll('input[name="format"]')];
const enabledToggle = document.getElementById("enabled");
const enabledLabel = document.getElementById("enabled-label");
const timeZoneSelect = document.getElementById("time-zone");
const displayModeSelect = document.getElementById("display-mode");
const themeSelect = document.getElementById("theme");
chrome.storage.sync.get({ displayMode: "original-local", clockFormat: "24", enabled: true, targetTimeZone: "system", popupTheme: "system" }, ({ displayMode, clockFormat, enabled, targetTimeZone, popupTheme }) => {
  const selected = displayMode === "replace" ? "converted-only" : displayMode === "append" ? "original-local" : displayMode;
  displayModeSelect.value = [...displayModeSelect.options].some((option) => option.value === selected) ? selected : "original-local";
  const formatRadio = formatRadios.find((item) => item.value === (clockFormat === "12" ? "12" : "24"));
  if (formatRadio) formatRadio.checked = true;
  enabledToggle.checked = enabled !== false;
  enabledLabel.textContent = enabledToggle.checked ? "On" : "Off";
  timeZoneSelect.value = [...timeZoneSelect.options].some((option) => option.value === targetTimeZone) ? targetTimeZone : "system";
  themeSelect.value = ["system", "light", "dark", "vibetime"].includes(popupTheme) ? popupTheme : "system";
  applyTheme(themeSelect.value);
});
function applyTheme(theme) {
  if (theme === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.dataset.theme = theme;
}
themeSelect.addEventListener("change", () => {
  applyTheme(themeSelect.value);
  chrome.storage.sync.set({ popupTheme: themeSelect.value });
});
timeZoneSelect.addEventListener("change", () => chrome.storage.sync.set({ targetTimeZone: timeZoneSelect.value }));
displayModeSelect.addEventListener("change", () => chrome.storage.sync.set({ displayMode: displayModeSelect.value }));
enabledToggle.addEventListener("change", () => {
  enabledLabel.textContent = enabledToggle.checked ? "On" : "Off";
  chrome.storage.sync.set({ enabled: enabledToggle.checked });
});
for (const radio of formatRadios) {
  radio.addEventListener("change", () => {
    if (radio.checked) chrome.storage.sync.set({ clockFormat: radio.value });
  });
}

