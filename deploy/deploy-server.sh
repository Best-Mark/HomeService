#!/bin/bash
# ═════════════════════════════════════════════════════════════════
# 家政服务平台 · Git 自动上线(服务器侧) —— 借鉴 MShop deploy/deploy-server.sh
# 由服务器计划任务每分钟调用一次;无更新时静默退出,几乎零开销。
# 本文件随 release 分支发布(deploy/deploy-git.js 会同步到站点根),
# 若需调整,本地改 deploy/deploy-server.sh 后 npm run deploy 即可。
#
# 流程: fetch → 有更新 →
#       依赖指纹变了先 npm ci → reset 到最新 →
#       server 代码/依赖变了才 pm2 restart(纯 dist 更新免重启)→ 健康检查
# ═════════════════════════════════════════════════════════════════

# Windows 上传可能带 CRLF: 先自修复再重跑
if LC_ALL=C grep -q $'\r' "$0" 2>/dev/null; then
  sed -i 's/\r$//' "$0"
  exec bash "$0" "$@"
fi

SITE_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$SITE_DIR/.deploy"
LOG="$LOG_DIR/deploy.log"
mkdir -p "$LOG_DIR" 2>/dev/null || true

log() { echo "[$(date '+%F %T')] $*" >> "$LOG"; }

# ── 互斥锁:cron 每分钟触发一次,若上一次 npm ci 还没跑完就又开始,
#    两个 npm 进程会互相踩踏 node_modules。拿不到锁说明上一轮仍在进行 → 直接退出。
LOCK="$LOG_DIR/deploy.lock"
exec 9>"$LOCK" 2>/dev/null || true
if command -v flock >/dev/null 2>&1; then
  if ! flock -n 9; then
    log "上一次部署仍在进行,本次跳过(并发锁生效)"
    exit 0
  fi
fi

# 补 PATH(宝塔 Node / 常规位置),保证 cron 环境下能找到 git/npm/pm2。
# sort -V 取版本号最新的一份排最前 —— 多版本 Node 共存时旧 npm 解析不了新 lock。
NODE_LATEST_BIN="$(ls -d /www/server/nodejs/*/bin 2>/dev/null | sort -V | tail -1)"
for d in "$NODE_LATEST_BIN" /www/server/nodejs/bin /usr/local/bin /usr/bin /bin; do
  [ -d "$d" ] && PATH="$d:$PATH"
done
export PATH
log "deploy env: node=$(command -v node 2>/dev/null) node_ver=$(node -v 2>/dev/null) npm_ver=$(npm -v 2>/dev/null)"

# ── 基础检查 ──
[ -d "$SITE_DIR/.git" ] || { log "站点尚未 git init(先跑 deploy/server-init-git.sh)"; exit 0; }
cd "$SITE_DIR" || exit 1

# ── 归属校验:必须拉取本项目,防止多项目共用主机时误配到别的仓库 ──
# project.json 由本地发布时写到站点根(deploy/project.json → project.json)。
# 首次发布前该文件不存在 → 校验自动跳过(fail-open),不会影响既有站点。
EXPECT_REPO=""
[ -f "$SITE_DIR/project.json" ] && \
  EXPECT_REPO="$(sed -n 's/.*"repo"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$SITE_DIR/project.json" | head -1)"
ORIGIN_URL="$(git remote get-url origin 2>/dev/null)"
case "$ORIGIN_URL" in
  *://*) TMP_PATH="${ORIGIN_URL#*://}"; TMP_PATH="${TMP_PATH#*@}"; TMP_PATH="${TMP_PATH#*/}" ;;
  *:*)   TMP_PATH="${ORIGIN_URL#*:}" ;;
  *)     TMP_PATH="$ORIGIN_URL" ;;
esac
ACTUAL_REPO="${TMP_PATH%.git}"
# 安全阀:只有解析结果呈现标准 owner/repo(恰好一个 /)时才据此拦截,
# 避免「解析异常反而拦住正常发布」这种自伤;另留 SKIP_REMOTE_CHECK 应急开关。
SLASH_CNT="$(printf '%s' "$ACTUAL_REPO" | tr -cd '/' | wc -c | tr -d ' ')"
if [ -n "$EXPECT_REPO" ] && [ -f "$LOG_DIR/SKIP_REMOTE_CHECK" ]; then
  log "⚠ 检测到 .deploy/SKIP_REMOTE_CHECK,已跳过远端归属校验(应急开关,用完请删除)"
elif [ -n "$EXPECT_REPO" ] && [ "$SLASH_CNT" != "1" ]; then
  log "⚠ 无法从 origin=$ORIGIN_URL 解析出 owner/repo,已跳过归属校验(放行,避免误伤发布)"
elif [ -n "$EXPECT_REPO" ] && [ "$ACTUAL_REPO" != "$EXPECT_REPO" ]; then
  log "✖ 远端归属不符:origin=$ORIGIN_URL(解析为 $ACTUAL_REPO),本项目应为 $EXPECT_REPO → 拒绝上线"
  log "  修复: git remote set-url origin git@github-<项目名>:$EXPECT_REPO.git"
  log "  应急放行: touch $LOG_DIR/SKIP_REMOTE_CHECK(仅排查用,事后务必删除)"
  exit 1
fi

# ── 拉取 ──
# ⚠️ 必须带显式 refspec:宝塔 git init 的仓库 origin 可能没配 fetch refspec,
#    此时 `git fetch origin release` 只写 FETCH_HEAD、不更新 origin/release 跟踪引用,
#    下面对 origin/release 的比较就永远「无更新」。显式写 ref 强制刷新跟踪引用。
if ! git fetch origin "release:refs/remotes/origin/release" --prune -q 2>>"$LOG"; then
  # fetch 失败必须吼出来:历史上静默 exit 0 导致「站点停更 15 小时而无人发现」
  log "✖ git fetch 失败(网络/凭据/密钥归属) —— 本次未上线,站点仍停在 $(git rev-parse --short HEAD 2>/dev/null)"
  log "  排查: ssh -T git@<本项目别名> 必须回显 Hi <owner>/<repo>! ;可用 ssh -vT 看实际出示的钥匙"
  FAIL_MARK="$LOG_DIR/FETCH_FAILED"
  echo "$(date '+%F %T')" >> "$FAIL_MARK" 2>/dev/null || true
  FAIL_CNT="$(wc -l < "$FAIL_MARK" 2>/dev/null || echo 0)"
  [ "$FAIL_CNT" -ge 3 ] && log "❗❗ 已连续 ${FAIL_CNT} 次拉取失败,站点正在停更,请立即介入"
  exit 1
fi
rm -f "$LOG_DIR/FETCH_FAILED"
# 用明确的 origin/release 而非 FETCH_HEAD:避免工作树存在同名文件时 ambiguous argument
NEW="$(git rev-parse --verify origin/release 2>/dev/null)" || exit 1
CUR="$(git rev-parse --verify HEAD 2>/dev/null || echo none)"
[ "$NEW" = "$CUR" ] && exit 0      # 无更新: 安静退出, 不刷日志

log "────────────── 检测到新版本 $(git log -1 --format=%h "$CUR" 2>/dev/null) → $(git log -1 --format=%h "$NEW") ──────────────"
CHANGED="$(git diff --name-only HEAD origin/release 2>/dev/null)"
CNT=$(printf '%s\n' "$CHANGED" | grep -c . || true)
log "变更文件 $CNT 个:"
printf '%s\n' "$CHANGED" | sed 's/^/    · /' | tail -n 40 >> "$LOG"

# ── 先更新工作树(.env / uploads / data / node_modules 均未跟踪, 不受影响)──
# 注意:必须优先 reset——npm ci 会拿工作区当前的 package.json/lock 自校验,
# 若停留在旧版本(依赖加了却忘同步 lock),ci 永远 EUSAGE 并中止上线。
if ! git reset --hard origin/release >> "$LOG" 2>&1; then
  log "✖ git reset --hard 失败,请手动检查"
  exit 1
fi
# 清理 dist 下 git 未跟踪的残留(旧 hash 切片),保证线上 index.html 与 assets 同批
if ! git clean -fd -- client/dist admin/dist server/dist >> "$LOG" 2>&1; then
  log "⚠ git clean 失败(请检查 client/dist admin/dist server/dist 是否被占用)"
fi

# ── 依赖指纹变化或 server 源码变更 → npm ci ──
# 之前只看 package-lock.json 是否变，导致加了依赖但 lock 未同步时服务器 node_modules 永远缺包。
PM2_BIN="$(command -v pm2 2>/dev/null || ls /www/server/nodejs/*/bin/pm2 2>/dev/null | head -1)"

# ── node_modules 备份 / 回滚 ──
# npm ci 先整体删除 node_modules 再重装。一旦失败留下半成品依赖,
# 服务启动缺模块 → pm2 无限重启循环拖死整机。
# 对策:安装前改名备份(同分区 rename 秒级),失败就 mv 回来。
NM_DIR="$SITE_DIR/server/node_modules"
NM_BAK="$LOG_DIR/node_modules.bak"
restore_node_modules() {
  if [ -d "$NM_BAK" ]; then
    rm -rf "$NM_DIR" 2>/dev/null
    if mv "$NM_BAK" "$NM_DIR" 2>/dev/null; then
      log "↩ 已回滚 node_modules 到部署前状态(服务可继续运行)"
    else
      log "❗ node_modules 回滚失败,请手动检查: $LOG_DIR"
    fi
  fi
}

if printf '%s\n' "$CHANGED" | grep -qE '^server/package-lock\.json$|^server/src/'; then
  log "server 依赖/代码变更 → npm ci --omit=dev(可能需要 1-3 分钟)"
  rm -rf "$NM_BAK" 2>/dev/null
  [ -d "$NM_DIR" ] && { mv "$NM_DIR" "$NM_BAK" 2>/dev/null || log "⚠ node_modules 备份失败(继续,但失败将无法回滚)"; }

  if ( cd "$SITE_DIR/server" && npm ci --omit=dev --no-audit --no-fund >> "$LOG" 2>&1 ); then
    log "npm ci 完成"
    rm -f "$LOG_DIR/NPM_CI_FAILED" 2>/dev/null
    # 备份已无用:后台清理,不阻塞本次上线
    [ -d "$NM_BAK" ] && ( rm -rf "$NM_BAK" & ) 2>/dev/null
  else
    restore_node_modules
    echo "$(date '+%F %T')" >> "$LOG_DIR/NPM_CI_FAILED" 2>/dev/null || true
    NPM_FAIL_CNT="$(wc -l < "$LOG_DIR/NPM_CI_FAILED" 2>/dev/null || echo 0)"
    log "✖ npm ci 失败(累计 ${NPM_FAIL_CNT} 次) —— 已回滚 node_modules,未重启服务,站点继续跑旧版本"
    log "  手动排查: cd $SITE_DIR/server && npm ci --omit=dev (看是否磁盘满/网络/Node 版本不兼容)"
    [ "$NPM_FAIL_CNT" -ge 3 ] && log "❗❗ npm ci 已连续失败 ${NPM_FAIL_CNT} 次,依赖无法更新,请立即介入"
    # 关键:此时绝不 pm2 restart —— 拿坏掉的依赖重启必然崩溃循环。
    # 同时回滚工作树:文件与进程必须一致,否则下轮 cron 会因「无新版本」永远跳过。
    git reset --hard "$CUR" >> "$LOG" 2>&1 || log "✖ 回滚工作树失败,请手动 git reset --hard $CUR"
    exit 1
  fi
fi

# ── server 代码/依赖变更 → 重启服务; 纯静态 → 即时生效 ──
# 本项目后端运行的是预编译产物 dist/,server/dist 变更同样必须重启才生效;
# 依赖变更也必须重启:node_modules 已换新,不重启则新模块永不生效
if printf '%s\n' "$CHANGED" | grep -qE '^server/(src/|dist/|package(-lock)?\.json)'; then
  log "server 代码/依赖变更 → pm2 restart home-service"
  if [ -n "$PM2_BIN" ]; then
    "$PM2_BIN" restart home-service >> "$LOG" 2>&1 || log "✖ pm2 restart 失败,请手动 pm2 restart home-service"
  else
    log "⚠ 未找到 pm2,请手动重启: pm2 restart home-service"
  fi
else
  log "仅静态文件(dist)更新,已即时生效,无需重启"
fi

# ── 健康检查(重启后轮询)──
sleep 1
HEALTH_OK=""
PORT_NUM="$(sed -n 's/^PORT=//p' "$SITE_DIR/server/.env" 2>/dev/null | head -1 | tr -dc '0-9')"
[ -n "$PORT_NUM" ] || PORT_NUM=3000
# 服务冷启动可能超 10s(连库/初始化),给足 ~26s 窗口,避免误报
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  code="$(curl -s -o /dev/null -w '%{http_code}' -m 5 "http://127.0.0.1:$PORT_NUM/health" 2>/dev/null)"
  [ "$code" = "200" ] && { HEALTH_OK=1; break; }
  sleep 2
done
if [ -n "$HEALTH_OK" ]; then
  log "✅ 上线成功,健康检查 200 (当前: $(git rev-parse --short HEAD))"
else
  log "⚠️ 健康检查未通过,请排查: pm2 logs home-service --lines 50"
  # 崩溃循环兜底:依赖损坏时 pm2 会瞬间反复重拉进程把 God Daemon 拖到 100%+ CPU。
  # 若已重启很多次就主动停掉,宁可站点停着等人修,也不能让机器失去响应。
  if [ -n "$PM2_BIN" ]; then
    RT="$("$PM2_BIN" jlist 2>/dev/null | grep -o '"restart_time":[0-9]*' | head -1 | grep -o '[0-9]*$')"
    if [ -n "$RT" ] && [ "$RT" -ge 10 ] 2>/dev/null; then
      "$PM2_BIN" stop home-service >> "$LOG" 2>&1
      log "❗❗ home-service 已重启 ${RT} 次仍在崩溃,已停止进程防止拖死整机;修复后手动 pm2 restart home-service"
    fi
  fi
fi

# ── 烘焙 SEO 摘要（后台「网站管理」的 LOGO/标题/关键词/简介落成文件）──
# 首页 index.html 由 nginx 静态直出，不经 Node；脚本在服务器读线上库，必须在 dist 更新之后执行。
# 域名不写死：只有 server/.env 配了 SELF_ORIGIN 才生成 canonical/sitemap。
if [ -f "$SITE_DIR/server/dist/scripts/gen-seo-index.js" ]; then
  if ( cd "$SITE_DIR/server" && node dist/scripts/gen-seo-index.js >> "$LOG" 2>&1 ); then
    log "✅ SEO 摘要已烘焙（站点配置 → client/dist/index.html）"
  else
    log "⚠ SEO 烘焙失败（不影响站点运行,看上方脚本输出）"
  fi
fi

# ── 日志瘦身: >600 行时,保留最近 400 行,历史归档到 .old ──
if [ "$(wc -l < "$LOG" 2>/dev/null || echo 0)" -gt 600 ]; then
  tail -n 400 "$LOG" > "$LOG.old"
  : > "$LOG"
  echo "[$(date '+%F %T')] 日志已轮转,更早历史见 deploy.log.old" >> "$LOG"
fi

exit 0
