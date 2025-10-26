#!/bin/bash

echo "🚀 Starting MediScan Frontend & Backend..."
echo "==========================================="
echo ""

# Get the script directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Check if backend .env exists
if [ ! -f "$SCRIPT_DIR/backend/.env" ]; then
    echo "❌ Error: backend/.env file not found!"
    echo "Please create it from .env.example"
    exit 1
fi

# Kill any existing processes on ports
echo "Cleaning up existing processes..."
lsof -ti:8000 | xargs kill -9 2>/dev/null
lsof -ti:3001 | xargs kill -9 2>/dev/null
sleep 1

# Start Backend in background
echo "Starting Backend on port 3001..."
cd "$SCRIPT_DIR/backend"
npm run dev > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
sleep 3

# Start Frontend in background
echo "Starting Frontend on port 8000..."
cd "$SCRIPT_DIR/frontend"
python3 -m http.server 8000 > ../frontend.log 2>&1 &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"
sleep 2

echo ""
echo "Checking services..."
echo ""

# Check Backend
if lsof -Pi :3001 -sTCP:LISTEN -t >/dev/null ; then
    echo "✅ Backend running on http://localhost:3001"
else
    echo "❌ Backend failed to start (check backend.log)"
fi

# Check Frontend
if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null ; then
    echo "✅ Frontend running on http://localhost:8000"
else
    echo "❌ Frontend failed to start (check frontend.log)"
fi

echo ""
echo "==========================================="
echo "🎉 MediScan is ready!"
echo ""
echo "📋 Access your app:"
echo "   🌐 http://localhost:8000"
echo ""
echo "📋 API Health:"
echo "   🔧 http://localhost:3001/api/health"
echo ""
echo "To stop services: ./stop.sh"
echo "==========================================="
