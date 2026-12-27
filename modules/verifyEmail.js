import sendEmailWithTemplate from './sendEmailWithTemplate.js';
import Subscribers from '../models/subscribers.js';
import { notifyNewSubscriber } from '../services/adminNoticeService.js';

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
        // Not awaited, so the visitor doesn't wait for it. It logs its own errors.
        notifyNewSubscriber(output.toObject ? output.toObject() : output);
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