// @ts-check
/**
 * studioHelpModalView.js — Modal de Manual (8 Cap.), Atalhos (?) e Tutorial Guiado
 * (DOM API pura, CSP-safe, acessivel — Sayr MicroLab v1.7.0).
 */
import { getMicroManualContent } from '../core/microManualContent.js';

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export class StudioHelpModalController {
  /**
   * @param {{
   *   backdropEl: HTMLElement | null,
   *   titleEl: HTMLElement | null,
   *   tabsEl: HTMLElement | null,
   *   bodyEl: HTMLElement | null,
   *   closeBtnEl: HTMLElement | null,
   *   getLang: () => string
   * }} cfg
   */
  constructor(cfg) {
    this.backdropEl = cfg.backdropEl;
    this.titleEl = cfg.titleEl;
    this.tabsEl = cfg.tabsEl;
    this.bodyEl = cfg.bodyEl;
    this.closeBtnEl = cfg.closeBtnEl;
    this.getLang = cfg.getLang;
    this.isOpen = false;
    /** @type {'manual' | 'shortcuts' | 'onboarding'} */
    this.activeTab = 'manual';
    this.tourStep = 0;

    this.closeBtnEl?.addEventListener('click', () => this.close());
    this.backdropEl?.addEventListener('click', (ev) => {
      if (ev.target === this.backdropEl) this.close();
    });
  }

  /** @param {'manual' | 'shortcuts' | 'onboarding'} [tab] */
  open(tab = 'manual') {
    if (!this.backdropEl) return;
    this.activeTab = tab;
    if (tab === 'onboarding') this.tourStep = 0;
    this.isOpen = true;
    this.backdropEl.hidden = false;
    this.render();
    this.closeBtnEl?.focus?.();
  }

  close() {
    if (!this.backdropEl) return;
    this.isOpen = false;
    this.backdropEl.hidden = true;
  }

  render() {
    if (!this.tabsEl || !this.bodyEl) return;
    const content = getMicroManualContent(this.getLang());
    if (this.titleEl) this.titleEl.textContent = content.modalTitle;

    const tabsFrag = document.createDocumentFragment();
    /** @type {Array<['manual' | 'shortcuts' | 'onboarding', string]>} */
    const tabSpecs = [
      ['manual', content.tabManual],
      ['shortcuts', content.tabShortcuts],
      ['onboarding', content.tabOnboarding]
    ];
    for (const [id, label] of tabSpecs) {
      const btn = mkEl('button', 'micro-btn' + (this.activeTab === id ? ' is-primary' : ''), label);
      btn.type = 'button';
      btn.dataset.helpTab = id;
      btn.setAttribute('aria-pressed', String(this.activeTab === id));
      btn.addEventListener('click', () => {
        this.activeTab = id;
        this.render();
      });
      tabsFrag.append(btn);
    }
    this.tabsEl.replaceChildren(tabsFrag);

    const bodyFrag = document.createDocumentFragment();

    if (this.activeTab === 'manual') {
      const list = mkEl('div', 'help-chapters-list');
      for (const ch of content.chapters) {
        const card = mkEl('article', 'help-chapter-card');
        card.append(mkEl('h3', 'help-chapter-title', ch.title), mkEl('p', 'help-chapter-body', ch.body));
        list.append(card);
      }
      bodyFrag.append(list);
    } else if (this.activeTab === 'shortcuts') {
      const tbl = mkEl('table', 'comp-table help-shortcuts-table');
      const tb = document.createElement('tbody');
      for (const sc of content.shortcuts) {
        const tr = document.createElement('tr');
        const tdKey = document.createElement('td');
        tdKey.append(mkEl('kbd', 'help-kbd', sc.keys));
        tr.append(tdKey, mkEl('td', '', sc.desc));
        tb.append(tr);
      }
      tbl.append(tb);
      bodyFrag.append(tbl);
    } else {
      const steps = content.tour;
      const idx = Math.max(0, Math.min(steps.length - 1, this.tourStep));
      const cur = steps[idx];
      const box = mkEl('div', 'help-tour-box');
      box.append(
        mkEl('h3', 'help-chapter-title', cur.title),
        mkEl('p', 'help-chapter-body', cur.body)
      );
      const nav = mkEl('div', 'micro-action-strip');
      const bPrev = mkEl('button', 'micro-btn', content.btnPrevStep);
      bPrev.type = 'button';
      bPrev.id = 'btn-tour-prev';
      bPrev.disabled = idx === 0;
      bPrev.addEventListener('click', () => {
        this.tourStep = Math.max(0, idx - 1);
        this.render();
      });

      const isLast = idx === steps.length - 1;
      const bNext = mkEl('button', 'micro-btn is-primary', isLast ? content.btnFinishTour : content.btnNextStep);
      bNext.type = 'button';
      bNext.id = 'btn-tour-next';
      bNext.addEventListener('click', () => {
        if (isLast) this.close();
        else {
          this.tourStep = idx + 1;
          this.render();
        }
      });

      nav.append(bPrev, bNext);
      box.append(nav);
      bodyFrag.append(box);
    }

    this.bodyEl.replaceChildren(bodyFrag);
  }
}
