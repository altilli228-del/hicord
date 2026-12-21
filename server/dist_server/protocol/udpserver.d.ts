import udp from 'dgram';
declare const udpServer: {
    server: udp.Socket | null;
    port: number | null;
    debug_logs: boolean;
    clients: Map<any, any>;
    encryptionsMap: Map<any, any>;
    debug(message: any): void;
    sendBytes(address: any, port: any, bytes: any): void;
    start(port: any, debug_logs?: boolean): void;
};
export default udpServer;
