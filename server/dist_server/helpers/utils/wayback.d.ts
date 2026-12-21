interface WaybackTimestampsResponse {
    first_ts: string | null;
    last_ts: string | null;
}
export declare function convertTimestampToCustomFormat(timestamp: string): string;
export declare function getTimestamps(url: string): Promise<WaybackTimestampsResponse | null>;
export {};
