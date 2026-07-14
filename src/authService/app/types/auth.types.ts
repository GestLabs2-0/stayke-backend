export interface CookieOptions {
	httpOnly?: boolean;
	secure?: boolean;
	sameSite?: 'strict' | 'lax' | 'none' | boolean;
	path?: string;
	maxAge?: number;
}

export interface ReplyWithCookies {
	setCookie(name: string, value: string, options?: CookieOptions): this;
}
