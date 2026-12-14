// @ts-check
/**
 * studioHelpModalView.js — Manual do Estudio, Guia de Atalhos (?) e Primeiros Passos (Sayr MicroLab v4.9.0)
 * 100% DOM API (zero innerHTML, zero emojis).
 */
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

const MANUAL_CHAPTERS = Object.freeze([
  { num: '01', titlePt: 'Palco & Piano Abstrato Arquitetonico', titleEn: 'Stage & Abstract Architectural Piano', bodyPt: 'O instrumento se adapta integralmente aos 16 temas (8 escuros + 8 claros), 16 motivos geometricos e 4 arquiteturas visuais. Alterne livremente entre 12-TET, 24-TET (quartos de tom), 32-TET (37.5c) e Grade Isomorfica de 32 pads.', bodyEn: 'The instrument adapts seamlessly across 16 themes, 16 motifs and 4 architectures. Switch freely between 12-TET, 24-TET, 32-TET and the 32-pad Isomorphic Grid.' },
  { num: '02', titlePt: 'Sobre a Escala, Campo Harmonico & Radar', titleEn: 'About Scale, Harmonic Field & Radar', bodyPt: 'O Pilar 1 reune o Dossie Grau-a-Grau clicavel, o Campo Harmonico com analise real da 3a e 5a no temperamento ativo, o Construtor de Acordes & Inversoes (Drop-2) e o Radar de Modulacao 360 com notas pivo.', bodyEn: 'Pillar 1 gathers the Degree-by-Degree Dossier, Harmonic Field with live 3rd/5th cents analysis, Chord Builder & Inversions (Drop-2) and the 360 Modulation Radar.' },
  { num: '03', titlePt: 'Grande Pauta Microtonal 24-TET', titleEn: '24-TET Microtonal Grand Staff', bodyPt: 'Ative "Pauta" na barra CLAREZA para exibir Claves de Sol e Fa vetoriais com acidentes automaticos de quarto de tom (semi-bemol / semi-sustenido) sincronizados as notas tocadas sem deslocar o piano.', bodyEn: 'Toggle "Staff" in the CLARITY bar to show vector Treble & Bass clefs with automatic quarter-tone accidentals synced live with zero layout shift.' },
  { num: '04', titlePt: 'Astrolabio 360, Acustica & Tonnetz', titleEn: '360 Astrolabe, Acoustics & Tonnetz', bodyPt: 'O Pilar 2 integra Astrolabio 360, Matriz de Batimentos (Hz), Curva de Dissonancia Plomp–Levelt, Circulo de Quintas Editavel, Comparador A vs. B (Komas 53-TET) e Serie Harmonica (1-16) + Rede Justa Tonnetz.', bodyEn: 'Pillar 2 integrates the 360 Astrolabe, Beating Matrix (Hz), Plomp–Levelt Curve, Editable Circle of Fifths, A vs. B Comparator (53-TET) and Harmonic Series + Just Tonnetz.' },
  { num: '05', titlePt: 'Estudo Curricular, SRS & Modo Professor', titleEn: 'Curriculum, SRS & Teacher Mode', bodyPt: 'O Pilar 3 oferece 15 licoes em 5 capitulos, Glossario de 16 termos, 10 experiencias Ouvir & Ver, Treinador Auditivo Microtonal com revisao espacada (SRS), Progressoes A/B e tarefas/relatorios .sayrpack.', bodyEn: 'Pillar 3 offers 15 structured lessons across 5 chapters, 16-term Glossary, 10 Listen & See demos, SRS Microtonal Ear Trainer, A/B Progressions and .sayrpack assignments/reports.' },
  { num: '06', titlePt: 'QWERTY Personalizado, Scala & MIDI/MPE', titleEn: 'Custom QWERTY, Scala & MIDI/MPE', bodyPt: 'Crie perfis proprios de teclado QWERTY com modo Learn clicando direto no piano, edite escalas Scala (.scl/.kbm), conecte USB/BLE MIDI e exporte sessoes portateis (.sayrpack e #s=...) para os estudios irmaos.', bodyEn: 'Create custom QWERTY profiles with click-to-learn on the piano, edit Scala (.scl/.kbm) scales, connect USB/BLE MIDI and share portable .sayrpack / #s=... sessions.' }
]);

const SHORTCUTS_LIST = Object.freeze([
  ['Cmd / Ctrl + K', 'Abrir Paleta de Comandos Rapidos', 'Open Quick Command Palette'],
  ['?', 'Abrir / Fechar Manual & Atalhos', 'Toggle Studio Manual & Shortcuts'],
  ['Esc', 'Fechar popover / modal ou sair do Modo Zen', 'Close popover / modal or exit Zen Mode'],
  ['[  /  ]', 'Transpor oitava do teclado (-12 / +12)', 'Transpose keyboard octave (-12 / +12)'],
  ['\\', 'Alternar comparacao A/B (Ativo vs. 12-TET)', 'Toggle A/B comparison (Active vs. 12-TET)'],
  ['Z..M / Q..U', 'Tocar notas no layout Piano 2 Fileiras', 'Play notes in 2-Row Piano layout'],
  ['1..9 / Q..O / A..L / Z..>', 'Tocar 36 passos no layout Continuo / Isomorfico / Custom', 'Play 36 steps in Continuous / Isomorphic / Custom']
]);

export function renderStudioHelpModal(backdrop, { state, setState, actions }) {
  if (!backdrop) return;
  const open = Boolean(state.helpModalOpen);
  backdrop.hidden = !open;
  if (!open) return;

  const isPt = state.lang === 'pt';
  const tab = state.helpModalTab || 'manual';

  if (!backdrop.dataset.boundClose) {
    backdrop.dataset.boundClose = '1';
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) setState({ helpModalOpen: false }, { skipSave: true });
    });
  }

  const dialog = el('div', 'help-modal-dialog');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', isPt ? 'Manual e Atalhos do Sayr MicroLab' : 'Sayr MicroLab Manual and Shortcuts');

  const head = el('div', 'help-modal-head');
  const titleBox = el('div', 'qwerty-leg-title-wrap');
  titleBox.append(
    el('span', 'qwerty-leg-badge', 'v4.9.0'),
    el('strong', 'qwerty-leg-name', isPt ? 'Guia do Estudio — Sayr MicroLab' : 'Studio Guide — Sayr MicroLab')
  );
  const closeBtn = el('button', 'cap-chip', isPt ? 'Fechar (Esc)' : 'Close (Esc)');
  closeBtn.id = 'btn-close-studio-help';
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => setState({ helpModalOpen: false }, { skipSave: true }));
  head.append(titleBox, closeBtn);

  const tabs = el('div', 'pillar-subtabs help-modal-tabs');
  for (const [id, lbl] of [
    ['manual', isPt ? 'Manual (6 Cap.)' : 'Manual (6 Ch.)'],
    ['shortcuts', isPt ? 'Atalhos (?)' : 'Shortcuts (?)'],
    ['onboarding', isPt ? 'Primeiros Passos' : 'Quick Start']
  ]) {
    const b = el('button', 'pillar-subtab-btn' + (tab === id ? ' is-active' : ''), lbl);
    b.type = 'button';
    b.dataset.helpTab = id;
    b.addEventListener('click', () => setState({ helpModalTab: id }, { skipSave: true }));
    tabs.append(b);
  }

  const body = el('div', 'help-modal-body');
  if (tab === 'manual') {
    const grid = el('div', 'glossary-grid');
    grid.id = 'help-manual-grid';
    for (const ch of MANUAL_CHAPTERS) {
      const card = el('div', 'curr-lesson-card');
      const top = el('div', 'radar-card-top');
      top.append(el('strong', '', isPt ? ch.titlePt : ch.titleEn), el('span', 'cap-badge', ch.num));
      card.append(top, el('p', 'pillar-preview-desc', isPt ? ch.bodyPt : ch.bodyEn));
      grid.append(card);
    }
    body.append(grid);
  } else if (tab === 'shortcuts') {
    const tbl = el('table', 'dossier-table');
    tbl.id = 'help-shortcuts-table';
    const tbody = document.createElement('tbody');
    for (const [key, ptTxt, enTxt] of SHORTCUTS_LIST) {
      const tr = document.createElement('tr');
      const kTd = document.createElement('td');
      kTd.append(el('span', 'cap-badge', key));
      tr.append(kTd, el('td', '', isPt ? ptTxt : enTxt));
      tbody.append(tr);
    }
    tbl.append(tbody);
    body.append(tbl);
  } else {
    const steps = [
      { title: isPt ? '1. Ouca a diferenca entre Meantone e 12-TET' : '1. Hear Meantone vs. 12-TET', btn: isPt ? 'Abrir Dossie & Campo Harmonico' : 'Open Dossier & Harmonic Field', fn: () => setState({ helpModalOpen: false, activePillar: 'dossier', dossierSubTab: 'overview', dockExpanded: true }, { skipSave: true }) },
      { title: isPt ? '2. Ative a Grande Pauta 24-TET com Maqam Rast' : '2. Enable 24-TET Staff with Maqam Rast', btn: isPt ? 'Testar Maqam Rast + Pauta' : 'Try Maqam Rast + Staff', fn: () => { setState({ helpModalOpen: false }, { skipSave: true }); actions.applyCurriculumPreset({ temperamentId: 'arabic_24tet', rootPc: 0, scaleId: 'maqam_rast', showStaff: true, demoMidis: [60, 62, 64, 65, 67] }); } },
      { title: isPt ? '3. Explore a Serie Harmonica & Rede Justa Tonnetz' : '3. Explore Harmonic Series & Just Tonnetz', btn: isPt ? 'Abrir Serie Harmonica' : 'Open Harmonic Series', fn: () => setState({ helpModalOpen: false, activePillar: 'acoustics', acousticsSubTab: 'harmonics', dockExpanded: true }, { skipSave: true }) },
      { title: isPt ? '4. Siga o Curriculo de 15 Licoes de Teoria' : '4. Follow the 15-Lesson Theory Curriculum', btn: isPt ? 'Abrir Curriculo' : 'Open Curriculum', fn: () => setState({ helpModalOpen: false, activePillar: 'study', studySubTab: 'curriculum', dockExpanded: true }, { skipSave: true }) }
    ];
    const grid = el('div', 'glossary-grid');
    grid.id = 'help-onboarding-grid';
    for (const s of steps) {
      const card = el('div', 'curr-lesson-card');
      const b = el('button', 'cap-btn-accent', s.btn);
      b.type = 'button';
      b.addEventListener('click', s.fn);
      card.append(el('strong', '', s.title), el('div', 'cap-action-row'));
      card.lastChild.append(b);
      grid.append(card);
    }
    body.append(grid);
  }

  dialog.append(head, tabs, body);
  backdrop.replaceChildren(dialog);
}
