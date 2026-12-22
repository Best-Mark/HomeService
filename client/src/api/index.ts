import axios, { type AxiosInstance } from 'axios';

const TOKEN_KEY = 'hs_token';

const instance: AxiosInstance = axios.create({
  baseURL: __API_BASE__,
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
      const err = new Error(body.message || '请求失败') as Error & { code?: number };
      err.code = body.code;
      return Promise.reject(err);
    }
    return body;
  },
  (err) => {
    if (err.response?.status === 401 && !err.config?.headers?.['X-Silent-Auth']) {
      localStorage.removeItem(TOKEN_KEY);
      // 辅助接口带 X-Silent-Auth 时只静默失败，不把用户踢去登录（防匿名访客被误踢）
      if (location.pathname !== '/login') location.href = '/login';
    }
    return Promise.reject(err);
  },
);

type Unwrapped = <T = any>(url: string, data?: any, config?: any) => Promise<T>;

const http = {
  get: ((url, data, config) =>
    instance.get(url, { params: data, ...config })) as Unwrapped,
  post: ((url, data, config) => instance.post(url, data, config)) as Unwrapped,
  put: ((url, data, config) => instance.put(url, data, config)) as Unwrapped,
  del: ((url, data, config) => instance.delete(url, { params: data, ...config })) as Unwrapped,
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
  // 网站管理：匿名站点配置（SEO/首屏）；失败不踢登录
  siteInfo: () => http.get('/public/config/site_info', undefined, { headers: { 'X-Silent-Auth': '1' } }),

  // 认证
  wxLogin: (code: string) => http.post('/auth/wx/login', { code, app: 'wechat' }),
  phoneLogin: (phone: string, code: string) => http.post('/auth/phone/login', { phone, code }),
  me: () => http.get('/users/me'),
  meta: () => http.get('/users/meta', {}, { headers: { 'X-Silent-Auth': '1' } }),

  // 师傅
  verifyCertificate: (code: string, phone: string) =>
    http.post('/training/certificates/verify', { code, phone }),
  registerWorker: (data: any) => http.post('/workers/register', data),
  claimCertificate: (code: string, phone: string) =>
    http.post('/workers/certificates/claim', { certificateCode: code, phone }),
  verifyIdentity: (data: { realName: string; idCard: string; frontToken?: string; backToken?: string }) =>
    http.post('/workers/identity/verify', data),
  uploadIdentityPhoto: (side: 'front' | 'back', file: File) => {
    const form = new FormData();
    form.append('file', file);
    return http.post(`/workers/identity/photos?side=${side}`, form);
  },
  recognizeIdentityPhoto: (token: string, side: 'front' | 'back') =>
    http.post('/workers/identity/ocr', { token, side }),
  workerMe: () => http.get('/workers/me'),
  setWorkerStatus: (status: number) => http.put('/workers/status', { status }),
  reportLocation: (lat: number, lng: number) => http.post('/workers/location', { lat, lng }),
  nearbyWorkers: (lat: number, lng: number, radius = 5000, skill?: string) =>
    http.get('/workers/nearby', { lat, lng, radius, skill }, { headers: { 'X-Silent-Auth': '1' } }),
  favoriteWorker: (workerId: number) => http.post(`/workers/favorites/${workerId}`),
  unfavoriteWorker: (workerId: number) => http.del(`/workers/favorites/${workerId}`),
  myFavorites: () => http.get('/workers/favorites/mine'),
  favoriteStatus: (workerId: number) => http.get(`/workers/favorites/${workerId}/status`),

  // 指定师傅
  directInbox: () => http.get('/orders/direct/inbox'),
  directDecision: (id: number, action: 'confirm' | 'reject') =>
    http.post(`/orders/direct/${id}/decision`, { action }),
  decideOrder: (id: number, action: 'rematch' | 'republish') =>
    http.post(`/orders/${id}/decide`, { action }),

  // 订单
  createOrder: (data: any) => http.post('/orders/retail', data),
  publishLead: (data: any) => http.post('/orders/lead', data),
  hall: (lat: number, lng: number, radius = 5000) => http.get('/orders/hall', { lat, lng, radius }),
  recommend: (id: number) => http.get(`/orders/${id}/recommend`),
  myOrders: () => http.get('/orders/mine'),
  workerOrders: () => http.get('/orders/worker/mine'),
  acceptOrder: (id: number) => http.post(`/orders/${id}/accept`),
  checkIn: (id: number, lat: number, lng: number) => http.post(`/orders/${id}/check-in`, { lat, lng }),
  startService: (id: number) => http.post(`/orders/${id}/start`),
  completeOrder: (id: number) => http.post(`/orders/${id}/complete`),
  rateOrder: (id: number, rating: number, comment?: string) =>
    http.post(`/reviews/orders/${id}`, { rating, comment }),
  workerReviews: (workerId: number, limit = 20) =>
    http.get(`/reviews/worker/${workerId}`, { limit }, { headers: { 'X-Silent-Auth': '1' } }),

  // LBS
  geocode: (address: string) => http.get('/lbs/geocode', { address }),
  distance: (lat1: number, lng1: number, lat2: number, lng2: number) =>
    http.get('/lbs/distance', { lat1, lng1, lat2, lng2 }, { headers: { 'X-Silent-Auth': '1' } }),

  // 结算
  mySettlements: () => http.get('/settlements/mine'),

  // 师傅独立端
  workerOverview: () => http.get('/worker-console/overview'),
  workerConsoleOrders: () => http.get('/worker-console/orders'),
  workerOrderDetail: (id: number) => http.get(`/worker-console/orders/${id}`),
  workerGrab: (id: number) => http.post(`/worker-console/orders/${id}/accept`),
  workerCheckInOrder: (id: number, lat: number, lng: number) =>
    http.post(`/worker-console/orders/${id}/check-in`, { lat, lng }),
  workerStartOrder: (id: number) => http.post(`/worker-console/orders/${id}/start`),
  workerFinishOrder: (id: number) => http.post(`/worker-console/orders/${id}/finish`),
  updateWorkerProfile: (data: any) => http.put('/workers/me', data),

  workerServices: () => http.get('/worker-services/mine'),
  createWorkerService: (data: any) => http.post('/worker-services', data),
  updateWorkerService: (id: number, data: any) => http.put(`/worker-services/${id}`, data),
  setWorkerServiceStatus: (id: number, status: number) =>
    http.put(`/worker-services/${id}/status`, { status }),
  removeWorkerService: (id: number) => http.del(`/worker-services/${id}`),
  publicWorkerServices: (serviceType?: string, limit = 50) =>
    http.get('/worker-services/public', { serviceType, limit }, { headers: { 'X-Silent-Auth': '1' } }),
  publicWorkerService: (code: string) =>
    http.get(`/worker-services/public/${code}`, undefined, { headers: { 'X-Silent-Auth': '1' } }),

  wallet: () => http.get('/withdrawals/wallet'),
  withdrawAccount: () => http.get('/withdrawals/account'),
  bindWithdrawAccount: (data: any) => http.put('/withdrawals/account', data),
  withdrawApply: (data: any) => http.post('/withdrawals/apply', data),
  withdrawList: () => http.get('/withdrawals/mine'),
  withdrawCancel: (id: number) => http.post(`/withdrawals/${id}/cancel`),
};

export default http;
