# Vibetime

Vibetime is a Chrome Manifest V3 extension that finds times with explicit timezone markers in webpage text and shows the corresponding time in a selected timezone.

## Features

- Choose whether to show the converted time only, the original followed by the converted time, or the converted time followed by the original.
- Choose 12-hour or 24-hour formatting.
- Use the system timezone or select UTC, New York, Los Angeles, London, Berlin, Istanbul, or Tokyo.
- Highlight converted times and show an empty hover panel for future enhancements.
- Enable or disable conversion from the toolbar popup. Popup themes include system, light, dark, and Vibetime colors.

## Install from source

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and choose the Vibetime folder.
3. Click the Vibetime toolbar icon to configure it.

The extension converts explicit timezone forms such as `13:00 UTC`, `1.30 PM GMT+2`, `13:00 +0300`, and ISO timestamps such as `2026-11-24T13:00:00Z`. Bare times without a timezone are left unchanged because their source timezone is unknown. Editable fields, code blocks, scripts, and styles are skipped. Restricted browser pages such as the Chrome Web Store cannot be modified.
