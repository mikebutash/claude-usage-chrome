# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-01-09

### Added
- Initial release of Claude Usage Tracker Chrome extension
- Real-time usage tracking for all Claude limits (5-hour, 7-day Sonnet, 7-day Overall, 7-day Opus)
- Visual badge showing current Sonnet usage percentage with color coding
- Color-coded progress bars (green → yellow → orange → red)
- Time until reset for each limit
- Auto-refresh every 5 minutes with manual refresh button
- Data export to `~/.local/share/claude-usage/stats.json` for external tools
- Automatic light/dark mode detection based on system preference
- Manual theme toggle button (auto → light → dark → auto)
- Persistent theme preference storage

### Technical Details
- Chrome Manifest V3 compatible
- Polls Claude.ai API using browser session cookies
- No authentication required - uses existing browser session
- Stores usage data in chrome.storage.local
- Badge updates reflect current usage status
