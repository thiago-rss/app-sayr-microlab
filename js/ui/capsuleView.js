// @ts-check
/**
 * capsuleView.js — Controlador modular da Capsula de 4 Menus (Sayr MicroLab v3.3.0)
 */
import {
  MODALITY_SCALES,
  MODALITY_CHORDS,
  getModalityScaleById,
  getModalityChordById,
  buildChordPlaybackMidis,
  buildOrientalOffsetsForScale
} from '../theory/modalityCatalog.js';
import { RHYTHM_PATTERNS, MicroRhythmEngine } from '../audio/rhythmEngine.js';

export function mountStudioCapsule(ctx) {
  const {
    state,
    synth,
    cmdPopover,
    cmdSegBtns,
    closeCmdPopover,
    closeThemePopover,
    closeMenuPopover,
    recomputeTuningTable,
    renderAll,
    renderStageKeyboard,
    updateAtelierChrome,
    focusAtelierCompartment,
    triggerNoteOn,
    triggerNoteOff
  } = ctx;

  const populateModalitySelects = (searchQuery = '') => {
    const selSc = document.getElementById('sel-modality-scale');
    if (selSc) {
      const q = String(searchQuery || '').trim().toLowerCase();
      const groups = [
        { id: 'western', label: state.lang === 'pt' ? 'Modos Ocidentais' : 'Western Modes' },
        { id: 'maqam', label: 'Maqamat (24-TET)' },
        { id: 'pentatonic', label: state.lang === 'pt' ? 'Pentatonicas' : 'Pentatonic' },
        { id: 'symmetric', label: state.lang === 'pt' ? 'Simetricas & Livre' : 'Symmetric & Free' }
      ];
      const frag = document.createDocumentFragment();
      for (const g of groups) {
        const list = MODALITY_SCALES.filter((s) => s.family === g.id && (!q || s.namePt.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)));
        if (!list.length) continue;
        const og = document.createElement('optgroup');
        og.label = g.label;
        for (const s of list) {
          const opt = document.createElement('option');
          opt.value = s.id;
          opt.textContent = state.lang === 'pt' ? s.namePt : s.nameEn;
          if (s.id === state.modalityScaleId) opt.selected = true;
          og.append(opt);
        }
        frag.append(og);
      }
      selSc.replaceChildren(frag);
    }

    const selCh = document.getElementById('sel-modality-chord');
    if (selCh && selCh.children.length === 0) {
      const frag = document.createDocumentFragment();
      for (const ch of MODALITY_CHORDS) {
        const opt = document.createElement('option');
        opt.value = ch.id;
        opt.textContent = (ch.symbol || 'maj') + ' - ' + (state.lang === 'pt' ? ch.namePt : ch.nameEn);
        if (ch.id === state.modalityChordId) opt.selected = true;
        frag.append(opt);
      }
      selCh.replaceChildren(frag);
    }

    const selPat = document.getElementById('sel-metro-meter');
    if (selPat && selPat.children.length === 0) {
      const frag = document.createDocumentFragment();
      for (const p of RHYTHM_PATTERNS) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = state.lang === 'pt' ? p.labelPt : p.labelEn;
        if (p.id === state.metroMeter) opt.selected = true;
        frag.append(opt);
      }
      selPat.replaceChildren(frag);
    }
  };

  const renderBeatDots = (activeBeat, total, strokes = []) => {
    const slot = document.getElementById('metro-beat-dots');
    if (!slot) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i += 1) {
      const st = strokes[i] || (i === 0 ? 'D' : 'T');
      const dot = document.createElement('span');
      dot.className = 'atelier-metro-dot'
        + (st === 'D' ? ' is-accent' : '')
        + (st === '-' ? ' is-rest' : '')
        + (i === activeBeat ? ' is-beat' : '');
      frag.append(dot);
    }
    slot.replaceChildren(frag);
  };

  const rhythm = new MicroRhythmEngine({
    getContext: () => synth.ensureContext(),
    getVolume: () => state.masterVolume,
    onBeat: (idx, total) => renderBeatDots(idx, total, rhythm.getPattern().steps)
  });

  populateModalitySelects();
  renderBeatDots(-1, rhythm.getPattern().steps.length, rhythm.getPattern().steps);

  cmdSegBtns.forEach((segBtn) => {
    segBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const seg = segBtn.getAttribute('data-cmd-seg');
      if (!cmdPopover) return;
      const alreadyOpen = !cmdPopover.hidden && segBtn.getAttribute('aria-expanded') === 'true';
      closeThemePopover();
      closeMenuPopover();
      if (alreadyOpen) {
        closeCmdPopover();
      } else {
        cmdPopover.setAttribute('data-active-group', seg || 'tuning');
        cmdPopover.hidden = false;
        cmdSegBtns.forEach((b) => b.setAttribute('aria-expanded', String(b === segBtn)));
        const focusId = seg === 'tuning' ? 'sel-temperament'
          : seg === 'modality' ? 'sel-modality-scale'
          : seg === 'keyboard' ? 'sel-visual-kb'
          : 'sel-timbre';
        document.getElementById(focusId)?.focus();
      }
    });
  });

  document.getElementById('btn-close-cmd-popover')?.addEventListener('click', () => closeCmdPopover());

  document.querySelectorAll('[data-quick-temp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-quick-temp');
      const sel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-temperament'));
      if (sel && id) {
        sel.value = id;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  });
  document.querySelectorAll('[data-quick-a4]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hz = btn.getAttribute('data-quick-a4');
      const sel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-a4'));
      if (sel && hz) {
        sel.value = hz;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  });
  document.getElementById('btn-toggle-finetune')?.addEventListener('click', (ev) => {
    const body = document.getElementById('finetune-accordion-body');
    const trigger = /** @type {HTMLElement} */ (ev.currentTarget);
    if (!body) return;
    const willOpen = body.hidden;
    body.hidden = !willOpen;
    trigger.setAttribute('aria-expanded', String(willOpen));
  });
  document.getElementById('rng-finetune-cents')?.addEventListener('input', (ev) => {
    const val = Number(/** @type {HTMLInputElement} */ (ev.target).value) || 0;
    state.fineTuneCents = Math.max(-50, Math.min(50, val));
    recomputeTuningTable();
    renderAll();
  });
  document.getElementById('btn-finetune-reset')?.addEventListener('click', () => {
    state.fineTuneCents = 0;
    recomputeTuningTable();
    renderAll();
  });

  document.querySelectorAll('#atelier-controls-popover [data-modality-tab]').forEach((tBtn) => {
    tBtn.addEventListener('click', () => {
      const tab = tBtn.getAttribute('data-modality-tab') || 'scales';
      state.modalityTab = tab;
      document.querySelectorAll('#atelier-controls-popover [data-modality-tab]').forEach((b) => {
        const act = b === tBtn;
        b.classList.toggle('is-active', act);
        b.setAttribute('aria-selected', String(act));
      });
      for (const paneId of ['modality-pane-scales', 'modality-pane-modes', 'modality-pane-chords']) {
        const el = document.getElementById(paneId);
        if (el) el.hidden = !paneId.endsWith('-' + tab);
      }
      renderAll();
    });
  });
  document.getElementById('inp-modality-search')?.addEventListener('input', (ev) => {
    populateModalitySelects(/** @type {HTMLInputElement} */ (ev.target).value);
  });
  document.getElementById('sel-modality-scale')?.addEventListener('change', (ev) => {
    const id = /** @type {HTMLSelectElement} */ (ev.target).value;
    state.modalityScaleId = id;
    state.scaleHighlightOn = id !== 'chromatic_all';
    const sc = getModalityScaleById(id);
    if (sc.family === 'maqam') {
      state.orientalOffsets = buildOrientalOffsetsForScale(sc, state.rootPc);
      if (state.temperamentId !== 'oriental_tuner') {
        state.temperamentId = 'oriental_tuner';
        const selT = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-temperament'));
        if (selT) selT.value = 'oriental_tuner';
      }
      recomputeTuningTable();
    }
    renderAll();
  });
  document.getElementById('btn-mod-play-scale')?.addEventListener('click', () => {
    document.getElementById('btn-play-triad')?.click();
  });
  document.getElementById('btn-mod-clear-scale')?.addEventListener('click', () => {
    state.modalityScaleId = 'chromatic_all';
    state.scaleHighlightOn = false;
    populateModalitySelects();
    renderAll();
  });
  document.getElementById('btn-mod-open-maqam')?.addEventListener('click', () => {
    closeCmdPopover();
    focusAtelierCompartment('stage_scales', 'oriental-heading');
  });
  document.getElementById('btn-mod-open-scala')?.addEventListener('click', () => {
    closeCmdPopover();
    focusAtelierCompartment('scala_studio', 'scala-heading');
  });
  document.getElementById('btn-mod-open-dossier')?.addEventListener('click', () => {
    closeCmdPopover();
    focusAtelierCompartment('dossier', 'dossier-heading');
  });
  document.querySelectorAll('#atelier-controls-popover [data-quick-edo]').forEach((eBtn) => {
    eBtn.addEventListener('click', () => {
      const n = Number(eBtn.getAttribute('data-quick-edo')) || 12;
      const inpEdo = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-custom-edo'));
      if (inpEdo) {
        inpEdo.value = String(n);
        inpEdo.dispatchEvent(new Event('change', { bubbles: true }));
      }
      document.getElementById('btn-apply-custom-edo')?.click();
      renderAll();
    });
  });
  document.getElementById('sel-modality-chord')?.addEventListener('change', (ev) => {
    state.modalityChordId = /** @type {HTMLSelectElement} */ (ev.target).value;
    state.modalityTab = 'chords';
    state.scaleHighlightOn = true;
    renderAll();
  });
  document.getElementById('btn-mod-play-chord')?.addEventListener('click', () => {
    const midis = buildChordPlaybackMidis({ startMidi: state.startMidi, rootPc: state.rootPc, chordId: state.modalityChordId });
    synth.panicStop();
    synth.setSustain(true);
    midis.forEach((m) => triggerNoteOn(m, 0.78, false));
    setTimeout(() => {
      midis.forEach((m) => triggerNoteOff(m));
      if (!state.sustain) synth.setSustain(false);
    }, 750);
  });
  document.getElementById('btn-mod-arp-chord')?.addEventListener('click', () => {
    const midis = buildChordPlaybackMidis({ startMidi: state.startMidi, rootPc: state.rootPc, chordId: state.modalityChordId });
    synth.panicStop();
    midis.forEach((m, idx) => {
      setTimeout(() => triggerNoteOn(m, 0.78, false), idx * 140);
      setTimeout(() => triggerNoteOff(m), idx * 140 + 420);
    });
  });
  document.getElementById('btn-mod-open-builder')?.addEventListener('click', () => {
    document.getElementById('btn-chord-builder')?.click();
    closeCmdPopover();
  });
  document.getElementById('btn-mod-open-prog')?.addEventListener('click', () => {
    closeCmdPopover();
    focusAtelierCompartment('stage_scales', 'prog-heading');
  });

  document.getElementById('sel-key-label-mode')?.addEventListener('change', (ev) => {
    state.keyLabelMode = /** @type {HTMLSelectElement} */ (ev.target).value || 'note_cents';
    renderStageKeyboard();
  });
  document.getElementById('btn-toggle-scale-highlight')?.addEventListener('click', (ev) => {
    state.scaleHighlightOn = !state.scaleHighlightOn;
    const b = /** @type {HTMLElement} */ (ev.currentTarget);
    b.setAttribute('aria-pressed', String(state.scaleHighlightOn));
    b.classList.toggle('is-accent', state.scaleHighlightOn);
    b.textContent = state.scaleHighlightOn ? 'Destacar Escala: ON' : 'Destacar Escala: OFF';
    renderStageKeyboard();
  });
  document.getElementById('btn-cap-oct-down')?.addEventListener('click', () => document.getElementById('btn-octave-down')?.click());
  document.getElementById('btn-cap-oct-up')?.addEventListener('click', () => document.getElementById('btn-octave-up')?.click());
  document.getElementById('btn-cap-pckey-toggle')?.addEventListener('click', () => document.getElementById('btn-pckey-toggle')?.click());
  document.getElementById('btn-cap-pckey-map')?.addEventListener('click', () => {
    document.getElementById('btn-pckey-map-toggle')?.click();
    const expanded = document.getElementById('btn-pckey-map-toggle')?.getAttribute('aria-expanded') || 'false';
    document.getElementById('btn-cap-pckey-map')?.setAttribute('aria-expanded', expanded);
  });

  document.getElementById('rng-master-vol')?.addEventListener('input', (ev) => {
    state.masterVolume = Number(/** @type {HTMLInputElement} */ (ev.target).value) || 0.85;
    synth.setMasterVolume(state.masterVolume);
    updateAtelierChrome();
  });
  document.getElementById('rng-metro-bpm')?.addEventListener('input', (ev) => {
    state.metroBpm = rhythm.setBpm(Number(/** @type {HTMLInputElement} */ (ev.target).value));
    updateAtelierChrome();
  });
  document.getElementById('sel-metro-meter')?.addEventListener('change', (ev) => {
    state.metroMeter = rhythm.setPattern(/** @type {HTMLSelectElement} */ (ev.target).value);
    const pat = rhythm.getPattern();
    renderBeatDots(-1, pat.steps.length, pat.steps);
  });
  document.getElementById('btn-metro-toggle')?.addEventListener('click', (ev) => {
    const on = rhythm.toggle();
    const b = /** @type {HTMLElement} */ (ev.currentTarget);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'Parar Ritmo' : 'Iniciar Ritmo';
  });
  document.getElementById('btn-metro-tap')?.addEventListener('click', () => {
    state.metroBpm = rhythm.tap();
    const rng = /** @type {HTMLInputElement | null} */ (document.getElementById('rng-metro-bpm'));
    if (rng) rng.value = String(state.metroBpm);
    updateAtelierChrome();
  });
  document.getElementById('btn-cap-drone')?.addEventListener('click', () => {
    document.getElementById('btn-toggle-drone')?.click();
    const on = document.getElementById('btn-toggle-drone')?.getAttribute('aria-pressed') === 'true';
    document.getElementById('btn-cap-drone')?.setAttribute('aria-pressed', String(on));
  });
  document.getElementById('btn-cap-ab')?.addEventListener('click', () => document.getElementById('btn-ab-compare')?.click());
  document.getElementById('btn-cap-sustain')?.addEventListener('click', () => document.getElementById('btn-sustain')?.click());
  document.getElementById('btn-cap-panic')?.addEventListener('click', () => {
    rhythm.stop();
    const mb = document.getElementById('btn-metro-toggle');
    if (mb) { mb.setAttribute('aria-pressed', 'false'); mb.textContent = 'Iniciar Ritmo'; }
    document.getElementById('btn-panic')?.click();
  });
  document.getElementById('btn-cap-open-fx')?.addEventListener('click', () => {
    closeCmdPopover();
    focusAtelierCompartment('acoustics_compare', 'parity-tools-heading');
  });
  document.getElementById('btn-cap-open-midi')?.addEventListener('click', () => {
    closeCmdPopover();
    focusAtelierCompartment('live_midi', 'midi-heading');
  });

  return {
    rhythm,
    populateModalitySelects,
    getActiveScale: () => getModalityScaleById(state.modalityScaleId),
    getActiveChord: () => getModalityChordById(state.modalityChordId)
  };
}
