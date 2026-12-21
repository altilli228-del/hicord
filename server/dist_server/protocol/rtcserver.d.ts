import { EventEmitter } from 'node:events';
import { WebSocketServer } from 'ws';
declare const rtcServer: {
    port: number | null;
    signalingServer: WebSocketServer | null;
    debug_logs: boolean;
    clients: Map<any, any>;
    emitter: EventEmitter | null;
    protocolsMap: Map<any, any>;
    debug(message: any): void;
    randomKeyBuffer(): Uint8Array<ArrayBufferLike>;
    handleClientConnect(socket: any, req: any): Promise<void>;
    handleClientClose(socket: any): Promise<void>;
    handleClientMessage(socket: any, data: any): Promise<void>;
    start(server: any, port: any, debug_logs: any): void;
};
export default rtcServer;
