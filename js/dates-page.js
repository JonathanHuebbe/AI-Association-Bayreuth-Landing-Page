/* ==========================================================================
   IMPORTANT DATES PAGE: RENDERER, TABS & YEAR FILTERS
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

  document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('datesCatalog');
    const countUpcoming = document.getElementById('countUpcoming');
    const allEvents = Array.isArray(window.AI_UBT_DATES) ? window.AI_UBT_DATES : [];
    const now = new Date();
    const endOf = (ev) => parseIso(ev.isoEnd || ev.isoStart);
    const startOf = (ev) => parseIso(ev.isoStart) || endOf(ev) || new Date(0);

    // Upcoming: soonest first. Past: most recent first, shown greyed out below.
    const upcoming = allEvents
      .filter((ev) => { const e = endOf(ev); return !e || e > now; })
      .sort((a, b) => startOf(a) - startOf(b));
    const past = allEvents
      .filter((ev) => { const e = endOf(ev); return e && e <= now; })
      .sort((a, b) => startOf(b) - startOf(a));

    if (countUpcoming) {
      countUpcoming.textContent = String(upcoming.length);
    }

    // Same calendar icon as in the "Important dates" sidebar on the home page
    const CALENDAR_ICON =
      '<svg class="dates-card-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="5" width="18" height="16" rx="2.5"/>' +
      '<line x1="3" y1="10" x2="21" y2="10"/>' +
      '<line x1="8" y1="3" x2="8" y2="7"/>' +
      '<line x1="16" y1="3" x2="16" y2="7"/>' +
      '</svg>';

    function cardHtml(ev, state) {
      const cls = state === 'next' ? ' is-next' : state === 'past' ? ' is-past' : '';
      return (
        '<li class="dates-card' + cls + '" id="' + escapeHtml(ev.id) + '"' +
          (state === 'next' ? ' aria-current="date"' : '') + '>' +
          '<div class="dates-card-when">' +
            '<span class="dates-card-day">' + CALENDAR_ICON +
              '<time class="dates-card-date">' + escapeHtml(ev.date) + '</time>' +
            '</span>' +
            '<span class="dates-card-time">' + escapeHtml(ev.time || '') + '</span>' +
          '</div>' +
          '<div class="dates-card-body">' +
            '<h2 class="dates-card-title">' + escapeHtml(ev.title) + '</h2>' +
            '<p class="dates-card-summary">' + escapeHtml(ev.summary || '') + '</p>' +
            '<div class="dates-card-meta">' +
              '<span>' + escapeHtml(ev.location || '') + '</span>' +
            '</div>' +
          '</div>' +
        '</li>'
      );
    }

    if (container) {
      let html = upcoming.length > 0
        ? upcoming.map((ev, i) => cardHtml(ev, i === 0 ? 'next' : 'upcoming')).join('')
        : '<li class="dates-empty">New dates coming soon.</li>';
      if (past.length > 0) {
        html += '<li class="dates-past-divider" aria-hidden="true">Past</li>';
        html += past.map((ev) => cardHtml(ev, 'past')).join('');
      }
      container.innerHTML = html;
    }

    // Tab switching
    const tabs = Array.from(document.querySelectorAll('.dates-tab'));
    const panels = Array.from(document.querySelectorAll('.dates-panel'));

    function activateTab(tabName) {
      tabs.forEach((btn) => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      panels.forEach((panel) => {
        const active = panel.dataset.panel === tabName;
        panel.classList.toggle('is-active', active);
        panel.hidden = !active;
      });
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    });

    // Respect hash links (#timeline, #community-archive) and event links
    // (?event=<id> from the homepage sidebar, or an older #<id> link)
    const hash = window.location.hash.replace('#', '');
    const eventId = new URLSearchParams(window.location.search).get('event');
    if (hash === 'timeline') {
      activateTab('talks');
    } else if (hash === 'community-archive') {
      activateTab('community');
    } else if (eventId || hash) {
      highlightEventCard(decodeURIComponent(eventId || hash), Boolean(hash));
    }

    // Highlight the linked event. If it fits on screen with the page head,
    // stay at the top so the "Important dates" heading stays in view;
    // otherwise (e.g. a past event further down) centre it on screen.
    function highlightEventCard(id, fromHash) {
      const card = document.getElementById(id);
      if (!card || !card.classList.contains('dates-card')) return;
      card.classList.add('is-target');

      // Old #id links: drop the hash so the browser stops jumping to it
      if (fromHash) history.replaceState(null, '', location.pathname + location.search);

      const place = () => {
        const cardBottom = card.getBoundingClientRect().bottom + window.scrollY;
        if (cardBottom <= window.innerHeight - 24) {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        } else {
          card.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      };
      place();
      requestAnimationFrame(place);
      // Images and fonts can shift the layout: place it again once loaded
      window.addEventListener('load', place, { once: true });
    }

    // Year filter inside archive panels
    document.querySelectorAll('.year-filter').forEach((bar) => {
      const panel = bar.closest('.dates-panel');
      if (!panel) return;
      const buttons = Array.from(bar.querySelectorAll('.year-btn'));
      const groups = Array.from(panel.querySelectorAll('[data-year-group]'));

      bar.addEventListener('click', (e) => {
        const btn = e.target.closest('.year-btn');
        if (!btn) return;
        const year = btn.dataset.year;
        buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
        groups.forEach((group) => {
          group.hidden = year !== 'all' && group.dataset.yearGroup !== year;
        });
      });
    });
  });
})();

// Mobile: hide the right-edge fade on the tab bar once it is scrolled to the end
(function () {
  const tabs = document.querySelector('.dates-tabs');
  if (!tabs) return;
  const update = () => {
    tabs.classList.toggle('is-at-end', tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 2);
  };
  tabs.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
