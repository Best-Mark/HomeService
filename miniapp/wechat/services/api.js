const { get, post, put } = require('../utils/request');

/** 所有接口集中登记，页面只调语义化方法，避免 URL 散落。 */
module.exports = {
  // 认证
  wxLogin: (code) => post('/auth/wx/login', { code }),
  me: () => get('/users/me'),
  meta: () => get('/users/meta', {}, { silent: true }),

  // 培训准入
  verifyCertificate: (code, phone) => post('/training/certificates/verify', { code, phone }),

  // 师傅
  registerWorker: (data) => post('/workers/register', data),
  workerMe: () => get('/workers/me'),
  setWorkerStatus: (status) => put('/workers/status', { status }),
  reportLocation: (lat, lng) => post('/workers/location', { lat, lng }),
  nearbyWorkers: (lat, lng, radius, skill) =>
    get('/workers/nearby', { lat, lng, radius, skill }, { silent: true }),

  // 订单
  createOrder: (data) => post('/orders/retail', data),
  publishLead: (data) => post('/orders/lead', data),
  hall: (lat, lng, radius, skill) => get('/orders/hall', { lat, lng, radius, skill }),
  recommend: (orderId) => get(`/orders/${orderId}/recommend`),
  myOrders: () => get('/orders/mine'),
  workerOrders: () => get('/orders/worker/mine'),
  acceptOrder: (id) => post(`/orders/${id}/accept`),
  checkIn: (id, lat, lng) => post(`/orders/${id}/check-in`, { lat, lng }),
  completeOrder: (id) => post(`/orders/${id}/complete`),
  rateOrder: (id, rating, comment) => post(`/reviews/orders/${id}`, { rating, comment }),
  workerReviews: (workerId, limit) =>
    get(`/reviews/worker/${workerId}`, { limit: limit || 20 }, { silent: true }),

  // LBS
  geocode: (address) => get('/lbs/geocode', { address }),
  distance: (lat1, lng1, lat2, lng2) => get('/lbs/distance', { lat1, lng1, lat2, lng2 }, { silent: true }),

  // 师傅公开服务（C 端可浏览）
  publicWorkerServices: (serviceType, limit) =>
    get('/worker-services/public', { serviceType, limit: limit || 50 }, { silent: true }),

  // 结算
  mySettlements: () => get('/settlements/mine'),
};
