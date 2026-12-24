/**
 * generate-sitemap.js
 * Runs after `vite build` — fetches all published blogs from MongoDB
 * and writes dist/sitemap.xml with static pages + dynamic blog URLs.
 *
 * Usage: node generate-sitemap.js
 * Called automatically via `npm run build` (see package.json).
 */

import { MongoClient } from 'mongodb';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const BASE_URL = 'https://www.amatir.org';

const STATIC_PAGES = [
  '/',
  '/about',
  '/life-at-amatir',
  '/academics',
  '/admissions',
  '/boarding',
  '/facilities',
  '/co-curricular',
  '/campus-visit',
  '/essential-information',
  '/careers',
  '/contact',
  '/vidyashri',
  '/blogs',
  '/privacy',
  '/terms',
  '/cookies',
];

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function generate() {
  if (!MONGODB_URI) {
    console.warn('[sitemap] MONGODB_URI not set — writing static-only sitemap');
    writeStaticOnly();
    return;
  }

  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

  try {
    await client.connect();
    const db = client.db(); // uses DB name from connection string
    const blogs = await db
      .collection('blogs')
      .find(
        { status: 'published' },
        { projection: { slug: 1, updatedAt: 1, publishedAt: 1 } }
      )
      .sort({ publishedAt: -1 })
      .toArray();

    const staticEntries = STATIC_PAGES.map(
      (path) => `  <url>\n    <loc>${BASE_URL}${path}</loc>\n  </url>`
    ).join('\n');

    const blogEntries = blogs
      .map(({ slug, updatedAt, publishedAt }) => {
        const dateStr = (updatedAt || publishedAt || new Date())
          .toISOString()
          .split('T')[0];
        return (
          `  <url>\n` +
          `    <loc>${BASE_URL}/blogs/${escapeXml(slug)}</loc>\n` +
          `    <lastmod>${dateStr}</lastmod>\n` +
          `  </url>`
        );
      })
      .join('\n');

    writeXml(staticEntries, blogEntries);
    console.log(`[sitemap] ✓ Written ${blogs.length} blog(s) → dist/sitemap.xml`);
  } catch (err) {
    console.warn(`[sitemap] MongoDB unreachable (${err.message}) — writing static-only sitemap`);
    writeStaticOnly();
  } finally {
    await client.close().catch(() => { });
  }
}

function writeStaticOnly() {
  const staticEntries = STATIC_PAGES.map(
    (path) => `  <url>\n    <loc>${BASE_URL}${path}</loc>\n  </url>`
  ).join('\n');
  writeXml(staticEntries, '');
  console.log('[sitemap] ✓ Written static-only → dist/sitemap.xml');
}

function writeXml(staticEntries, blogEntries) {
  const parts = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    staticEntries,
  ];
  if (blogEntries) parts.push(blogEntries);
  parts.push('</urlset>', '');

  const outPath = join(__dirname, 'dist', 'sitemap.xml');
  writeFileSync(outPath, parts.join('\n'), 'utf-8');
}

generate();
