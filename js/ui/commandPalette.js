// @ts-check
/**
 * commandPalette.js — Paleta de Comandos (Ctrl+K / Cmd+K) do Sayr MicroLab
 * 100% DOM API (Zero innerHTML), acessível via teclado (ArrowUp/ArrowDown/Enter/Escape).
 */

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export class MicroCommandPalette {
  /**
   * @param {{
   *   backdropId: string,
   *   inputId: string,
   *   listId: string,
   *   titleId: string,
   *   closeBtnId: string,
   *   getItems: () => Array<{ id: string, group: string, label: string, keywords?: string, hint?: string, run: () => void }>,
   *   getEmptyText: () => string
   * }} opts
   */
  constructor(opts) {
    this.opts = opts;
    this.isOpen = false;
    this.activeIndex = 0;
    this.filtered = [];
    this.bound = false;
  }

  bind() {
    if (this.bound) return;
    this.bound = true;

    const backdrop = document.getElementById(this.opts.backdropId);
    const input = /** @type {HTMLInputElement | null} */ (document.getElementById(this.opts.inputId));
    const closeBtn = document.getElementById(this.opts.closeBtnId);

    backdrop?.addEventListener('click', (ev) => {
      if (ev.target === backdrop) this.close();
    });
    closeBtn?.addEventListener('click', () => this.close());

    input?.addEventListener('input', () => {
      this.activeIndex = 0;
      this.renderList(input.value);
    });

    input?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        this.close();
        return;
      }
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (this.filtered.length) {
          this.activeIndex = (this.activeIndex + 1) % this.filtered.length;
          this.highlightActive();
        }
        return;
      }
      if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (this.filtered.length) {
          this.activeIndex = (this.activeIndex - 1 + this.filtered.length) % this.filtered.length;
          this.highlightActive();
        }
        return;
      }
      if (ev.key === 'Enter') {
        ev.preventDefault();
        const chosen = this.filtered[this.activeIndex];
        if (chosen) {
          this.close();
          chosen.run();
        }
      }
    });
  }

  open() {
    const backdrop = document.getElementById(this.opts.backdropId);
    const input = /** @type {HTMLInputElement | null} */ (document.getElementById(this.opts.inputId));
    if (!backdrop) return;
    this.isOpen = true;
    this.activeIndex = 0;
    backdrop.hidden = false;
    if (input) {
      input.value = '';
      this.renderList('');
      input.focus();
    } else {
      this.renderList('');
    }
  }

  close() {
    const backdrop = document.getElementById(this.opts.backdropId);
    if (!backdrop) return;
    this.isOpen = false;
    backdrop.hidden = true;
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  /** @param {string} query */
  renderList(query) {
    const list = document.getElementById(this.opts.listId);
    if (!list) return;
    const q = (query || '').trim().toLowerCase();
    const all = this.opts.getItems();
    this.filtered = q
      ? all.filter((item) => {
          const hay = (item.label + ' ' + item.group + ' ' + (item.keywords || '') + ' ' + (item.hint || '')).toLowerCase();
          return hay.includes(q);
        })
      : all;

    if (this.activeIndex >= this.filtered.length) this.activeIndex = 0;

    const frag = document.createDocumentFragment();
    if (!this.filtered.length) {
      frag.append(mkEl('div', 'cmd-empty', this.opts.getEmptyText()));
      list.replaceChildren(frag);
      return;
    }

    this.filtered.slice(0, 48).forEach((item, idx) => {
      const btn = mkEl('button', 'cmd-item' + (idx === this.activeIndex ? ' is-selected' : ''));
      btn.type = 'button';
      btn.dataset.cmdIdx = String(idx);
      const left = mkEl('div', 'cmd-item-main');
      left.append(
        mkEl('span', 'cmd-item-group', item.group),
        mkEl('strong', 'cmd-item-label', item.label)
      );
      btn.append(left);
      if (item.hint) btn.append(mkEl('span', 'cmd-item-hint', item.hint));
      btn.addEventListener('click', () => {
        this.close();
        item.run();
      });
      frag.append(btn);
    });
    list.replaceChildren(frag);
  }

  highlightActive() {
    const list = document.getElementById(this.opts.listId);
    if (!list) return;
    const btns = list.querySelectorAll('.cmd-item');
    btns.forEach((b, idx) => {
      const sel = idx === this.activeIndex;
      b.classList.toggle('is-selected', sel);
      if (sel) b.scrollIntoView({ block: 'nearest' });
    });
  }
}
