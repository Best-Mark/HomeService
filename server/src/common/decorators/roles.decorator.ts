import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../constants';

export const ROLES_KEY = 'required_roles';

/** 角色门禁：只约束明确标注的接口，未标注的接口维持原登录态即可。 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
