/* ==========================================================================
   HOME NAV: fills the home page menu and footer from the shared source
   (site-nav.js). Loaded before app.js, which wires them up.
   ========================================================================== */

document.getElementById('mainNav').innerHTML = SiteNav.navLinksHTML('home', true);
document.getElementById('siteFooter').innerHTML = SiteNav.footerHTML();
