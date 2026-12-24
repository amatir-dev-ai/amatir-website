import express from 'express';
import Blog from '../models/Blog.js';

const router = express.Router();

const STATIC_URLS = [
  { loc: 'https://www.amatir.org/' },
  { loc: 'https://www.amatir.org/about' },
  { loc: 'https://www.amatir.org/life-at-amatir' },
  { loc: 'https://www.amatir.org/academics' },
  { loc: 'https://www.amatir.org/admissions' },
  { loc: 'https://www.amatir.org/boarding' },
  { loc: 'https://www.amatir.org/facilities' },
  { loc: 'https://www.amatir.org/co-curricular' },
  { loc: 'https://www.amatir.org/campus-visit' },
  { loc: 'https://www.amatir.org/essential-information' },
  { loc: 'https://www.amatir.org/careers' },
  { loc: 'https://www.amatir.org/contact' },
  { loc: 'https://www.amatir.org/vidyashri' },
  { loc: 'https://www.amatir.org/privacy' },
  { loc: 'https://www.amatir.org/terms' },
  { loc: 'https://www.amatir.org/cookies' },
  { loc: 'https://www.amatir.org/blogs' },
];

// GET /sitemap.xml
router.get('/', async (_req, res) => {
  try {
    // Fetch all published blogs — only slug + updatedAt needed
    const blogs = await Blog.find({ status: 'published' })
      .sort({ publishedAt: -1 })
      .select('slug updatedAt publishedAt');

    const staticEntries = STATIC_URLS.map(
      ({ loc }) => `  <url>\n    <loc>${loc}</loc>\n  </url>`
    ).join('\n');

    const blogEntries = blogs
      .map(({ slug, updatedAt, publishedAt }) => {
        const lastmod = (updatedAt || publishedAt || new Date())
          .toISOString()
          .split('T')[0];
        return (
          `  <url>\n` +
          `    <loc>https://www.amatir.org/blogs/${slug}</loc>\n` +
          `    <lastmod>${lastmod}</lastmod>\n` +
          `  </url>`
        );
      })
      .join('\n');

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      staticEntries,
      blogEntries,
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Cache-Control', 'public, max-age=3600'); // 1 hr cache — fine for sitemaps
    res.send(xml);
  } catch (err) {
    console.error('[GET /sitemap.xml]', err);
    res.status(500).send('<?xml version="1.0"?><error>Server error</error>');
  }
});

export default router;
