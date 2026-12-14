// @ts-check
/**
 * qwertyLegendView.js — Legenda Interativa & Editor de Perfis Personalizados QWERTY (Sayr MicroLab v4.6.0)
 * 100% DOM API (zero innerHTML, zero emojis).
 */
import {
  QWERTY_LAYOUTS,
  buildActiveQwertyMap,
  buildStepPayloadForModel,
  resolveEffectiveKeyboardModel
} from '../core/qwertyMapper.js';
import { getCustomProfileIdFromLayout, isCustomLayoutId } from '../core/qwertyProfiles.js';
import { getModalityScaleById, getModalityChordById, resolveHighlightPcs } from '../theory/modalityCatalog.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function populateQwertyLayoutSelect(sel, state) {
  if (!sel) return;
  const isPt = state.lang === 'pt';
  const cur = state.qwertyLayout || 'auto';
  const frag = document.createDocumentFragment();

  const ogBuiltIn = document.createElement('optgroup');
  ogBuiltIn.label = isPt ? 'Mapeamentos Padrao' : 'Built-in Layouts';
  for (const lay of QWERTY_LAYOUTS) {
    const opt = el('option', '', isPt ? lay.labelPt : lay.labelEn);
    opt.value = lay.id;
    if (cur === lay.id) opt.selected = true;
    ogBuiltIn.append(opt);
  }
  frag.append(ogBuiltIn);

  const customs = Array.isArray(state.customQwertyProfiles) ? state.customQwertyProfiles : [];
  if (customs.length > 0) {
    const ogCustom = document.createElement('optgroup');
    ogCustom.label = isPt ? 'Perfis Personalizados' : 'Custom Profiles';
    for (const prof of customs) {
      const val = 'custom:' + prof.id;
      const opt = el('option', '', prof.name);
      opt.value = val;
      if (cur === val) opt.selected = true;
      ogCustom.append(opt);
    }
    frag.append(ogCustom);
  }
  sel.replaceChildren(frag);
}

export function renderQwertyLegendDock(container, { state, setState, actions, onNoteDown, onNoteUp }) {
  if (!container) return;
  const visible = Boolean(state.showQwertyLegend);
  container.hidden = !visible;
  if (!visible) return;

  const isPt = state.lang === 'pt';
  const model = resolveEffectiveKeyboardModel(state);
  const map = buildActiveQwertyMap(state, model);
  const rootPc = ((Number(state.rootPc) || 0) % 12 + 12) % 12;
  const editing = Boolean(state.qwertyEditorOpen && map.customProfile);

  let chordPcs = null;
  let scalePcs = null;
  if (state.harmonicChordPcs && state.harmonicChordPcs.size > 0) {
    chordPcs = state.harmonicChordPcs;
  } else if (state.scaleHighlightOn && state.modalityTab === 'chords') {
    chordPcs = resolveHighlightPcs(rootPc, getModalityChordById(state.modalityChordId).steps12);
  } else if (state.scaleHighlightOn) {
    const sc = getModalityScaleById(state.modalityScaleId);
    if (sc.steps12.length < 12) scalePcs = resolveHighlightPcs(rootPc, sc.steps12);
  }

  const modelLbl = model === 'isomorphic' ? 'Isomorfico' : model === 'tet32' ? '32-TET' : model === 'tet24' ? '24-TET' : '12-TET';
  const activeLayoutName = map.customProfile
    ? map.customProfile.name
    : (() => {
      const obj = QWERTY_LAYOUTS.find((x) => x.id === map.effectiveLayout) || QWERTY_LAYOUTS[1];
      return (isPt ? obj.labelPt : obj.labelEn) + (map.layoutPref === 'auto' ? ' (Auto)' : '');
    })();

  const frag = document.createDocumentFragment();

  // Cabecalho da legenda
  const head = el('div', 'qwerty-leg-head');
  const titleWrap = el('div', 'qwerty-leg-title-wrap');
  const badge = el('span', 'qwerty-leg-badge', 'QWERTY · ' + modelLbl);
  const nameEl = el('strong', 'qwerty-leg-name', activeLayoutName);
  nameEl.id = 'qwerty-active-layout-name';
  titleWrap.append(badge, nameEl);

  const controls = el('div', 'qwerty-leg-controls');
  const sel = /** @type {HTMLSelectElement} */ (el('select', 'qwerty-leg-select'));
  sel.id = 'sel-qwerty-legend-layout';
  sel.setAttribute('aria-label', isPt ? 'Mapeamento do teclado QWERTY' : 'QWERTY keyboard mapping');
  populateQwertyLayoutSelect(sel, state);
  sel.addEventListener('change', () => {
    const nextVal = sel.value;
    setState({ qwertyLayout: nextVal, qwertyEditorOpen: isCustomLayoutId(nextVal) ? state.qwertyEditorOpen : false });
  });

  const btnCust = el('button', 'qwerty-leg-btn' + (editing ? ' is-active' : ''), editing ? (isPt ? 'Concluir Edicao' : 'Finish Editing') : (isPt ? 'Personalizar' : 'Customize'));
  btnCust.type = 'button';
  btnCust.id = 'btn-qwerty-customize';
  btnCust.addEventListener('click', () => {
    if (editing) {
      setState({ qwertyEditorOpen: false }, { skipSave: true });
    } else if (map.customProfile) {
      setState({ qwertyEditorOpen: true }, { skipSave: true });
    } else {
      actions.createCustomQwertyProfile();
    }
  });

  const shortcuts = el('span', 'qwerty-leg-shortcuts', isPt ? '[ / ] Oitava · \ A/B · Esc Panic' : '[ / ] Oct · \ A/B · Esc Panic');
  const closeBtn = el('button', 'qwerty-leg-close', isPt ? 'Ocultar' : 'Hide');
  closeBtn.type = 'button';
  closeBtn.id = 'btn-hide-qwerty-legend';
  closeBtn.addEventListener('click', () => setState({ showQwertyLegend: false, qwertyEditorOpen: false }));

  controls.append(sel, btnCust, shortcuts, closeBtn);
  head.append(titleWrap, controls);
  frag.append(head);

  // Barra do Editor de Perfil Personalizado (visivel apenas em modo edicao)
  if (editing && map.customProfile) {
    const prof = map.customProfile;
    const selCode = state.selectedQwertyEditCode || 'KeyZ';
    const curHasBind = Object.prototype.hasOwnProperty.call(prof.bindings || {}, selCode);
    const curStep = curHasBind ? Number(prof.bindings[selCode]) : null;
    const maxStep = model === 'tet32' ? 63 : model === 'tet24' ? 47 : 35;

    const edBar = el('div', 'qwerty-editor-bar');
    edBar.id = 'qwerty-editor-bar';

    // Linha 1: Nome do perfil + gestao (Novo / Exportar / Importar / Excluir)
    const rowMeta = el('div', 'qwerty-ed-row');
    const inpName = /** @type {HTMLInputElement} */ (el('input', 'qwerty-ed-input'));
    inpName.id = 'inp-qwerty-profile-name';
    inpName.type = 'text';
    inpName.maxLength = 36;
    inpName.value = prof.name;
    inpName.setAttribute('aria-label', isPt ? 'Nome do perfil QWERTY' : 'QWERTY profile name');
    inpName.addEventListener('change', () => actions.renameCustomQwertyProfile(prof.id, inpName.value));

    const bNew = el('button', 'qwerty-leg-btn', isPt ? '+ Novo Perfil' : '+ New Profile');
    bNew.id = 'btn-qwerty-new-profile';
    bNew.type = 'button';
    bNew.addEventListener('click', () => actions.createCustomQwertyProfile());

    const bExp = el('button', 'qwerty-leg-btn', isPt ? 'Exportar .json' : 'Export .json');
    bExp.id = 'btn-qwerty-export-profile';
    bExp.type = 'button';
    bExp.addEventListener('click', () => actions.exportCustomQwertyProfile(prof.id));

    const lblImp = el('label', 'qwerty-leg-btn');
    lblImp.textContent = isPt ? 'Importar .json' : 'Import .json';
    const inpImp = /** @type {HTMLInputElement} */ (el('input', 'sr-only-file'));
    inpImp.type = 'file';
    inpImp.accept = '.json,application/json';
    inpImp.addEventListener('change', async () => {
      const f = inpImp.files?.[0];
      if (!f || f.size > 24576) return;
      actions.importCustomQwertyProfile(await f.text());
    });
    lblImp.append(inpImp);

    const bDel = el('button', 'qwerty-leg-btn is-danger', isPt ? 'Excluir' : 'Delete');
    bDel.id = 'btn-qwerty-delete-profile';
    bDel.type = 'button';
    bDel.addEventListener('click', () => actions.deleteCustomQwertyProfile(prof.id));

    rowMeta.append(inpName, bNew, bExp, lblImp, bDel);

    // Linha 2: Remapeamento da tecla fisica selecionada (+ Learn clicando no piano)
    const rowBind = el('div', 'qwerty-ed-row');
    const selKeyLabel = selCode.replace(/^Key|^Digit/, '').replace('Comma', ',').replace('Period', '.');
    const bindTag = el('span', 'qwerty-ed-tag', (isPt ? 'Tecla selecionada: ' : 'Selected key: ') + selKeyLabel);
    bindTag.id = 'qwerty-ed-selected-key';

    const bDec = el('button', 'fifths-mini-btn', '-');
    bDec.id = 'btn-qwerty-step-dec';
    bDec.type = 'button';
    bDec.addEventListener('click', () => {
      const next = curStep === null ? 0 : Math.max(0, curStep - 1);
      actions.updateCustomQwertyKey(prof.id, selCode, next);
    });

    const selStep = /** @type {HTMLSelectElement} */ (el('select', 'qwerty-leg-select'));
    selStep.id = 'sel-qwerty-edit-step';
    selStep.setAttribute('aria-label', isPt ? 'Nota ou passo atribuido' : 'Assigned note or step');
    const emptyOpt = el('option', '', isPt ? '— Sem atribuicao —' : '— Unassigned —');
    emptyOpt.value = '';
    if (curStep === null) emptyOpt.selected = true;
    selStep.append(emptyOpt);
    for (let s = 0; s <= maxStep; s += 1) {
      const p = buildStepPayloadForModel(s, model, state);
      const opt = el('option', '', '#' + s + (p ? (' · ' + p.noteName) : ''));
      opt.value = String(s);
      if (curStep === s) opt.selected = true;
      selStep.append(opt);
    }
    selStep.addEventListener('change', () => {
      actions.updateCustomQwertyKey(prof.id, selCode, selStep.value === '' ? null : Number(selStep.value));
    });

    const bInc = el('button', 'fifths-mini-btn', '+');
    bInc.id = 'btn-qwerty-step-inc';
    bInc.type = 'button';
    bInc.addEventListener('click', () => {
      const next = curStep === null ? 0 : Math.min(maxStep, curStep + 1);
      actions.updateCustomQwertyKey(prof.id, selCode, next);
    });

    const bUnbind = el('button', 'qwerty-leg-btn', isPt ? 'Limpar Tecla' : 'Clear Key');
    bUnbind.id = 'btn-qwerty-unbind-key';
    bUnbind.type = 'button';
    bUnbind.addEventListener('click', () => actions.updateCustomQwertyKey(prof.id, selCode, null));

    const learnHint = el('span', 'qwerty-ed-hint', isPt ? 'Dica: clique em qualquer tecla do piano acima para mapear na hora.' : 'Tip: click any piano key above to learn instantly.');

    rowBind.append(bindTag, bDec, selStep, bInc, bUnbind, learnHint);
    edBar.append(rowMeta, rowBind);
    frag.append(edBar);
  }

  // Mapa de keycaps por fileira
  const grid = el('div', 'qwerty-leg-rows is-' + (map.customProfile ? 'custom' : map.effectiveLayout) + (editing ? ' is-editing' : ''));
  grid.id = 'qwerty-legend-rows';

  for (const row of map.rows) {
    const visibleItems = editing ? row.items : row.items.filter((it) => it.payload !== null);
    if (!visibleItems.length) continue;
    const rowEl = el('div', 'qwerty-leg-row is-' + row.kind);
    for (const item of visibleItems) {
      const p = item.payload;
      const isSelectedForEdit = editing && state.selectedQwertyEditCode === item.code;
      const cls = ['qwerty-keycap'];
      if (!p) {
        cls.push('is-unbound');
      } else {
        const pc = p.midi % 12;
        const isRoot = model === 'piano12'
          ? pc === rootPc
          : model === 'tet24'
            ? p.modStep === (rootPc * 2)
            : p.modStep === (Math.round(rootPc * (32 / 12)) % 32);
        const isChord = Boolean(model === 'piano12' && chordPcs && chordPcs.has(pc));
        const isScale = Boolean(model === 'piano12' && !chordPcs && scalePcs && scalePcs.has(pc));
        const isActive = p.stepKey ? state.activeStepKeys.has(p.stepKey) : state.activeMidis.has(p.midi);
        if (isRoot) cls.push('is-root');
        else if (isChord) cls.push('is-chord');
        else if (isScale) cls.push('is-in-scale');
        if (p.isQuarter) cls.push('is-quarter');
        if (isActive) cls.push('is-active');
      }
      if (isSelectedForEdit) cls.push('is-edit-selected');

      const btn = el('button', cls.join(' '));
      btn.type = 'button';
      btn.dataset.qwCode = item.code;
      if (p) {
        btn.dataset.midi = String(p.midi);
        if (p.stepKey) btn.dataset.stepKey = p.stepKey;
      }
      btn.append(
        el('span', 'qw-cap-key', item.keyLabel),
        el('span', 'qw-cap-note', p ? (p.noteName || '') : '—')
      );

      if (editing) {
        btn.addEventListener('click', () => {
          setState({ selectedQwertyEditCode: item.code }, { skipSave: true });
          if (p) {
            onNoteDown(p);
            setTimeout(() => onNoteUp(p), 280);
          }
        });
      } else if (p) {
        btn.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          onNoteDown(p);
        });
        const up = () => onNoteUp(p);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      }
      rowEl.append(btn);
    }
    grid.append(rowEl);
  }

  frag.append(grid);
  container.replaceChildren(frag);
}

export function syncActiveQwertyKeycaps(container, activeMidis, activeStepKeys = new Set()) {
  if (!container || container.hidden) return;
  container.querySelectorAll('.qwerty-keycap[data-midi]').forEach((btn) => {
    const sk = btn.getAttribute('data-step-key');
    if (sk) {
      btn.classList.toggle('is-active', activeStepKeys.has(sk));
    } else {
      btn.classList.toggle('is-active', activeMidis.has(Number(btn.getAttribute('data-midi'))));
    }
  });
}
