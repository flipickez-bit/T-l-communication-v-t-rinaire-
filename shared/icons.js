/* Géométrie d'icônes 24×24. Le style (épaisseur, terminaisons, remplissage)
   est défini par chaque concept en CSS : --icsw, --iccap, --icjoin, .f (formes remplissables). */
(function () {
  const I = {
    home: '<path class="f" d="M5 9.5V20h5v-6h4v6h5V9.5L12 4z"/><path d="M3 11 12 3.5l9 7.5"/>',
    search: '<circle class="f" cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    pin: '<path class="f" d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    calendar: '<rect class="f" x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    chat: '<path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.2A2.5 2.5 0 0 1 4 13.5z"/>',
    paw: '<circle class="f" cx="6.5" cy="10" r="1.9"/><circle class="f" cx="10" cy="6" r="1.9"/><circle class="f" cx="14.5" cy="6" r="1.9"/><circle class="f" cx="18" cy="10" r="1.9"/><path class="f" d="M7.5 17c0-2.8 2.2-5.5 4.8-5.5s4.8 2.7 4.8 5.5c0 1.8-1.3 2.8-2.7 2.8-1.1 0-1.4-.7-2.1-.7s-1 .7-2.1.7C8.8 19.8 7.5 18.8 7.5 17z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    camera: '<path class="f" d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8L10 3.5h4L15.7 6h1.8A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
    video: '<rect class="f" x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/>',
    image: '<rect class="f" x="3.5" y="4" width="17" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="m20.5 16-5-5-9 9"/>',
    send: '<path class="f" d="M21 3 14.5 21l-4.5-7-7-4.5z"/><path d="M21 3 10 14"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    down: '<path d="m5 9 7 7 7-7"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    'arrow-up-right': '<path d="M7 17 17 7M8 7h9v9"/>',
    star: '<path class="f" d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    clock: '<circle class="f" cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    phone: '<path class="f" d="M5 4h3.5l1.5 4.5-2 1.5a11 11 0 0 0 6 6l1.5-2 4.5 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    alert: '<path class="f" d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.1"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    'check-circle': '<circle class="f" cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
    heart: '<path class="f" d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
    bell: '<path class="f" d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5h4"/>',
    user: '<circle class="f" cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
    users: '<circle class="f" cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c1.8.8 3 2.5 3.5 5.2"/>',
    filter: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle class="f" cx="16" cy="7" r="2"/><circle class="f" cx="10" cy="17" r="2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle class="f" cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.1"/>',
    shield: '<path class="f" d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    syringe: '<path class="f" d="m15 4.5 4.5 4.5-9.5 9.5H5.5V14z"/><path d="m13 2.5 8.5 8.5M17.5 2.5l4 4M5.5 18.5 2.5 21.5M11 8.5l2 2M8.5 11l2 2"/>',
    stetho: '<path d="M6 3v5a4 4 0 0 0 8 0V3"/><path d="M10 12v2.5a5 5 0 0 0 10 0V13"/><circle class="f" cx="20" cy="11" r="2"/>',
    file: '<path class="f" d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
    mic: '<rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    nav: '<path class="f" d="M3.5 11 20.5 3.5 13 20.5l-2-7.5z"/>',
    clinic: '<path class="f" d="M4 21V8l8-5 8 5v13z"/><path d="M10 21v-5h4v5M12 8.5v5M9.5 11h5"/>',
    map: '<path class="f" d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
    list: '<path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20"/><circle cx="4.5" cy="6.5" r=".9"/><circle cx="4.5" cy="12" r=".9"/><circle cx="4.5" cy="17.5" r=".9"/>',
    grid: '<rect class="f" x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect class="f" x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect class="f" x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect class="f" x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    weight: '<rect class="f" x="3.5" y="4" width="17" height="16.5" rx="3"/><path d="M8 9.5a5 5 0 0 1 8 0l-2.5 2.5h-3z"/>',
    share: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12"/>',
    bookmark: '<path class="f" d="M6.5 3.5h11v17L12 16.5 6.5 20.5z"/>',
    attach: '<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.2a1.7 1.7 0 0 1-2.4-2.4L15 7"/>',
    pill: '<rect class="f" x="2.8" y="8.5" width="18.4" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m8.8 8.8 6.4 6.4"/>',
    leaf: '<path class="f" d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15z"/><path d="M5 19 13 11"/>',
    sparkle: '<path class="f" d="M12 3c.8 4.5 2.5 6.2 7 7-4.5.8-6.2 2.5-7 7-.8-4.5-2.5-6.2-7-7 4.5-.8 6.2-2.5 7-7z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    edit: '<path class="f" d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    history: '<path d="M3.5 12A8.5 8.5 0 1 0 6 6"/><path d="M3.5 4v4h4M12 7.5V12l3 2"/>',
    thermo: '<path class="f" d="M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v6"/>',
    lock: '<rect class="f" x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    play: '<path class="f" d="M8 5.5v13l10.5-6.5z"/>',
    siren: '<path class="f" d="M6 18v-6a6 6 0 0 1 12 0v6z"/><path d="M4 21h16M12 2.5v1.5M4.2 5.2l1 1M19.8 5.2l-1 1M12 9.5v4"/>',
    euro: '<path d="M17.5 6.5a6.5 6.5 0 1 0 0 11"/><path d="M4.5 10.5h9M4.5 13.5h9"/>',
    globe: '<circle class="f" cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5z"/>',
    tooth: '<path class="f" d="M7 3.5c-2 0-3.5 1.7-3.5 4 0 3 1.5 4 2 7 .4 2.6.8 6 2.3 6 1.8 0 1.6-5.5 4.2-5.5s2.4 5.5 4.2 5.5c1.5 0 1.9-3.4 2.3-6 .5-3 2-4 2-7 0-2.3-1.5-4-3.5-4-2 0-3 1-5 1s-3-1-5-1z"/>',
    ear: '<path class="f" d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 .5"/><path d="M10 9a2 2 0 0 1 4 0c0 1.5-1.5 2-1.5 3"/>',
    bandage: '<rect class="f" x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M10.5 10.5h.01M13.5 13.5h.01M10.5 13.5h.01M13.5 10.5h.01"/>',
    stomach: '<path class="f" d="M9 3v4c0 2-3 2.5-3 6.5A6.5 6.5 0 0 0 12.5 20h1A5.5 5.5 0 0 0 19 14.5c0-3-2-4.5-4.5-4.5S12 11 12 8V3"/>',
    brain: '<path class="f" d="M12 5a3 3 0 0 0-5.5-1.5A3 3 0 0 0 4 8a3 3 0 0 0 0 5 3 3 0 0 0 2.5 4.5A3 3 0 0 0 12 19zM12 5a3 3 0 0 1 5.5-1.5A3 3 0 0 1 20 8a3 3 0 0 1 0 5 3 3 0 0 1-2.5 4.5A3 3 0 0 1 12 19z"/>',
    eye: '<path class="f" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    moon: '<path class="f" d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    sun: '<circle class="f" cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    activity: '<path d="M3 12h4l2.5-6 5 12 2.5-6h4"/>',
    flag: '<path class="f" d="M5 21V4h11l-2 4 2 4H5"/>',
    route: '<circle class="f" cx="6" cy="18" r="2.5"/><circle class="f" cx="18" cy="6" r="2.5"/><path d="M8.5 18H16a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7.5"/>'
  };
  window.ICONS = I;
  window.renderIcons = function (root) {
    (root || document).querySelectorAll('i[data-i]').forEach(function (el) {
      const n = el.getAttribute('data-i');
      if (!I[n]) { console.warn('icône inconnue', n); return; }
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 24 24');
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('class', 'ic ic-' + n + (el.className ? ' ' + el.className : ''));
      s.innerHTML = I[n];
      el.replaceWith(s);
    });
  };
})();
