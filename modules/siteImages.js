const UPLOAD = 'https://res.cloudinary.com/miscellaneous/image/upload';
const BANNER = 'v1693824932/dedicatedparents/pages-photos/help-and-support-at-dedicated-parents-banner.jpg';

// Shown for posts without an image of their own.
export const DEFAULT_POST_IMAGE = `${UPLOAD}/${BANNER}`;

// Preview picture when a link to the website is shared (1200x630 is what social sites expect).
export const SHARE_IMAGE = `${UPLOAD}/c_fill,g_auto,w_1200,h_630,q_auto:good,f_jpg/${BANNER}`;
