#!/bin/bash
set -e

echo "🚀 Starting FULL deployment..."
echo ""
echo "ℹ️  This script installs dependencies and updates database."
echo "   For code-only changes, use ./deploy-quick.sh instead (much faster)"
echo ""

# 색상 정의
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 현재 디렉토리 확인
if [ ! -f "package.json" ]; then
  echo "Error: package.json not found. Please run this script from the project root."
  exit 1
fi

# 워크스페이스 루트 문제 해결을 위한 환경변수 설정
export NEXT_TELEMETRY_DISABLED=1
export NODE_ENV=production

# NODE_ENV=production이면 npm ci가 devDependencies를 건너뛰는데, 빌드·seed에 tsx/typescript/eslint가 필요하다.
# 개별 `npm install --save-dev`는 서버의 package.json을 수정해 다음 git pull을 깨뜨리므로 쓰지 않는다.
echo -e "${YELLOW}📦 Installing dependencies (lockfile 그대로, dev 포함)...${NC}"
npm ci --include=dev

echo -e "${YELLOW}🔧 Generating Prisma client...${NC}"
npx prisma generate

echo -e "${YELLOW}🗄️ Applying database schema...${NC}"
npx prisma db push

echo -e "${YELLOW}🌱 Seeding initial data...${NC}"
npm run prisma:seed

echo -e "${YELLOW}🏗️ Building application (with memory limit: 1024MB)...${NC}"
NODE_OPTIONS="--max-old-space-size=1024" DEPLOY_ENV=production NEXT_TELEMETRY_DISABLED=1 npm run build:prod

echo -e "${YELLOW}📊 Checking memory usage...${NC}"
# Linux 환경에서만 free 명령어 실행
if command -v free &> /dev/null; then
  free -h
else
  echo "Memory check skipped (free command not available)"
fi

# PM2가 이미 실행 중인지 확인
if pm2 list | grep -q "damipapa-blog"; then
  echo -e "${YELLOW}♻️ Restarting PM2...${NC}"
  pm2 restart ecosystem.production.config.js
else
  echo -e "${YELLOW}🚀 Starting PM2...${NC}"
  pm2 start ecosystem.production.config.js
  pm2 save
fi

echo -e "${GREEN}✅ Deployment complete!${NC}"
echo ""
echo "📊 Monitoring commands:"
echo "  - pm2 monit           # Real-time monitoring"
echo "  - pm2 logs            # View logs"
echo "  - free -h             # Check memory usage"
echo ""

