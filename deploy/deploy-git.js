#!/usr/bin/env node
'use strict';

/**
 * 家政服务平台 · 一键发布（Git 自动上线模式）—— 借鉴 MShop deploy/deploy-git.js
 *
 * 用法:
 *   npm run deploy                       # 构建 server+admin+client → 重放发布物 → push origin release
 *   npm run deploy -- 本次修复说明        # 带发布说明(进入 git commit message)
 *   npm run deploy -- --skip-build 说明   # 跳过构建(用现有 dist)
 *   npm run deploy -- --no-push           # 只本地提交 release,不推送(联调/演练用)
 *
 * 发布物(与线上站点目录结构一一对应,由服务器 deploy-server.sh 每分钟拉取):
 *   client/dist/  admin/dist/            # 前端构建产物
 *   server/src/   server/dist/           # 后端源码 + 预编译产物(服务器不构建)
 *   server/package.json server/package-lock.json server/.env.example
 *   miniapp/                             # 原生小程序源码(微信/支付宝/抖音)
 *   deploy-server.sh                     # 服务器拉取/重启脚本(放 release 根,可随版本更新)
 *   project.json                         # 项目身份清单(deploy/project.json),供服务器校验远端归属
 *
 * 绝不入库: node_modules、uploads、.env、data、*.log
 */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BRANCH = 'release';
const REMOTE = 'origin';
const STAGE_DIR = path.join(ROOT, '.stage-release');

// ── CLI 参数 ──────────────────────────────────────────────
const argv = process.argv.slice(2);
const skipBuild = argv.includes('--skip-build');
const noPush = argv.includes('--no-push');
const note = argv.filter(a => !a.startsWith('--')).join(' ').trim();

const ok = s => `\x1b[32m${s}\x1b[0m`;
const yr = s => `\x1b[33m${s}\x1b[0m`;
const rd = s => `\x1b[31m${s}\x1b[0m`;
const cy = s => `\x1b[36m${s}\x1b[0m`;
const log = m => console.log(m);
const die = m => { console.error(rd(`\n✖ ${m}`)); process.exit(1); };

function exists(p) { return fs.existsSync(p); }
function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }

function copyDir(src, dst, ignore = ['node_modules']) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (ignore.includes(e.name)) continue;
    const from = path.join(src, e.name);
    const to = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(from, to, ignore);
    else if (exists(to) && fs.statSync(to).mtimeMs >= fs.statSync(from).mtimeMs
      && fs.statSync(to).size === fs.statSync(from).size) { /* skip same */ }
    else fs.copyFileSync(from, to);
  }
}

// 直接调用可执行文件(不经过 shell),避免参数被 shell 按空格拆词
function run(cmd, args, opts = {}) {
  const r = cp.spawnSync(cmd, args, {
    cwd: opts.cwd || ROOT,
    encoding: 'utf8',
    shell: false,
    stdio: opts.stdio || 'pipe',
    timeout: opts.timeout || 600000,
  });
  if (r.error) throw r.error;
  return r;
}

// npm 在 Windows 上是 .cmd; 用 cmd.exe /c 执行固定参数, 避免 shell:true 弃用告警
function runNpm(args, opts = {}) {
  const cmdLine = ['npm', ...args].join(' ');
  const r = process.platform === 'win32'
    ? cp.spawnSync('cmd.exe', ['/d', '/s', '/c', cmdLine], {
        cwd: opts.cwd || ROOT, encoding: 'utf8', stdio: opts.stdio || 'pipe',
        timeout: opts.timeout || 900000,
      })
    : cp.spawnSync('npm', args, {
        cwd: opts.cwd || ROOT, encoding: 'utf8', stdio: opts.stdio || 'pipe',
        timeout: opts.timeout || 900000,
      });
  if (r.error) throw r.error;
  return r;
}

function git(args, opts = {}) {
  const r = run('git', args, opts);
  if (r.status !== 0 && !opts.allowFail) {
    console.error(rd(`✖ git ${args.join(' ')} 失败`));
    console.error(r.stderr || r.stdout);
    process.exit(1);
  }
  return (r.stdout || '').trim();
}

// 服务器专用 .gitignore: dist/src 要入库, 运行态/敏感/依赖绝不上传
const SERVER_GITIGNORE = [
  '# 家政服务平台 服务器 release 分支专用(由 deploy/deploy-git.js 维护)',
  '# —— 绝不入库: 运行态 / 敏感配置 / 依赖 / 日志 ——',
  'node_modules/',
  'uploads/',
  'data/',
  '.env',
  '.env.*',
  '!.env.example',
  '*.log',
  '.deploy/',
  'Thumbs.db',
  '.DS_Store',
  '',
].join('\n');

// ── 需发布的本地目录/文件 → stage 相对路径 ────────────────
function stageEntries() {
  const entries = [
    ['client/dist', 'client/dist'],
    ['admin/dist', 'admin/dist'],
    ['server/src', 'server/src'],
    // 后端预编译产物:服务器不装 devDependencies 也不构建,直接跑 dist/main.js
    ['server/dist', 'server/dist'],
    ['server/package.json', 'server/package.json'],
    ['server/package-lock.json', 'server/package-lock.json'],
    ['server/nest-cli.json', 'server/nest-cli.json'],
    ['server/tsconfig.json', 'server/tsconfig.json'],
    // 原生小程序源码:微信/支付宝/抖音三端,服务器不构建,随版本归档
    ['miniapp', 'miniapp'],
    // 服务器拉取/重启脚本:放 release 根,随版本更新
    ['deploy/deploy-server.sh', 'deploy-server.sh'],
    // 项目身份清单:随 release 发到站点根,供服务器 deploy-server.sh 做远端归属校验
    ['deploy/project.json', 'project.json'],
  ];
  if (exists(path.join(ROOT, 'server', '.env.example'))) {
    entries.push(['server/.env.example', 'server/.env.example']);
  }
  return entries;
}

async function main() {
  console.log('\n══════════════════════════════════════════════');
  console.log(cy('  家政服务平台 · 一键发布(Git 自动上线)'));
  console.log(`  分支: ${BRANCH}   说明: ${note || '(无)'}`);
  console.log('══════════════════════════════════════════════\n');

  // 0. 基本校验
  const gitInfo = git(['rev-parse', '--is-inside-work-tree']);
  if (gitInfo !== 'true') die('当前不在 git 仓库中');
  const userMail = git(['config', 'user.email'], { allowFail: true });
  if (!userMail) die('未配置 git 提交身份,请先: git config user.name/email');

  // 0.5 一项目一名一钥:确认远端就是本项目,且本机钥匙属于本项目
  //     放在构建之前 —— 配错了要在浪费几分钟构建时间之前就被拦下。
  log('▶ Step 0/5 校验推送目标归属');
  const guard = run(process.execPath, [path.join(__dirname, 'check-remote.js'), '--remote', REMOTE]);
  if (guard.stdout) process.stdout.write(guard.stdout);
  if (guard.status !== 0) {
    if (guard.stderr) process.stderr.write(guard.stderr);
    die('推送目标校验未通过,已中止发布');
  }

  // 1. 构建三端(如需)
  if (!skipBuild) {
    log('▶ Step 1/5 构建 server + admin + client');
    const r = runNpm(['run', 'build'], { stdio: 'inherit' });
    if (r.status !== 0) die('构建失败,已中止发布');
  } else {
    log(yr('--skip-build: 使用现有 dist,跳过构建'));
  }
  for (const t of ['client', 'admin']) {
    if (!exists(path.join(ROOT, t, 'dist', 'index.html'))) {
      die(`${t}/dist 缺少 index.html,请先构建(去掉 --skip-build)`);
    }
  }
  if (!exists(path.join(ROOT, 'server', 'dist', 'main.js'))) {
    die('server/dist 缺少 main.js,请先构建(去掉 --skip-build)');
  }

  // 2. 同步 release 分支
  log('\n▶ Step 2/5 同步 release 分支');
  git(['fetch', REMOTE, BRANCH], { allowFail: true }); // 无该远端分支时忽略

  // ⚠️ 一律用完整 ref 路径（refs/heads/xxx）,裸分支名可能与同名目录冲突成 ambiguous argument
  const hasRemote = !!git(['rev-parse', '--verify', '--quiet', `refs/remotes/${REMOTE}/${BRANCH}`], { allowFail: true });
  const hasLocal = !!git(['rev-parse', '--verify', '--quiet', `refs/heads/${BRANCH}`], { allowFail: true });

  // 先释放可能残留的 worktree
  git(['worktree', 'remove', '--force', STAGE_DIR], { allowFail: true });
  rmrf(STAGE_DIR);
  git(['worktree', 'prune'], { allowFail: true });

  if (hasLocal) {
    // 以远端为准,避免本地 stale
    if (hasRemote) git(['branch', '-f', BRANCH, `${REMOTE}/${BRANCH}`]);
  } else {
    const base = hasRemote ? `${REMOTE}/${BRANCH}` : 'HEAD';
    log(yr(`本地还没有 ${BRANCH} 分支,基于 ${base} 创建`));
    git(['branch', BRANCH, base]);
  }
  log(`git worktree add ${STAGE_DIR} ${BRANCH}`);
  git(['worktree', 'add', STAGE_DIR, BRANCH]);

  // 3. 清空并重放发布物(保证 release 树 = 纯发布物, 无残留文件)
  //    清空用 git 原生指令(git rm + git clean), 不走递归 fs 删除
  log('\n▶ Step 3/5 重放发布物到 release 树');
  git(['rm', '-r', '-q', '-f', '--ignore-unmatch', '.'], { cwd: STAGE_DIR, allowFail: true });
  git(['clean', '-fdxq'], { cwd: STAGE_DIR });
  for (const [src, rel] of stageEntries()) {
    const from = path.join(ROOT, src);
    const to = path.join(STAGE_DIR, rel);
    if (!exists(from)) { log(yr(`  跳过(本地不存在): ${src}`)); continue; }
    const st = fs.statSync(from);
    if (st.isDirectory()) copyDir(from, to);
    else { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
    log(`  · ${src} → ${rel}`);
  }
  // deploy-server.sh(LF 规范化,防止 CRLF 在服务器上执行报错)
  const srvSh = path.join(__dirname, 'deploy-server.sh');
  if (!exists(srvSh)) die('缺少 deploy/deploy-server.sh');
  fs.writeFileSync(path.join(STAGE_DIR, 'deploy-server.sh'),
    fs.readFileSync(srvSh, 'utf8').replace(/\r\n/g, '\n'));
  // 服务器专用 .gitignore(每次覆盖,确保 release 历史不受污染)
  fs.writeFileSync(path.join(STAGE_DIR, '.gitignore'), SERVER_GITIGNORE.replace(/\r\n/g, '\n'));

  // 4. 提交(有变化才提交)
  log('\n▶ Step 4/5 提交发布物');
  git(['add', '-A'], { cwd: STAGE_DIR });
  const changed = git(['diff', '--cached', '--name-only', 'HEAD'], { cwd: STAGE_DIR })
    .split('\n').filter(Boolean);
  if (changed.length === 0) {
    log(ok('  无任何变化(线上已是最新),跳过提交与推送'));
  } else {
    const hasServer = changed.some(f => f.startsWith('server/'));
    const hasLock = changed.some(f => f === 'server/package-lock.json');
    const hasDist = changed.some(f => f.startsWith('client/dist/') || f.startsWith('admin/dist/'));
    const hasMini = changed.some(f => f.startsWith('miniapp/'));
    log(`  变更 ${changed.length} 个文件:`);
    changed.slice(0, 12).forEach(f => log(`    · ${f}`));
    if (changed.length > 12) log(`    … 等 ${changed.length - 12} 个`);

    const msg = `release: ${note || '日常更新'}`
      + (hasServer ? '\n\n[server] 后端有更新 → 上线后自动 pm2 restart'
        : hasDist ? '\n\n[static] 仅前端静态 → 上线即生效,无需重启' : '')
      + (hasLock ? '\n[lock] 依赖指纹变化 → 服务器将自动 npm ci' : '')
      + (hasMini ? '\n[miniapp] 含小程序源码 → 微信开发者工具直接打开 miniapp/wechat' : '');
    git(['commit', '-m', msg], { cwd: STAGE_DIR });
    // 必须在 STAGE_DIR 内读提交摘要,避免同名目录导致 ambiguous argument
    log(ok(`  已提交: ${git(['log', '-1', '--format=%h %s', BRANCH], { cwd: STAGE_DIR })}`));

    if (noPush) {
      log(yr('  --no-push:已提交到本地 release,未推送(联调模式)'));
    } else {
      log(`\n▶ Step 5/5 推送到 ${REMOTE}/${BRANCH}`);
      const pr = run('git', ['push', REMOTE, BRANCH], { stdio: 'inherit' });
      if (pr.status !== 0) die('推送失败,请检查 GitHub 凭据');
      log(ok('  已推送。线上 1 分钟内会自动拉取上线'));
      if (hasLock) log(yr('  本次含依赖变更,服务器会先 npm ci(约1-3分钟)再重启'));
    }
  }

  // 清理 stage
  git(['worktree', 'remove', '--force', STAGE_DIR], { allowFail: true });
  rmrf(STAGE_DIR);

  console.log('\n══════════════════════════════════════════════');
  console.log(ok('  发布流程完成'));
  console.log('  查看线上是否上线:');
  console.log('    服务器: cd 站点目录 && git log -1 --format="%h %s"');
  console.log('    或:     tail -f .deploy/deploy.log');
  console.log('══════════════════════════════════════════════\n');
}

main().catch(err => { console.error(err); process.exit(1); });
