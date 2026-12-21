declare const globalUtils: {
    config: any;
    badEmails: null;
    nonStandardPort: boolean;
    generateSsrc(): number;
    generateGatewayURL: (req: any) => string;
    generateRTCServerURL: () => any;
    unavailableGuildsStore: never[];
    generateString: (length: any) => string;
    getUserPresence: (member: any) => {
        status: string;
        game_id: any;
        activities: any;
        user: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: any;
            flags: any;
            premium: any;
        };
    };
    getGuildPresences: (guild: any) => any[];
    getGuildOnlineUserIds: (guild_id: any) => any[];
    generateMemorableInviteCode: () => string;
    addClientCapabilities: (client_build: any, obj: any) => boolean;
    flagToReason: (flag: any) => string;
    getRegions: () => {
        id: string;
        name: string;
        optimal: boolean;
        deprecated: boolean;
        custom: boolean;
    }[];
    serverRegionToYear: (region: any) => string;
    canUseServer: (year: any, region: any) => boolean;
    generateToken: (user_id: any, password_hash: any) => string;
    generateAckToken: (user_id: any, channel_id: any, message_id: any) => string;
    replaceAll: (str: any, find: any, replace: any) => any;
    SerializeOverwriteToString(overwrite: any): string;
    SerializeOverwritesToString(overwrites: any): string | null;
    sanitizeObject: (object: any, toSanitize?: any[]) => any;
    buildGuildObject: (guild: any, req: any) => any;
    checkUsername: (username: any) => {
        code: number;
        username: string;
    };
    badEmail: (email: any) => Promise<any>;
    validSuperPropertiesObject: (superprops: any, url: any, baseUrl: any, userAgent: any) => boolean;
    prepareAccountObject: (rows: any, relationships: any) => {
        id: any;
        username: any;
        discriminator: any;
        avatar: any;
        email: any;
        password: any;
        token: any;
        verified: any;
        mfa_enabled: any;
        premium: boolean;
        flags: any;
        bot: any;
        created_at: any;
        relationships: any;
        settings: any;
        claimed: boolean;
    } | null;
    areWeFriends: (user1: any, user2: any) => boolean;
    parseMentions: (text: any) => {
        mentions: never[];
        mention_roles: never[];
        mention_everyone: boolean;
        mention_here: boolean;
    };
    pingPrivateChannel: (channel: any) => Promise<void>;
    pingPrivateChannelUser: (private_channel: any, recipient_id: any) => Promise<void>;
    formatMessage: (row: any, author: any, attachments: any, mentions: any, mention_roles: any, reactions: any, isWebhook: any) => any;
    channelTypeToString: (type: any) => "category" | "dm" | "group_dm" | "text" | "voice";
    personalizeMessageObject: (msg: any, guild: any, client_build_date: any) => any;
    personalizeChannelObject: (req: any, channel: any, user?: null) => any;
    usersToIDs: (array: any) => any[];
    miniUserObject: (user: any) => {
        username: any;
        discriminator: any;
        id: any;
        avatar: any;
        bot: any;
        flags: any;
        premium: any;
    };
    miniBotObject: (bot: any) => any;
};
export declare const config: any, badEmails: null, nonStandardPort: boolean, generateSsrc: () => number, generateGatewayURL: (req: any) => string, generateRTCServerURL: () => any, unavailableGuildsStore: never[], generateString: (length: any) => string, getUserPresence: (member: any) => {
    status: string;
    game_id: any;
    activities: any;
    user: {
        username: any;
        discriminator: any;
        id: any;
        avatar: any;
        bot: any;
        flags: any;
        premium: any;
    };
}, getGuildPresences: (guild: any) => any[], getGuildOnlineUserIds: (guild_id: any) => any[], generateMemorableInviteCode: () => string, addClientCapabilities: (client_build: any, obj: any) => boolean, flagToReason: (flag: any) => string, getRegions: () => {
    id: string;
    name: string;
    optimal: boolean;
    deprecated: boolean;
    custom: boolean;
}[], serverRegionToYear: (region: any) => string, canUseServer: (year: any, region: any) => boolean, generateAckToken: (user_id: any, channel_id: any, message_id: any) => string, generateToken: (user_id: any, password_hash: any) => string, replaceAll: (str: any, find: any, replace: any) => any, SerializeOverwriteToString: (overwrite: any) => string, SerializeOverwritesToString: (overwrites: any) => string | null, sanitizeObject: (object: any, toSanitize?: any[]) => any, buildGuildObject: (guild: any, req: any) => any, checkUsername: (username: any) => {
    code: number;
    username: string;
}, badEmail: (email: any) => Promise<any>, validSuperPropertiesObject: (superprops: any, url: any, baseUrl: any, userAgent: any) => boolean, prepareAccountObject: (rows: any, relationships: any) => {
    id: any;
    username: any;
    discriminator: any;
    avatar: any;
    email: any;
    password: any;
    token: any;
    verified: any;
    mfa_enabled: any;
    premium: boolean;
    flags: any;
    bot: any;
    created_at: any;
    relationships: any;
    settings: any;
    claimed: boolean;
} | null, areWeFriends: (user1: any, user2: any) => boolean, parseMentions: (text: any) => {
    mentions: never[];
    mention_roles: never[];
    mention_everyone: boolean;
    mention_here: boolean;
}, pingPrivateChannel: (channel: any) => Promise<void>, pingPrivateChannelUser: (private_channel: any, recipient_id: any) => Promise<void>, formatMessage: (row: any, author: any, attachments: any, mentions: any, mention_roles: any, reactions: any, isWebhook: any) => any, channelTypeToString: (type: any) => "category" | "dm" | "group_dm" | "text" | "voice", personalizeMessageObject: (msg: any, guild: any, client_build_date: any) => any, personalizeChannelObject: (req: any, channel: any, user?: null) => any, usersToIDs: (array: any) => any[], miniUserObject: (user: any) => {
    username: any;
    discriminator: any;
    id: any;
    avatar: any;
    bot: any;
    flags: any;
    premium: any;
}, miniBotObject: (bot: any) => any;
export default globalUtils;
