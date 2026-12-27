import net from 'net';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

const MINUTE = 60 * 1000;

function isLoopback(address) {
    return address === '::1' || /^(::ffff:)?127\./i.test(address);
}

// The site is behind a Cloudflare tunnel on this machine, so every visitor connects from
// loopback and Cloudflare names the real one in CF-Connecting-IP. Anyone connecting another
// way could write that header themselves, so then only the socket address counts.
// IPv6 visitors are counted per network, because one visitor can use many addresses.
export function visitorKey(req) {
    const address = req.socket?.remoteAddress || '';
    const header = String(req.headers['cf-connecting-ip'] || '').trim();
    return ipKeyGenerator(isLoopback(address) && net.isIP(header) ? header : address);
}

function tooManyMessage(req) {
    const wait = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / MINUTE));
    return `Too many attempts. Please wait ${wait} minute${wait === 1 ? '' : 's'} and try again.`;
}

// asText: the newsletter and comment forms show the response body as it is.
export function createLimiter({ minutes, max, asText = false, ...options }) {
    return rateLimit({
        windowMs: minutes * MINUTE,
        limit: max,
        keyGenerator: visitorKey,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
            const message = tooManyMessage(req);
            res.status(429);
            return asText ? res.type('text/plain').send(message) : res.json({ error: message });
        },
        ...options,
    });
}

// Form mistakes (4xx) don't use up the visitor's sends, but have their own higher limit.
function sendLimiters({ max, asText }) {
    return [
        createLimiter({ minutes: 60, max: 40, asText }),
        createLimiter({
            minutes: 60,
            max,
            asText,
            skipFailedRequests: true,
            requestWasSuccessful: (req, res) => res.statusCode < 400 || res.statusCode >= 500,
        }),
    ];
}

// Only failed logins count.
export const loginLimiter = createLimiter({ minutes: 15, max: 10, skipSuccessfulRequests: true });
export const resetPasswordLimiter = createLimiter({ minutes: 15, max: 15 });
export const signupLimiter = sendLimiters({ max: 10 });
export const forgotPasswordLimiter = sendLimiters({ max: 5 });
// The contact form calls both routes, so each has its own count.
export const contactEmailLimiter = sendLimiters({ max: 5 });
export const contactTicketLimiter = sendLimiters({ max: 5 });
export const subscribeLimiter = sendLimiters({ max: 10, asText: true });
export const commentLimiter = createLimiter({ minutes: 15, max: 10, asText: true });
