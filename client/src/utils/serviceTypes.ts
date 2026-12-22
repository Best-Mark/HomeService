import { api } from '@/api';

export interface ServiceTypeItem {
  key: string;
  name: string;
  icon: string;
  desc: string;
  group: string;
}

let cached: ServiceTypeItem[] | null = null;
let pending: Promise<ServiceTypeItem[]> | null = null;

/** 服务类型唯一真相源：从 /users/meta 读取配置中心目录，三端共用，失败不写空缓存。 */
export function loadServiceTypes(): Promise<ServiceTypeItem[]> {
  if (cached) return Promise.resolve(cached);
  if (pending) return pending;
  pending = api
    .meta()
    .then((meta: any) => {
      const list: ServiceTypeItem[] = Array.isArray(meta?.serviceTypes) ? meta.serviceTypes : [];
      cached = list;
      return list;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

export function serviceTypeOptions(list: ServiceTypeItem[]) {
  return list.map((item) => ({ value: item.key, label: item.name || item.key }));
}

export function serviceTypeNames(list: ServiceTypeItem[]) {
  return list.map((item) => item.key);
}
