/* ==========================================================================
   SINGLE SOURCE FOR NAVIGATION + FOOTER
   Used by index.html (fills #mainNav and the footer bar) and by
   js/components/subpage-nav.js (subpage sidebar + footer).
   Change menu items or footer links here only.
   ========================================================================== */

window.SiteNav = (function () {
  const NAV_ITEMS = [
    { key: 'home', label: 'Home', href: 'index.html' },
    { key: 'meetings', label: 'About our meetings', href: 'index.html#meetings' },
    { key: 'dates', label: 'Important dates', href: 'dates.html' },
    { key: 'projects', label: 'Projects', href: 'projects.html' },
    { key: 'team', label: 'Team', href: 'team.html' },
    { key: 'join', label: 'Join &amp; support', href: 'join.html' },
    { key: 'resources', label: 'Resources', href: 'resources.html' },
    { key: 'contact', label: 'Contact', href: 'index.html#contact' }
  ];

  const FOOTER_LINKS = [
    { label: 'Legal Notice', href: 'legal.html' },
    { label: 'Privacy / Disclaimer', href: 'privacy.html' },
    { label: '↑ Top', href: '#top' }
  ];

  const WORDMARK_INNER =
    '<span class="wm-comment"># Bayreuth</span>' +
    '<span class="wm-tag">&lt; AI_Association &gt;</span>';

  // On the home page, links into index.html become in-page anchors
  function localHref(href, onHome) {
    if (!onHome) return href;
    if (href === 'index.html') return '#top';
    return href.replace(/^index\.html(?=#)/, '');
  }

  function navLinksHTML(current, onHome) {
    return NAV_ITEMS.map((item) => {
      const active = item.key === current;
      return (
        '<a href="' + localHref(item.href, onHome) + '"' +
        (active ? ' class="is-current" aria-current="page"' : '') +
        '>' + item.label + '</a>'
      );
    }).join('');
  }

  function wordmarkHTML(href) {
    return '<a href="' + href + '" class="wordmark" aria-label="Bayreuth AI Association e.V.">' +
      WORDMARK_INNER + '</a>';
  }

  function footerHTML() {
    const links = FOOTER_LINKS.map((l) =>
      '<a href="' + l.href + '"' +
      (l.external ? ' target="_blank" rel="noopener noreferrer"' : '') +
      '>' + l.label + '</a>'
    ).join('');
    return '<div class="wrap footer-bar">' +
      '<span><strong>Demo</strong> · © Bayreuth AI Association e.V.</span>' +
      '<nav class="footer-links" aria-label="Legal and navigation">' + links + '</nav>' +
      '</div>';
  }

  return { navLinksHTML, wordmarkHTML, footerHTML };
})();
