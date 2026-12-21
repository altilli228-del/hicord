declare const Intents: {
    Data: {
        [x: number]: {
            name: string;
            events: string[];
        };
    };
    EventToBit: {};
    ComplexEvents: {
        MESSAGE_CREATE: (p: any) => number;
        MESSAGE_UPDATE: (p: any) => number;
        MESSAGE_DELETE: (p: any) => number;
        TYPING_START: (p: any) => number;
        MESSAGE_REACTION_ADD: (p: any) => number;
        MESSAGE_REACTION_REMOVE: (p: any) => number;
        MESSAGE_REACTION_REMOVE_ALL: (p: any) => number;
        MESSAGE_REACTION_REMOVE_EMOJI: (p: any) => number;
        CHANNEL_PINS_UPDATE: (p: any) => number;
    };
};
export default Intents;
