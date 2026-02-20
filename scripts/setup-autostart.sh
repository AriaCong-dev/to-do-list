#!/usr/bin/env bash
set -euo pipefail

PLIST_ID="com.countdown-timer.app"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_ID}.plist"

install() {
  # Accept the binary path as first argument, or auto-detect it
  local binary_path="${1:-}"

  if [ -z "$binary_path" ]; then
    # Auto-detect: prefer /Applications bundle, fall back to project binary
    local script_dir
    script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    local project_dir
    project_dir="$(dirname "$script_dir")"

    if [ -f "/Applications/Countdown.app/Contents/MacOS/countdown-timer" ]; then
      binary_path="/Applications/Countdown.app/Contents/MacOS/countdown-timer"
    elif [ -f "$project_dir/Countdown.app/Contents/MacOS/countdown-timer" ]; then
      binary_path="$project_dir/Countdown.app/Contents/MacOS/countdown-timer"
    elif [ -f "$project_dir/countdown-timer" ]; then
      binary_path="$project_dir/countdown-timer"
    else
      echo "Error: countdown-timer binary not found."
      echo "Run 'make build' first, or 'make install-autostart' to build and install."
      exit 1
    fi
  fi

  if [ ! -f "$binary_path" ]; then
    echo "Error: binary not found at $binary_path"
    exit 1
  fi

  mkdir -p "$HOME/Library/LaunchAgents"
  mkdir -p "$HOME/.countdown-timer"

  cat > "$PLIST_PATH" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${PLIST_ID}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${binary_path}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
  <key>StandardOutPath</key>
  <string>$HOME/.countdown-timer/stdout.log</string>
  <key>StandardErrorPath</key>
  <string>$HOME/.countdown-timer/stderr.log</string>
</dict>
</plist>
EOF

  launchctl load -w "$PLIST_PATH"
  echo "LaunchAgent installed → $PLIST_PATH"
  echo "Binary: $binary_path"
  echo "The widget will auto-start on next login."
  echo "To launch it right now: launchctl start $PLIST_ID"
}

uninstall() {
  if [ -f "$PLIST_PATH" ]; then
    launchctl unload -w "$PLIST_PATH" 2>/dev/null || true
    rm -f "$PLIST_PATH"
    echo "LaunchAgent removed."
  else
    echo "LaunchAgent not found (nothing to remove)."
  fi
}

case "${1:-}" in
  install)   install "${2:-}" ;;
  uninstall) uninstall ;;
  *)
    echo "Usage: $0 {install [/path/to/binary]|uninstall}"
    exit 1
    ;;
esac
