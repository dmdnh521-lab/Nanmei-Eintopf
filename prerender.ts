import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import App from './App';
import { getPageSeo } from './seo';
import { Language } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Pages to prerender
const PAGES = ['home', 'about-story', 'full-menu', 'media', 'impressum', 'datenschutz'];
const LANGUAGES: Language[] = ['de', 'en', 'cn'];

const templatePath = path.resolve(__dirname, 'dist/index.html');
if (!fs.existsSync(templatePath)) {
  console.error("Build directory 'dist/index.html' not found. Please run 'vite build' first.");
  process.exit(1);
}

const template = fs.readFileSync(templatePath, 'utf-8');

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Ensure directory exists
function ensureDir(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

console.log("Starting static pre-rendering (SSG)...");

for (const lang of LANGUAGES) {
  for (const page of PAGES) {
    const seo = getPageSeo(lang, page);

    // Render the React app to a static string
    let appHtml = "";
    try {
      appHtml = ReactDOMServer.renderToString(
        React.createElement(App, { initialPage: page, initialLang: lang })
      );
    } catch (err) {
      console.error(`Error rendering page ${page} (${lang}):`, err);
      // Fallback to empty string if it fails, so we still produce the file
    }

    let html = template.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
    if (appHtml) {
      // The rendered page is already available without JavaScript.
      html = html.replace(/<!-- Prerender fallback[\s\S]*?<\/noscript>/, '');
    }

    html = html.replace(/<html lang="[^"]*"/, `<html lang="${seo.htmlLang}"`);
    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(seo.title)}</title>`);
    let localeIndex = 0;
    html = html.replace(/<meta (name|property)="([^"]+)" content="[^"]*"/g, (tag, attr, key) => {
      const values: Record<string, string> = {
        title: seo.title,
        description: seo.description,
        keywords: seo.keywords,
        'og:title': seo.title,
        'og:description': seo.description,
        'og:url': seo.canonical,
        'og:locale': seo.locale,
      };
      const value = key === 'og:locale:alternate' ? seo.otherLocales[localeIndex++] : values[key];
      return value ? `<meta ${attr}="${key}" content="${escapeHtml(value)}"` : tag;
    });

    const links = [
      `<link rel="canonical" href="${seo.canonical}" />`,
      ...Object.entries(seo.alternates).map(([code, href]) =>
        `<link rel="alternate" hreflang="${code}" href="${href}" />`
      ),
    ];
    html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, links.join('\n    '));

    // Determine output file path
    let outDir = path.resolve(__dirname, 'dist');
    
    // Localization subfolder
    if (lang !== 'de') {
      outDir = path.join(outDir, lang);
    }
    
    // Page subfolder
    if (page !== 'home') {
      outDir = path.join(outDir, page);
    }

    ensureDir(outDir);
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, html, 'utf-8');
    console.log(`Pre-rendered: ${lang.toUpperCase()} - ${page} -> ${path.relative(__dirname, outFile)}`);

    // Also generate single .html file for clean URL handling without trailing slash (e.g. dist/cn/media.html)
    if (page !== 'home') {
      let singleFileDir = path.resolve(__dirname, 'dist');
      if (lang !== 'de') {
        singleFileDir = path.join(singleFileDir, lang);
      }
      ensureDir(singleFileDir);
      const singleOutFile = path.join(singleFileDir, `${page}.html`);
      fs.writeFileSync(singleOutFile, html, 'utf-8');
    }
  }
}

console.log("Pre-rendering successfully completed!");
