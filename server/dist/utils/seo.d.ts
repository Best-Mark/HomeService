import { SiteInfo } from '../modules/system/site-config';
export declare const escapeHtml: (v: unknown) => string;
export declare const stripTags: (v: unknown) => string;
export declare function renderSeoSummary(site: SiteInfo): string;
export declare function stripSeoBlock(html: string): string;
export declare function withSeoSummary(html: string, site: SiteInfo): string;
export declare function withSeoMeta(html: string, site: SiteInfo, origin?: string): string;
export declare function bakeHtml(html: string, site: SiteInfo, origin?: string): string;
