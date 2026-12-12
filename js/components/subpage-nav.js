/* ==========================================================================
   SHARED SUBPAGE SHELL: STICKY LEFT RAIL (WORDMARK + NAV) + CONTENT + FOOTER
   Menu items, wordmark and footer come from js/components/site-nav.js.
   ========================================================================== */

(function () {
  const NAV = window.SiteNav;
  const WORDMARK_HTML = NAV.wordmarkHTML('index.html');

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.getElementById('subpageHeader');
    const main = document.querySelector('.subpage-main');
    const current = header ? header.dataset.current || '' : '';

    if (header) {
      header.innerHTML =
        '<div class="wrap subpage-header-bar">' +
        WORDMARK_HTML +
        '<button type="button" class="subpage-menu-btn" id="subpageMenuBtn" aria-expanded="false" aria-controls="subpageSideNav">Menu</button>' +
        '</div>';
    }

    if (main) {
      const links = NAV.navLinksHTML(current, false);

      const shell = document.createElement('div');
      shell.className = 'wrap subpage-shell';

      const sidebar = document.createElement('aside');
      sidebar.className = 'subpage-sidebar';
      sidebar.innerHTML =
        '<div class="sidebar-brand">' + WORDMARK_HTML + '</div>' +
        '<nav class="side-nav" id="subpageSideNav" aria-label="Main">' + links + '</nav>';

      main.classList.remove('wrap');
      main.parentNode.insertBefore(shell, main);
      shell.appendChild(sidebar);
      shell.appendChild(main);

      const menuBtn = document.getElementById('subpageMenuBtn');
      const sideNav = document.getElementById('subpageSideNav');
      if (menuBtn && sideNav) {
        const setOpen = (open) => {
          if (open && header) {
            document.documentElement.style.setProperty('--mobile-header-h', header.offsetHeight + 'px');
          }
          sideNav.classList.toggle('is-open', open);
          menuBtn.setAttribute('aria-expanded', String(open));
          menuBtn.textContent = open ? 'Close' : 'Menu';
        };

        menuBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setOpen(!sideNav.classList.contains('is-open'));
        });

        sideNav.addEventListener('click', (e) => {
          if (e.target.closest('a')) setOpen(false);
        });

        document.addEventListener('click', (e) => {
          if (sideNav.classList.contains('is-open') && !sideNav.contains(e.target) && !header.contains(e.target)) {
            setOpen(false);
          }
        });

        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && sideNav.classList.contains('is-open')) {
            setOpen(false);
            menuBtn.focus();
          }
        });
      }
    }

    const footer = document.getElementById('subpageFooter');
    if (footer) {
      footer.innerHTML = NAV.footerHTML();
    }
  });
})();
