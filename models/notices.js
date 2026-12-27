import mongoose from 'mongoose';

// Written by dp-admin (models/Notice.js).
const NoticeSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    link: { type: String, default: '', trim: true },
    linkText: { type: String, default: '', trim: true },
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'notices' }
);

const Notices = mongoose.models.DpNotices || mongoose.model('DpNotices', NoticeSchema);

export default Notices;
