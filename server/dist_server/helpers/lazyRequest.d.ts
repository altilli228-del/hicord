declare const lazyRequest: {
    getSortedList: (guild: any) => any[];
    getListId: (session: any, guild: any, channel: any, everyoneRole: any) => any;
    computeMemberList: (guild: any, channel: any, ranges: any, bypassPerms?: boolean) => {
        ops: any;
        groups: any[];
        items: any[];
        count: any;
    };
    clearGuildSubscriptions: (session: any, guildId: any) => void;
    handleMembersSync: (session: any, channel: any, guild: any, subData: any) => void;
    syncMemberList: (guild: any, user_id: any) => Promise<void>;
    fire: (socket: any, packet: any) => Promise<void>;
};
export declare const getSortedList: (guild: any) => any[], getListId: (session: any, guild: any, channel: any, everyoneRole: any) => any, computeMemberList: (guild: any, channel: any, ranges: any, bypassPerms?: boolean) => {
    ops: any;
    groups: any[];
    items: any[];
    count: any;
}, clearGuildSubscriptions: (session: any, guildId: any) => void, handleMembersSync: (session: any, channel: any, guild: any, subData: any) => void, syncMemberList: (guild: any, user_id: any) => Promise<void>, fire: (socket: any, packet: any) => Promise<void>;
export default lazyRequest;
