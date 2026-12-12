/* ==========================================================================
   SUBPAGE MENU: opens and closes the mobile menu drawer.
   The menu, wordmark and footer themselves are written into each HTML page
   by tools/update-nav.py (change menu items there, then run the script).
   ========================================================================== */

(function () {
  const header = document.getElementById('subpageHeader');
  const menuBtn = document.getElementById('subpageMenuBtn');
  const sideNav = document.getElementById('subpageSideNav');
  if (!header || !menuBtn || !sideNav) return;

  const setOpen = (open) => {
    if (open) {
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
})();
