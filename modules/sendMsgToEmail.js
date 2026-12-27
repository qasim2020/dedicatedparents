import nodemailer from 'nodemailer';
import fs from 'fs/promises'; 
import hbs from 'hbs'; 
import Themes from '../models/themes.js';
import dotenv from 'dotenv';

dotenv.config();

const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// One plain address only: no names, lists or line breaks.
const isPlainEmail = (value) => typeof value === 'string' && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(value.trim());

// Contact form notification. This route is public, so the recipient and subject
// are fixed here and must never be taken from the request.
const sendMsgToEmail = async (req, res) => {
    const { firstName, lastName, email, message, location } = req.body;
    const { brand } = req.params;

    if (!firstName || !lastName || !email || !message) {
        return {
            status: 404,
            error: "Required fields are missing."
        };
    }

    try {
        const toEmail = process.env.CONTACT_EMAIL;
        if (!toEmail) throw new Error('CONTACT_EMAIL is not configured.');

        const msg = [
            'New message sent from dedicatedparents.org contact form.',
            `First Name: ${escapeHtml(firstName)}`,
            `Last Name: ${escapeHtml(lastName)}`,
            `User Email: ${escapeHtml(email)}`,
            `User Message: ${escapeHtml(message).replace(/\n/g, '<br>')}`,
            `Browser Location: ${escapeHtml(JSON.stringify(location ?? {}))}`,
        ].join('<br>\n');

        await sendMail({
            msg,
            toEmail,
            subject: 'dedicatedparents.org - new ticket created',
            replyTo: isPlainEmail(email) ? String(email).trim() : undefined,
            brand
        });

        return { success: true };
    } catch (error) {
        console.error("Error sending email:", error);
        return { 
            status: 500, 
            error: "Failed to send email." 
        };
    }
};

const sendMail = async ({ type, template, context, toEmail, subject, brand, msg, replyTo }) => {
    const model = Themes;
    const output = await model.findOne({ brand }).lean();

    // Fallback to .env mail config when brand theme is not present in DB.
    const host = output?.brandEmailServerLoc?.trim() || process.env.EMAIL_HOST;
    const user = output?.brandEmail?.trim() || process.env.EMAIL_USER;
    const pass = output?.brandEmailPassword?.trim() || process.env.EMAIL_PASSWORD;

    if (!host || !user || !pass) {
        throw new Error('Email settings are not configured. Please update settings first.');
    }

    const port = Number(process.env.EMAIL_PORT || 465);
    const transporter = nodemailer.createTransport({
        host,
        port,
        // Port 465 always needs SSL from the start
        secure: port === 465 || process.env.EMAIL_SSL === 'true',
        auth: {
            user,
            pass,
        },
    });

    const html = await generateEmailContent({ type, template, context, msg });
    
    const mailOptions = {
        from: user,
        to: toEmail,
        subject,
        html,
        ...(replyTo ? { replyTo } : {}),
    };

    return await transporter.sendMail(mailOptions);
};

const generateEmailContent = async ({ type, template, context, msg }) => {
    if (context) {
        if (type === "database") {
            const hbstemplate = hbs.compile(msg);
            return hbstemplate({ data: context });
        } else {
            const file = await fs.readFile(`./views/emails/${template}.hbs`, 'utf8');
            const hbstemplate = hbs.compile(file);
            return hbstemplate({ data: context });
        }
    }
    
    // Return plain message if no context is provided
    return msg;
};

export {
    sendMail,
    sendMsgToEmail
};
