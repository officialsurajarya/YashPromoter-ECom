import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    adminRole: {
      type: String,
      enum: ['super_admin', 'catalog_manager', 'order_manager', 'support_admin'],
      default: 'super_admin',
    },
    permissions: {
      type: [String],
      default: [
        'products:manage',
        'orders:manage',
        'customers:manage',
        'coupons:manage',
        'reviews:manage',
        'settings:manage',
        'admins:manage',
      ],
    },
    department: {
      type: String,
      default: 'Operations',
    },
    lastLoginAt: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Admin', adminSchema);
