declare class emailer {
    max_per_timeframe: any;
    timeframe_ms: any;
    config: any;
    year: string | undefined;
    mode: string | undefined;
    ratelimited: boolean | undefined;
    ratelimitedWhen: any;
    sentRLNotice: boolean | undefined;
    outNumberPerTF: number | undefined;
    ratelimiter_modifier: number | undefined;
    ratelimiter: NodeJS.Timeout | undefined;
    constructor(config: any, max_per_timeframe: any, timeframe_ms: any, ratelimiter_modifier?: number);
    trySendEmail(to: any, subject: any, content: any): Promise<boolean>;
    sendRegistrationEmail(to: any, emailToken: any, account: any): Promise<any>;
    sendForgotPassword(to: any, emailToken: any, account: any): Promise<any>;
}
export default emailer;
