/* ==========================================================================
   SCROLL RESET: on refresh, always start at the top of the page.
   Loaded in <head> so it runs before the browser restores the old position
   or jumps to a leftover #anchor (e.g. #contact) from an earlier click.
   Links from other pages to an anchor (e.g. projects.html#ml4mensa) still work.
   ========================================================================== */

(function () {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var isReload = nav ? nav.type === 'reload' : performance.navigation && performance.navigation.type === 1;
  var root = document.documentElement;

  // Once the visitor scrolls on their own, never move the page for them again
  var userScrolled = false;
  ['wheel', 'touchstart', 'keydown'].forEach(function (type) {
    window.addEventListener(type, function () { userScrolled = true; }, { passive: true, once: true });
  });

  // Coming from another page to an anchor (e.g. index.html#contact):
  // land on the section directly instead of visibly scrolling down from the top.
  if (!isReload) {
    if (!location.hash) return;
    root.style.scrollBehavior = 'auto';
    var jump = function () {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    document.addEventListener('DOMContentLoaded', jump);
    window.addEventListener('load', function () {
      if (!userScrolled) jump(); // again, in case fonts/images shifted the layout
      setTimeout(function () { root.style.scrollBehavior = ''; }, 0);
    });
    return;
  }

  // Drop the leftover hash so the browser does not jump to that section
  if (location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }

  function toTop() {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
  // Scroll restoration is off, so the browser will not move the page itself:
  // once now and once when the page is built is enough. No extra jump on 'load',
  // which could pull the visitor back up after they started scrolling.
  toTop();
  document.addEventListener('DOMContentLoaded', function () {
    if (!userScrolled) toTop();
  });
})();
