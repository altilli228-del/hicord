declare const dispatcher: {
    dispatchEventTo: (user_id: any, type: any, payload: any) => Promise<false | undefined>;
    dispatchLogoutTo: (user_id: any) => Promise<false | undefined>;
    dispatchEventToEveryoneWhatAreYouDoingWhyWouldYouDoThis: (type: any, payload: any) => Promise<void>;
    dispatchGuildMemberUpdateToAllTheirGuilds: (user_id: any, new_user: any) => Promise<false | undefined>;
    dispatchEventToAllPerms: (guild_id: any, channel_id: any, permission_check: any, type: any, payload: any) => Promise<boolean>;
    dispatchEventInGuildToThoseSubscribedTo: (guild: any, type: any, payload: any, ignorePayload?: boolean, typeOverride?: null) => Promise<true | undefined>;
    getSessionsInGuild: (guild: any) => any[];
    getAllActiveSessions: () => any[];
    dispatchEventInGuild: (guild: any, type: any, payload: any) => Promise<true | undefined>;
    dispatchEventInPrivateChannel: (channel: any, type: any, payload: any) => Promise<boolean>;
    dispatchEventInChannel: (guild: any, channel_id: any, type: any, payload: any) => Promise<boolean>;
};
export declare const dispatchEventTo: (user_id: any, type: any, payload: any) => Promise<false | undefined>, dispatchLogoutTo: (user_id: any) => Promise<false | undefined>, dispatchEventToEveryoneWhatAreYouDoingWhyWouldYouDoThis: (type: any, payload: any) => Promise<void>, dispatchGuildMemberUpdateToAllTheirGuilds: (user_id: any, new_user: any) => Promise<false | undefined>, dispatchEventToAllPerms: (guild_id: any, channel_id: any, permission_check: any, type: any, payload: any) => Promise<boolean>, dispatchEventInGuildToThoseSubscribedTo: (guild: any, type: any, payload: any, ignorePayload?: boolean, typeOverride?: null) => Promise<true | undefined>, getSessionsInGuild: (guild: any) => any[], getAllActiveSessions: () => any[], dispatchEventInGuild: (guild: any, type: any, payload: any) => Promise<true | undefined>, dispatchEventInPrivateChannel: (channel: any, type: any, payload: any) => Promise<boolean>, dispatchEventInChannel: (guild: any, channel_id: any, type: any, payload: any) => Promise<boolean>;
export default dispatcher;
