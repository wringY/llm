#!/bin/bash
# LLM Demo 一键启动脚本

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║        LLM 大模型原理可视化演示              ║"
echo "║        参考 Claude / DeepSeek 架构           ║"
echo "╚══════════════════════════════════════════════╝"
echo ""

# ── 检查 Python ──
if ! command -v python3 &> /dev/null; then
    echo "❌ 未找到 python3，请先安装 Python 3.9+"
    exit 1
fi

# ── 检查 Node ──
if ! command -v node &> /dev/null; then
    echo "❌ 未找到 node，请先安装 Node.js 18+"
    exit 1
fi

# ── 安装后端依赖 ──
echo "📦 安装 Python 依赖..."
cd "$BACKEND_DIR"
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install -r requirements.txt -q
echo "✅ Python 依赖安装完成"

# ── 安装前端依赖 ──
echo ""
echo "📦 安装前端依赖..."
cd "$FRONTEND_DIR"

# 优先使用 pnpm，其次 npm
if command -v pnpm &> /dev/null; then
    PKG_MANAGER="pnpm"
elif command -v npm &> /dev/null; then
    PKG_MANAGER="npm"
else
    echo "❌ 未找到 npm 或 pnpm"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    $PKG_MANAGER install
fi
echo "✅ 前端依赖安装完成"

# ── 启动后端 ──
echo ""
echo "🚀 启动 FastAPI 后端 (port 8000)..."
cd "$BACKEND_DIR"
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
echo "   后端 PID: $BACKEND_PID"

# 等待后端就绪
sleep 2

# ── 启动前端 ──
echo ""
echo "🌐 启动 Vite 前端 (port 5173)..."
cd "$FRONTEND_DIR"
$PKG_MANAGER run dev &
FRONTEND_PID=$!
echo "   前端 PID: $FRONTEND_PID"

echo ""
echo "════════════════════════════════════════════════"
echo "  ✅ 启动成功！"
echo ""
echo "  🌐 前端:  http://localhost:5177"
echo "  🔌 后端:  http://localhost:8000"
echo "  📖 API:   http://localhost:8000/docs"
echo ""
echo "  按 Ctrl+C 停止所有服务"
echo "════════════════════════════════════════════════"

# 等待并清理
cleanup() {
    echo ""
    echo "🛑 正在停止服务..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    echo "✅ 已停止所有服务"
    exit 0
}

trap cleanup SIGINT SIGTERM

wait $BACKEND_PID $FRONTEND_PID
