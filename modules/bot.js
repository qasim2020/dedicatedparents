import dotenv from "dotenv";
dotenv.config();
import axios from 'axios';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const REPEAT_AFTER_MS = 10 * 60 * 1000;
const lastSentAt = new Map();
let pausedUntil = 0;

// Only real server errors are worth an alert. Missing pages and rejected forms are mostly
// bots, and sending those made Telegram block the alerts that matter.
const shouldAlert = (errorObj, now = Date.now()) => {
    if (now < pausedUntil) return false;
    if (Number(errorObj?.status) < 500) return false;

    for (const [key, sentAt] of lastSentAt) {
        if (now - sentAt >= REPEAT_AFTER_MS) lastSentAt.delete(key);
    }
    const key = `${errorObj?.status || ''} ${String(errorObj?.url || errorObj).split('?')[0]}`;
    if (lastSentAt.has(key)) return false;
    lastSentAt.set(key, now);
    return true;
};

const sendErrorToTelegram = async function (errorObj) {

    if (process.env.NODE_ENV === 'test' || process.env.ENV === 'test') {
        console.log('Skipping Telegram message in test environment');
        return;
    }

    if (!shouldAlert(errorObj)) return;

    let errorMessage;

    // Check if errorObj is an object, then stringify
    if (typeof errorObj === 'object' && errorObj !== null) {
        errorMessage = JSON.stringify(errorObj, null, 2);

        const maxLength = 4000;
        if (errorMessage.length > 4000) {
            const half = Math.floor(maxLength / 2);
            errorMessage = errorMessage.substring(0, half) + '... (truncated) ...' + errorMessage.substring(errorMessage.length - half);
        }

        // Apply Markdown formatting if it's an object
        errorMessage = `🚨 *Error Alert* 🚨\n\n\`\`\`${errorMessage}\`\`\``;
    } else {
        // If it's not an object, just convert it to string and avoid Markdown
        errorMessage = `🚨 *Error Alert* 🚨\n\n*${String(errorObj)}*`;
    }

    const escapeMarkdownV2 = (text) => {
        return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, '\\$&');
    };

    errorMessage = `🚨 *Error Alert* 🚨\n\n\`\`\`${escapeMarkdownV2(errorMessage)}\`\`\``;

    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

    return axios
        .post(url, {
            chat_id: TELEGRAM_CHAT_ID,
            text: errorMessage,
            parse_mode: 'MarkdownV2',
        })
        .catch((err) => {
            const retryAfter = Number(err.response?.data?.parameters?.retry_after) || 0;
            if (retryAfter) pausedUntil = Date.now() + retryAfter * 1000;
            // Never log the whole error: it holds the address with the bot token in it.
            console.error('Failed to send Telegram message:', err.response?.status || err.code || 'unknown error');
        });
};

export { shouldAlert };
export default sendErrorToTelegram;
