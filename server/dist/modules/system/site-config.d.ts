export declare const SITE_CONFIG_KEY = "site_info";
export interface SiteInfo {
    logo: string;
    title: string;
    keywords: string;
    description: string;
    slogan: string;
}
export declare const DEFAULT_SITE_INFO: SiteInfo;
export declare const PUBLIC_CONFIG_KEYS: Set<string>;
export declare function normalizeSiteInfo(raw: unknown): SiteInfo;
export declare function sanitizeSiteInfo(input: Partial<SiteInfo>): SiteInfo;
