/* ==========================================================================
   LIGHTBOX: click a [data-lightbox-src] button to show the image enlarged
   in the #projectLightbox dialog (projects.html).
   ========================================================================== */

(function () {
  const dialog = document.getElementById('projectLightbox');
  const img = document.getElementById('projectLightboxImg');
  const caption = document.getElementById('projectLightboxCaption');
  const closeBtn = document.getElementById('projectLightboxClose');
  if (!dialog || !img) return;

  document.querySelectorAll('[data-lightbox-src]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const thumb = btn.querySelector('img');
      img.src = btn.getAttribute('data-lightbox-src');
      img.alt = thumb ? thumb.alt : '';
      caption.textContent = btn.getAttribute('data-lightbox-caption') || '';
      dialog.showModal();
    });
  });

  closeBtn.addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });
})();
