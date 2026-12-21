import { EventEmitter } from 'node:events';
declare class MediasoupWebRtcClient {
    user_id: any;
    voiceRoomId: any;
    websocket: any;
    room: any;
    webrtcConnected: boolean;
    isStopped: boolean;
    emitter: EventEmitter<any>;
    consumers: any[];
    transport: any;
    codecs: any[];
    codecCapabilities: any[];
    headerExtensions: any[];
    audioProducer: any;
    videoProducer: any;
    incomingSSRCS: any;
    videoStream: any;
    constructor(userId: any, roomId: any, websocket: any, room: any);
    initIncomingSSRCs(ssrcs: any): void;
    getIncomingStreamSSRCs(): {
        audio_ssrc: any;
        video_ssrc: any;
        rtx_ssrc: any;
    };
    getOutgoingStreamSSRCsForUser(user_id: any): {
        audio_ssrc: any;
        video_ssrc: any;
        rtx_ssrc: any;
    };
    isProducingAudio(): boolean;
    isProducingVideo(): boolean;
    onJoinedRoom(): Promise<void>;
    publishTrack(type: any, ssrc: any): Promise<void>;
    stopPublishingTrack(type: any): void;
    subscribeToTrack(user_id: any, type: any): Promise<any>;
    unSubscribeFromTrack(user_id: any, type: any): void;
    isSubscribedToTrack(user_id: any, type: any): boolean;
}
export { MediasoupWebRtcClient };
