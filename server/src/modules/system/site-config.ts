/**
 * 网站管理配置（借鉴 MShop system_configs.site_info 口径，补齐 keywords）。
 *
 * 存储：system_configs 表，key = site_info，value = JSON 字符串。
 * 唯一真相源：DB；后台保存即生效（触发 SEO 重烘），启动自愈只补缺失、不覆盖已改值。
 * 匿名读取白名单：只有 site_info 可读，其余业务配置一律不暴露。
 */
export const SITE_CONFIG_KEY = 'site_info';

export interface SiteInfo {
  /** LOGO URL（/uploads/xxx.png 或绝对地址） */
  logo: string;
  /** 网站标题（SEO title 品牌名） */
  title: string;
  /** SEO 关键词（逗号分隔） */
  keywords: string;
  /** 网站简介（SEO description） */
  description: string;
  /** 品牌标语（短文案，可作简介兜底） */
  slogan: string;
}

/** 首次启动种子默认值（INSERT OR IGNORE 语义，不覆盖已存值） */
export const DEFAULT_SITE_INFO: SiteInfo = {
  logo: '',
  title: '安心到家',
  keywords: '家政服务,上门保洁,家电清洗,保姆月嫂,维修疏通',
  description: '安心到家 - 持证上门、就近匹配、平台托管，让家政服务更安心。',
  slogan: '持证上门 · 明码标价 · 平台托管',
};

/** 匿名配置白名单（唯一真相来源：新增公开键必须显式登记） */
export const PUBLIC_CONFIG_KEYS = new Set<string>([SITE_CONFIG_KEY]);

const LIMITS: Record<keyof SiteInfo, number> = {
  logo: 500,
  title: 60,
  keywords: 255,
  description: 500,
  slogan: 60,
};

/** 去标签 + 限长（防止后台输入把 SEO 摘要/HTML 打坏；渲染侧仍有 escapeHtml 兜底） */
const plain = (v: unknown, max: number): string => {
  const s = typeof v === 'string' ? v : '';
  return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
};

/** 读取 DB 中为 JSON 字符串的配置，脏值逐字段回落默认值 */
export function normalizeSiteInfo(raw: unknown): SiteInfo {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') obj = parsed;
    } catch {
      /* 脏 JSON 回落默认 */
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>;
  }
  const result = {} as SiteInfo;
  for (const key of Object.keys(DEFAULT_SITE_INFO) as Array<keyof SiteInfo>) {
    const value = plain(obj[key], LIMITS[key]);
    result[key] = value || DEFAULT_SITE_INFO[key];
  }
  return result;
}

/** 保存前清洗：空标题/空简介回落默认，避免 SEO meta 被清空 */
export function sanitizeSiteInfo(input: Partial<SiteInfo>): SiteInfo {
  const merged = normalizeSiteInfo(JSON.stringify(input || {}));
  // 与「读取」不同：保存时允许管理员显式清空 logo/slogan，其余保持默认兜底
  merged.logo = plain(input?.logo, LIMITS.logo);
  merged.slogan = plain(input?.slogan, LIMITS.slogan) || DEFAULT_SITE_INFO.slogan;
  return merged;
}
