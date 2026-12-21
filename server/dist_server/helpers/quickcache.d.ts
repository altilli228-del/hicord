declare const quickcache: {
    cacheStore: Map<any, any>;
    requestLock: Map<any, any>;
    getCacheKey(req: any, shared: any): string | null;
    cacheFor(ttl: any, shared?: boolean): (req: any, res: any, next: any) => any;
};
export declare const cacheStore: Map<any, any>, requestLock: Map<any, any>, getCacheKey: (req: any, shared: any) => string | null, cacheFor: (ttl: any, shared?: boolean) => (req: any, res: any, next: any) => any;
export default quickcache;
