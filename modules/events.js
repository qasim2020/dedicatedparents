import all_modules from './all_modules.js';
import paginate from './paginate.js';
import { SHARE_IMAGE } from './siteImages.js';

const PAST_EVENTS_PER_PAGE = 5;

const events = async function(req,res) {
    req.params.module = "events";
    const requestedPage = req.query.page;
    const past = paginate(await all_modules.pastEvents(req,res), requestedPage, PAST_EVENTS_PER_PAGE);
    return {
        pastEvents: past.items,
        pagination: past.pagination,
        futureEvents: await all_modules.futureEvents(req,res), 
        gallery: await all_modules.gallery(req,res),
        footerBlogs: await all_modules.footerBlogs(req, res),
        meta: {
            img: SHARE_IMAGE
        }
    }
};

export default events;