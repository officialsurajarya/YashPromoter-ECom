import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
    },
    badgeText: {
      type: String,
      default: '',
    },
    ctaText: {
      type: String,
      default: 'Shop Now',
    },
    ctaLink: {
      type: String,
      default: '/products',
    },
    image: {
      type: String,
      required: true,
    },
    placement: {
      type: String,
      enum: ['HERO', 'PROMO', 'OFFER'],
      default: 'HERO',
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Banner', bannerSchema);
