#!/bin/bash

echo "🛑 Stopping MediScan Frontend & Backend..."
echo "==========================================="
echo ""

# Stop Frontend (port 8000)
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null ; then
    echo "Stopping Frontend (port 8000)..."
    lsof -ti:8000 | xargs kill -9 2>/dev/null
    echo "✅ Frontend stopped"
else
    echo "ℹ️  Frontend not running"
fi

# Stop Backend (port 3001)
if lsof -Pi :3001 -sTCP:LISTEN -t >/dev/null ; then
    echo "Stopping Backend (port 3001)..."
    lsof -ti:3001 | xargs kill -9 2>/dev/null
    pkill -f "node.*server.js" 2>/dev/null
    echo "✅ Backend stopped"
else
    echo "ℹ️  Backend not running"
fi

sleep 1

echo ""
echo "==========================================="
echo "✅ All services stopped!"
echo "==========================================="
