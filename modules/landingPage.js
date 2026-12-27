import all_modules from './all_modules.js';
import { SHARE_IMAGE } from './siteImages.js';
import { getBannerItems } from './notices.js';

const landingPage = async function(req, res) {
    req.params.module = req.query.lang || "en";
    const futureThreeEvents = await all_modules.futureThreeEvents(req,res);
    let output = {
        bannerItems: await getBannerItems(futureThreeEvents),
        futureThreeEvents,
        futureEvents: await all_modules.futureFeaturedEvents(req,res),
        staffs: await all_modules.staffs(req,res), 
        causes: await all_modules.causes(req,res),
        gallery: await all_modules.gallery(req,res), 
        threePages: await all_modules.threePages(req,res),
        footerBlogs: await all_modules.footerBlogs(req, res),
        twoBlogs: await all_modules.twoBlogs(req,res),
        meta: {
            img: SHARE_IMAGE
        }
    };
    return output;
}; 

export default landingPage;