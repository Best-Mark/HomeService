"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bakeSeoIndex = bakeSeoIndex;
require("reflect-metadata");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const typeorm_1 = require("typeorm");
const configuration_1 = __importDefault(require("../config/configuration"));
const data_source_factory_1 = require("../database/data-source.factory");
const site_config_1 = require("../modules/system/site-config");
const seo_1 = require("../utils/seo");
function loadEnvFile() {
    const file = (0, node_path_1.resolve)(__dirname, '..', '..', '.env');
    if (!(0, node_fs_1.existsSync)(file))
        return;
    for (const line of (0, node_fs_1.readFileSync)(file, 'utf8').split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#') || !t.includes('='))
            continue;
        const i = t.indexOf('=');
        const key = t.slice(0, i).trim();
        const value = t.slice(i + 1).trim();
        if (key && process.env[key] === undefined)
            process.env[key] = value;
    }
}
async function bakeSeoIndex() {
    loadEnvFile();
    const root = (0, node_path_1.resolve)(__dirname, '..', '..', '..');
    const distDir = (0, node_path_1.join)(root, 'client', 'dist');
    const indexPath = (0, node_path_1.join)(distDir, 'index.html');
    if (!(0, node_fs_1.existsSync)(indexPath)) {
        console.warn('[seo] client/dist/index.html 不存在，跳过烘焙（开发期未构建属正常）');
        return { skipped: true };
    }
    let site = site_config_1.DEFAULT_SITE_INFO;
    try {
        const dbCfg = (0, configuration_1.default)().db;
        const ds = new typeorm_1.DataSource((0, data_source_factory_1.buildDataSourceOptions)({ ...dbCfg, synchronize: false, logging: false, retryAttempts: 1 }));
        await ds.initialize();
        try {
            const rows = await ds.query('SELECT * FROM system_configs');
            const row = (rows || []).find((r) => String(r.key) === site_config_1.SITE_CONFIG_KEY);
            if (row)
                site = (0, site_config_1.normalizeSiteInfo)(row.value);
        }
        finally {
            await ds.destroy();
        }
    }
    catch (e) {
        console.warn(`[seo] 读取站点配置失败，使用默认文案：${e.message}`);
    }
    const origin = String(process.env.SELF_ORIGIN || '').trim().replace(/\/+$/, '');
    const html = (0, seo_1.bakeHtml)((0, node_fs_1.readFileSync)(indexPath, 'utf8'), site, origin);
    const tmp = `${indexPath}.tmp`;
    (0, node_fs_1.writeFileSync)(tmp, html, 'utf8');
    (0, node_fs_1.renameSync)(tmp, indexPath);
    if (origin) {
        const routes = ['/', '/discover'];
        const sitemap = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...routes.map((u) => `<url><loc>${(0, seo_1.escapeHtml)(origin + u)}</loc></url>`),
            '</urlset>',
            '',
        ].join('\n');
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(distDir, 'sitemap.xml'), sitemap, 'utf8');
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(distDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nDisallow: /orders\nDisallow: /mine\nSitemap: ${origin}/sitemap.xml\n`, 'utf8');
    }
    return { ok: true, title: site.title, origin };
}
if (require.main === module) {
    bakeSeoIndex()
        .then((r) => console.log('[seo] 烘焙完成：', JSON.stringify(r)))
        .catch((e) => {
        console.error(`[seo] 烘焙失败：${e.message}`);
        process.exit(1);
    });
}
//# sourceMappingURL=gen-seo-index.js.map