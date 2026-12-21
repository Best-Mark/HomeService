#!/bin/bash
# ═════════════════════════════════════════════════════════════════
# 家政服务平台 · 线上站点首次接入 Git 自动上线(一次性)
# 用法:   GIT_DEPLOY_URL=git@github.com:<owner>/<repo>.git \
#           bash server-init-git.sh [/www/wwwroot/你的站点目录]
# 前置:   ① 本地已先跑过一次 npm run deploy,把 release 分支推到 GitHub;
#          ② 服务器能读取 GitHub release 分支(配 Deploy Key)。
#
# 本脚本做四件事(不会改动 .env / uploads / data / node_modules / 数据库):
#   1. 在站点目录 git init 并接上 origin
#   2. checkout 到 release 分支(现网 dist/源码与分支对齐)
#   3. 生成站点 .gitignore(忽略运行态/敏感/依赖)
#   4. 注册每分钟计划任务 → 之后本地 npm run deploy 自动上线
# ═════════════════════════════════════════════════════════════════

# Windows 上传可能带 CRLF: 先自修复再重跑
if LC_ALL=C grep -q $'\r' "$0" 2>/dev/null; then
  sed -i 's/\r$//' "$0"
  exec bash "$0" "$@"
fi

SITE="${1:-/www/wwwroot/home-service}"
REMOTE_URL="${GIT_DEPLOY_URL:-}"
BRANCH="release"

echo ""
echo "══════════════════════════════════════════════"
echo "  家政服务平台 · 站点接入 Git 自动上线(一次性初始化)"
echo "══════════════════════════════════════════════"
echo "站点目录: $SITE"
echo "远端:     ${REMOTE_URL:-（未设置 GIT_DEPLOY_URL）}"
echo ""

[ -n "$REMOTE_URL" ] || {
  echo "✖ 未提供仓库地址。用法:"
  echo "    GIT_DEPLOY_URL=git@github.com:<owner>/<repo>.git bash $0 $SITE"
  exit 1
}
[ -d "$SITE" ] || { echo "✖ 站点目录不存在: $SITE"; exit 1; }
cd "$SITE" || exit 1

# ── 校验这是站点根 ──
[ -f server/package.json ] || { echo "✖ 未找到 server/package.json,请确认传入的是站点根目录"; exit 1; }
[ -f server/.env ] && echo "✔ 已发现 server/.env(本流程绝不改动它)"

# ── 1. .gitignore: 只允许 dist/源码入库 ──
cat > .gitignore <<'EOF'
# 家政服务平台 线上站点专用(由 deploy/server-init-git.sh 生成)
# —— 绝不入库: 运行态 / 敏感配置 / 依赖 / 日志 ——
node_modules/
uploads/
data/
.env
.env.*
!.env.example
*.log
.deploy/
Thumbs.db
.DS_Store
EOF
echo "✔ 已写入 .gitignore"

# ── 2. git init + remote ──
if [ ! -d .git ]; then
  git init -q && echo "✔ 已 git init"
else
  echo "⚠ .git 已存在,沿用现有仓库(跳过 init)"
fi
git remote remove origin 2>/dev/null || true
git remote add origin "$REMOTE_URL"
echo "✔ remote origin = $REMOTE_URL"

# ── 3. 拉取并切到 release ──
echo "→ git fetch origin $BRANCH ..."
if ! git fetch origin "$BRANCH" --prune; then
  echo ""
  echo "✖ fetch 失败。请在服务器配好 GitHub 只读访问后重跑本脚本:"
  echo "   方式 A(推荐, Deploy Key 只读):"
  echo "     ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_ed25519 -q"
  echo "     cat ~/.ssh/id_ed25519.pub"
  echo "     → 把公钥粘到 GitHub 仓库 → Settings → Deploy keys → 勾选 Read-only"
  echo "   方式 B(HTTPS token):"
  echo "     GIT_DEPLOY_URL=https://<你的token>@github.com/<owner>/<repo>.git \\"
  echo "       bash $0 $SITE"
  echo "   (token 只需 repo 只读权限;配置后重新执行本脚本即可)"
  exit 1
fi
if ! git checkout -f -B "$BRANCH" "origin/$BRANCH" 2>&1; then
  echo ""
  echo "✖ 切换到 release 失败。若提示 untracked 冲突, 说明站点根有与 release 同名"
  echo "  的文件(常见于旧 zip 解压残留)。可用下面命令查看并手动删除冲突文件后重跑:"
  echo "     git status | grep -A2 'overwritten'"
  exit 1
fi
echo "✔ 已切到 release 分支: $(git log -1 --format='%h %s')"

# ── 4. 部署脚本就位 + 注册每分钟计划任务 ──
[ -f ./deploy-server.sh ] || { echo "✖ release 里缺少 deploy-server.sh,请先在本地 npm run deploy"; exit 1; }
chmod +x ./deploy-server.sh 2>/dev/null || true
echo "✔ deploy-server.sh 就位"

CRON_LINE="* * * * * bash $SITE/deploy-server.sh >/dev/null 2>&1"
( crontab -l 2>/dev/null | grep -Fv 'deploy-server.sh'; echo "$CRON_LINE" ) | crontab -
echo "✔ 已注册计划任务(每分钟): $CRON_LINE"

# ── 安全自检 ──
echo ""
echo "── 自检: .env / uploads 是否完好 ──"
[ -f server/.env ] && echo "  ✔ server/.env 存在" || echo "  ⚠ server/.env 不存在! 请确认站点配置未丢失"
UP_COUNT=$(find server/uploads -type f 2>/dev/null | wc -l)
echo "  ✔ server/uploads 文件数: $UP_COUNT"
[ "$UP_COUNT" -gt 0 ] || echo "  ⚠ uploads 为空(若本就有内容, 请检查)"

echo ""
echo "══════════════════════════════════════════════"
echo "  ✅ 初始化完成!"
echo "  从现在起: 本地 npm run deploy 后, 服务器 ≤1 分钟自动上线"
echo ""
echo "  常用命令:"
echo "    tail -f .deploy/deploy.log           # 看自动上线日志"
echo "    git log --oneline -5                 # 看线上当前版本"
echo "    pm2 logs home-service --lines 30     # 看应用日志"
echo "══════════════════════════════════════════════"
exit 0
