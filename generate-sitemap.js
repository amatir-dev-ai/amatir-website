/**
 * generate-sitemap.js
 * Runs after `vite build` — fetches all published blogs from the live
 * Render API and writes dist/sitemap.xml with static + dynamic blog URLs.
 *
 * No MongoDB connection needed — works on any machine with internet access.
 * Usage: node generate-sitemap.js  (called via npm run build automatically)
 */

import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const API_BASE = 'https://amatir-website.onrender.com/api';
const SITE_BASE = 'https://www.amatir.org';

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

async function fetchAllBlogs() {
  let page = 1;
  const all = [];

  while (true) {
    const url = `${API_BASE}/blogs?limit=50&page=${page}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API responded ${res.status} for ${url}`);
    const data = await res.json();
    all.push(...data.blogs);
    if (!data.pagination.hasNext) break;
    page++;
  }

  return all;
}

function buildXml(blogs) {
  const staticEntries = STATIC_PAGES.map(
    (p) => `  <url>\n    <loc>${SITE_BASE}${p}</loc>\n  </url>`
  ).join('\n');

  const blogEntries = blogs
    .map(({ slug, updatedAt, publishedAt }) => {
      const lastmod = (updatedAt || publishedAt || new Date())
        .toString()
        .startsWith('2')                          // already a string from JSON
        ? (updatedAt || publishedAt).split('T')[0]
        : new Date().toISOString().split('T')[0];

      return (
        `  <url>\n` +
        `    <loc>${SITE_BASE}/blogs/${escapeXml(slug)}</loc>\n` +
        `    <lastmod>${lastmod}</lastmod>\n` +
        `  </url>`
      );
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    staticEntries,
    blogEntries,
    '</urlset>',
    '',
  ].join('\n');
}

async function generate() {
  let blogs = [];

  try {
    blogs = await fetchAllBlogs();
    console.log(`[sitemap] Fetched ${blogs.length} published blog(s) from API`);
  } catch (err) {
    console.warn(`[sitemap] API unreachable (${err.message}) — writing static-only sitemap`);
  }

  const xml = buildXml(blogs);
  const outPath = join(__dirname, 'dist', 'sitemap.xml');
  writeFileSync(outPath, xml, 'utf-8');
  console.log(`[sitemap] ✓ dist/sitemap.xml written (${blogs.length} blogs + ${STATIC_PAGES.length} static pages)`);
}

generate();
