import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** 标记接口免登录（登录、微信回调、公开服务详情等）。 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
