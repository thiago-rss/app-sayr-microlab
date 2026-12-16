// @ts-check
/**
 * headerAndPopoversView.js — Cabecalho Editorial, Split Play, Galeria 16 Temas, Menu 4 Zonas e Paleta Cmd+K
 * Sayr MicroLab v4.0.0 · 100% DOM API (zero innerHTML, zero emojis)
 */
import { ARCHITECTURES, THEMES, getThemeById } from '../core/themes.js';
import { createThemeBrandMedallionSvg, createThemeMotifBadgeSvg } from '../core/themeGraphics.js';
import { createSvgIcon } from '../core/svgIcons.js';
import { VALID_LANGS, getCopy } from '../core/v4I18n.js';
import { buildSisterStudioUrl } from '../core/sisterStudioLinks.js';
import { MICROLAB_TEMPERAMENTS } from '../theory/temperamentCatalogV4.js';
import { KEYBOARD_ARTISTIC_FORMS } from './keyboardArtisticForms.js';
import { MODALITY_SCALES } from '../theory/modalityCatalog.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function mountHeaderAndPopovers({ getState, setState, actions }) {
  // Hydrate header button SVG icons once
  const btnPlay = document.getElementById('btn-play-scale');
  if (btnPlay && !btnPlay.querySelector('svg')) {
    btnPlay.prepend(createSvgIcon('play', 12, 'sayr-ico'));
  }
  const btnCaret = document.getElementById('btn-audio-split-caret');
  if (btnCaret && !btnCaret.querySelector('svg')) {
    btnCaret.replaceChildren(createSvgIcon('chevronDown', 13, 'sayr-ico'));
  }
  const iconTargets = [
    ['btn-zen-mode', 'eye'],
    ['btn-cmd-palette', 'command'],
    ['btn-toggle-themes', 'palette'],
    ['btn-header-menu', 'menu']
  ];
  for (const [id, ico] of iconTargets) {
    const b = document.getElementById(id);
    if (b) b.replaceChildren(createSvgIcon(ico, 17, 'sayr-ico'));
  }

  const togglePopover = (key) => {
    const st = getState();
    setState({ openPopover: st.openPopover === key ? null : key }, { skipSave: true });
  };

  btnPlay?.addEventListener('click', () => actions.playActiveScale());
  btnCaret?.addEventListener('click', (ev) => { ev.stopPropagation(); togglePopover('split'); });
  document.getElementById('btn-toggle-themes')?.addEventListener('click', (ev) => { ev.stopPropagation(); togglePopover('themes'); });
  document.getElementById('btn-header-menu')?.addEventListener('click', (ev) => { ev.stopPropagation(); togglePopover('menu'); });
  document.getElementById('btn-zen-mode')?.addEventListener('click', () => setState({ zenMode: !getState().zenMode, openPopover: null }, { skipSave: true }));
  document.getElementById('btn-exit-zen')?.addEventListener('click', () => setState({ zenMode: false }, { skipSave: true }));
  document.getElementById('btn-cmd-palette')?.addEventListener('click', (ev) => { ev.stopPropagation(); togglePopover('palette'); });

  // Split Play Popover actions
  const splitItems = [
    { id: 'btn-split-scale', label: 'Ouvir Escala Ativa', fn: () => actions.playActiveScale() },
    { id: 'btn-split-chord', label: 'Tocar Acorde Ativo', fn: () => actions.playActiveChord(false) },
    { id: 'btn-split-arp', label: 'Arpejar Acorde', fn: () => actions.playActiveChord(true) },
    { sep: true },
    { id: 'btn-split-drone', label: 'Drone Modal (1+5)', fn: () => actions.toggleDrone() },
    { id: 'btn-split-ab', label: 'Alternar A/B (12-TET)', fn: () => setState({ compareEqual12Tet: !getState().compareEqual12Tet }) },
    { id: 'btn-split-sustain', label: 'Sustain (Hold)', fn: () => actions.toggleSustain() },
    { sep: true },
    { id: 'btn-split-panic', label: 'Panic Stop', danger: true, fn: () => actions.panicStop() }
  ];
  const splitPop = document.getElementById('audio-split-popover');
  if (splitPop) {
    const frag = document.createDocumentFragment();
    for (const it of splitItems) {
      if (it.sep) { frag.append(el('div', 'popover-sep')); continue; }
      const b = el('button', 'pop-action-btn' + (it.danger ? ' is-danger' : ''), it.label);
      b.type = 'button';
      b.id = it.id;
      b.addEventListener('click', () => {
        setState({ openPopover: null }, { skipSave: true });
        it.fn();
      });
      frag.append(b);
    }
    splitPop.replaceChildren(frag);
  }

  // Command Palette (Cmd+K)
  const palBackdrop = document.getElementById('cmd-palette-backdrop');
  const palInput = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-cmd-search'));
  const palList = document.getElementById('cmd-palette-list');

  const renderPaletteItems = (query = '') => {
    if (!palList) return;
    const q = String(query || '').trim().toLowerCase();
    const st = getState();
    const isPt = st.lang === 'pt';
    const entries = [
      { label: isPt ? 'Ouvir Escala Ativa' : 'Play Active Scale', tag: 'Audio', fn: () => actions.playActiveScale() },
      { label: isPt ? 'Alternar A/B (12-TET)' : 'Toggle A/B (12-TET)', tag: 'Tuning', fn: () => setState({ compareEqual12Tet: !getState().compareEqual12Tet }) },
      { label: isPt ? 'Expandir Dossie & Campo Harmonico' : 'Open Dossier & Harmonic Field', tag: 'Theory', fn: () => setState({ activePillar: 'dossier', dockExpanded: true }, { skipSave: true }) },
      { label: isPt ? 'Abrir Astrolabio & Acustica' : 'Open Astrolabe & Acoustics', tag: 'Acoustics', fn: () => setState({ activePillar: 'acoustics', dockExpanded: true }, { skipSave: true }) },
      { label: isPt ? 'Serie Harmonica & Rede Justa (Tonnetz)' : 'Harmonic Series & Just Tonnetz', tag: 'Acoustics', fn: () => setState({ activePillar: 'acoustics', acousticsSubTab: 'harmonics', dockExpanded: true }, { skipSave: true }) },
      { label: isPt ? 'Alternar Modo Zen' : 'Toggle Zen Mode', tag: 'View', fn: () => setState({ zenMode: !getState().zenMode }, { skipSave: true }) },
      { label: isPt ? 'Alternar Estilo Escultorico do Teclado' : 'Cycle Sculptural Keyboard Style', tag: 'Design', fn: () => { const st = getState(); const i = KEYBOARD_ARTISTIC_FORMS.findIndex((x) => x.id === st.sculptFormId); setState({ sculptFormId: KEYBOARD_ARTISTIC_FORMS[(i + 1) % KEYBOARD_ARTISTIC_FORMS.length].id }); } },
      { label: isPt ? 'Curriculo de Teoria (15 Licoes)' : 'Music Theory Curriculum (15 Lessons)', tag: 'Study', fn: () => setState({ activePillar: 'study', studySubTab: 'curriculum', dockExpanded: true }, { skipSave: true }) },
      { label: isPt ? 'Glossario Teorico & Microtonal' : 'Music Theory Glossary', tag: 'Study', fn: () => setState({ activePillar: 'study', studySubTab: 'glossary', dockExpanded: true }, { skipSave: true }) },
      { label: isPt ? 'Modo Professor & Aluno (.sayrpack)' : 'Teacher & Student Mode (.sayrpack)', tag: 'Study', fn: () => setState({ activePillar: 'study', studySubTab: 'teacher', dockExpanded: true }, { skipSave: true }) },
      { label: isPt ? 'Manual do Estudio & Atalhos (?)' : 'Studio Manual & Shortcuts (?)', tag: 'Help', fn: () => setState({ helpModalOpen: true, helpModalTab: 'manual' }, { skipSave: true }) },
      ...MICROLAB_TEMPERAMENTS.map((t) => ({
        label: (isPt ? t.namePt : t.nameEn),
        tag: 'Temperament',
        fn: () => setState({ temperamentId: t.id, compareEqual12Tet: false })
      })),
      ...MODALITY_SCALES.slice(0, 14).map((s) => ({
        label: (isPt ? s.namePt : s.nameEn),
        tag: 'Scale',
        fn: () => setState({ modalityScaleId: s.id, modalityTab: 'scales', scaleHighlightOn: s.id !== 'chromatic_all' })
      })),
      ...THEMES.map((th) => ({
        label: (isPt ? th.namePt : th.nameEn),
        tag: 'Theme',
        fn: () => setState({ themeId: th.id })
      }))
    ];
    const filtered = entries.filter((x) => !q || x.label.toLowerCase().includes(q) || x.tag.toLowerCase().includes(q)).slice(0, 18);
    const frag = document.createDocumentFragment();
    for (const item of filtered) {
      const b = el('button', 'cmd-pal-item');
      b.type = 'button';
      b.append(el('span', 'cmd-pal-label', item.label), el('span', 'cmd-pal-tag', item.tag));
      b.addEventListener('click', () => {
        setState({ openPopover: null }, { skipSave: true });
        item.fn();
      });
      frag.append(b);
    }
    palList.replaceChildren(frag);
  };

  palInput?.addEventListener('input', () => renderPaletteItems(palInput.value));
  document.getElementById('btn-cmd-close')?.addEventListener('click', () => setState({ openPopover: null }, { skipSave: true }));
  palBackdrop?.addEventListener('click', (ev) => {
    if (ev.target === palBackdrop) setState({ openPopover: null }, { skipSave: true });
  });

  // Global keyboard shortcuts (Esc & Cmd+K) + click outside
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && getState().helpModalOpen) {
      setState({ helpModalOpen: false }, { skipSave: true });
    } else if (ev.key === 'Escape' && getState().openPopover) {
      setState({ openPopover: null }, { skipSave: true });
    } else if (ev.key === 'Escape' && getState().zenMode) {
      setState({ zenMode: false }, { skipSave: true });
    } else if (ev.key === '?' && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !(ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement || ev.target instanceof HTMLTextAreaElement)) {
      ev.preventDefault();
      setState({ helpModalOpen: !getState().helpModalOpen, openPopover: null }, { skipSave: true });
    } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      togglePopover('palette');
    }
  });
  document.addEventListener('click', (ev) => {
    const open = getState().openPopover;
    if (!open || open === 'palette') return;
    if (!(ev.target instanceof Node)) return;
    const inside = [
      'audio-split-capsule',
      'theme-drawer',
      'header-menu-popover',
      'atelier-controls-popover',
      'atelier-cmd-bar'
    ].some((id) => document.getElementById(id)?.contains(ev.target));
    if (!inside) setState({ openPopover: null }, { skipSave: true });
  });

  return function renderHeaderAndPopovers(state) {
    const c = getCopy(state.lang);
    const th = getThemeById(state.themeId);
    const isPt = state.lang === 'pt';

    const kEl = document.getElementById('lbl-kicker');
    if (kEl) kEl.textContent = c.kicker;
    const playLbl = document.getElementById('lbl-play-scale');
    if (playLbl) playLbl.textContent = c.playScale;

    // Medallion (updates whenever theme changes)
    const medSlot = document.getElementById('micro-medallion-slot');
    if (medSlot && medSlot.dataset.renderedTheme !== th.id) {
      medSlot.replaceChildren(createThemeBrandMedallionSvg(th.id, th.accentGold || ''));
      medSlot.dataset.renderedTheme = th.id;
    }

    // Localize Split Play labels in all 6 languages
    if (splitPop) {
      splitPop.hidden = state.openPopover !== 'split';
      const sMap = [
        ['btn-split-scale', c.splitPlayScale],
        ['btn-split-chord', c.splitPlayChord],
        ['btn-split-arp', c.splitArpChord],
        ['btn-split-drone', c.splitDrone],
        ['btn-split-ab', c.splitAb],
        ['btn-split-sustain', c.splitSustain],
        ['btn-split-panic', c.splitPanic]
      ];
      for (const [sid, txt] of sMap) {
        const sb = document.getElementById(sid);
        if (sb) sb.textContent = txt;
      }
    }
    btnCaret?.setAttribute('aria-expanded', String(state.openPopover === 'split'));

    const themeDrawer = document.getElementById('theme-drawer');
    if (themeDrawer) themeDrawer.hidden = state.openPopover !== 'themes';
    document.getElementById('btn-toggle-themes')?.setAttribute('aria-expanded', String(state.openPopover === 'themes'));

    const menuPop = document.getElementById('header-menu-popover');
    if (menuPop) menuPop.hidden = state.openPopover !== 'menu';
    document.getElementById('btn-header-menu')?.setAttribute('aria-expanded', String(state.openPopover === 'menu'));

    if (palBackdrop) {
      const wasHidden = palBackdrop.hidden;
      palBackdrop.hidden = state.openPopover !== 'palette';
      if (wasHidden && !palBackdrop.hidden) {
        if (palInput) { palInput.value = ''; palInput.focus(); }
        renderPaletteItems('');
      }
    }

    // Render 16-Theme Gallery Popover
    if (themeDrawer) {
      const frag = document.createDocumentFragment();
      const archWrap = el('div', 'theme-arch-section');
      archWrap.append(el('div', 'pop-section-label', c.archLabel));
      const archRow = el('div', 'arch-chip-row');
      archRow.id = 'arch-row';
      for (const a of ARCHITECTURES) {
        const active = a.id === state.archId;
        const b = el('button', 'arch-chip' + (active ? ' is-active' : ''), isPt ? a.labelPt : a.labelEn);
        b.type = 'button';
        b.dataset.arch = a.id;
        b.setAttribute('aria-pressed', String(active));
        b.addEventListener('click', () => setState({ archId: a.id }));
        archRow.append(b);
      }
      archWrap.append(archRow);
      frag.append(archWrap);

      const gridRoot = el('div', 'theme-groups-stack');
      gridRoot.id = 'theme-grid';
      const buildGroup = (title, list) => {
        const g = el('div', 'theme-group');
        g.append(el('div', 'pop-section-label', title));
        const grid = el('div', 'theme-grid-2col');
        for (const item of list) {
          const active = item.id === th.id;
          const card = el('button', 'sayr-theme-card' + (active ? ' is-active' : ''));
          card.type = 'button';
          card.dataset.themeId = item.id;
          card.dataset.scheme = item.scheme || 'dark';
          card.setAttribute('aria-pressed', String(active));

          const emb = el('span', 'sayr-theme-emblem');
          emb.style.color = item.accentGold || '';
          emb.style.background = item.bgElevated || item.bgPanel || '';
          emb.style.borderColor = item.borderSubtle || '';
          emb.append(createThemeMotifBadgeSvg(item.motifId));

          const meta = el('span', 'sayr-theme-meta');
          const full = (isPt ? item.namePt : item.nameEn) || item.id;
          meta.append(
            el('strong', 'sayr-theme-name', full.split('·')[0].trim()),
            el('span', 'sayr-theme-sub', (isPt ? item.ornamentTagPt : item.ornamentTagEn) || '')
          );
          const swRow = el('span', 'sayr-theme-swatches');
          for (const hex of (item.swatches || []).slice(0, 4)) {
            const pip = el('span', 'sayr-swatch-pip');
            pip.style.background = hex;
            swRow.append(pip);
          }
          meta.append(swRow);
          card.append(emb, meta);
          card.addEventListener('click', () => setState({ themeId: item.id }));
          grid.append(card);
        }
        g.append(grid);
        return g;
      };
      gridRoot.append(
        buildGroup(c.darkThemes, THEMES.filter((x) => x.scheme === 'dark')),
        buildGroup(c.lightThemes, THEMES.filter((x) => x.scheme === 'light'))
      );
      frag.append(gridRoot);
      themeDrawer.replaceChildren(frag);
    }

    // Render 4-Zone Canonical Unified Menu
    if (menuPop) {
      const frag = document.createDocumentFragment();

      // Zone 1: Language 6-pill bar
      const z1 = el('div', 'menu-zone');
      z1.dataset.menuZone = 'lang';
      z1.append(el('span', 'pop-section-label', c.menuLang));
      const langRow = el('div', 'menu-lang-bar');
      for (const lg of VALID_LANGS) {
        const b = el('button', 'menu-lang-pill' + (lg === state.lang ? ' is-active' : ''), lg.toUpperCase());
        b.type = 'button';
        b.dataset.lang = lg;
        b.setAttribute('aria-pressed', String(lg === state.lang));
        b.addEventListener('click', () => setState({ lang: lg }));
        langRow.append(b);
      }
      z1.append(langRow);

      // Zone 2: Visual & Session
      const z2 = el('div', 'menu-zone');
      z2.dataset.menuZone = 'session';
      z2.append(el('span', 'pop-section-label', c.menuSession));
      const MENU_ACCESS_COPY = {
        pt: { cb: 'Formas & Daltonismo', resume: 'Reativar Áudio (iOS / Safari)' },
        en: { cb: 'Shapes & Colorblind', resume: 'Resume Audio (iOS / Safari)' },
        es: { cb: 'Formas y Daltonismo', resume: 'Reactivar Audio (iOS / Safari)' },
        fr: { cb: 'Formes & Daltonisme', resume: 'Réactiver Audio (iOS / Safari)' },
        ar: { cb: 'الأشكال وعمى الألوان', resume: 'إعادة تفعيل الصوت' },
        tr: { cb: 'Şekiller ve Renk Körlüğü', resume: 'Sesi Yeniden Başlat' }
      };
      const ac = MENU_ACCESS_COPY[state.lang] || MENU_ACCESS_COPY.en;
      const cbBtn = el('button', 'pop-action-btn' + (state.colorblindMode ? ' is-active' : ''), ac.cb + ': ' + (state.colorblindMode ? 'ON' : 'OFF'));
      cbBtn.type = 'button';
      cbBtn.addEventListener('click', () => setState({ colorblindMode: !state.colorblindMode }));
      const syncBtn = el('button', 'pop-action-btn' + (state.syncLiveEnabled !== false ? ' is-active' : ''), c.syncLiveLabel + ': ' + (state.syncLiveEnabled !== false ? 'ON' : 'OFF'));
      syncBtn.type = 'button';
      syncBtn.addEventListener('click', () => actions.toggleSyncLive());
      const panicBtn = el('button', 'pop-action-btn', c.splitPanic);
      panicBtn.type = 'button';
      panicBtn.addEventListener('click', () => { actions.panicStop(); setState({ openPopover: null }, { skipSave: true }); });
      const resumeAudioBtn = el('button', 'pop-action-btn', ac.resume);
      resumeAudioBtn.type = 'button';
      resumeAudioBtn.id = 'btn-menu-resume-audio';
      resumeAudioBtn.addEventListener('click', () => {
        if (typeof actions.resumeAudio === 'function') actions.resumeAudio();
        else actions.panicStop();
        setState({ openPopover: null }, { skipSave: true });
      });
      z2.append(cbBtn, syncBtn, resumeAudioBtn, panicBtn);

      // Zone 3: Studio & Theory (2-col grid)
      const z3 = el('div', 'menu-zone');
      z3.dataset.menuZone = 'help';
      z3.append(el('span', 'pop-section-label', c.menuHelp));
      const helpGrid = el('div', 'menu-grid-2col');
      const mkQuick = (lbl, pillar) => {
        const b = el('button', 'menu-tile-btn', lbl);
        b.type = 'button';
        b.addEventListener('click', () => setState({ activePillar: pillar, dockExpanded: true, openPopover: null }, { skipSave: true }));
        return b;
      };
      helpGrid.append(
        mkQuick(c.pillarDossier, 'dossier'),
        mkQuick(c.pillarAcoustics, 'acoustics'),
        mkQuick(c.pillarStudy, 'study'),
        mkQuick(c.tools, 'tools')
      );
      const bHelp = el('button', 'pop-action-btn menu-help-trigger', c.menuManualBtn);
      bHelp.id = 'btn-open-studio-help';
      bHelp.type = 'button';
      bHelp.addEventListener('click', () => setState({ helpModalOpen: true, helpModalTab: 'manual', openPopover: null }, { skipSave: true }));
      z3.append(helpGrid, bHelp);

      // Zone 4: Sayr Audio Labs Hub (1-line 4 pills)
      const z4 = el('div', 'menu-zone');
      z4.dataset.menuZone = 'hub';
      z4.append(el('span', 'pop-section-label', c.menuHub));
      const hubRow = el('div', 'menu-hub-row');
      const hubLinks = [
        { label: 'Oud', href: buildSisterStudioUrl('oud', state) },
        { label: 'FretLab', href: buildSisterStudioUrl('fretlab', state) },
        { label: 'Melograph', href: buildSisterStudioUrl('melograph', state) },
        { label: 'Hub', href: 'https://thiago-rss.github.io/sayr-audio-labs/', accent: true }
      ];
      for (const h of hubLinks) {
        const a = el('a', 'menu-hub-pill' + (h.accent ? ' is-accent' : ''), h.label);
        a.href = h.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        hubRow.append(a);
      }
      z4.append(hubRow);

      frag.append(z1, z2, z3, z4);
      menuPop.replaceChildren(frag);
    }
  };
}
