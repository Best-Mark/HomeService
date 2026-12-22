import type { Request } from 'express';

/** 域名唯一真相源：一律按当前请求推导，源码不写死域名。 */
export function requestOrigin(req: Request): string {
  const rawHost = req.headers['x-forwarded-host'] ?? req.headers.host ?? 'localhost';
  const host = String(Array.isArray(rawHost) ? rawHost[0] : rawHost).split(',')[0].trim();
  const rawProto = req.headers['x-forwarded-proto'] ?? req.protocol ?? 'http';
  const proto = String(Array.isArray(rawProto) ? rawProto[0] : rawProto).split(',')[0].trim();
  return `${proto}://${host}`;
}

export function requestUrl(req: Request, path: string): string {
  return `${requestOrigin(req)}${path.startsWith('/') ? path : `/${path}`}`;
}
