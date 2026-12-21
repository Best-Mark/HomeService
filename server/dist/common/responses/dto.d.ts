export interface ApiResult<T> {
    code: number;
    message: string;
    data: T;
    timestamp: number;
    path?: string;
}
export declare class PaginationDto {
    page: number;
    pageSize: number;
}
export declare class PaginatedDto<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    constructor(items: T[], total: number, page: number, pageSize: number);
}
export declare function paginate<T>(items: T[], total: number, page: number, pageSize: number): PaginatedDto<T>;
