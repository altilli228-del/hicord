declare class VoiceRoom {
    _id: any;
    _type: any;
    _clients: Map<any, any>;
    _sfu: any;
    _router: any;
    constructor(id: any, type: any, sfu: any, router: any);
    onClientJoin: (client: any) => void;
    onClientOffer: (client: any, transport: any, codecs: any, rtpHeaders: any) => void;
    onClientLeave: (client: any) => void;
    get clients(): Map<any, any>;
    getClientById: (id: any) => any;
    get id(): any;
    get type(): any;
    get router(): any;
}
export { VoiceRoom };
