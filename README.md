# Claude Usage Tracker - Chrome Extension

Track your Claude.ai usage quotas and rate limits in real-time.

## Features

- 📊 Real-time usage tracking for all Claude limits
- 🔔 Visual badge showing current Sonnet usage percentage
- 🎨 Color-coded progress bars (green → yellow → orange → red)
- ⏰ Time until reset for each limit
- 💾 Exports data to `~/.local/share/claude-usage/stats.json` for external tools
- 🔄 Auto-refresh every 5 minutes
- 🖱️ Manual refresh button

## Tracked Metrics

- **5-Hour Rate Limit**: Short-term message throttling
- **7-Day Sonnet Limit**: Weekly Sonnet 4 model usage
- **7-Day Overall Limit**: Weekly total usage across all models
- **7-Day Opus Limit**: Weekly Opus usage (if available on your plan)

## Installation

### Chrome

1. Clone or download this extension
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `claude-usage-extension` folder
6. Visit https://claude.ai to authenticate
7. Click the extension icon to view usage

### Getting Icons

The extension needs icon files. Create three PNG icons:
- `icons/icon16.png` (16x16)
- `icons/icon48.png` (48x48)
- `icons/icon128.png` (128x128)

Or use ImageMagick to generate simple placeholder icons:

```bash
cd claude-usage-extension/icons
# Create a simple colored square
convert -size 128x128 xc:'#CC785C' -pointsize 96 -fill white -gravity center -annotate +0+0 'C' icon128.png
convert icon128.png -resize 48x48 icon48.png
convert icon128.png -resize 16x16 icon16.png
```

## Usage

1. Click the extension icon in your Chrome toolbar
2. View current usage for all limits
3. Badge shows Sonnet usage percentage with color coding:
   - **Green**: < 50%
   - **Yellow**: 50-70%
   - **Orange**: 70-90%
   - **Red**: ≥ 90%

## File Export for KDE Widget

The extension automatically writes usage data to:
```
~/.local/share/claude-usage/stats.json
```

This file can be consumed by a KDE widget or other tools.

### Data Format

```json
{
  "five_hour": {
    "utilization": 6.0,
    "resets_at": "2026-01-09T12:00:00.448123+00:00"
  },
  "seven_day": {
    "utilization": 26.0,
    "resets_at": "2026-01-15T08:00:00.448147+00:00"
  },
  "seven_day_sonnet": {
    "utilization": 32.0,
    "resets_at": "2026-01-15T08:00:00.448158+00:00"
  },
  "last_updated": "2026-01-09T08:00:00.123Z",
  "organization_id": "YOUR_ORG_ID"
}
```

## Configuration

Edit `background.js` to customize:

- **POLL_INTERVAL**: Polling frequency (default: 5 minutes)
- **DATA_FILE_PATH**: Export file location (default: `.local/share/claude-usage/stats.json`)
- **USAGE_ENDPOINT**: API endpoint (update if you have multiple orgs)

### Multiple Organizations

If you have multiple Claude organizations, find your org ID:

1. Open https://claude.ai
2. Open DevTools (F12) → Network tab
3. Refresh and look for the `/api/organizations/.../usage` request
4. Copy your organization ID from the URL
5. Update `USAGE_ENDPOINT` in `background.js`

## Troubleshooting

### "Error: HTTP 401" or "HTTP 403"

You're not authenticated. Visit https://claude.ai and log in, then reload the extension.

### No data showing

1. Ensure you're logged into claude.ai
2. Click the refresh button in the popup
3. Check the browser console (F12) for errors
4. Verify the org ID in `background.js` matches your account

### File not being exported

Chrome's Downloads API requires download permissions. The extension should auto-create the directory, but you may need to:

```bash
mkdir -p ~/.local/share/claude-usage
```

## Coming Soon

- Firefox version (Manifest V2)
- KDE Plasma widget companion
- Historical usage graphs
- Desktop notifications for limit warnings

## License

MIT
