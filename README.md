# Sayr MicroLab (v0.4.0)

**Microtonal Piano, Historical Temperaments, Plomp–Levelt Acoustics Lab, Editable Circle of Fifths, Microphone-to-Scala Capture, A/B Progression Loop Player, Microtonal Ear Trainer & USB/BLE MIDI Studio** — parte da suíte **Sayr Audio Labs**.

## Principais Recursos

- **7 Modelos Visuais de Teclado SVG (DOM API pura, 1 oitava inicial expansível para 2 ou 3 oitavas):**
  - `12-TET` Clássico (12 teclas/oitava) com destaque de Tônica e Quinta do Lobo;
  - `24-TET` Árabe / Maqam (24 teclas/oitava com quartos de tom);
  - `32-TET` Microtonal (32 passos/oitava);
  - `EDO / Scala` (17, 19, 22, 24, 31, 53-EDO e arquivos `.scl` / `.kbm` customizados);
  - **3 Layouts Isomórficos:** **Wicki-Hayden** (4×8), **Harmonic Table** (4×8 tríades triangulares) e **Jankó** (4×9 fileiras escalonadas de tons inteiros).
- **12 Temperamentos Históricos & Comparador A/B:** 1/4-Coma Meantone, Pitagórico, Just Intonation 5-Limit, Werckmeister III, Kirnberger III, Vallotti, 24-TET Árabe, 53-TET Otomano, entre outros, com curva de estiramento **Railsback** e comparação instantânea com 12-TET.
- **Performance & Pedagogia (v0.4.0):**
  - **Reprodutor de Progressões A/B em Loop:** 5 cadências prontas (*Barroca I–IV–V–I*, *Círculo de Quintas*, *Quinta do Lobo*, *Sayr de Maqam Rast* e *7ª Harmônica*) com controle de BPM e alternância A/B ao vivo;
  - **Treinador Auditivo Microtonal (*Ear Trainer*):** 4 categorias (*Terças*, *Quintas*, *Microtonais* e *Misto*) para treinar 5/4 vs. 12-TET vs. Pitagórica vs. Neutra, Quinta do Lobo e 7/4 com placar e *streak*;
  - **Guia Interativo "Ouvir & Ver"** com 6 experiências acústicas prontas nos 6 idiomas.
- **Laboratório Acústico Profundo (v0.3.0):**
  - **Curva de Dissonância Sensorial (Plomp–Levelt / Sethares)** adaptada ao timbre ativo (`0–1200c`);
  - **Círculo de Quintas Editável** com fechamento exato na Quinta do Lobo (`G#–Eb`) e aplicação direta como `.scl`;
  - **Captura de Afinação pelo Microfone (`AudioWorklet` + YIN → `.scl`)** com agrupamento por mediana robusta.
- **Oriental Scale Tuner, Óptica 360°, Produtividade & MIDI:**
  - 12 alavancas individuais (±25c) para Maqam ao vivo, **Astrolábio Polifônico 360°** e **Matriz de Batimentos (Hz)**;
  - **Paleta de Comandos (`Ctrl+K` / `Cmd+K`)**, **Modo Zen** e **Construtor de Acordes (Hold)**;
  - **Web MIDI USB + BLE MIDI GATT** (MPE Thru + MTS SysEx), exportadores **`.scl` / `.kbm` / `.mid` / `.sayrpack`** e links cruzados `#s=...` integrados ao Portal **Sayr Audio Labs**.
- **Arquitetura & Segurança:** Zero-Build, 100% offline via PWA (`sw.js`), CSP estrita, zero `innerHTML`/`eval`, 16 paletas WCAG × 4 arquiteturas visuais e localização completa em **6 idiomas** (PT, EN, ES, FR, AR-RTL, TR).

## Execução Local & Testes

```bash
# Servir localmente em http://localhost:8084
npm run serve

# Testes de integridade (25 módulos ESM, CSP, i18n, motor microtonal, Plomp-Levelt, YIN, Progressões e Ear Trainer)
npm run test:integrity

# Smoke test E2E em navegador headless (Desktop + Mobile + RTL + Fases 2, 3 e 4)
npm run test:smoke

# Suíte completa
npm run test:all
```

## Licença

MIT — consulte o arquivo `LICENSE`.
