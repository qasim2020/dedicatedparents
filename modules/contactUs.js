import all_modules from './all_modules.js';
import { SHARE_IMAGE } from './siteImages.js';

const contactUs = async function(req,res) {
    return {
        gallery: await all_modules.gallery(req,res),
        futureEvents: await all_modules.futureEvents(req,res),
        footerBlogs: await all_modules.footerBlogs(req, res),
        meta: {
            img: SHARE_IMAGE
        }
    }
};

export default contactUs;