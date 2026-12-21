import type { NextFunction, Request, Response } from 'express';
import type { IncomingHttpHeaders } from 'http';
interface RateLimitEntry {
    count: number;
    timer: NodeJS.Timeout | null;
    sus_score: number;
    windowStart: number;
}
export interface WatchdogFingerprint {
    fingerprint: string | null;
    reason: string;
}
declare module 'express-serve-static-core' {
    interface Request {
        fingerprint?: string;
        account?: {
            id: string;
            bot: boolean;
        };
        is_staff?: boolean;
    }
}
type TripCallback = (data: {
    sus_score: number;
    maxPerTimeFrame: number;
    timeFrame: number;
    path: string;
    method: string;
}, req: Request) => void;
declare const Watchdog: {
    numHeadersThreshold: number;
    susScoreDecayTime: number;
    susScoreDecayStore: Map<string, NodeJS.Timeout>;
    rateLimitStore: Map<string, RateLimitEntry>;
    normalizeHeader: (name: string) => string;
    getFingerprint: (url: string, baseUrl: string, protocol: string, headers: IncomingHttpHeaders) => WatchdogFingerprint;
    getRandomRange(min: number, max: number): number;
    middleware: (maxPerTimeFrame: number, timeFrame: number, sus_weight?: number, onTrip?: Function | null) => (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
    setSusScoreDecay: (fingerprint: string) => void;
};
export declare const numHeadersThreshold: number;
export declare const susScoreDecayTime: number;
export declare const susScoreDecayStore: Map<string, NodeJS.Timeout>;
export declare const rateLimitStore: Map<string, RateLimitEntry>;
export declare const normalizeHeader: (name: string) => string;
export declare const getFingerprint: (u: string, b: string, p: string, h: IncomingHttpHeaders) => WatchdogFingerprint;
export declare const getRandomRange: (min: number, max: number) => number;
export declare const middleware: (max: number, t: number, w?: number, trip?: TripCallback | null) => (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
export declare const setSusScoreDecay: (f: string) => void;
export default Watchdog;
