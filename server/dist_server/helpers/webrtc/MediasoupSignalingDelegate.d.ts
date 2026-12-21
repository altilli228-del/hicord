import { MediasoupWebRtcClient } from './MediasoupWebRtcClient.js';
declare class MediasoupSignalingDelegate {
    _workers: any[];
    _rooms: Map<any, any>;
    nextWorkerIdx: number;
    _ip: string;
    logRtpPackets: boolean;
    constructor();
    start(public_ip: any, portMin: any, portMax: any, debug_logs: any): Promise<void>;
    join(roomId: any, userId: any, ws: any, type: any): Promise<MediasoupWebRtcClient | null>;
    onOffer(client_build: any, client_build_date: any, client: any, sdpOffer: any, codecs: any): Promise<{
        sdp: string;
        selectedVideoCodec: string;
    }>;
    onClientClose(client: any): void;
    getClientsForRtcServer(rtcServerId: any): Set<any>;
    stop(): Promise<void>;
    get ip(): string;
    get port(): number;
    get rooms(): Map<any, any>;
    getNextWorker(): any;
    getOrCreateRoom(roomId: any, type: any): Promise<any>;
}
export default MediasoupSignalingDelegate;
