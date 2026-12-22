import 'reflect-metadata';
export interface BakeResult {
    skipped?: boolean;
    ok?: boolean;
    title?: string;
    origin?: string;
}
export declare function bakeSeoIndex(): Promise<BakeResult>;
