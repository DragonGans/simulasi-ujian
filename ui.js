// Local SVG icons & shared UI behaviors (zero admin references).
(() => {
  const paths = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/>',
    upload: '<path d="M7 17H5a4 4 0 0 1-1-7 8 8 0 0 1 15-2 5 5 0 0 1 0 10h-2M12 21V11m-4 4 4-4 4 4"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
    cap: '<path d="m2 8 10-5 10 5-10 5zM6 10v7l6 3 6-3v-7M22 8v8"/>',
    book: '<path d="M12 5v16M12 5C9 2 5 3 2 3v16c4-1 7 0 10 2 3-2 6-3 10-2V3c-3 0-7-1-10 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
    save: '<path d="M4 3h13l4 4v14H3V3zM7 3v6h10V3M7 21v-8h10v8"/>',
    play: '<path d="m8 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    target: '<circle cx="11" cy="13" r="9"/><circle cx="11" cy="13" r="5"/><path d="m11 13 9-9M16 4h4v4"/>',
    bulb: '<path d="M8 16a7 7 0 1 1 8 0l-1 3H9zM9 22h6"/>',
    spark: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    exit: '<path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"/>',
    send: '<path d="m22 2-7 20-4-9-9-4zM11 13 22 2"/>',
    chart: '<path d="M5 20v-7M12 20V4M19 20V9" stroke-width="4"/>',
    grid: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="m8 13-2 9 6-3 6 3-2-9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'
  };

  window.renderIcons = (root = document) => {
    root.querySelectorAll('[data-icon]').forEach((node) => {
      if (!paths[node.dataset.icon]) return;
      const markup = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[node.dataset.icon]}</svg>`;
      if (node.tagName === 'I') node.outerHTML = markup;
      else node.innerHTML = markup;
    });
  };

  window.wireDropzones = (root = document) => {
    root.querySelectorAll('.upload-file-label').forEach((zone) => {
      if (zone.dataset.dropWired === '1') return;
      zone.dataset.dropWired = '1';
      ['dragenter', 'dragover'].forEach((type) => {
        zone.addEventListener(type, (event) => {
          event.preventDefault();
          zone.classList.add('drag-over');
        });
      });
      zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
      zone.addEventListener('drop', (event) => {
        event.preventDefault();
        zone.classList.remove('drag-over');
        if (!event.dataTransfer.files.length) return;
        const input = zone.querySelector('input');
        if (!input) return;
        input.files = event.dataTransfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  };

  renderIcons();
  wireDropzones();

  if (new URLSearchParams(window.location.search).get('embed') === '1') {
    document.body.classList.add('is-embedded');
  }

  // Live realtime clock for .app-topbar
  const clockDateEl = document.getElementById('realtimeDate');
  const clockTimeEl = document.getElementById('realtimeTime');
  if (clockDateEl || clockTimeEl) {
    const updateClock = () => {
      const now = new Date();
      if (clockDateEl) {
        clockDateEl.textContent = now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
      if (clockTimeEl) {
        clockTimeEl.textContent = now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        });
      }
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  const guide = document.getElementById('guideDialog');
  if (guide) {
    ['navGuide', 'openGuideBtn'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => guide.showModal());
    });
    const closeGuideBtn = document.getElementById('closeGuideBtn');
    if (closeGuideBtn) closeGuideBtn.addEventListener('click', () => guide.close());
    guide.addEventListener('click', (event) => {
      if (event.target === guide) {
        const rect = guide.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          guide.close();
        }
      }
    });
  }
})();
