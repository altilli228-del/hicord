import { WebSocketServer } from 'ws';
declare const gateway: {
    server: WebSocketServer | null;
    debug_logs: boolean;
    debug(message: any): void;
    syncPresence: (socket: any, packet: any) => Promise<void>;
    handleClientConnect: (socket: any, req: any) => void;
    handleClientMessage: (socket: any, data: any) => Promise<void>;
    handleClientClose: (socket: any, code: any) => Promise<void>;
    handleEvents: () => void;
    ready: (server: any, debug_logs?: boolean) => void;
};
export default gateway;
