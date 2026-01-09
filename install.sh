#!/bin/bash

# Installation script for Claude Usage Tracker

echo "Claude Usage Tracker - Installation Helper"
echo "=========================================="
echo ""

# Create data directory
DATADIR="$HOME/.local/share/claude-usage"
if [ ! -d "$DATADIR" ]; then
    echo "Creating data directory: $DATADIR"
    mkdir -p "$DATADIR"
    echo "✓ Directory created"
else
    echo "✓ Data directory already exists: $DATADIR"
fi

echo ""
echo "Next steps:"
echo "1. Open Chrome and go to chrome://extensions/"
echo "2. Enable 'Developer mode' (toggle in top-right)"
echo "3. Click 'Load unpacked'"
echo "4. Select this directory: $(pwd)"
echo "5. Visit https://claude.ai to authenticate"
echo "6. Click the extension icon to view usage"
echo ""
echo "The extension will export data to: $DATADIR/stats.json"
