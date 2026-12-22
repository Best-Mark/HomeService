import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api } from '@/api';
import { applySiteSeo, DEFAULT_SITE_INFO, type SiteInfo } from '@/utils/seo';

/** 站点配置唯一真相源在 DB；本地缓存只用于首帧防闪，不参与业务判定。 */
const CACHE_KEY = 'hs_site_info_cache';

function cached(): SiteInfo {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? { ...DEFAULT_SITE_INFO, ...JSON.parse(raw) } : { ...DEFAULT_SITE_INFO };
  } catch {
    return { ...DEFAULT_SITE_INFO };
  }
}

export const useSiteStore = defineStore('site', () => {
  const info = ref<SiteInfo>(cached());
  const loaded = ref(false);

  applySiteSeo(info.value); // 首帧先用缓存/默认，接口返回后再刷新

  async function load() {
    if (loaded.value) return;
    loaded.value = true;
    try {
      // 匿名接口带 X-Silent-Auth：失败只静默回落，绝不把访客踢去登录
      const data = await api.siteInfo();
      if (data?.title) info.value = { ...DEFAULT_SITE_INFO, ...data };
    } catch {
      // 公开配置不可用时保留缓存/默认，不影响主流程
    }
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(info.value));
    } catch {
      /* 隐私模式下 localStorage 不可写，忽略 */
    }
    applySiteSeo(info.value);
  }

  return { info, loaded, load };
});
