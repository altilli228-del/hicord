import * as z from 'zod';
export declare const GatewayPayloadSchema: z.ZodCatch<z.ZodDiscriminatedUnion<[z.ZodObject<{
    op: z.ZodLiteral<1>;
    d: z.ZodNullable<z.ZodNumber>;
    s: z.ZodOptional<z.ZodNullable<z.ZodInt>>;
    t: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<2>;
    d: z.ZodObject<{
        token: z.ZodString;
        properties: z.ZodObject<{
            os: z.ZodString;
            browser: z.ZodString;
            device: z.ZodString;
        }, z.core.$strip>;
        compress: z.ZodOptional<z.ZodBoolean>;
        large_threshold: z.ZodOptional<z.ZodNumber>;
        shard: z.ZodOptional<z.ZodTuple<[z.ZodNumber, z.ZodNumber], null>>;
        intents: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        presence: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
    }, z.core.$strip>;
    s: z.ZodOptional<z.ZodNullable<z.ZodInt>>;
    t: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<6>;
    d: z.ZodObject<{
        token: z.ZodString;
        session_id: z.ZodString;
        seq: z.ZodNumber;
    }, z.core.$strip>;
    s: z.ZodOptional<z.ZodNullable<z.ZodInt>>;
    t: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>, z.ZodObject<{
    op: z.ZodLiteral<10>;
    d: z.ZodObject<{
        heartbeat_interval: z.ZodInt;
        _trace: z.ZodArray<z.ZodString>;
    }, z.core.$strip>;
    s: z.ZodOptional<z.ZodNullable<z.ZodInt>>;
    t: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>], "op">>;
export type GatewayPayload = z.infer<typeof GatewayPayloadSchema>;
