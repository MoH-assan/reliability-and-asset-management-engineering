(() => {
  const dialog = document.getElementById('relatedSlidePreview');
  const title = dialog.querySelector('h2');
  const previous = dialog.querySelector('[data-step="-1"]');
  const next = dialog.querySelector('[data-step="1"]');
  const zoom = dialog.querySelector('[data-zoom]');
  const viewport = dialog.querySelector('.slide-viewport');
  const slide = dialog.querySelector('.preview-slide');
  const status = dialog.querySelector('.slide-status');
  const slideCount = Number(dialog.dataset.slideCount);
  const week = dialog.dataset.week;
  const pagesPerImage = 5;
  let opener;
  let currentPage = 0;
  let loadToken = 0;

  function setZoom(enlarged) {
    dialog.classList.toggle('zoomed', enlarged);
    zoom.textContent = enlarged ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-pressed', String(enlarged));
    if (!enlarged) viewport.scrollTo(0, 0);
  }

  async function showPage(number) {
    const page = Math.max(1, Math.min(number, slideCount));
    if (page === currentPage) return;
    currentPage = page;
    const token = ++loadToken;
    title.textContent = 'Week ' + Number(week) + ' · Slide ' + page + ' of ' + slideCount;
    previous.disabled = page === 1;
    next.disabled = page === slideCount;
    viewport.scrollTo(0, 0);
    viewport.setAttribute('aria-busy', 'true');
    status.textContent = 'Loading slide…';
    slide.hidden = true;

    // Each image contains up to five vertically stacked slides. The viewport
    // shows the selected row at the same aspect ratio as the source PDF.
    const start = page - (page - 1) % pagesPerImage;
    const rows = Math.min(pagesPerImage, slideCount - start + 1);
    const edition = dialog.dataset.previewEdition ?? '';
    const version = dialog.dataset.previewVersion ? '?v=' + dialog.dataset.previewVersion : '';
    const url = 'media/' + edition + 'week-' + week + '-pages-' + start + '.webp' + version;
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      if (token !== loadToken) return;
      slide.style.backgroundImage = 'url("' + url + '")';
      slide.style.backgroundSize = '100% ' + rows * 100 + '%';
      slide.style.backgroundPosition = 'center ' + (rows === 1 ? 0 : (page - start) / (rows - 1) * 100) + '%';
      slide.setAttribute('aria-label', title.textContent);
      slide.hidden = false;
      status.textContent = '';
    } catch {
      if (token !== loadToken) return;
      status.textContent = 'This slide preview could not load. Use Download PDF to open the lecture.';
    }
    viewport.removeAttribute('aria-busy');
  }

  document.querySelector('main').addEventListener('click', event => {
    const trigger = event.target.closest('button[data-preview-page]');
    if (!trigger) return;
    opener = trigger;
    currentPage = 0;
    setZoom(false);
    dialog.showModal();
    showPage(Number(trigger.dataset.previewPage));
  });
  previous.addEventListener('click', () => showPage(currentPage - 1));
  next.addEventListener('click', () => showPage(currentPage + 1));
  zoom.addEventListener('click', () => setZoom(!dialog.classList.contains('zoomed')));
  dialog.addEventListener('keydown', event => {
    if (!dialog.classList.contains('zoomed') && !event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        showPage(currentPage + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    }
  });
  dialog.addEventListener('close', () => {
    ++loadToken;
    opener?.focus();
  });
})();
