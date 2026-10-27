#!/bin/bash
set -e

# Start Expo dev server on port 8081
npx expo start --web --port 8081 --host lan &
EXPO_PID=$!

# Wait for Expo to be ready
sleep 18

# Start proxy on port 5000
echo "[Start] Starting proxy on port 5000 → 8081"
node scripts/proxy.js &
PROXY_PID=$!

# Keep script alive, handle shutdown
cleanup() {
    echo "[Start] Shutting down..."
    kill $EXPO_PID 2>/dev/null || true
    kill $PROXY_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGTERM SIGINT

# Block forever
wait
