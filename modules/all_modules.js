import mongoose from 'mongoose';
import qpm from 'query-params-mongo';
import Blogs from '../models/blogs.js';
import Gallery from '../models/gallery.js';
import Causes from '../models/causes.js';
import Events from '../models/events.js';
import Team from '../models/team.js';
import { DEFAULT_POST_IMAGE } from './siteImages.js';
import { addCommentCounts } from './getComments.js';
import { parseEventDate, hasEventEnded } from './eventTime.js';
import { toHtml, toExcerpt, toPercent } from './contentText.js';

let getObjectId = function(val) {
    return mongoose.Types.ObjectId(val);
};

var processQuery = qpm({
    autoDetect: [
        { fieldPattern: /_id$/, dataType: 'objectId' },
        { fieldPattern: /orderNo$/, dataType: 'string' },
    ],
    converters: {objectId: getObjectId }
});

const CLOUDINARY_TEAM_BASE = "https://res.cloudinary.com/miscellaneous/image/upload";
const LEGACY_TEAM_VERSION = "v1680079430";
const LEGACY_TEAM_FOLDER = "dedicatedparents/team-photos";

// Resolve the base display URL for a team member image. Prefers the full
// Cloudinary URL stored by the CMS (imageUrl); falls back to legacy filename
// records. Sizing is applied per-view via the cloudinaryTransformation helper.
const resolveTeamImage = (member) => {
    if (!member || typeof member !== 'object') return '';
    const fullUrl = member.imageUrl || member.imageURL || '';
    if (fullUrl) return fullUrl;
    if (member.image) {
        return `${CLOUDINARY_TEAM_BASE}/${LEGACY_TEAM_VERSION}/${LEGACY_TEAM_FOLDER}/${member.image}`;
    }
    return '';
};

// Fill in the texts the team pages show. The second name of each pair was used by older admin saves.
const normalizeMember = (member) => {
    const detail = member.detail ?? member.bio ?? '';
    return {
        ...member,
        title: member.title ?? member.name ?? '',
        detail,
        detailHtml: toHtml(detail),
        excerpt: toExcerpt(detail),
        imageSrc: resolveTeamImage(member),
    };
};

const normalizeCause = (cause) => {
    const bannerImg = cause.coverImageUrl || cause.bannerImg || '';
    const isLegacyImage = bannerImg.includes('/image/upload/') && bannerImg.includes('/causes-photos/');
    const raised = cause.raised ?? (cause.raisedAmount || '');
    const target = cause.target ?? (cause.goalAmount || '');
    return {
        ...cause,
        bannerImg,
        number: isLegacyImage ? bannerImg.split('/image/upload/')[1].split('/dedicatedparents/')[0] : '',
        imgSlug: isLegacyImage ? bannerImg.split('/causes-photos/')[1] : '',
        summary: cause.summary ?? cause.excerpt ?? '',
        detail: cause.detail ?? cause.content ?? '',
        raised,
        target,
        percent: toPercent(cause.percent),
        hasProgress: Boolean(raised || target),
    };
};

const isFeaturedEvent = (event) => {
    const featureValue = event?.isFeatured ?? event?.featured;
    if (typeof featureValue === 'boolean') return featureValue;
    if (typeof featureValue === 'string') {
        const normalized = featureValue.replace(/^"|"$/g, '').trim().toLowerCase();
        return normalized === 'true' || normalized === '1' || normalized === 'yes';
    }
    if (typeof featureValue === 'number') return featureValue === 1;
    return false;
};

const normalizeHomepageEvent = (event) => {
    const parsedDate = parseEventDate(event);
    return {
        ...event,
        title: event?.title || event?.name || 'Untitled Event',
        bannerImg: event?.bannerImg || event?.coverImageUrl || '',
        summary: event?.summary || event?.excerpt || '',
        date: event?.date || (parsedDate ? parsedDate.toISOString() : ''),
        parsedDate,
        featuredResolved: isFeaturedEvent(event),
    };
};

// Blogs and pages share one collection. Fill in what a template needs when a post has no
// image, and accept tags saved as a list as well as comma separated text.
const normalizePost = (post) => ({
    ...post,
    bannerImg: post.bannerImg || DEFAULT_POST_IMAGE,
    tags: Array.isArray(post.tags) ? post.tags.join(', ') : String(post.tags || ''),
});

const all_modules = {
    twoBlogs: async function (req, res) {
        const model = Blogs;
        let blogs = await model.find({ visibility: "blog" }).limit(2);
        return blogs;
    },

    footerBlogs: async function (req, res) {
        const model = Blogs;
        let blogs = await model.find({ visibility: "page" }).limit(5);
        return blogs;
    },

    threePages: async function (req, res) {
        const model = Blogs;
        return {
            education: await model.findOne({ slug: "education" }).lean(),
            helpAndSupport: await model.findOne({ slug: "help-and-support" }).lean(),
            volunteering: await model.findOne({ slug: "volunteering" }).lean()
        };
    },

    gallery: async function (req, res) {
        const model = Gallery;
        // Keep website gallery placement consistent with dp-admin latest-first ordering.
        let output = await model.find().sort({ sortOrder: -1, createdAt: -1, _id: -1 }).lean();
        return output;
    },

    causes: async function (req, res) {
        const model = Causes;
        const output = await model.find().lean();
        return output.map(normalizeCause);
    },

    futureThreeEvents: async function (req, res) {
    
        req.query = processQuery(req.query);
        const model = Events;
        const now = new Date();
        const output = (await model.find().lean())
            .map(normalizeHomepageEvent)
            .filter((event) => event.featuredResolved && event.parsedDate && !hasEventEnded(event, now))
            .sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime())
            .slice(0, 3);

        return output;
    
    },    

    pastEvents: async function (req, res) {
        req.query = processQuery(req.query);
        const model = Events;
        const now = new Date();
        const output = (await model.find().lean())
            .map(normalizeHomepageEvent)
            .filter((event) => event.parsedDate && hasEventEnded(event, now))
            .sort((a, b) => b.parsedDate.getTime() - a.parsedDate.getTime());

        return output;

    },

    futureEvents: async function (req, res) {

        req.query = processQuery(req.query);
        const model = Events;
        const now = new Date();
        const output = (await model.find().lean())
            .map(normalizeHomepageEvent)
            .filter((event) => event.parsedDate && !hasEventEnded(event, now))
            .sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime());

        return output;

    },

    futureFeaturedEvents: async function (req, res) {

        req.query = processQuery(req.query);
        const model = Events;
        const now = new Date();
        const output = (await model.find().lean())
            .map(normalizeHomepageEvent)
            .filter((event) => event.parsedDate && !hasEventEnded(event, now) && event.featuredResolved)
            .sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime());

        return output;

    },

    staffs: async function (req, res) {
        const model = Team;
        // Keep website team sequence consistent with dp-admin drag/drop ordering.
        const output = await model.find().sort({ sortOrder: -1, createdAt: -1, _id: -1 }).lean();
        return output.map(normalizeMember);
    },

    blogPosts: async function(req,res) {
        const model = Blogs;
        let output = await model.find({visibility: "blog"}).sort({_id: -1}).lean();
        return addCommentCounts(output.map(normalizePost));
    },

    pages: async function(req,res) {
        const model = Blogs;
        let output = await model.find({visibility: "page"}).sort({_id: -1}).lean();
        return addCommentCounts(output.map(normalizePost));
    },

    blog: async function(req,res) {
        const model = Blogs;

        // Find the current document based on the slug
        let currentDocument = await model.findOne({ slug: req.params.slug, visibility: { $in: ['blog', 'page'] } }).lean();

        if (!currentDocument) {
            return res.status(404).json({ message: 'Document not found' });
        };

        currentDocument = normalizePost(currentDocument);

        // Find the next document (using _id for simplicity, assuming it's auto-incremented or timestamped)
        let nextDocument = await model.findOne({ 
            _id: { $gt: currentDocument._id } ,
            visibility: "blog"
        }).sort({ _id: 1 }).lean();

        // Find the previous document
        let prevDocument = await model.findOne({ 
            _id: { $lt: currentDocument._id } ,
            visibility: "blog"
        }).sort({ _id: -1 }).lean();

        if (!nextDocument) {
            nextDocument = await model.findOne({visibility: "blog"}).sort({ _id: 1 }).lean();
        };

        // If no previous document is found, fetch the last document (wrap around)
        if (!prevDocument) {
            prevDocument = await model.findOne({visibility: "blog"}).sort({ _id: -1 }).lean();
        };

        // Return the current, next, and previous documents
        return {
            current: currentDocument,
            next: nextDocument,
            prev: prevDocument
        };
    },

    page: async function(req,res) {
        const model = Blogs;

        // Find the current document based on the slug
        let currentDocument = await model.findOne({ slug: req.params.slug, visibility: { $in: ['blog', 'page'] } }).lean();

        if (!currentDocument) {
            return res.status(404).json({ message: 'Document not found' });
        };

        currentDocument = normalizePost(currentDocument);

        // Find the next document (using _id for simplicity, assuming it's auto-incremented or timestamped)
        let nextDocument = await model.findOne({ 
            _id: { $gt: currentDocument._id } ,
            visibility: "page"
        }).sort({ _id: 1 }).lean();

        // Find the previous document
        let prevDocument = await model.findOne({ 
            _id: { $lt: currentDocument._id } ,
            visibility: "page"
        }).sort({ _id: -1 }).lean();

        if (!nextDocument) {
            nextDocument = await model.findOne({visibility: "page"}).sort({ _id: 1 }).lean();
        };

        // If no previous document is found, fetch the last document (wrap around)
        if (!prevDocument) {
            prevDocument = await model.findOne({visibility: "page"}).sort({ _id: -1 }).lean();
        };

        // Return the current, next, and previous documents
        return {
            current: currentDocument,
            next: nextDocument,
            prev: prevDocument
        };
    },

    getCause: async function(req,res) {
        const model = Causes;

        // Find the current document based on the slug
        let currentDocument = await model.findOne({ slug: req.params.slug }).lean();

        if (!currentDocument) {
            return res.status(404).json({ message: 'Document not found' });
        };

        currentDocument = normalizeCause(currentDocument);

        // Find the next document (using _id for simplicity, assuming it's auto-incremented or timestamped)
        let nextDocument = await model.findOne({ _id: { $gt: currentDocument._id } }).sort({ _id: 1 }).lean();

        // Find the previous document
        let prevDocument = await model.findOne({ _id: { $lt: currentDocument._id } }).sort({ _id: -1 }).lean();

        // If no next document is found, fetch the first document (wrap around)
        if (!nextDocument) {
            nextDocument = await model.findOne().sort({ _id: 1 }).lean();
        };

        // If no previous document is found, fetch the last document (wrap around)
        if (!prevDocument) {
            prevDocument = await model.findOne().sort({ _id: -1 }).lean();
        };

        // Return the current, next, and previous documents
        return {
            current: currentDocument,
            next: nextDocument,
            prev: prevDocument
        };
    },

    getStaff: async function(req,res) {
        const model = Team;

        // Find the current document based on the slug
        let currentDocument = await model.findOne({ slug: req.params.slug }).lean();

        if (!currentDocument) {
            res.status(404);
            return {
                current: {},
                next: {},
                prev: {}
            };
        }

        // Find the next document (using _id for simplicity, assuming it's auto-incremented or timestamped)
        let nextDocument = await model.findOne({ _id: { $gt: currentDocument._id } }).sort({ _id: 1 }).lean();

        // Find the previous document
        let prevDocument = await model.findOne({ _id: { $lt: currentDocument._id } }).sort({ _id: -1 }).lean();

        // If no next document is found, fetch the first document (wrap around)
        if (!nextDocument) {
            nextDocument = await model.findOne().sort({ _id: 1 }).lean();
        }

        // If no previous document is found, fetch the last document (wrap around)
        if (!prevDocument) {
            prevDocument = await model.findOne().sort({ _id: -1 }).lean();
        }

        currentDocument = normalizeMember(currentDocument);

        // Return the current, next, and previous documents
        return {
            current: currentDocument,
            next: nextDocument,
            prev: prevDocument
        };

    },

    getEvent: async function(req,res) {
        const model = Events;

        // Find the current document based on the slug
        let currentDocument = await model.findOne({ slug: req.params.slug }).lean();

        if (!currentDocument) {
            return res.status(404).json({ message: 'Document not found' });
        }

        // CMS (dp-admin) stores the image under coverImageUrl; the view expects bannerImg.
        currentDocument.bannerImg = currentDocument.coverImageUrl || currentDocument.bannerImg || '';

        // CMS stores the description under content; the view expects detail.
        currentDocument.detail = currentDocument.content || currentDocument.detail || '';
        currentDocument.summary = currentDocument.summary || currentDocument.excerpt || '';

        // CMS stores dates as eventDate/eventEndDate; the view expects date + formatted strings.
        const formatDMY = (value) => {
            const d = value instanceof Date ? value : new Date(value);
            if (Number.isNaN(d.getTime())) return '';
            const pad = (n) => String(n).padStart(2, '0');
            return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
        };
        const eventDate = parseEventDate(currentDocument);
        const endDateValue = currentDocument.eventEndDate || currentDocument.endDate || null;
        currentDocument.date = eventDate || currentDocument.date || '';
        currentDocument.dateFormatted = eventDate ? formatDMY(eventDate) : '';
        currentDocument.endDateFormatted = endDateValue ? formatDMY(endDateValue) : '';

        // Find the next document (using _id for simplicity, assuming it's auto-incremented or timestamped)
        let nextDocument = await model.findOne({ _id: { $gt: currentDocument._id } }).sort({ _id: 1 }).lean();

        // Find the previous document
        let prevDocument = await model.findOne({ _id: { $lt: currentDocument._id } }).sort({ _id: -1 }).lean();

        // If no next document is found, fetch the first document (wrap around)
        if (!nextDocument) {
            nextDocument = await model.findOne().sort({ _id: 1 }).lean();
        }

        // If no previous document is found, fetch the last document (wrap around)
        if (!prevDocument) {
            prevDocument = await model.findOne().sort({ _id: -1 }).lean();
        }

        // Return the current, next, and previous documents
        return {
            current: currentDocument,
            next: nextDocument,
            prev: prevDocument
        }

    }
};

export default all_modules;
