# Sayr MicroLab (v1.10.1)

**Microtonal Piano, Historical Temperaments, Hands-Free Pedal Mapper (MIDI CC/PC + Bluetooth/Keyboard), Tap Tempo & Speed Trainer, Spaced-Repetition (SRS) Microtonal Ear Trainer, 10-Lesson Listen & See Guide, Live Phrase Trail (4 Nodes) & Degree Diagnostics, Stage Setlist & In-App Manual/Shortcuts/Onboarding, System Comparator A vs. B (Cents & 53-TET Holdrian Commas), Plomp–Levelt Acoustics Lab, Editable Circle of Fifths, Microphone-to-Scala Capture (AudioWorklet + 11 Acoustic Profiles + Auto Noise Calibration), Master FX Rack, A/B Progression Loop Player, Live BroadcastChannel Sync, Teacher & Student .sayrpack Workflow, N-EDO/Ratios .scl Generator, Session Practice Log, Sister Studio #s=... Bridges, Modal Drone, Diagnostics, Printable Sheets & USB/BLE MIDI Studio** — parte da suíte **Sayr Audio Labs**.

## Principais Recursos

- **Pedal Mãos-Livres & Ritmo (v1.10.1):** Mapeador de Pedal configurável (**MIDI CC**, **Program Change** e **Bluetooth/Teclado** com modo *Learn* para 6 ações de palco), mais **Tap Tempo** e **Speed Trainer** progressivo no *Progression Player*.
- **Revisão Espaçada (SRS) & 10 Lições *Ouvir & Ver* (v1.9.0):** motor SRS persistido (SM-2) acoplado ao Treinador Auditivo Microtonal com fila de intervalos pendentes, re-enfileiramento imediato de erros e taxa de retenção; expansão do Guia **Ouvir & Ver** para **10 lições interativas × 6 idiomas**.
- **Rastro Vivo & Diagnóstico por Grau (v1.8.0):** rastro de fraseado de até 4 nós com expiração por TTL alimentado pelo palco e pelo microfone YIN, com diagnóstico de precisão por grau e exportação `.json`/`.csv`.
- **Palco & Documentação In-App (v1.7.0):** Setlist de Palco com snapshots persistidos, exportação/importação `.json`, HUD no Modo Zen, Manual (8 capítulos), Atalhos (`?`) e Tutorial Guiado (4 passos) nos 6 idiomas.
- **Comparador Microtonal A vs. B & Acessibilidade (v1.6.0):** comparação grau a grau com `Δ¢`, komas Holdrianos `53-TET`, exportação `.csv` e Modo Formas & Daltonismo (`data-colorblind`).
- **Motor Universal de Áudio & Calibração (v1.5.0):** Rack Master FX real, 11 perfis acústicos, condicionadores de captura, Auto-Calibração de Ruído e botão Reativar Áudio / Panic Stop.
- **Arquitetura & Segurança:** Zero-Build, 100% offline via PWA (`sw.js`), CSP estrita, zero `innerHTML`/`eval`, 16 paletas WCAG × 4 arquiteturas visuais e localização completa em **6 idiomas** (PT, EN, ES, FR, AR-RTL, TR).

## Execução Local & Testes

```bash
# Servir localmente em http://localhost:8084
npm run serve

# Testes de integridade (48 módulos ESM, CSP, i18n e motores)
npm run test:integrity

# Smoke test E2E em navegador headless (Desktop + Mobile + RTL + Fases 2 a 16)
npm run test:smoke

# Suíte completa
npm run test:all
```

## Licença

MIT — consulte o arquivo `LICENSE`.
