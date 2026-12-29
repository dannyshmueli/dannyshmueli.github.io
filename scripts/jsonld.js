'use strict';

// JSON-LD for the homepage and posts. Injected after render so each page
// gets its own graph. hexo.extend.injector.register evaluates once and
// cannot vary by post.
const SITE_URL = 'https://dannyshmueli.com/';
const PERSON = {
  '@type': 'Person',
  name: 'Danny Shmueli',
  url: SITE_URL,
  sameAs: [
    'https://x.com/dannyshmueli',
    'https://github.com/dannyshmueli'
  ]
};

function escapeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function absoluteUrl(url) {
  if (!url) return '';
  const raw = String(url).trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const root = String(hexo.config.url || 'https://dannyshmueli.com').replace(/\/$/, '');
  return root + '/' + raw.replace(/^\//, '');
}

function isoDate(value) {
  if (!value) return '';
  if (typeof value.toISOString === 'function') return value.toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function plainText(value) {
  if (!value) return '';
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scriptTag(data) {
  return '<script type="application/ld+json">' + escapeJson(data) + '</script>';
}

function homepageGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: hexo.config.title,
        url: SITE_URL
      },
      PERSON
    ]
  };
}

function frontMatterHasUpdated(raw) {
  if (!raw) return false;
  const text = String(raw);
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return false;
  return /^updated:/m.test(match[1]);
}

function postGraph(page) {
  const permalink = absoluteUrl(page.permalink || page.path);
  const datePublished = isoDate(page.date);
  // page.updated falls back to file mtime unless front matter sets updated.
  const dateModified = frontMatterHasUpdated(page.raw)
    ? (isoDate(page.updated) || datePublished)
    : datePublished;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: page.title || '',
    url: permalink,
    mainEntityOfPage: permalink,
    datePublished: datePublished,
    dateModified: dateModified,
    author: PERSON,
    publisher: PERSON
  };
  const description = plainText(page.description || page.excerpt);
  if (description) data.description = description;
  const image = absoluteUrl(page.og_img || page.index_img);
  if (image) data.image = image;
  return data;
}

hexo.extend.filter.register('after_render:html', function(str, locals) {
  const page = (locals && locals.page) || {};
  const path = (locals && locals.path) || page.path || '';
  let payload = null;
  if (path === 'index.html') {
    payload = homepageGraph();
  } else if (page.layout === 'post' || page.__post) {
    payload = postGraph(page);
  }
  if (!payload || str.indexOf('</head>') === -1) return str;
  if (str.indexOf('application/ld+json') !== -1) return str;
  return str.replace('</head>', scriptTag(payload) + '</head>');
});
