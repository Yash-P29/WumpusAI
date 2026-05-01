#!/bin/bash
# Wumpus World AI Agent — Frontend Launcher

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"

echo ""
echo "  ██╗    ██╗██╗   ██╗███╗   ███╗██████╗ ██╗   ██╗███████╗"
echo "  ██║    ██║██║   ██║████╗ ████║██╔══██╗██║   ██║██╔════╝"
echo "  ██║ █╗ ██║██║   ██║██╔████╔██║██████╔╝██║   ██║███████╗"
echo "  ██║███╗██║██║   ██║██║╚██╔╝██║██╔═══╝ ██║   ██║╚════██║"
echo "  ╚███╔███╔╝╚██████╔╝██║ ╚═╝ ██║██║     ╚██████╔╝███████║"
echo "   ╚══╝╚══╝  ╚═════╝ ╚═╝     ╚═╝╚═╝      ╚═════╝ ╚══════╝"
echo ""
echo "  AI Agent Frontend — Starting..."
echo ""

# Check node
if ! command -v node &> /dev/null; then
  echo "  ERROR: Node.js not found. Please install Node.js first."
  exit 1
fi

# Check binary
if [ -f "$BACKEND_DIR/wumpus_agent" ]; then
  chmod +x "$BACKEND_DIR/wumpus_agent"
  echo "  ✓ Linux binary found: wumpus_agent"
elif [ -f "$BACKEND_DIR/wumpus_agent.exe" ]; then
  echo "  ✓ Windows binary found: wumpus_agent.exe (requires wine)"
else
  echo "  ERROR: No wumpus_agent binary found in backend/"
  exit 1
fi

# Install deps if needed
if [ ! -d "$BACKEND_DIR/node_modules" ]; then
  echo "  Installing dependencies..."
  cd "$BACKEND_DIR" && npm install
fi

# Start backend
echo "  Starting backend on http://localhost:3001 ..."
cd "$BACKEND_DIR" && node server.js &
BACKEND_PID=$!

sleep 1

# Check it started
if ! kill -0 $BACKEND_PID 2>/dev/null; then
  echo "  ERROR: Backend failed to start"
  exit 1
fi

echo ""
echo "  ✓ Backend running (PID: $BACKEND_PID)"
echo "  ✓ Open http://localhost:3001 in your browser"
echo ""
echo "  Press Ctrl+C to stop"
echo ""

# Open browser if possible
if command -v xdg-open &> /dev/null; then
  sleep 0.5 && xdg-open http://localhost:3001 &
elif command -v open &> /dev/null; then
  sleep 0.5 && open http://localhost:3001 &
fi

# Wait for Ctrl+C
trap "echo ''; echo '  Stopping...'; kill $BACKEND_PID 2>/dev/null; exit 0" INT TERM
wait $BACKEND_PID
