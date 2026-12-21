declare function runQuery(queryString: any, values?: any[]): Promise<any>;
declare function doescolumnExist(column: any, table: any): Promise<any>;
declare const database: {
    version: number;
    runQuery: typeof runQuery;
    doescolumnExist: typeof doescolumnExist;
    setupDatabase: () => Promise<boolean>;
    internalDisableAccount: (staff: any, user_id: any, disabled_until: any, audit_log_reason: any) => Promise<false | {
        moderation_id: string;
        timestamp: any;
        action: string;
        moderated: {
            id: any;
            until_forever: boolean;
            until_when: any;
        };
        reasoning: any;
    } | null>;
    getInstanceReports: (filter?: string) => Promise<any[]>;
    getUserSubscriptions: (user_id: any) => Promise<any[]>;
    getSubscription: (subscription_id: any) => Promise<{
        id: any;
        guild_id: any;
        user_id: any;
        ended: any;
    } | null>;
    removeSubscription: (subscription: any) => Promise<boolean>;
    createGuildSubscription: (user: any, guild: any) => Promise<never[] | {
        id: string;
        guild_id: any;
        user_id: any;
        ended: boolean;
    }>;
    getGuildSubscriptions: (guild: any) => Promise<any[]>;
    getReportById: (reportId: any) => Promise<{
        id: any;
        problem: any;
        subject: any;
        description: any;
        email_address: any;
        action: any;
    } | null>;
    updateReport: (reportId: any, action: any) => Promise<boolean>;
    submitInstanceReport: (description: any, subject: any, problem: any, email_address?: null) => Promise<boolean>;
    internalDeleteAccount: (staff: any, user_id: any, audit_log_reason: any) => Promise<false | {
        moderation_id: string;
        timestamp: any;
        action: string;
        moderated: {
            id: any;
        };
        reasoning: any;
    } | null>;
    updateInternalAuditLog: (staff_id: any, new_log: any) => Promise<boolean>;
    addToGuildAuditLogs: (guild_id: any, action_type: any, target_id: any, user_id: any, changes: any) => Promise<boolean>;
    setPrivateChannels: (user_id: any, private_channels: any) => Promise<boolean>;
    getGuildMemberByID: (guild_id: any, user_id: any) => Promise<{
        id: any;
        nick: any;
        deaf: any;
        mute: any;
        roles: any;
        joined_at: any;
        user: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: any;
            flags: any;
            premium: boolean;
        };
    } | null>;
    op8getGuildMemberChunks: (guildId: any, usernameQuery: any, userLimit: any, includePresences?: boolean) => Promise<{
        members: any[];
        presences: any[];
        chunk_index: number;
        chunk_count: number;
    }>;
    op12getGuildMembersAndPresences: (guild: any) => Promise<{
        members: any;
        presences: any;
    }>;
    getPrivateChannels: (user_id: any) => Promise<any>;
    getBotPrivateChannels: (bot_id: any) => Promise<any[]>;
    findPrivateChannel: (user1_id: any, user2_id: any) => Promise<{
        id: any;
        guild_id: null;
        type: any;
        last_message_id: any;
    } | {
        id: any;
        name: any;
        guild_id?: any;
        parent_id?: any;
        type: number;
        topic?: any;
        rate_limit_per_user?: any;
        nsfw?: any;
        last_message_id?: any;
        bitrate?: any;
        user_limit?: any;
        permission_overwrites: any[];
        position: any;
    } | null>;
    getLatestAcknowledgement: (user_id: any, channel_id: any) => Promise<{
        id: any;
        mention_count: any;
        last_message_id: any;
        last_pin_timestamp: any;
    } | null>;
    incrementMentions: (channel_id: any, guild_id: any, mentionType: any) => Promise<boolean>;
    getStaffDetails: (user_id: any) => Promise<{
        user_id: any;
        privilege: any;
        audit_log: any;
    } | null>;
    getUserPremiumState: (user_id: any) => Promise<{
        premium: any;
    } | null>;
    setUserPremium: (user_id: any, v: any) => Promise<any>;
    isMessageAcked: (user_id: any, channel_id: any, message_id: any) => Promise<any>;
    acknowledgeMessage: (user_id: any, channel_id: any, message_id: any, mention_count?: number, last_pin_timestamp?: string) => Promise<boolean>;
    getUsersGuildSettings: (user_id: any) => Promise<any>;
    setUsersGuildSettings: (user_id: any, new_settings: any) => Promise<boolean>;
    getAccountByEmail: (email: any) => Promise<{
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
    } | null>;
    getAccountByToken: (token: any) => Promise<{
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
    } | {
        avatar: any;
        bot: boolean;
        discriminator: any;
        id: any;
        token: any;
        username: any;
    } | null>;
    getAccountByUsernameTag: (username: any, discriminator: any) => Promise<{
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
    } | null>;
    checkEmailToken: (token: any) => Promise<{
        id: any;
        verified: any;
        email_token: any;
        email: any;
    } | null>;
    getEmailToken: (id: any) => Promise<any>;
    updateEmailToken: (id: any, new_token: any) => Promise<boolean>;
    useEmailToken: (id: any, token: any) => Promise<boolean>;
    getBotByUserId: (id: any) => Promise<false | {
        avatar: any;
        discriminator: any;
        username: any;
        id: any;
        public: any;
        require_code_grant: any;
        application: {
            id: any;
            name: any;
            icon: any;
            description: any;
            redirect_uris: never[];
            rpc_application_state: number;
            rpc_origins: never[];
            secret: any;
            owner: {
                username: any;
                discriminator: any;
                id: any;
                avatar: any;
                bot: any;
                flags: any;
                premium: any;
            };
        };
    } | null>;
    getAccountByUserId: (id: any) => Promise<{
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
    } | {
        id: any;
        username: any;
        avatar: any;
        bot: boolean;
        webhook: boolean;
        premium: boolean;
        flags: number;
        discriminator: string;
        token?: undefined;
    } | {
        webhook?: undefined;
        premium?: undefined;
        flags?: undefined;
        avatar: any;
        bot: boolean;
        discriminator: any;
        id: any;
        token: any;
        username: any;
    } | null>;
    banMember: (guild_id: any, user_id: any) => Promise<boolean>;
    unbanMember: (guild_id: any, user_id: any) => Promise<boolean>;
    createCustomEmoji: (guild: any, user: any, emoji_id: any, emoji_name: any) => Promise<boolean>;
    updateCustomEmoji: (guild: any, emoji_id: any, new_name: any) => Promise<boolean>;
    deleteCustomEmoji: (guild: any, emoji_id: any) => Promise<boolean>;
    updateWebhook: (webhook: any, channel: any, name: any, avatar: any) => Promise<any>;
    deleteWebhook: (webhook_id: any) => Promise<boolean>;
    createWebhook: (guild: any, user: any, channel_id: any, name: any, avatar: any) => Promise<{
        application_id: null;
        id: string;
        token: string;
        avatar: null;
        name: any;
        channel_id: any;
        guild_id: any;
        type: number;
        user: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: any;
            flags: any;
            premium: any;
        };
    } | null>;
    getWebhookById: (webhook_id: any) => Promise<{
        guild_id: any;
        channel_id: any;
        id: any;
        token: any;
        avatar: any;
        name: any;
        user: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: boolean;
            flags: any;
            premium: boolean;
        };
        type: number;
        application_id: null;
    } | null>;
    getConnectedAccounts: (user_id: any) => Promise<any[]>;
    validateTotpCode: (user_id: any, code: any, overriden_secret?: null) => Promise<any>;
    generateMfaTicket: (user_id: any) => Promise<string | null>;
    invalidateMfaTicket: (ticket: any) => Promise<boolean>;
    getLoginTokenByMfaTicket: (ticket: any) => Promise<any>;
    getUserMfaByTicket: (ticket: any) => Promise<{
        mfa_enabled: any;
        mfa_secret: any;
    }>;
    getUserMfa: (user_id: any) => Promise<{
        mfa_enabled: any;
        mfa_secret: any;
    }>;
    getUserMfaByToken: (token: any) => Promise<{
        mfa_enabled: any;
        mfa_secret: any;
    }>;
    updateUserMfa: (user_id: any, mfa_enabled: any, mfa_secret: any) => Promise<boolean>;
    getConnectionById: (account_id: any) => Promise<{
        id: any;
        type: any;
        name: any;
        revoked: any;
        integrations: any;
        visibility: any;
        friendSync: any;
    } | null>;
    updateConnectedAccount: (connection_id: any, visibility: any, friendSync?: boolean, integrations?: any[], revoked?: boolean) => Promise<boolean>;
    removeConnectedAccount: (connection_id: any) => Promise<boolean>;
    addConnectedAccount: (user_id: any, platform: any, id: any, username: any) => Promise<boolean>;
    getRelationshipsByUserId: (user_id: any) => Promise<any[]>;
    modifyRelationship: (user_id: any, relationship: any) => Promise<boolean>;
    addRelationship: (initiator_id: any, type: any, target_id: any) => Promise<boolean>;
    getGuildBans: (id: any) => Promise<any[]>;
    addMessageReaction: (message: any, user_id: any, emoji_id: any, emoji_name: any) => Promise<boolean>;
    removeMessageReaction: (message: any, user_id: any, emoji_id: any, emoji_name: any) => Promise<boolean>;
    createChannel: (guild_id: any, name: any, type: any, position: any, recipients?: any[], owner_id?: null, parent_id?: null) => Promise<{
        id: string;
        guild_id: null;
        type: any;
        last_message_id: string;
        recipients: any[];
        name?: undefined;
        icon?: undefined;
        owner_id?: undefined;
    } | {
        id: string;
        guild_id: null;
        type: any;
        last_message_id: string;
        recipients: any[];
        name: string;
        icon: null;
        owner_id: null;
    } | {
        recipients?: undefined;
        icon?: undefined;
        owner_id?: undefined;
        id: string;
        name: any;
        guild_id?: any;
        parent_id?: null | undefined;
        type: number;
        topic?: null | undefined;
        rate_limit_per_user?: number | undefined;
        nsfw?: boolean | undefined;
        last_message_id?: string | undefined;
        bitrate?: number | undefined;
        user_limit?: number | undefined;
        permission_overwrites: never[];
        position: any;
    } | null>;
    updateGuildMemberNick: (guild_id: any, member_id: any, new_nick: any) => Promise<boolean>;
    updateChannel: (channel_id: any, channel: any, groupOwnerPassOver?: boolean) => Promise<any>;
    updateChannelRecipients: (channel_id: any, recipients: any) => Promise<boolean>;
    getUsersMessagesInGuild: (guild_id: any, author_id: any) => Promise<any[]>;
    getMessageById: (id: any) => Promise<any>;
    getPinnedMessagesInChannel: (channel_id: any) => Promise<any[]>;
    getBotByApplicationId: (application_id: any) => Promise<{
        avatar: any;
        bot: boolean;
        discriminator: any;
        id: any;
        public: any;
        require_code_grant: any;
        token: any;
        username: any;
    } | null>;
    abracadabraApplication: (application: any) => Promise<{
        avatar: null;
        bot: boolean;
        discriminator: string;
        id: any;
        public: boolean;
        require_code_grant: boolean;
        token: string;
        username: any;
    } | null>;
    updateBotUser: (bot: any) => Promise<any>;
    updateBot: (bot: any) => Promise<any>;
    updateUserApplication: (application: any) => Promise<any>;
    createUserApplication: (user: any, name: any) => Promise<{
        id: string;
        name: any;
        icon: null;
        description: string;
        redirect_uris: never[];
        rpc_application_state: number;
        rpc_origins: never[];
        secret: string;
        owner: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: any;
            flags: any;
            premium: any;
        };
    } | null>;
    getApplicationById: (application_id: any) => Promise<{
        id: any;
        name: any;
        icon: any;
        description: any;
        redirect_uris: never[];
        rpc_application_state: number;
        rpc_origins: never[];
        secret: any;
        owner: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: any;
            flags: any;
            premium: any;
        };
    } | null>;
    deleteBotById: (id: any) => Promise<false | undefined>;
    getUsersApplications: (user: any) => Promise<any[]>;
    getUsersBots: (user: any) => Promise<any[]>;
    getRecentMentions: (user_id: any, before_id: any, limit: any, include_roles: any, include_everyone_mentions: any, guild_id: any) => Promise<any[]>;
    getMessageByCdnLink: (cdn_link: any) => Promise<any>;
    getChannelMessages: (id: any, requester_id: any, limit: any, before_id: any, after_id: any, includeReactions: any) => Promise<any[]>;
    getAccountsByIds: (ids: any) => Promise<any[]>;
    getMessagesAround: (channel_id: any, message_id: any, limit?: number) => Promise<any>;
    getGuildMessages: (guild_id: any, author_id: any, containsContent: any, channel_id: any, mentions_user_id: any, includeNsfw: any, before_id: any, after_id: any, limit: any, offset: any) => Promise<{
        messages: any[];
        totalCount: number;
    }>;
    getChannelById: (id: any) => Promise<{
        id: any;
        guild_id: null;
        type: any;
        last_message_id: any;
    } | {
        id: any;
        name: any;
        guild_id?: any;
        parent_id?: any;
        type: number;
        topic?: any;
        rate_limit_per_user?: any;
        nsfw?: any;
        last_message_id?: any;
        bitrate?: any;
        user_limit?: any;
        permission_overwrites: any[];
        position: any;
    } | null>;
    getGuildById: (id: any) => Promise<{
        id: any;
        name: any;
        icon: any;
        splash: any;
        banner: any;
        region: any;
        owner_id: any;
        afk_channel_id: any;
        afk_timeout: any;
        channels: any[];
        exclusions: any;
        member_count: number;
        members: any[];
        large: boolean;
        roles: any[];
        emojis: any;
        webhooks: any[];
        presences: any[];
        voice_states: any;
        vanity_url_code: any;
        creation_date: any;
        features: any;
        default_message_notifications: any;
        joined_at: string;
        verification_level: any;
        explicit_content_filter: any;
        system_channel_id: any;
        audit_logs: any[];
        premium_tier: any;
        premium_subscription_count: any;
        premium_progress_bar_enabled: any;
        unavailable?: undefined;
    } | {
        name?: undefined;
        icon?: undefined;
        owner_id?: undefined;
        splash?: undefined;
        banner?: undefined;
        region?: undefined;
        afk_channel_id?: undefined;
        afk_timeout?: undefined;
        channels?: undefined;
        exclusions?: undefined;
        member_count?: undefined;
        members?: undefined;
        large?: undefined;
        roles?: undefined;
        emojis?: undefined;
        webhooks?: undefined;
        presences?: undefined;
        voice_states?: undefined;
        vanity_url_code?: undefined;
        creation_date?: undefined;
        features?: undefined;
        default_message_notifications?: undefined;
        joined_at?: undefined;
        verification_level?: undefined;
        explicit_content_filter?: undefined;
        system_channel_id?: undefined;
        audit_logs?: undefined;
        premium_tier?: undefined;
        premium_subscription_count?: undefined;
        premium_progress_bar_enabled?: undefined;
        id: any;
        unavailable: boolean;
    } | null>;
    getGuildsByIds: (ids: any) => Promise<any[]>;
    transferGuildOwnership: (guild_id: any, new_owner: any) => Promise<boolean>;
    getUsersGuilds: (id: any) => Promise<any[]>;
    updateGuildWidget: (guild_id: any, channel_id: any, enabled: any) => Promise<boolean>;
    getGuildWidget: (guild_id: any) => Promise<{
        channel_id: any;
        enabled: any;
    } | null>;
    getChannelPermissionOverwrites: (guild: any, channel_id: any) => Promise<any>;
    getInvite: (code: any, with_counts?: boolean) => Promise<{
        code: any;
        inviter: {
            id: any;
            username: any;
            discriminator: any;
            avatar: any;
        } | null;
        expires_at: null;
        guild: {
            id: any;
            name: any;
            icon: any;
            splash: any;
            owner_id: any;
            features: any;
        };
        channel: {
            id: any;
            guild_id: any;
            name: any;
            type: any;
        };
        uses: any;
        max_uses: any;
    } | null>;
    isBannedFromGuild: (guild_id: any, user_id: any) => Promise<boolean>;
    useInvite: (invite: any, guild: any, user_id: any) => Promise<boolean>;
    clearRoles: (guild: any, user_id: any) => Promise<boolean>;
    setRoles: (guild: any, role_ids: any, user_id: any) => Promise<boolean>;
    joinGuild: (user_id: any, guild: any) => Promise<boolean>;
    getChannelInvites: (channel_id: any) => Promise<any[]>;
    deleteInvite: (code: any) => Promise<boolean>;
    getGuildInvites: (guild_id: any) => Promise<any[]>;
    createInvite: (guild: any, channel: any, inviter: any, temporary: any, maxUses: any, maxAge: any, xkcdpass: any, force_regenerate: any) => Promise<{
        code: any;
        inviter: {
            id: any;
            username: any;
            discriminator: any;
            avatar: any;
        } | null;
        expires_at: null;
        guild: {
            id: any;
            name: any;
            icon: any;
            splash: any;
            owner_id: any;
            features: any;
        };
        channel: {
            id: any;
            guild_id: any;
            name: any;
            type: any;
        };
        uses: any;
        max_uses: any;
    } | {
        code: string;
        temporary: any;
        revoked: boolean;
        inviter: {
            username: any;
            discriminator: any;
            id: any;
            avatar: any;
            bot: any;
            flags: any;
            premium: any;
        };
        max_age: number;
        max_uses: number;
        uses: number;
        guild: {
            id: any;
            name: any;
            icon: any;
            splash: any;
            owner_id: any;
            features: any;
        };
        channel: {
            id: any;
            name: any;
            guild_id: any;
            type: any;
        };
    } | null>;
    updateSettings: (user_id: any, new_settings: any) => Promise<boolean>;
    deleteRole: (role_id: any) => Promise<boolean>;
    createRole: (guild_id: any, name: any, position: any) => Promise<{
        id: string;
        name: any;
        permissions: number;
        position: any;
        color: number;
        hoist: boolean;
        mentionable: boolean;
    } | null>;
    updateRole: (role: any) => Promise<boolean>;
    deleteChannelPermissionOverwrite: (guild: any, channel_id: any, overwrite: any) => Promise<boolean>;
    updateChannelPermissionOverwrites: (guild: any, channel_id: any, overwrites: any) => Promise<boolean>;
    leaveGuild: (user_id: any, guild_id: any) => Promise<boolean>;
    deleteChannel: (channel_id: any) => Promise<boolean>;
    deleteMessage: (message_id: any) => Promise<boolean>;
    deleteGuild: (guild_id: any) => Promise<boolean>;
    getDMInfo: (channel_id: any) => Promise<{
        recipients: any[];
    } | null>;
    getGroupDMInfo: (channel_id: any) => Promise<false | {
        icon: any;
        name: any;
        owner_id: any;
        recipients: any;
    } | null>;
    createWebhookOverride: (webhook_id: any, override_id: any, username: any, avatar_url?: null) => Promise<boolean>;
    getWebhookOverrides: (webhook_id: any, override_id: any) => Promise<{
        username: any;
        avatar_url: any;
    } | null>;
    getNoteForUserId: (requester_id: any, user_id: any) => Promise<any>;
    getNotesByAuthorId: (requester_id: any) => Promise<{}>;
    updateNoteForUserId: (requester_id: any, user_id: any, new_note: any) => Promise<boolean>;
    createSystemMessage: (guild_id: any, channel_id: any, type: any, props?: any[]) => Promise<any>;
    createMessage: (guild_id: any, channel_id: any, author_id: any, content: any, nonce: any, attachments: any, tts: any, mentions_data: any, webhook_embeds?: null) => Promise<any>;
    updateGuildVanity: (guild_id: any, vanity_url: any) => Promise<-1 | 0 | 1>;
    updateGuild: (guild_id: any, afk_channel_id: any, afk_timeout: any, icon: any, splash: any, banner: any, name: any, default_message_notifications: any, verification_level: any, explicit_content_filter: any, system_channel_id: any) => Promise<boolean>;
    createGuild: (owner: any, icon: any, name: any, region: any, exclusions: any, client_date: any) => Promise<{
        id: string;
        name: any;
        icon: any;
        region: any;
        owner_id: any;
        joined_at: any;
        afk_channel_id: null;
        afk_timeout: number;
        verification_level: number;
        default_message_notifications: number;
        explicit_content_filter: number;
        roles: {
            id: string;
            name: string;
            permissions: number;
            position: number;
            color: number;
            hoist: boolean;
            managed: boolean;
            mentionable: boolean;
        }[];
        emojis: never[];
        features: never[];
        application_id: null;
        widget_enabled: boolean;
        widget_channel_id: null;
        system_channel_id: null;
        channels: any[];
        members: {
            user: {
                username: any;
                discriminator: any;
                id: any;
                avatar: any;
                bot: any;
                flags: any;
                premium: any;
            };
            nick: null;
            roles: never[];
            joined_at: any;
            deaf: boolean;
            mute: boolean;
        }[];
        presences: {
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
        }[];
        member_count: number;
        voice_states: never[];
        large: boolean;
        unavailable: boolean;
    } | null>;
    createAccount: (username: any, email: any, password: any, ip: any, email_token?: null) => Promise<{
        token?: undefined;
        success: boolean;
        reason: string;
    } | {
        success?: undefined;
        reason?: undefined;
        token: string;
    }>;
    doesThisMatchPassword: (password_raw: any, password_hash: any) => Promise<boolean>;
    setPinState: (message_id: any, state: any) => Promise<boolean>;
    getLatestPinAcknowledgement: (user_id: any, channel_id: any) => Promise<false | {
        id: any;
    } | null>;
    addInstanceStaff: (user: any, privilege: any) => Promise<boolean>;
    updateInstanceStaff: (user: any, privilege: any) => Promise<boolean>;
    getStaffAuditLogs: () => Promise<any[]>;
    getInstanceStaff: () => Promise<any[]>;
    removeFromStaff: (user: any) => Promise<boolean>;
    clearStaffAuditLogs: (user_id: any) => Promise<boolean>;
    updateMessage: (message_id: any, new_content: any) => Promise<boolean>;
    changePassword: (id: any, new_password: any) => Promise<string | null>;
    updateAccount: (account: any, avatar: any, username: any, discriminator: any, password: any, new_pw: any, new_em: any) => Promise<-1 | 0 | 1 | 2 | 3>;
    unverifyEmail: (id: any) => Promise<boolean>;
    checkAccount: (email: any, password: any, ip: any) => Promise<{
        token?: undefined;
        success: boolean;
        reason: string;
        disabled_until?: undefined;
    } | {
        token?: undefined;
        reason?: undefined;
        success: boolean;
        disabled_until: any;
    } | {
        success?: undefined;
        reason?: undefined;
        disabled_until?: undefined;
        token: any;
    }>;
};
export default database;
