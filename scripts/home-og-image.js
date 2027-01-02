'use strict';

// Homepage has no og_img or index_img, so Fluid omits og:image and twitter:image.
// Use the theme default banner art, which is already published at /img/default.png.
const OG_IMAGE = 'https://dannyshmueli.com/img/default.png';

hexo.extend.filter.register('after_render:html', function(str, data) {
  const path = (data && data.path) || '';
  if (path !== 'index.html') return str;
  if (str.indexOf('property="og:image"') !== -1) return str;
  if (str.indexOf('</head>') === -1) return str;
  const tags =
    '<meta property="og:image" content="' + OG_IMAGE + '">\n' +
    '<meta name="twitter:image" content="' + OG_IMAGE + '">';
  return str.replace('</head>', tags + '</head>');
});
