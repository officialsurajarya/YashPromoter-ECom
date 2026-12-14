import dotenv from 'dotenv';
dotenv.config();

import connectDB from '../config/db.js';
import User from '../models/User.js';
import Admin from '../models/Admin.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import Coupon from '../models/Coupon.js';
import Banner from '../models/Banner.js';
import StoreSettings from '../models/StoreSettings.js';

export const seedDatabase = async () => {
  // 1. Store Settings
  await StoreSettings.findOneAndUpdate(
    { key: 'default' },
    {
      key: 'default',
      storeName: 'YashPromoter',
      tagline: 'Precision Smartwatches, Audio & Everyday Tech',
      announcementText:
        'Free Express Shipping across India on orders above ₹999 • Use code NEXA10 for 10% off',
      announcementActive: true,
      supportEmail: 'support@yashpromoter.in',
      supportPhone: '+91 80 4568 9200',
      businessAddress: '42 Tech Park, Indiranagar, Bengaluru, Karnataka 560038, India',
      freeShippingThreshold: 999,
      defaultShippingCharge: 79,
      taxRatePercent: 18,
    },
    { upsert: true, new: true }
  );

  // 2. Admin & Sample Customer
  let adminUser = await User.findOne({ email: 'admin@nexapulse.in' });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'YashPromoter Admin',
      email: 'admin@nexapulse.in',
      phone: '9876543210',
      passwordHash: 'Admin@123456',
      role: 'admin',
      isVerified: true,
    });
    await Admin.create({
      user: adminUser._id,
      adminRole: 'super_admin',
      department: 'Operations',
    });
  }

  const existingCustomer = await User.findOne({ email: 'customer@nexapulse.in' });
  if (!existingCustomer) {
    await User.create({
      name: 'Aarav Sharma',
      email: 'customer@nexapulse.in',
      phone: '9876501234',
      passwordHash: 'Customer@123456',
      role: 'customer',
      isVerified: true,
    });
  }

  // 3. Categories
  const categoryData = [
    {
      name: 'Smartwatches',
      slug: 'smartwatches',
      description: 'AMOLED AI-ready smartwatches with health & fitness telemetry',
      image: '/images/products/watch-x1.jpg',
      sortOrder: 1,
    },
    {
      name: 'Audio & Earbuds',
      slug: 'audio-earbuds',
      description: 'Active Noise Cancellation earbuds and studio wireless headphones',
      image: '/images/products/earbuds-pro.jpg',
      sortOrder: 2,
    },
    {
      name: 'Smart Accessories',
      slug: 'smart-accessories',
      description: 'Fluoroelastomer straps, magnetic docks, and smart trackers',
      image: '/images/products/strap-pack.jpg',
      sortOrder: 3,
    },
    {
      name: 'Power & Charging',
      slug: 'power-charging',
      description: 'GaN fast chargers, MagSafe power banks, and braided USB-C cables',
      image: '/images/products/gan-charger.jpg',
      sortOrder: 4,
    },
    {
      name: 'Lifestyle & Desk Tech',
      slug: 'lifestyle-desk-tech',
      description: 'Smart desk lamps, ergonomic stands, and portable speakers',
      image: '/images/products/desk-hub.jpg',
      sortOrder: 5,
    },
  ];

  const categories = {};
  for (const cat of categoryData) {
    const doc = await Category.findOneAndUpdate({ slug: cat.slug }, cat, {
      upsert: true,
      new: true,
    });
    categories[cat.slug] = doc._id;
  }

  // 4. Products (12 illustrative electronics & wearable products)
  const productsSeed = [
    {
      name: 'YashPromoter Chrono X1 AI Smartwatch',
      slug: 'nexapulse-chrono-x1-ai-smartwatch',
      sku: 'NP-CW-X1',
      brand: 'YashPromoter',
      modelNumber: 'NP-X1-AMOLED',
      category: categories['smartwatches'],
      shortDescription:
        '1.43" 1000-nit AMOLED display, dual-band GPS, Bluetooth 5.3 calling, and on-wrist AI voice assistant.',
      longDescription:
        'Engineered with an aerospace-grade anodized aluminum chassis and Corning Gorilla Glass DX, the NexaPulse Chrono X1 AI brings crisp 466x466 AMOLED clarity, 24/7 optical heart-rate & SpO2 monitoring, 100+ workout modes, and up to 10 days of battery life on a single charge.',
      images: [
        '/images/products/watch-x1.jpg',
        '/images/products/watch-x1-silver.svg',
        '/images/products/watch-x1-navy.jpg',
      ],
      videos: [],
      mrp: 7999,
      sellingPrice: 4499,
      stock: 45,
      highlights: [
        '1.43" 60Hz Super AMOLED Always-On Display (1000 Nits)',
        'On-Wrist AI Voice Assistant & Bluetooth 5.3 Clear Calling',
        'Dual-Frequency L1+L5 GPS with Offline Route Breadcrumbs',
        '5ATM Water Resistance & 10-Day Typical Battery Life',
      ],
      features: [
        { title: '1000-Nit AMOLED', description: 'Crisp outdoor readability with auto-brightness.', icon: 'sun' },
        { title: 'AI Voice Assist', description: 'Hands-free reminders, calls, and quick replies.', icon: 'sparkles' },
        { title: 'Dual-Band GPS', description: 'Accurate pace and distance tracking outdoors.', icon: 'map-pin' },
        { title: 'Bio-Optical Sensor', description: 'Continuous heart rate, SpO2, and sleep stages.', icon: 'activity' },
      ],
      specifications: [
        { group: 'Display', key: 'Screen Size & Type', value: '1.43-inch AMOLED (466 x 466 px)' },
        { group: 'Display', key: 'Peak Brightness', value: '1000 Nits with Sapphire-coated Glass' },
        { group: 'Performance', key: 'Connectivity', value: 'Bluetooth 5.3 BLE + Dual-Band GPS' },
        { group: 'Battery', key: 'Battery Capacity', value: '420 mAh (Up to 10 Days Typical Use)' },
        { group: 'Build', key: 'Water Resistance', value: '5ATM (50 Meters)' },
        { group: 'Compatibility', key: 'Supported OS', value: 'Android 9.0+ & iOS 13.0+' },
      ],
      faqs: [
        {
          question: 'Does the Chrono X1 support both Android and iPhone?',
          answer: 'Yes, it pairs seamlessly via the NexaPulse Companion App on Android 9.0+ and iOS 13.0+.',
        },
        {
          question: 'Is the strap replaceable?',
          answer: 'Yes, it uses a standard 22mm quick-release spring bar compatible with all NexaPulse straps.',
        },
      ],
      warranty: '1 Year YashPromoter India Warranty',
      replacementPolicy: '7 Days Replacement Policy',
      isPublished: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      variants: [
        { sku: 'NP-CW-X1-BLK', colorName: 'Obsidian Black', colorHex: '#0F172A', size: '46mm', mrp: 7999, sellingPrice: 4499, stock: 20, image: '/images/products/watch-x1.jpg' },
        { sku: 'NP-CW-X1-SLV', colorName: 'Titanium Silver', colorHex: '#94A3B8', size: '46mm', mrp: 7999, sellingPrice: 4499, stock: 15, image: '/images/products/watch-x1-silver.svg' },
        { sku: 'NP-CW-X1-NVY', colorName: 'Electric Navy', colorHex: '#1D4ED8', size: '46mm', mrp: 7999, sellingPrice: 4699, stock: 10, image: '/images/products/watch-x1-navy.jpg' },
      ],
    },
    {
      name: 'YashPromoter AeroFit S2 Sport Watch',
      slug: 'nexapulse-aerofit-s2-sport-watch',
      sku: 'NP-AF-S2',
      brand: 'YashPromoter',
      modelNumber: 'NP-S2-SPORT',
      category: categories['smartwatches'],
      shortDescription: 'Ultra-light 34g GPS fitness watch with 14-day battery and breathable sport loop.',
      longDescription: 'Built for runners and cyclists, the AeroFit S2 combines a featherlight polycarbonate frame with multi-satellite GNSS and VO2 max recovery insights.',
      images: ['/images/products/watch-s2.jpg'],
      mrp: 5499,
      sellingPrice: 3299,
      stock: 30,
      highlights: ['34g Featherlight Frame', '14-Day Battery Life', '5ATM Swim-Proof', '120+ Sport Modes'],
      specifications: [
        { group: 'Display', key: 'Panel', value: '1.32" HD AMOLED' },
        { group: 'Battery', key: 'Endurance', value: 'Up to 14 Days' },
      ],
      isPublished: true,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      variants: [
        { sku: 'NP-AF-S2-BLK', colorName: 'Carbon Black', colorHex: '#1E293B', size: '44mm', mrp: 5499, sellingPrice: 3299, stock: 18, image: '/images/products/watch-s2.jpg' },
        { sku: 'NP-AF-S2-BLU', colorName: 'Cobalt Blue', colorHex: '#2563EB', size: '44mm', mrp: 5499, sellingPrice: 3299, stock: 12, image: '/images/products/watch-s2.jpg' },
      ],
    },
    {
      name: 'YashPromoter SonicBuds Pro ANC',
      slug: 'nexapulse-sonicbuds-pro-anc',
      sku: 'NP-SB-PRO',
      brand: 'YashPromoter',
      modelNumber: 'NP-ANC-42',
      category: categories['audio-earbuds'],
      shortDescription: '42dB Hybrid Active Noise Cancellation TWS earbuds with 11mm titanium drivers and 40h playback.',
      longDescription: 'Immerse yourself in balanced studio sound with 42dB hybrid ANC, quad-mic ENC call clarity, multipoint Bluetooth 5.3, and wireless charging case.',
      images: ['/images/products/earbuds-pro.jpg'],
      mrp: 4999,
      sellingPrice: 2499,
      stock: 60,
      highlights: ['42dB Hybrid ANC', '40 Hours Total Playback', 'Quad-Mic Call Clarity', 'IPX5 Sweat Resistant'],
      specifications: [
        { group: 'Audio', key: 'Driver Size', value: '11mm Dynamic Titanium' },
        { group: 'Battery', key: 'Charging', value: 'USB-C Fast Charge (10m = 3h)' },
      ],
      isPublished: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      variants: [
        { sku: 'NP-SB-PRO-WHT', colorName: 'Frost White', colorHex: '#E2E8F0', size: 'Standard', mrp: 4999, sellingPrice: 2499, stock: 35, image: '/images/products/earbuds-pro.jpg' },
        { sku: 'NP-SB-PRO-BLK', colorName: 'Matte Slate', colorHex: '#334155', size: 'Standard', mrp: 4999, sellingPrice: 2499, stock: 25, image: '/images/products/earbuds-pro.jpg' },
      ],
    },
    {
      name: 'YashPromoter StudioWave Over-Ear ANC',
      slug: 'nexapulse-studiowave-over-ear-anc',
      sku: 'NP-SW-ANC',
      brand: 'YashPromoter',
      modelNumber: 'NP-SW-400',
      category: categories['audio-earbuds'],
      shortDescription: '40mm Hi-Res wireless headphones with memory-foam earcups and 60-hour battery.',
      longDescription: 'Designed for long flights and deep focus, StudioWave delivers rich acoustic detail, low-latency mode, and wired USB-C/3.5mm support.',
      images: ['/images/products/headphones-sw.jpg'],
      mrp: 8999,
      sellingPrice: 5499,
      stock: 22,
      highlights: ['60 Hours Battery', 'Hybrid ANC + Transparency', 'Memory Foam Cushions', 'Multipoint Pairing'],
      specifications: [
        { group: 'Audio', key: 'Driver', value: '40mm Neodymium' },
        { group: 'Weight', key: 'Net Weight', value: '254g' },
      ],
      isPublished: true,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
    },
    {
      name: 'YashPromoter VoltGaN 65W 3-Port Charger',
      slug: 'nexapulse-voltgan-65w-3-port-charger',
      sku: 'NP-VG-65W',
      brand: 'YashPromoter',
      modelNumber: 'NP-GAN-65',
      category: categories['power-charging'],
      shortDescription: 'Compact 65W GaN III wall adapter with dual USB-C PD 3.0 and USB-A QC 3.0 ports.',
      longDescription: 'Charge your laptop, tablet, and smartwatch simultaneously with intelligent power allocation and multi-layer thermal protection.',
      images: ['/images/products/gan-charger.jpg'],
      mrp: 2999,
      sellingPrice: 1799,
      stock: 80,
      highlights: ['65W USB-C PD 3.0 + PPS', 'GaN III Cool-Running Tech', '2x USB-C + 1x USB-A', 'BIS Certified Safety'],
      specifications: [
        { group: 'Power', key: 'Max Output', value: '65W Combined' },
        { group: 'Safety', key: 'Certification', value: 'BIS IS-13252 Certified' },
      ],
      isPublished: true,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
    },
    {
      name: 'YashPromoter MagCell 10000mAh Power Bank',
      slug: 'nexapulse-magcell-10000mah-power-bank',
      sku: 'NP-MC-10K',
      brand: 'YashPromoter',
      modelNumber: 'NP-MAG-10',
      category: categories['power-charging'],
      shortDescription: '15W MagSafe wireless + 22.5W USB-C PD slim aluminum power bank with kickstand.',
      longDescription: 'Snaps securely onto compatible phones for cable-free charging on the move, featuring a foldable alloy kickstand and LED battery readout.',
      images: ['/images/products/powerbank.jpg'],
      mrp: 3499,
      sellingPrice: 2199,
      stock: 40,
      highlights: ['10000mAh High-Density Li-Po', '15W Magnetic Wireless', '22.5W Wired PD Fast Charge', 'Integrated Kickstand'],
      specifications: [
        { group: 'Battery', key: 'Capacity', value: '10000 mAh / 38.5Wh' },
      ],
      isPublished: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
    },
    {
      name: 'YashPromoter FluoroSport 22mm Watch Strap Pack',
      slug: 'nexapulse-fluorosport-22mm-strap-pack',
      sku: 'NP-FS-22',
      brand: 'YashPromoter',
      modelNumber: 'NP-STR-22',
      category: categories['smart-accessories'],
      shortDescription: 'Sweat-proof fluoroelastomer quick-release 22mm watch strap with stainless steel buckle.',
      longDescription: 'Soft-touch, skin-friendly fluoroelastomer strap engineered for Chrono X1 and all standard 22mm lug smartwatches.',
      images: ['/images/products/strap-pack.jpg'],
      mrp: 999,
      sellingPrice: 599,
      stock: 120,
      highlights: ['Quick-Release 22mm Pins', 'Hypoallergenic Fluoroelastomer', '316L Steel Clasp'],
      specifications: [{ group: 'Fit', key: 'Wrist Size', value: '140mm – 215mm' }],
      isPublished: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: false,
    },
    {
      name: 'YashPromoter FindTag Smart Item Tracker',
      slug: 'nexapulse-findtag-smart-item-tracker',
      sku: 'NP-FT-01',
      brand: 'YashPromoter',
      modelNumber: 'NP-TAG-01',
      category: categories['smart-accessories'],
      shortDescription: 'Ultra-thin Bluetooth item finder for keys, luggage, and backpacks with 95dB buzzer.',
      longDescription: 'Never misplace your essentials. Features a replaceable CR2032 battery lasting up to 12 months and IP67 water resistance.',
      images: ['/images/products/tracker-tag.jpg'],
      mrp: 1499,
      sellingPrice: 899,
      stock: 95,
      highlights: ['95dB Loud Chime', '1-Year Replaceable Battery', 'IP67 Dust & Water Resistant'],
      specifications: [{ group: 'Range', key: 'Bluetooth', value: 'Up to 50m Open Field' }],
      isPublished: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
    },
    {
      name: 'YashPromoter DockPro 3-in-1 Magnetic Stand',
      slug: 'nexapulse-dockpro-3-in-1-magnetic-stand',
      sku: 'NP-DP-3IN1',
      brand: 'YashPromoter',
      modelNumber: 'NP-DOCK-3',
      category: categories['power-charging'],
      shortDescription: 'Weighted aluminum 3-in-1 wireless charging station for phone, smartwatch, and earbuds.',
      longDescription: 'Declutter your nightstand or desk with simultaneous 15W magnetic phone charging, 5W earbuds pad, and watch puck.',
      images: ['/images/products/dockpro.jpg'],
      mrp: 4999,
      sellingPrice: 3199,
      stock: 28,
      highlights: ['Charges 3 Devices Simultaneously', 'CNC Aluminum Stand', 'Nightstand Mode Ready'],
      specifications: [{ group: 'Input', key: 'USB-C', value: '9V/3A or 12V/2.5A' }],
      isPublished: true,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
    },
    {
      name: 'YashPromoter LumiBar Monitor Light Bar',
      slug: 'nexapulse-lumibar-monitor-light-bar',
      sku: 'NP-LB-01',
      brand: 'YashPromoter',
      modelNumber: 'NP-LUMI-01',
      category: categories['lifestyle-desk-tech'],
      shortDescription: 'Asymmetric glare-free LED monitor light bar with wireless rotary dimmer.',
      longDescription: 'Illuminates your desk without screen reflections. Adjustable color temperature from 2700K warm to 6500K cool daylight (CRI Ra>95).',
      images: ['/images/products/lightbar.jpg'],
      mrp: 3999,
      sellingPrice: 2599,
      stock: 34,
      highlights: ['Zero Screen Glare Optics', 'CRI Ra>95 True Color', 'Wireless Rotary Puck'],
      specifications: [{ group: 'Lighting', key: 'Color Temp', value: '2700K – 6500K Stepless' }],
      isPublished: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
    },
    {
      name: 'YashPromoter SoundCore Mini Portable Speaker',
      slug: 'nexapulse-soundcore-mini-portable-speaker',
      sku: 'NP-SC-MINI',
      brand: 'YashPromoter',
      modelNumber: 'NP-SPK-12W',
      category: categories['lifestyle-desk-tech'],
      shortDescription: '12W IP67 waterproof Bluetooth 5.3 travel speaker with passive bass radiator.',
      longDescription: 'Compact enough for any backpack yet powerful enough for outdoor gatherings with 16-hour battery life and TWS stereo pairing.',
      images: ['/images/products/speaker-mini.jpg'],
      mrp: 2499,
      sellingPrice: 1499,
      stock: 50,
      highlights: ['12W Punchy Bass', 'IP67 Waterproof & Dustproof', '16h Playtime'],
      specifications: [{ group: 'Audio', key: 'Output', value: '12W RMS' }],
      isPublished: true,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
    },
    {
      name: 'YashPromoter ErgoHub 7-in-1 USB-C Laptop Hub',
      slug: 'nexapulse-ergohub-7-in-1-usbc-hub',
      sku: 'NP-EH-7IN1',
      brand: 'YashPromoter',
      modelNumber: 'NP-HUB-7',
      category: categories['lifestyle-desk-tech'],
      shortDescription: '4K 60Hz HDMI, 100W PD pass-through, Gigabit Ethernet, and SD/TF card reader.',
      longDescription: 'Precision-milled aluminum USB-C hub built for MacBooks, Windows ultrabooks, and tablets.',
      images: ['/images/products/desk-hub.jpg'],
      mrp: 2799,
      sellingPrice: 1699,
      stock: 42,
      highlights: ['4K@60Hz HDMI Output', '100W PD Pass-Through', '5Gbps USB 3.0 Ports'],
      specifications: [{ group: 'Ports', key: 'Interface', value: '7-in-1 USB-C' }],
      isPublished: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: false,
    },
  ];

  for (const pData of productsSeed) {
    const { variants = [], ...rest } = pData;
    let product = await Product.findOne({ slug: rest.slug });
    if (!product) {
      product = await Product.create(rest);
      if (variants.length > 0) {
        const createdVariants = await ProductVariant.insertMany(
          variants.map((v) => ({ ...v, product: product._id }))
        );
        product.variants = createdVariants.map((v) => v._id);
        await product.save();
      }
    }
  }

  // 5. Coupons
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const couponsSeed = [
    {
      code: 'NEXA10',
      description: '10% off on orders above ₹1,499 (Max ₹500)',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minPurchase: 1499,
      maxDiscount: 500,
      expiryDate: nextYear,
      usageLimit: 5000,
      isActive: true,
    },
    {
      code: 'WELCOME200',
      description: 'Flat ₹200 off on orders above ₹999',
      discountType: 'FIXED',
      discountValue: 200,
      minPurchase: 999,
      expiryDate: nextYear,
      usageLimit: 5000,
      isActive: true,
    },
    {
      code: 'PULSE15',
      description: '15% off on orders above ₹3,999 (Max ₹1,000)',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minPurchase: 3999,
      maxDiscount: 1000,
      expiryDate: nextYear,
      usageLimit: 2000,
      isActive: true,
    },
  ];

  for (const c of couponsSeed) {
    await Coupon.findOneAndUpdate({ code: c.code }, c, { upsert: true });
  }

  // 6. Banners
  const existingBanners = await Banner.countDocuments();
  if (existingBanners === 0) {
    await Banner.insertMany([
      {
        title: 'Chrono X1 AI Smartwatch',
        subtitle: '1000-nit AMOLED brilliance, Dual-Band GPS, and on-wrist AI assistant. Built for every day.',
        badgeText: 'FLAGSHIP RELEASE',
        ctaText: 'Explore Chrono X1',
        ctaLink: '/products/nexapulse-chrono-x1-ai-smartwatch',
        image: '/images/products/watch-x1.jpg',
        placement: 'HERO',
        sortOrder: 1,
        isActive: true,
      },
      {
        title: 'Power Up with VoltGaN 65W',
        subtitle: 'Charge your laptop, phone, and watch from one pocket-sized GaN III adapter.',
        badgeText: 'EVERYDAY POWER',
        ctaText: 'Shop Chargers',
        ctaLink: '/products?category=power-charging',
        image: '/images/products/gan-charger.jpg',
        placement: 'PROMO',
        sortOrder: 2,
        isActive: true,
      },
    ]);
  }
};

// Run directly when executed via `node scripts/seed.js`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  connectDB()
    .then(async () => {
      await seedDatabase();
      console.log('Database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
