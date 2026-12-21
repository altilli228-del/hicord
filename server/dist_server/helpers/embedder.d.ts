declare const embedder: {
    embed_cache: never[];
    getEmbedInfo: (url: any) => Promise<{
        color: number;
        title: string;
        description: string | undefined;
    } | null>;
    embedAttachedVideo: (url: any, thumbnail_url: any, width: any, height: any) => {
        type: string;
        inlineMedia: boolean;
        url: any;
        proxy_url: any;
        thumbnail: {
            url: string;
            proxy_url: any;
            width: any;
            height: any;
        };
        video: {
            url: string;
            proxy_url: any;
            width: any;
            height: any;
        };
    };
    embedYouTube: (url: any) => Promise<{
        type: string;
        inlineMedia: boolean;
        url: any;
        description: string | undefined;
        title: string | undefined;
        color: number;
        thumbnail: {
            proxy_url: string;
            url: string;
            width: number;
            height: number;
        };
        video: {
            url: string;
            width: any;
            height: any;
            flags: number;
        };
        author: {
            name: string;
            url: string;
        };
        provider: {
            name: string;
            url: string;
        };
    } | {
        type?: undefined;
        inlineMedia?: undefined;
        url?: undefined;
        description?: undefined;
        title?: undefined;
        color?: undefined;
        thumbnail?: undefined;
        video?: undefined;
        author?: undefined;
        provider?: undefined;
    }>;
    generateMsgEmbeds: (content: any, attachments: any, force: any) => Promise<any[]>;
};
export declare const embed_cache: never[], getEmbedInfo: (url: any) => Promise<{
    color: number;
    title: string;
    description: string | undefined;
} | null>, embedAttachedVideo: (url: any, thumbnail_url: any, width: any, height: any) => {
    type: string;
    inlineMedia: boolean;
    url: any;
    proxy_url: any;
    thumbnail: {
        url: string;
        proxy_url: any;
        width: any;
        height: any;
    };
    video: {
        url: string;
        proxy_url: any;
        width: any;
        height: any;
    };
}, embedYouTube: (url: any) => Promise<{
    type: string;
    inlineMedia: boolean;
    url: any;
    description: string | undefined;
    title: string | undefined;
    color: number;
    thumbnail: {
        proxy_url: string;
        url: string;
        width: number;
        height: number;
    };
    video: {
        url: string;
        width: any;
        height: any;
        flags: number;
    };
    author: {
        name: string;
        url: string;
    };
    provider: {
        name: string;
        url: string;
    };
} | {
    type?: undefined;
    inlineMedia?: undefined;
    url?: undefined;
    description?: undefined;
    title?: undefined;
    color?: undefined;
    thumbnail?: undefined;
    video?: undefined;
    author?: undefined;
    provider?: undefined;
}>, generateMsgEmbeds: (content: any, attachments: any, force: any) => Promise<any[]>;
export default embedder;
