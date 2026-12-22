/**
 * 客户端 SEO 运行时落地：
 * 服务端烘焙保证爬虫/分享拿到静态 meta，这里保证用户切页与后台改配置后标题/分享卡片同步。
 * 站点配置来自匿名接口 /api/public/config/site_info（DB 唯一真相源）。
 */
export interface SiteInfo {
  logo: string;
  title: string;
  keywords: string;
  description: string;
  slogan: string;
}

export const DEFAULT_SITE_INFO: SiteInfo = {
  logo: '',
  title: '安心到家',
  keywords: '家政服务,上门保洁,家电清洗,保姆月嫂,维修疏通',
  description: '安心到家 - 持证上门、就近匹配、平台托管，让家政服务更安心。',
  slogan: '持证上门 · 明码标价 · 平台托管',
};

let currentSite: SiteInfo = { ...DEFAULT_SITE_INFO };
let currentPage = '';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** 页面标题 = 页面名 · 站点名（首页只有站点名） */
export function setPageTitle(page?: string) {
  currentPage = page || '';
  document.title = currentPage ? `${currentPage} · ${currentSite.title}` : currentSite.title;
}

/** 站点配置抵达后应用 meta/og/favicon，并按当前路由重算标题 */
export function applySiteSeo(site: SiteInfo) {
  currentSite = { ...DEFAULT_SITE_INFO, ...site };
  const desc = currentSite.description || currentSite.slogan;
  setMeta('name', 'description', desc);
  setMeta('name', 'keywords', currentSite.keywords);
  setMeta('property', 'og:title', currentSite.title);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:type', 'website');
  if (currentSite.logo) {
    setMeta('property', 'og:image', currentSite.logo);
    const mime = /\.(jpe?g($|\?))/i.test(currentSite.logo)
      ? 'image/jpeg'
      : /\.(gif($|\?))/i.test(currentSite.logo)
        ? 'image/gif'
        : /\.(svg($|\?))/i.test(currentSite.logo)
          ? 'image/svg+xml'
          : 'image/png';
    let icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement('link');
      icon.rel = 'icon';
      document.head.appendChild(icon);
    }
    icon.type = mime;
    icon.href = currentSite.logo;
  }
  setPageTitle(currentPage);
}
