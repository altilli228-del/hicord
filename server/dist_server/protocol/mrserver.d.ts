declare const mrServer: {
    debug_logs: boolean;
    servers: Map<any, any>;
    emitter: null;
    debug(message: any): void;
    getRandomMediaServer(): {
        ip: any;
        socket: any;
        port: any;
    } | null;
    getClosestMediaServer(lat: any, lon: any): any;
    handleClientConnect(socket: any): Promise<void>;
    handleClientClose(socket: any, timedOut?: boolean): Promise<void>;
    handleClientMessage(socket: any, data: any): Promise<void>;
    connectToAgent(url: any): void;
    start(debug_logs: any): void;
};
export default mrServer;
