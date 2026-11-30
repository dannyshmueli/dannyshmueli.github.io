'use strict';

// Fluid emits https://dannyshmueli.com (no slash) for the homepage canonical.
// Google already treats https://dannyshmueli.com/ as the canonical home URL.
hexo.extend.filter.register('after_render:html', function(str, data) {
  const path = (data && data.path) || '';
  if (path !== 'index.html') return str;
  return str.replace(
    '<link rel="canonical" href="https://dannyshmueli.com"/>',
    '<link rel="canonical" href="https://dannyshmueli.com/"/>'
  );
});
