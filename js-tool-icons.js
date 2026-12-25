'use strict';

(() => {
  const toolIcons = {
    'Help / manual': 'help',
    'Check for update': 'refresh',
    'Recent files': 'pages',
    'Images → PDF': 'image',
    'Merge PDFs': 'merge',
    'Organize pages': 'organize',
    'Extract / split pages': 'cut',
    'OCR (scanned PDF)': 'ocr',
    'PDF → Images': 'image',
    'PDF → Text (.txt)': 'text',
    'Translate': 'globe',
    'PDF → Excel (.xlsx)': 'table',
    'PDF → Word (.docx)': 'word',
    'PDF → PowerPoint (.pptx)': 'ppt',
    'PowerPoint (.pptx) → PDF': 'convert',
    'PDF/A check & clean-up': 'shield',
    'Word (.docx) → PDF': 'word',
    'HTML → PDF': 'html',
    'Excel / CSV → PDF': 'table',
    'Text file (.txt) → PDF': 'text',
    'Scanner': 'scan',
    'Scan clean-up & straighten': 'straighten',
    'Compress PDF': 'compress',
    'Protect with password': 'lock',
    'Unlock (remove password)': 'unlock',
    'Form builder': 'form',
    'Invoice maker': 'invoice',
    'Invoice – Step by step': 'steps',
    'Invoice – Form': 'form',
    'Delivery Challan': 'truck',
    'Create PDF': 'create',
    'Edit PDF': 'edit',
    'Page numbers': 'number',
    'Stamps': 'stamp',
    'Watermark & page numbers': 'watermark',
    'Crop pages': 'crop',
    'Redact (black out)': 'redact',
    'Extract images': 'extract'
  };

  const toolbarIcons = {
    btnSidebar: 'menu',
    btnOpen: 'open',
    btnPrev: 'prev',
    btnNext: 'next',
    btnView: 'book',
    btnZoomOut: 'minus',
    btnZoomIn: 'plus',
    btnRotate: 'rotate',
    btnSearch: 'search',
    btnBookmark: 'bookmark',
    btnNoteTool: 'note',
    btnStamp: 'stamp',
    btnMark: 'pen',
    btnSpeak: 'volume',
    btnEdit: 'edit',
    btnPageNum: 'number',
    btnTranslate: 'globe',
    btnShare: 'share',
    btnForm: 'form',
    btnTools: 'tools',
    btnHelp: 'help',
    btnUpdate: 'refresh',
    btnInstall: 'install',
    btnAcct: 'user',
    btnTheme: 'moon',
    btnFull: 'full',
    btnPrint: 'print',
    btnDownload: 'download'
  };

  const toolbarLabels = {
    btnSidebar: 'Menu',
    btnOpen: 'Open PDF',
    btnPrev: 'Previous page',
    btnNext: 'Next page',
    btnView: 'View mode',
    btnZoomOut: 'Zoom out',
    btnZoomIn: 'Zoom in',
    btnRotate: 'Rotate',
    btnSearch: 'Search',
    btnBookmark: 'Bookmark',
    btnNoteTool: 'Note',
    btnStamp: 'Stamps',
    btnMark: 'Draw / annotate',
    btnSpeak: 'Read aloud',
    btnEdit: 'Edit PDF',
    btnPageNum: 'Page numbers',
    btnTranslate: 'Translate',
    btnShare: 'Share / export',
    btnForm: 'Form',
    btnTools: 'Tools',
    btnHelp: 'Help',
    btnUpdate: 'Check for update',
    btnInstall: 'Install app',
    btnAcct: 'Profile',
    btnTheme: 'Dark mode',
    btnFull: 'Fullscreen',
    btnPrint: 'Print',
    btnDownload: 'Download'
  };

  const paths = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    open: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9H3zM3 9h18"/>',
    prev: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22zM4 5.5v14A2.5 2.5 0 0 1 6.5 17H20"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    rotate: '<path d="M20 7v5h-5M4 17v-5h5M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
    note: '<path d="M5 3h14v14l-4 4H5zM15 21v-5h5M8 8h8M8 12h8"/>',
    pen: '<path d="m4 20 4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11zM14.5 6.5l3 3"/>',
    volume: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12"/>',
    share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8"/>',
    tools: '<path d="m14 7 3-3 4 4-3 3M4 20l9-9M5 5l14 14M4 4l4 1 1 4-4 1-2-3z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    moon: '<path d="M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
    full: '<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/>',
    print: '<path d="M7 8V3h10v5M6 17H4V9h16v8h-2M7 14h10v7H7zM17 11h.01"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    install: '<path d="M12 15V3m-5 5 5-5 5 5M4 13v7h16v-7"/><path d="M12 16v.01"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.6 1.7c-1.4 1.3-2.1 1.6-2.1 3.3M12 17.5v.1"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3"/>',
    pages: '<path d="M5 3h12v16H5zM8 7h6M8 10h6M8 13h6"/><path d="M8 21h12V7"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
    merge: '<path d="M4 4h7v7H4zM13 13h7v7h-7zM11 7h3a3 3 0 0 1 3 3v3"/>',
    organize: '<path d="M8 5h12M8 12h12M8 19h12"/><circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/>',
    cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 12 12M8 16 20 4"/>',
    ocr: '<path d="M4 7V4h4M16 4h4v4M20 17v3h-4M8 20H4v-3"/><path d="m7 16 5-9 5 9M9 13h6"/>',
    text: '<path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h8M8 18h5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14h18M9 4v16M15 4v16"/>',
    word: '<path d="M5 3h10l4 4v14H5zM15 3v5h4"/><path d="m8 12 1.5 5 2.5-5 2.5 5 1.5-5"/>',
    ppt: '<path d="M5 3h10l4 4v14H5zM15 3v5h4"/><path d="M8 17v-6h3a2 2 0 0 1 0 4H8"/>',
    convert: '<path d="M4 7h11m-3-3 3 3-3 3M20 17H9m3-3-3 3 3 3"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="m8 12 2.5 2.5L16 9"/>',
    html: '<path d="m8 5-5 7 5 7M16 5l5 7-5 7M14 4l-4 16"/>',
    scan: '<path d="M5 3h14v18H5zM3 8V5a2 2 0 0 1 2-2M21 8V5a2 2 0 0 0-2-2M3 16v3a2 2 0 0 0 2 2M21 16v3a2 2 0 0 1-2 2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    straighten: '<path d="m4 18 12-12 4 4L8 20zM13 9l2 2M10 12l2 2M7 15l2 2"/>',
    compress: '<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/><path d="m8 8 4 4m4-4-4 4m-4 4 4-4m4 4-4-4"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    unlock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2M12 14v3"/>',
    form: '<path d="M6 3h12v18H6zM9 7h6M9 11h2M14 11h2M9 15h2M14 15h2"/>',
    invoice: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    steps: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="5" cy="18" r="2"/><path d="M10 6h10M10 12h10M10 18h10"/>',
    truck: '<path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
    create: '<path d="M5 3h10l4 4v8M15 3v5h4M5 21h7"/><path d="m15 19 5-5 2 2-5 5-3 1z"/>',
    edit: '<path d="M4 20h5L20 9a2.1 2.1 0 0 0-3-3L6 17zM15.5 7.5l3 3"/>',
    number: '<path d="M8 4 6 20M16 4l-2 16M4 9h16M3 15h16"/>',
    stamp: '<path d="M9 14a3 3 0 0 1 0-6c0-2 1-4 3-4s3 2 3 4a3 3 0 0 1 0 6l2 3H7zM5 20h14"/>',
    watermark: '<path d="M12 3s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13zM9 17a3 3 0 0 0 3 2"/>',
    crop: '<path d="M6 3v13a2 2 0 0 0 2 2h13M3 6h13a2 2 0 0 1 2 2v13"/>',
    redact: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M4 9h16M4 14h16"/><path d="M6 7h12" stroke-width="4"/>',
    extract: '<rect x="3" y="4" width="12" height="16" rx="1"/><path d="M11 12h10m-4-4 4 4-4 4"/>'
  };

  const normalize = value => value.replace(/\s+/g, ' ').trim();
  function makeIcon(name, className) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('fill', 'none');
    group.setAttribute('stroke', 'currentColor');
    group.setAttribute('stroke-width', '1.8');
    group.setAttribute('stroke-linecap', 'round');
    group.setAttribute('stroke-linejoin', 'round');
    group.innerHTML = paths[name];
    svg.append(group);
    return svg;
  }

  function applyToolbarIcons(root) {
    const buttons = [];
    if (root instanceof Element && root.matches('button[id]')) buttons.push(root);
    if (root.querySelectorAll) buttons.push(...root.querySelectorAll('button[id]'));
    buttons.forEach(button => {
      let iconName = toolbarIcons[button.id];
      if (button.id === 'btnTheme' && document.body.classList.contains('dark')) iconName = 'sun';
      if (!iconName) return;
      const oldIcon = button.querySelector('.toolbar-icon-svg');
      const labelText = toolbarLabels[button.id];
      const oldLabel = button.querySelector('.toolbar-label');
      if (oldIcon && button.dataset.toolbarIcon === iconName && oldLabel && oldLabel.textContent === labelText) return;
      if (oldIcon) oldIcon.remove();
      Array.from(button.childNodes).forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) node.remove();
      });
      button.insertBefore(makeIcon(iconName, 'toolbar-icon-svg'), button.firstChild);
      button.dataset.toolbarIcon = iconName;
      if (labelText) {
        const label = button.querySelector('.toolbar-label') || button.querySelector('span');
        const span = label || document.createElement('span');
        span.classList.remove('hide-sm');
        span.classList.add('toolbar-label');
        span.textContent = labelText;
        if (!label) button.append(span);
      }
    });
  }

  function applyToolIcons(root) {
    const tiles = [];
    if (root instanceof Element && root.matches('.tile')) tiles.push(root);
    if (root.querySelectorAll) tiles.push(...root.querySelectorAll('.tile'));
    tiles.forEach(tile => {
      const label = tile.querySelector('.tl');
      const iconBox = tile.querySelector('.ti');
      const icon = label && toolIcons[normalize(label.textContent)];
      if (!icon || !iconBox || iconBox.dataset.svgIcon) return;
      iconBox.replaceChildren(makeIcon(icon, 'tool-icon-svg'));
      iconBox.dataset.svgIcon = icon;
    });
  }

  const style = document.createElement('style');
  style.textContent = '.toolbar .btn{min-width:40px;padding:0 10px;gap:7px;font-size:13px;font-weight:600;color:#8f0f20}.toolbar .btn .toolbar-icon-svg{width:20px;height:20px;display:block;flex:none;color:currentColor}.toolbar .btn .toolbar-label{display:inline;font-size:12px;line-height:1.15;white-space:nowrap;color:inherit}.toolbar #btnFull{display:inline-flex!important}body.dark .toolbar .btn{color:#8f0f20}.toolbar-page-label{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 9px;border-radius:12px;background:#fff;color:#8f0f20;box-shadow:0 2px 6px rgba(143,15,32,.16),inset 0 1px 0 #fff;font-size:12px;font-weight:600;white-space:nowrap}.toolbar-page-label .toolbar-icon-svg{width:18px;height:18px}.tile .ti .tool-icon-svg{width:38px;height:38px;display:block;color:var(--accent)}@media(max-width:760px){.toolbar .btn{height:40px;min-width:40px;padding:0 8px}.toolbar .btn .toolbar-label{font-size:12px}}';
  document.head.append(style);
  applyToolbarIcons(document);
  applyToolIcons(document);
  const pageInput = document.getElementById('pageInput');
  if (pageInput && !pageInput.parentElement.querySelector('.toolbar-page-label')) {
    const pageLabel = document.createElement('span');
    pageLabel.className = 'toolbar-page-label';
    pageLabel.append(makeIcon('number', 'toolbar-icon-svg'), document.createTextNode('Page number'));
    pageInput.parentElement.insertBefore(pageLabel, pageInput);
  }
  new MutationObserver(records => records.forEach(record => {
    if (record.type === 'attributes') {
      if (record.target === document.body) applyToolbarIcons(document.getElementById('btnTheme'));
      return;
    }
    const target = record.target instanceof Element ? record.target : record.target.parentElement;
    if (target && target.matches('button[id]')) applyToolbarIcons(target);
    record.addedNodes.forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        applyToolbarIcons(node);
        applyToolIcons(node);
      }
    });
  })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
})();
