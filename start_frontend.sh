#start_frontend.sh
#!/bin/bash
set -e  # 遇到错误立即退出

echo "=== 开始启动前端服务 ==="
if [ -f ".env.project" ]; then
    source .env.project
fi
PROJECT_ID=${PROJECT_ID:-0}
FRONTEND_PORT=$((3000 + PROJECT_ID))
echo "项目 ID: $PROJECT_ID, 前端端口: $FRONTEND_PORT"

echo "当前目录: $(pwd)"
echo "切换到 frontend 目录..."
cd frontend || { echo "❌ frontend 目录不存在"; exit 1; }
echo "当前目录: $(pwd)，文件列表:"
ls -la

echo "运行 npm install..."
npm install --loglevel=info
echo "运行 npm run dev..."
npm run dev -- --port $FRONTEND_PORT
