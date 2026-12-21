export declare function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number;
export declare function geoHash(lat: number, lng: number, precision?: number): string;
export declare function neighborHashes(hash: string): string[];
export declare function formatDistance(meters: number): string;
export declare function estimateEtaMinutes(meters: number): number;
