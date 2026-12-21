import { DataSourceOptions } from 'typeorm';
export interface DbSettings {
    type: string;
    sqlitePath: string;
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
    synchronize: boolean;
    logging: boolean;
}
export declare function buildDataSourceOptions(db: DbSettings): DataSourceOptions;
