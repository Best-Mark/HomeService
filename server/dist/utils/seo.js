"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripTags = exports.escapeHtml = void 0;
exports.renderSeoSummary = renderSeoSummary;
exports.stripSeoBlock = stripSeoBlock;
exports.withSeoSummary = withSeoSummary;
exports.withSeoMeta = withSeoMeta;
exports.bakeHtml = bakeHtml;
const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
exports.escapeHtml = escapeHtml;
const stripTags = (v) => String(v ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
exports.stripTags = stripTags;
function renderSeoSummary(site) {
    return [
        '<section id="seo-summary">',
        `<h1>${(0, exports.escapeHtml)(site.title)}</h1>`,
        `<p>${(0, exports.escapeHtml)(site.slogan)}</p>`,
        `<p>${(0, exports.escapeHtml)(site.description)}</p>`,
        `<p>服务范围：${(0, exports.escapeHtml)(site.keywords)}</p>`,
        '</section>',
    ].join('');
}
function stripSeoBlock(html) {
    return html.replace(/<section id="seo-summary">[\s\S]*?<\/section>/g, '');
}
function withSeoSummary(html, site) {
    const base = stripSeoBlock(html);
    const block = renderSeoSummary(site);
    if (base.includes('<div id="app"></div>')) {
        return base.replace('<div id="app"></div>', `<div id="app">${block}</div>`);
    }
    return base.replace(/<div id="app">/, `<div id="app">${block}`);
}
function setTag(html, re, tag) {
    if (re.test(html))
        return html.replace(re, () => tag);
    return html.replace('</head>', `    ${tag}\n  </head>`);
}
const mimeOf = (logo) => {
    const ext = (logo.split('?')[0].match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
    return ext === 'jpg' ? 'image/jpeg' : ext === 'svg' ? 'image/svg+xml' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : 'image/png';
};
function withSeoMeta(html, site, origin = '') {
    const desc = site.description || site.slogan;
    let out = html;
    out = setTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${(0, exports.escapeHtml)(site.title)}</title>`);
    out = setTag(out, /<meta\s+name="description"[^>]*\/?>/i, `<meta name="description" content="${(0, exports.escapeHtml)(desc)}" />`);
    out = setTag(out, /<meta\s+name="keywords"[^>]*\/?>/i, `<meta name="keywords" content="${(0, exports.escapeHtml)(site.keywords)}" />`);
    out = setTag(out, /<meta\s+property="og:title"[^>]*\/?>/i, `<meta property="og:title" content="${(0, exports.escapeHtml)(site.title)}" />`);
    out = setTag(out, /<meta\s+property="og:description"[^>]*\/?>/i, `<meta property="og:description" content="${(0, exports.escapeHtml)(desc)}" />`);
    out = setTag(out, /<meta\s+property="og:type"[^>]*\/?>/i, '<meta property="og:type" content="website" />');
    const logo = site.logo.trim();
    const absLogo = logo && !/^https?:\/\//i.test(logo) && origin
        ? `${origin}${logo.startsWith('/') ? logo : `/${logo}`}`
        : logo;
    if (absLogo) {
        out = setTag(out, /<meta\s+property="og:image"[^>]*\/?>/i, `<meta property="og:image" content="${(0, exports.escapeHtml)(absLogo)}" />`);
    }
    else {
        out = out.replace(/<meta\s+property="og:image"[^>]*\/?>\s*/gi, '');
    }
    if (origin) {
        out = setTag(out, /<link\s+rel="canonical"[^>]*\/?>/i, `<link rel="canonical" href="${(0, exports.escapeHtml)(origin)}/" />`);
    }
    else {
        out = out.replace(/<link\s+rel="canonical"[^>]*\/?>\s*/gi, '');
    }
    if (logo && /\.(png|jpe?g|gif|svg|webp)(\?|$)/i.test(logo)) {
        out = setTag(out, /<link\s+rel="icon"[^>]*\/?>/i, `<link rel="icon" type="${mimeOf(logo)}" href="${(0, exports.escapeHtml)(logo)}" />`);
        if (!/\.svg(\?|$)/i.test(logo)) {
            out = setTag(out, /<link\s+rel="apple-touch-icon"[^>]*\/?>/i, `<link rel="apple-touch-icon" href="${(0, exports.escapeHtml)(logo)}" />`);
        }
    }
    return out;
}
function bakeHtml(html, site, origin = '') {
    return withSeoSummary(withSeoMeta(html, site, origin), site);
}
//# sourceMappingURL=seo.js.map