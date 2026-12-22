import { SiteInfo } from '../modules/system/site-config';

/**
 * SEO 渲染纯函数：静态烘焙脚本与后台保存共用同一份实现，避免两边写法漂移。
 * 借鉴 MShop server/src/utils/seoSummary.js，并补齐 keywords。
 * 所有用户输入先 stripTags + escapeHtml，绝不把后台内容当 HTML 注入。
 */
export const escapeHtml = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export const stripTags = (v: unknown): string =>
  String(v ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

/** 爬虫可见的静态正文摘要（放 #app 内，Vue 挂载时整体替换，用户无感） */
export function renderSeoSummary(site: SiteInfo): string {
  return [
    '<section id="seo-summary">',
    `<h1>${escapeHtml(site.title)}</h1>`,
    `<p>${escapeHtml(site.slogan)}</p>`,
    `<p>${escapeHtml(site.description)}</p>`,
    `<p>服务范围：${escapeHtml(site.keywords)}</p>`,
    '</section>',
  ].join('');
}

/** 幂等：先剥掉上一次注入的摘要，再注入新摘要 */
export function stripSeoBlock(html: string): string {
  return html.replace(/<section id="seo-summary">[\s\S]*?<\/section>/g, '');
}

export function withSeoSummary(html: string, site: SiteInfo): string {
  const base = stripSeoBlock(html);
  const block = renderSeoSummary(site);
  if (base.includes('<div id="app"></div>')) {
    return base.replace('<div id="app"></div>', `<div id="app">${block}</div>`);
  }
  return base.replace(/<div id="app">/, `<div id="app">${block}`);
}

/** 标签存在则替换，不存在则插到 </head> 前（不写死域名、不重复堆叠） */
function setTag(html: string, re: RegExp, tag: string): string {
  if (re.test(html)) return html.replace(re, () => tag);
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

const mimeOf = (logo: string): string => {
  const ext = (logo.split('?')[0].match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  return ext === 'jpg' ? 'image/jpeg' : ext === 'svg' ? 'image/svg+xml' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : 'image/png';
};

/** title / description / keywords / og / canonical / favicon 全部按站点配置烘焙 */
export function withSeoMeta(html: string, site: SiteInfo, origin = ''): string {
  const desc = site.description || site.slogan;
  let out = html;
  out = setTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(site.title)}</title>`);
  out = setTag(out, /<meta\s+name="description"[^>]*\/?>/i, `<meta name="description" content="${escapeHtml(desc)}" />`);
  out = setTag(out, /<meta\s+name="keywords"[^>]*\/?>/i, `<meta name="keywords" content="${escapeHtml(site.keywords)}" />`);
  out = setTag(out, /<meta\s+property="og:title"[^>]*\/?>/i, `<meta property="og:title" content="${escapeHtml(site.title)}" />`);
  out = setTag(out, /<meta\s+property="og:description"[^>]*\/?>/i, `<meta property="og:description" content="${escapeHtml(desc)}" />`);
  out = setTag(out, /<meta\s+property="og:type"[^>]*\/?>/i, '<meta property="og:type" content="website" />');

  // og:image 站外抓取用绝对地址；未提供 SELF_ORIGIN 时保留相对路径，保证域名可移植
  const logo = site.logo.trim();
  const absLogo = logo && !/^https?:\/\//i.test(logo) && origin
    ? `${origin}${logo.startsWith('/') ? logo : `/${logo}`}`
    : logo;
  if (absLogo) {
    out = setTag(out, /<meta\s+property="og:image"[^>]*\/?>/i, `<meta property="og:image" content="${escapeHtml(absLogo)}" />`);
  } else {
    out = out.replace(/<meta\s+property="og:image"[^>]*\/?>\s*/gi, '');
  }

  if (origin) {
    out = setTag(out, /<link\s+rel="canonical"[^>]*\/?>/i, `<link rel="canonical" href="${escapeHtml(origin)}/" />`);
  } else {
    out = out.replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '');
  }

  // LOGO 同时作为 favicon（有才替换，没配则保留模板默认标）
  if (logo && /\.(png|jpe?g|gif|svg|webp)(\?|$)/i.test(logo)) {
    out = setTag(out, /<link\s+rel="icon"[^>]*\/?>/i, `<link rel="icon" type="${mimeOf(logo)}" href="${escapeHtml(logo)}" />`);
    if (!/\.svg(\?|$)/i.test(logo)) {
      out = setTag(out, /<link\s+rel="apple-touch-icon"[^>]*\/?>/i, `<link rel="apple-touch-icon" href="${escapeHtml(logo)}" />`);
    }
  }
  return out;
}

export function bakeHtml(html: string, site: SiteInfo, origin = ''): string {
  return withSeoSummary(withSeoMeta(html, site, origin), site);
}
