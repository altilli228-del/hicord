declare class Snowflake {
    static processId: bigint;
    static workerId: bigint;
    constructor();
    static generate(): string;
    static deconstruct(snowflake: any): {
        timestamp: number;
        workerID: number;
        processID: number;
        increment: number;
        binary: string;
    };
    static isValid(snowflake: any, maxAge?: null): boolean;
}
export declare const generate: typeof Snowflake.generate;
export declare const deconstruct: typeof Snowflake.deconstruct;
export declare const isValid: typeof Snowflake.isValid;
export default Snowflake;
