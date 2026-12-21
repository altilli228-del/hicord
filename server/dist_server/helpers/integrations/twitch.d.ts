declare class Twitch {
    code: any;
    constructor(code: any);
    getAccessToken(): Promise<any>;
    getUser(access_token: any): Promise<any>;
}
export default Twitch;
