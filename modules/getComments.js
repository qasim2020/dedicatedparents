import Comments from '../models/comments.js';

const countComments = async function(req,res) {
    const modelComments = Comments;
    let output = await modelComments.countDocuments({approved: "true", slug: req.params.slug}).lean();
    return output;
};

// Adds the number of approved comments to each post, e.g. "1 Comment". Empty when there are none.
const addCommentCounts = async function(posts) {
    const counts = await Comments.aggregate([
        { $match: { approved: "true", slug: { $in: posts.map(post => post.slug) } } },
        { $group: { _id: "$slug", count: { $sum: 1 } } },
    ]);
    const bySlug = new Map(counts.map(({ _id, count }) => [_id, count]));
    return posts.map(post => {
        const count = bySlug.get(post.slug);
        return { ...post, commentLabel: count ? `${count} Comment${count === 1 ? '' : 's'}` : '' };
    });
};

const getComments = async function(req,res) {

    const commentsModel = Comments;
    let output = await commentsModel.find({slug: req.params.slug, approved: "true", replyTo: "none"}).lean();
    let result = await Promise.all( 
        output.map(async val => {
            return {
                comment: val, 
                replies: await commentsModel.find({replyTo: val._id.toString(), approved: "true"}).sort({_id: 1}).lean()
            }
        }) 
    );
    return result;

};

export {
    addCommentCounts,
    getComments,
    countComments
};