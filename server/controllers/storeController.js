import Banner from '../models/Banner.js';
import StoreSettings from '../models/StoreSettings.js';
import Newsletter from '../models/Newsletter.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';

export const getPublicStoreData = asyncHandler(async (req, res) => {
  const [settings, banners, categories] = await Promise.all([
    StoreSettings.findOne({ key: 'default' }),
    Banner.find({ isActive: true }).sort({ sortOrder: 1 }),
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }),
  ]);

  res.json(
    new ApiResponse(200, {
      settings: settings || (await StoreSettings.create({ key: 'default' })),
      banners,
      categories,
    })
  );
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new ApiError(400, 'Email address is required.');

  const existing = await Newsletter.findOne({ email: email.toLowerCase() });
  if (existing) {
    existing.isSubscribed = true;
    await existing.save();
    return res.json(new ApiResponse(200, null, 'You are subscribed to NexaPulse updates!'));
  }

  await Newsletter.create({ email: email.toLowerCase() });
  res.status(201).json(new ApiResponse(201, null, 'Successfully subscribed to NexaPulse updates!'));
});

export const getSitemapXml = asyncHandler(async (req, res) => {
  const baseUrl = process.env.CLIENT_URL || 'https://nexapulse.in';
  const [products, categories] = await Promise.all([
    Product.find({ isPublished: true }).select('slug updatedAt'),
    Category.find({ isActive: true }).select('slug updatedAt'),
  ]);

  const urls = [
    `${baseUrl}/`,
    `${baseUrl}/products`,
    `${baseUrl}/track-order`,
    ...categories.map((c) => `${baseUrl}/products?category=${c.slug}`),
    ...products.map((p) => `${baseUrl}/products/${p.slug}`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>`;

  res.header('Content-Type', 'application/xml');
  res.send(xml);
});

export const getRobotsTxt = (req, res) => {
  const baseUrl = process.env.CLIENT_URL || 'https://nexapulse.in';
  res.type('text/plain');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\nSitemap: ${baseUrl}/api/store/sitemap.xml\n`);
};
