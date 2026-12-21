declare const OPCODES: {
    IDENTIFY: string;
    ALRIGHT: string;
    HEARTBEAT_INFO: string;
    ANSWER: string;
    VIDEO_BATCH: string;
    SPEAKING_BATCH: string;
    HEARTBEAT: string;
    HEARTBEAT_ACK: string;
};
declare function handleIdentify(socket: any, packet: any): Promise<void>;
declare function handleHeartbeat(socket: any, packet: any): Promise<void>;
declare function handleAnswer(socket: any, packet: any): Promise<void>;
declare function handleVideoBatch(socket: any, packet: any): Promise<void>;
declare function handleSpeakingBatch(socket: any, packet: any): Promise<void>;
declare const mrHandlers: {
    [OPCODES.IDENTIFY]: typeof handleIdentify;
    [OPCODES.HEARTBEAT]: typeof handleHeartbeat;
    [OPCODES.ANSWER]: typeof handleAnswer;
    [OPCODES.VIDEO_BATCH]: typeof handleVideoBatch;
    [OPCODES.SPEAKING_BATCH]: typeof handleSpeakingBatch;
};
export { mrHandlers, OPCODES };
