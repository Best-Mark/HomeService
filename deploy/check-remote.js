#!/usr/bin/env node
'use strict';

/**
 * 推送归属校验（一项目一名一钥）—— 借鉴 MShop deploy/check-remote.js
 *
 * 为什么要存在这个脚本（2026-09-11 真实事故，MShop 项目）：
 *   服务器上另一项目的部署把 ~/.ssh/config 的 `Host github.com` 指向了它自己的 key。
 *   钥匙文件一把没少、脚本一行没错，错的是「钥匙路由」——本站点从此每分钟 git fetch
 *   都返回 ERROR: Repository not found，静默停更近 15 小时，而 /health 始终 200。
 *   本脚本把这类"配置错在别处"的问题变成推送前可自动拦截的检查项。
 *
 * 用法：
 *   npm run check:git                              # 校验当前仓库的 origin
 *   node deploy/check-remote.js --remote upstream  # 校验其它远端名
 *   node deploy/check-remote.js --url <URL>        # 直接校验一个 URL（pre-push 钩子用）
 *   node deploy/check-remote.js --skip-identity    # 仅应急：跳过钥匙归属校验
 *
 * 退出码：0 = 通过；1 = 阻断（deploy-git.js 与 .githooks/pre-push 据此中止操作）。
 * 未登记仓库（project.json 的 repo 为空）时放行并告警（fail-open），
 * 仓库地址确定后填入 repo 即自动启用强校验。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const hasFlag = (n) => argv.includes(n);
const argVal = (n) => { const i = argv.indexOf(n); return i >= 0 ? String(argv[i + 1] || '') : ''; };

const C = {
  ok: (s) => `\x1b[32m${s}\x1b[0m`,
  bad: (s) => `\x1b[31m${s}\x1b[0m`,
  warn: (s) => `\x1b[33m${s}\x1b[0m`,
};

function die(msg) {
  console.error(C.bad(`\n✖ ${msg}\n`));
  process.exit(1);
}

function gitOut(args) {
  const r = cp.spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', shell: false });
  return r.status === 0 ? String(r.stdout || '').trim() : '';
}

function loadProject() {
  const file = path.join(ROOT, 'deploy', 'project.json');
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return { __error: e.message };
  }
}

/**
 * 解析远端 URL 的归属。只认实际会用到的两种写法：
 *   SCP 式   git@github-home-service:Best-Mark/HomeService.git
 *   URL 式   ssh://git@ssh.github.com:443/Best-Mark/HomeService.git
 * 返回 { host, slug, url }，无法解析返回 null。
 */
function parseRemote(raw) {
  const url = String(raw || '').trim();
  if (!url) return null;
  let host = '';
  let slug = '';
  const urlStyle = url.match(/^[a-z+]+:\/\/(?:[^@/]+@)?([^:/]+)(?::\d+)?\/(.+)$/i);
  const scpStyle = url.match(/^(?:[^@/]+@)?([^:/]+):(.+)$/);
  if (urlStyle) {
    host = urlStyle[1];
    slug = urlStyle[2];
  } else if (scpStyle) {
    host = scpStyle[1];
    slug = scpStyle[2];
  } else {
    return null;
  }
  slug = slug.replace(/^\/+/, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!host || !slug || slug.indexOf('/') < 0) return null;
  return { host, slug, url };
}

/**
 * 反查这台机器对某主机出示的钥匙属于谁。
 * 关键：GitHub 对 `ssh -T` 永远返回非 0（不提供 shell），所以只看回显文本，不看退出码。
 *   deploy key → "Hi <owner>/<repo>! You've successfully authenticated..."
 *   账号 key   → "Hi <username>! You've successfully authenticated..."
 */
function sshIdentity(host) {
  const r = cp.spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-T', `git@${host}`], {
    cwd: ROOT, encoding: 'utf8', shell: false, timeout: 25000,
  });
  const text = `${r.stdout || ''}\n${r.stderr || ''}`;
  const detail = text.trim().split(/\r?\n/).filter(Boolean).pop() || '';
  const asDeploy = text.match(/Hi\s+([\w.-]+\/[\w.-]+)!\s*You've successfully authenticated/i);
  if (asDeploy) return { kind: 'deploy-key', subject: asDeploy[1], detail };
  const asAccount = text.match(/Hi\s+([\w.-]+)!\s*You've successfully authenticated/i);
  if (asAccount) return { kind: 'account-key', subject: asAccount[1], detail };
  if (/Permission denied|publickey/i.test(text)) return { kind: 'denied', subject: '', detail };
  return { kind: 'unreachable', subject: '', detail };
}

/** 读 ~/.ssh/config，看是否存在共享的 `Host github.com` 段（多项目共用机器时的老坑）。 */
function readSharedHostBlock() {
  const file = path.join(os.homedir(), '.ssh', 'config');
  const res = { exists: false, found: false, identityFiles: [] };
  if (!fs.existsSync(file)) return res;
  res.exists = true;
  let inBlock = false;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const host = t.match(/^Host\s+(.+)$/i);
    if (host) {
      inBlock = host[1].trim().split(/\s+/).includes('github.com');
      if (inBlock) res.found = true;
      continue;
    }
    if (inBlock) {
      const idf = t.match(/^IdentityFile\s+(.+)$/i);
      if (idf) res.identityFiles.push(idf[1].trim());
    }
  }
  return res;
}

function main() {
  const project = loadProject();
  if (!project) die('缺少 deploy/project.json（项目身份清单）');
  if (project.__error) die(`deploy/project.json 解析失败：${project.__error}`);
  if (!project.project) die('deploy/project.json 必须包含 "project" 字段');

  // 仓库地址未登记 → fail-open：告警放行，登记 repo 后自动启用强校验
  if (!project.repo) {
    console.log(C.warn('⚠ deploy/project.json 未登记 repo，跳过推送归属校验（fail-open）'));
    console.log(C.warn('  仓库地址确定后请填入 deploy/project.json 的 "repo" 字段（形如 Best-Mark/HomeService）'));
    process.exit(0);
  }

  const remoteName = argVal('--remote') || 'origin';
  const url = argVal('--url') || gitOut(['remote', 'get-url', remoteName]);
  if (!url) die(`读不到远端「${remoteName}」的 URL（用 git remote -v 检查）`);

  const parsed = parseRemote(url);
  if (!parsed) die(`无法解析远端 URL：${url}`);

  const problems = [];
  const notes = [];
  const warnings = [];
  const serverId = (project.identities && project.identities.server) || {};
  const workstationId = (project.identities && project.identities.workstation) || {};
  const alias = serverId.hostAlias || `github-${project.project}`;

  // ① 最重要的闸门：远端指向的仓库必须就是本项目（同时挡住"钥匙配错"与"仓库写错"）
  if (parsed.slug.toLowerCase() !== String(project.repo).toLowerCase()) {
    problems.push(`远端指向「${parsed.slug}」，而本项目是「${project.repo}」——这正是"推错仓库 / 污染"的场景`);
    problems.push(`修复：git remote set-url ${remoteName} git@${alias}:${project.repo}.git`);
  } else {
    notes.push(`远端归属正确：${parsed.slug}（主机 ${parsed.host}）`);
  }

  // ② 这台机器出示的钥匙必须属于本项目（仅 SSH 远端适用）
  //    HTTPS 远端走 token 凭据，没有 SSH 钥匙路由可验，跳过本项（仓库归属①仍生效）。
  const isHttps = /^https?:\/\//i.test(url);
  if (hasFlag('--skip-identity')) {
    warnings.push('已用 --skip-identity 跳过钥匙归属校验（仅应急，不要当成常规做法）');
  } else if (isHttps) {
    notes.push('HTTPS 远端（token 凭据），跳过 SSH 钥匙归属校验');
  } else {
    const id = sshIdentity(parsed.host);
    if (id.kind === 'deploy-key') {
      if (id.subject.toLowerCase() === String(project.repo).toLowerCase()) {
        notes.push(`钥匙归属正确：deploy key → Hi ${id.subject}!`);
      } else {
        problems.push(`这台机器出示的是「${id.subject}」的 deploy key，不是本项目——Host 段的钥匙路由指错了`);
        problems.push(`实际出示了哪把：ssh -vT git@${parsed.host} 2>&1 | grep "Offering public key"`);
      }
    } else if (id.kind === 'account-key') {
      if (!workstationId.account) {
        notes.push(`钥匙为账号钥匙 → Hi ${id.subject}!（project.json 未登记 workstation.account，跳过比对）`);
      } else if (id.subject === workstationId.account) {
        notes.push(`钥匙归属正确：账号钥匙 → Hi ${id.subject}!`);
      } else {
        problems.push(`本机账号钥匙属于「${id.subject}」，与登记的「${workstationId.account}」不符`);
      }
    } else if (id.kind === 'denied') {
      problems.push(`SSH 认证被拒（Permission denied）：${parsed.host} 上没有本项目可用的钥匙`);
    } else {
      problems.push(`无法确认钥匙归属：ssh -T git@${parsed.host} 没有返回有效回显${id.detail ? `（${id.detail}）` : ''}`);
    }
  }

  // ③ 共享主机 github.com 的预警
  if (parsed.host === 'github.com') {
    const block = readSharedHostBlock();
    if (block.found) {
      warnings.push('~/.ssh/config 里存在共享的 `Host github.com` 段'
        + `（IdentityFile：${block.identityFiles.join('、') || '未指定'}）——`
        + `这是 2026-09-11 停更事故的根因；本项目建议改用独立别名 Host ${alias}`);
    }
  }

  if (problems.length) {
    console.error(C.bad('\n✖ 推送归属校验未通过，已阻断本次操作：\n'));
    problems.forEach((m) => console.error(`  · ${m}`));
    warnings.forEach((m) => console.error(C.warn(`  ⚠ ${m}`)));
    console.error(`\n  本项目：${project.displayName || project.project}（${project.repo}）\n`);
    process.exit(1);
  }

  console.log(C.ok('✔ 推送归属校验通过'));
  notes.forEach((m) => console.log(`  · ${m}`));
  warnings.forEach((m) => console.log(C.warn(`  ⚠ ${m}`)));
}

main();
