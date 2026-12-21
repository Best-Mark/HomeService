import { UserRole } from '../../../common/constants';
export declare class UpdateProfileDto {
    nickname?: string;
    avatar?: string;
}
export declare class ApplyRoleDto {
    role: UserRole;
    companyName?: string;
}
export declare class SetConfigDto {
    key: string;
    value: string;
}
