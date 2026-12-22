import { DataSource } from 'typeorm';
export declare const MIGRATIONS_TABLE = "schema_migrations";
export interface MigrationContext {
    dataSource: DataSource;
    database: string | null;
    isMysql: boolean;
}
export interface Migration {
    id: string;
    grp: string;
    descr: string;
    run: (ctx: MigrationContext) => Promise<{
        changed: boolean;
    }>;
}
export declare function columnExists(ctx: MigrationContext, table: string, column: string): Promise<boolean>;
export declare function indexExists(ctx: MigrationContext, table: string, indexName: string): Promise<boolean>;
export declare function tableExists(ctx: MigrationContext, table: string): Promise<boolean>;
export declare const addColumnIfMissing: (table: string, column: string, sql: string) => Migration["run"];
export declare const addIndexIfMissing: (table: string, indexName: string, columns: string[], opts?: {
    unique?: boolean;
}) => Migration["run"];
export declare const SCHEMA_MIGRATIONS: Migration[];
export declare function migrationCtx(dataSource: DataSource): MigrationContext;
export interface MigrationRunResult {
    applied: number;
    present: number;
    failed: number;
    known: number;
    failures: Array<{
        id: string;
        message: string;
    }>;
}
export declare function runSchemaMigrations(dataSource: DataSource, logger?: {
    log: (...a: any[]) => void;
    error: (...a: any[]) => void;
}): Promise<MigrationRunResult>;
export declare function migrationStatus(dataSource: DataSource): Promise<{
    total: number;
    pending: string[];
    records: {
        id: string;
        grp: string;
        descr: string;
        status: any;
        duration_ms: any;
        error: any;
        applied_at: any;
    }[];
    unknown: string[];
}>;
