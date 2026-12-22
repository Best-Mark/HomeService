import axios, { type AxiosInstance } from 'axios';

const TOKEN_KEY = 'hs_admin_token';

const instance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 15000,
});

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

instance.interceptors.response.use(
  (res) => {
    const body = res.data;
    if (body && typeof body === 'object' && 'code' in body) {
      if (body.code === 0) return body.data;
      return Promise.reject(new Error(body.message || '请求失败'));
    }
    return body;
  },
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

/**
 * 拦截器在运行时已解包 { code, message, data }，这里用类型断言让 TS 也认解开后的形状。
 * 业务代码只拿 data，不碰 AxiosResponse。
 */
type Unwrapped = <T = any>(url: string, data?: any, config?: any) => Promise<T>;

const http = {
  get: ((url, data, config) => instance.get(url, { params: data, ...config })) as Unwrapped,
  post: ((url, data, config) => instance.post(url, data, config)) as Unwrapped,
  put: ((url, data, config) => instance.put(url, data, config)) as Unwrapped,
};

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export const api = {
  login: (username: string, password: string) =>
    http.post('/auth/admin/login', { username, password }),
  me: () => http.get('/users/me'),
  meta: () => http.get('/users/meta'),
  getConfig: (key: string) => http.get(`/users/config/${key}`),
  setConfig: (key: string, value: string) => http.put('/users/config', { key, value }),
  serviceTypes: () => http.get('/users/service-types'),
  saveServiceTypes: (items: any[]) => http.put('/users/service-types', { items }),
  institutions: () => http.get('/users/institutions'),

  // 培训准入：按工种批量发证 / 证书管理
  batchIssueCertificates: (data: any) => http.post('/training/certificates/batch', data),
  listCertificates: (query?: any) => http.get('/training/certificates', query),
  revokeCertificate: (id: number) => http.post(`/training/certificates/${id}/revoke`),
  companies: () => http.get('/companies/list'),
  approveCompany: (id: number, verified: number) =>
    http.put(`/companies/${id}/approve`, { verified }),
  teamDetail: (id: number) => http.get(`/teams/${id}`),
  lockTeam: (id: number) => http.post(`/teams/${id}/lock`),
  releaseRetention: (batch: string) => http.post('/settlements/release-retention', { batch }),
  withdrawals: (status?: number) => http.get('/admin/withdrawals', { status }),
  withdrawalDetail: (id: number) => http.get(`/admin/withdrawals/${id}`),
  approveWithdrawal: (id: number, remark: string) =>
    http.post(`/admin/withdrawals/${id}/approve`, { remark }),
  rejectWithdrawal: (id: number, remark: string) =>
    http.post(`/admin/withdrawals/${id}/reject`, { remark }),

  // 网站管理：LOGO / 标题 / 关键词 / 简介（存库 + 立即重烘 SEO）
  getSite: () => http.get('/system/site'),
  saveSite: (data: any) => http.put('/system/site', data),
  uploadImage: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return http.post('/upload/image', form); // 不手动设 Content-Type，交给浏览器带 boundary
  },

  // 系统运维：自愈 + 更新
  systemHealth: () => http.get('/system/health'),
  systemLogs: (kind?: string) => http.get('/system/logs', { kind }),
  triggerHeal: () => http.post('/system/heal'),
  updateStatus: () => http.get('/system/update/status'),
  checkUpdate: () => http.post('/system/update/check'),
  runUpdate: (token: string) => http.post('/system/update/run', { token }),
};

export default http;
