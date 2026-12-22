import sendEmailWithTemplate from './sendEmailWithTemplate.js';
import Subscribers from '../models/subscribers.js';

const verifyEmail = async function(req,res) {

    const model = Subscribers;
    let output = await model.findOneAndUpdate({
        // An unencoded "+" in the emailed link arrives as a space
        email: String(req.query.email || '').replace(/ /g, '+'),
        _id: String(req.query.uniqueCode || ''),
        validation: false 
    },{
        validation: true,
    },{
        new: true
    });

    if (output != null) {
        // sendEmailWithTemplate(req.params.brand, 'welcome-email', output);
        return {
            brand: req.params.brand,
            msg: 'Email Verified. Thank you for subscribing.'
        }
    } else {
        return {
            brand: req.params.brand,
            msg: 'Sorry — this link does not exist.'
        }
    }

};

export default verifyEmail;