/**
 * SEO 静态烘焙：把后台「网站管理」配置写进 client/dist/index.html。
 *
 * 借鉴 MShop server/scripts/gen-seo-index.js：线上 nginx 静态直出 dist/index.html，
 * 不经过 Node，所以 title/meta/og/favicon/静态摘要必须落成文件才对爬虫与分享生效。
 * 后台保存 site_info / 服务启动 / 部署脚本都会调用本模块（同一份实现，避免漂移）。
 *
 * 用法：npm run seo（或 node dist/scripts/gen-seo-index.js）
 * 域名不写死：只有配了 SELF_ORIGIN 才补 og:image 绝对地址 / canonical / sitemap。
 */
import 'reflect-metadata';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DataSource } from 'typeorm';
import configuration from '../config/configuration';
import { buildDataSourceOptions } from '../database/data-source.factory';
import {
  DEFAULT_SITE_INFO,
  SITE_CONFIG_KEY,
  SiteInfo,
  normalizeSiteInfo,
} from '../modules/system/site-config';
import { bakeHtml, escapeHtml } from '../utils/seo';

/** 独立 CLI 运行时把 server/.env 载入 process.env（已存在的环境变量优先） */
function loadEnvFile() {
  const file = resolve(__dirname, '..', '..', '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#') || !t.includes('=')) continue;
    const i = t.indexOf('=');
    const key = t.slice(0, i).trim();
    const value = t.slice(i + 1).trim();
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

export interface BakeResult {
  skipped?: boolean;
  ok?: boolean;
  title?: string;
  origin?: string;
}

/** 供后台保存/启动/CLI 共用的幂等入口；任何失败只告警，不阻断上线 */
export async function bakeSeoIndex(): Promise<BakeResult> {
  loadEnvFile();
  const root = resolve(__dirname, '..', '..', '..');
  const distDir = join(root, 'client', 'dist');
  const indexPath = join(distDir, 'index.html');

  if (!existsSync(indexPath)) {
    console.warn('[seo] client/dist/index.html 不存在，跳过烘焙（开发期未构建属正常）');
    return { skipped: true };
  }

  // 配置唯一真相源：DB；DB 不可用时回落默认文案但绝不覆盖源文件
  let site: SiteInfo = DEFAULT_SITE_INFO;
  try {
    const dbCfg = configuration().db;
    const ds = new DataSource(
      buildDataSourceOptions({ ...dbCfg, synchronize: false, logging: false, retryAttempts: 1 } as any),
    );
    await ds.initialize();
    try {
      const rows: any[] = await ds.query('SELECT * FROM system_configs');
      const row = (rows || []).find((r) => String(r.key) === SITE_CONFIG_KEY);
      if (row) site = normalizeSiteInfo(row.value);
    } finally {
      await ds.destroy();
    }
  } catch (e) {
    console.warn(`[seo] 读取站点配置失败，使用默认文案：${(e as Error).message}`);
  }

  const origin = String(process.env.SELF_ORIGIN || '').trim().replace(/\/+$/, '');
  const html = bakeHtml(readFileSync(indexPath, 'utf8'), site, origin);

  // 原子写：避免后台保存与部署并发时读到半截 HTML
  const tmp = `${indexPath}.tmp`;
  writeFileSync(tmp, html, 'utf8');
  renameSync(tmp, indexPath);

  if (origin) {
    const routes = ['/', '/discover'];
    const sitemap = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...routes.map((u) => `<url><loc>${escapeHtml(origin + u)}</loc></url>`),
      '</urlset>',
      '',
    ].join('\n');
    writeFileSync(join(distDir, 'sitemap.xml'), sitemap, 'utf8');
    writeFileSync(
      join(distDir, 'robots.txt'),
      `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nDisallow: /orders\nDisallow: /mine\nSitemap: ${origin}/sitemap.xml\n`,
      'utf8',
    );
  }

  return { ok: true, title: site.title, origin };
}

if (require.main === module) {
  bakeSeoIndex()
    .then((r) => console.log('[seo] 烘焙完成：', JSON.stringify(r)))
    .catch((e) => {
      console.error(`[seo] 烘焙失败：${(e as Error).message}`);
      process.exit(1);
    });
}
