const api = require('../services/api');

let cached = null;
let pending = null;

/** 服务类型唯一真相源：小程序从 /users/meta 读取配置中心目录，失败不写空缓存。 */
function load() {
  if (cached) return Promise.resolve(cached);
  if (pending) return pending;
  pending = api
    .meta()
    .then((meta) => {
      const list = meta && Array.isArray(meta.serviceTypes) ? meta.serviceTypes : [];
      cached = list;
      return list;
    })
    .catch(() => [])
    .then((list) => {
      pending = null;
      if (list.length) cached = list;
      return list;
    });
  return pending;
}

function names(list) {
  return (list || []).map((item) => item.key || item.name).filter(Boolean);
}

function options(list) {
  return (list || []).map((item) => ({ value: item.key || item.name, label: item.name || item.key }));
}

module.exports = { load, names, options };
