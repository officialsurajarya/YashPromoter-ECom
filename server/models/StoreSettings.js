import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    storeName: {
      type: String,
      default: 'YashPromoter',
    },
    tagline: {
      type: String,
      default: 'Precision Smartwatches, Audio & Everyday Tech',
    },
    announcementText: {
      type: String,
      default: 'Free Express Shipping across India on orders above ₹999 • Use code NEXA10 for 10% off',
    },
    announcementActive: {
      type: Boolean,
      default: true,
    },
    supportEmail: {
      type: String,
      default: 'support@yashpromoter.in',
    },
    supportPhone: {
      type: String,
      default: '+91 80 4568 9200',
    },
    businessAddress: {
      type: String,
      default: '42 Tech Park, Indiranagar, Bengaluru, Karnataka 560038, India',
    },
    freeShippingThreshold: {
      type: Number,
      default: 999,
    },
    defaultShippingCharge: {
      type: Number,
      default: 79,
    },
    taxRatePercent: {
      type: Number,
      default: 18,
    },
    seoTitle: {
      type: String,
      default: 'YashPromoter | Precision Smartwatches, Electronics & Smart Accessories',
    },
    seoDescription: {
      type: String,
      default:
        'Shop precision smartwatches, ANC audio, GaN chargers, and everyday smart tech at YashPromoter with verified specs, 1-year warranty, and pan-India delivery.',
    },
  },
  { timestamps: true }
);

export default mongoose.model('StoreSettings', storeSettingsSchema);
