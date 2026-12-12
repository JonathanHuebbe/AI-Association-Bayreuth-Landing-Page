/* ==========================================================================
   IMPORTANT DATES SIDEBAR COMPONENT
   Renders the calm, compact dates list into #datesSidebar.
   ========================================================================== */

(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // "20261210T193000" -> local Date
  function parseIso(iso) {
    const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/.exec(iso || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
  }

  function renderDatesSidebar() {
    const mount = document.getElementById('datesSidebar');
    const allEvents = Array.isArray(window.AI_UBT_DATES) ? window.AI_UBT_DATES : [];
    if (!mount) return;

    const now = new Date();
    const endOf = (ev) => parseIso(ev.isoEnd || ev.isoStart);
    const startOf = (ev) => parseIso(ev.isoStart) || endOf(ev) || new Date(0);

    // Upcoming soonest first, then past most recent first (greyed out)
    const upcoming = allEvents
      .filter((ev) => { const e = endOf(ev); return !e || e > now; })
      .sort((a, b) => startOf(a) - startOf(b));
    const past = allEvents
      .filter((ev) => { const e = endOf(ev); return e && e <= now; })
      .sort((a, b) => startOf(b) - startOf(a));
    const pastIds = new Set(past.map((ev) => ev.id));
    const events = upcoming.concat(past);

    const maxItems = Number(mount.dataset.limit) || 5;
    const visible = events.slice(0, maxItems);
    const nextId = upcoming.length > 0 ? upcoming[0].id : null;

    const itemsHtml = visible
      .map((ev) => {
        const label = escapeHtml(ev.shortTitle || ev.title);
        const fullTitle = escapeHtml(ev.title);
        const dateText = escapeHtml(ev.shortDate || ev.date);
        // Query instead of #hash: the browser does not jump, the page opens at the top
        const href = 'dates.html?event=' + encodeURIComponent(ev.id);
        const isNext = ev.id === nextId;
        const isPast = pastIds.has(ev.id);
        return (
          '<li class="dates-item' + (isNext ? ' is-next' : '') + (isPast ? ' is-past' : '') + '">' +
            '<a class="dates-item-link" href="' + href + '" title="' + fullTitle + '"' +
              (isNext ? ' aria-label="Next event: ' + fullTitle + ', ' + dateText + '"' : '') + '>' +
              '<time class="dates-item-date">' + dateText + '</time>' +
              '<span class="dates-item-title">' + label + '</span>' +
            '</a>' +
          '</li>'
        );
      })
      .join('');

    const listHtml =
      (upcoming.length === 0 ? '<p class="dates-empty">New dates coming soon.</p>' : '') +
      (visible.length > 0 ? '<ul class="dates-list">' + itemsHtml + '</ul>' : '');

    mount.innerHTML =
      '<div class="dates-sidebar-header">' +
        // Calendar icon, same line style as the social icons in the header
        '<svg class="dates-sidebar-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"' +
        ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="5" width="18" height="16" rx="2.5"/>' +
        '<line x1="3" y1="10" x2="21" y2="10"/>' +
        '<line x1="8" y1="3" x2="8" y2="7"/>' +
        '<line x1="16" y1="3" x2="16" y2="7"/>' +
        '</svg>' +
        '<span>Important dates</span>' +
      '</div>' +
      listHtml +
      '<a href="dates.html" class="dates-all-link">All dates →</a>';
  }

  document.addEventListener('DOMContentLoaded', renderDatesSidebar);
})();
