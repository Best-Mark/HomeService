import { UserRole } from '../constants';
export declare const ROLES_KEY = "required_roles";
export declare const Roles: (...roles: UserRole[]) => import("@nestjs/common").CustomDecorator<string>;
