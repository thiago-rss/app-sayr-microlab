# Sayr MicroLab (v1.9.0)

**Microtonal Piano, Historical Temperaments, Spaced-Repetition (SRS) Microtonal Ear Trainer, 10-Lesson Listen & See Guide, Live Phrase Trail (4 Nodes) & Degree Diagnostics, Stage Setlist & In-App Manual/Shortcuts/Onboarding, System Comparator A vs. B (Cents & 53-TET Holdrian Commas), Plomp–Levelt Acoustics Lab, Editable Circle of Fifths, Microphone-to-Scala Capture (AudioWorklet + 11 Acoustic Profiles + Auto Noise Calibration), Master FX Rack, A/B Progression Loop Player, Live BroadcastChannel Sync, Teacher & Student .sayrpack Workflow, N-EDO/Ratios .scl Generator, Session Practice Log, Sister Studio #s=... Bridges, Modal Drone, Diagnostics, Printable Sheets & USB/BLE MIDI Studio** — parte da suíte **Sayr Audio Labs**.

## Principais Recursos

- **Revisão Espaçada (SRS) & 10 Lições *Ouvir & Ver* (v1.9.0):** motor SRS persistido (SM-2) acoplado ao Treinador Auditivo Microtonal com fila de intervalos pendentes, re-enfileiramento imediato de erros e taxa de retenção; expansão do Guia **Ouvir & Ver** para **10 lições interativas × 6 idiomas** (incluindo *53-TET Otomano*, *19-EDO*, *Werckmeister III* e *Acorde Septimal 4:5:6:7*).
- **Rastro Vivo & Diagnóstico por Grau (v1.8.0):** rastro de fraseado de até 4 nós com expiração por TTL alimentado pelo palco e pelo microfone YIN, somado ao diagnóstico de precisão por grau (média em `|¢|`, tendência *Cravada / Alta+ / Baixa-* e exportação em `.json` e `.csv`).
- **Palco & Documentação In-App (v1.7.0):** **Setlist / Snapshots de Palco** com persistência local, exportação/importação `.json`, pedal Bluetooth (`PageDown` / `PageUp` / `Alt+Setas`) e HUD flutuante no Modo Zen (com aviso de mudança de `A4`), mais **Manual de Instruções (8 capítulos)**, **Modal de Atalhos (`?`)** e **Tutorial Guiado (Onboarding em 4 passos)** nos 6 idiomas.
- **Comparador Microtonal A vs. B & Acessibilidade (v1.6.0):** comparação grau a grau do sistema ativo contra temperamentos históricos, **53-TET Otomano (komas Holdrianos `H`)**, *Just 5-Limit* e *24-TET Neutro* com barras visuais, exportação em `.csv`, modo **Formas & Daltonismo** (`data-colorblind`) e comandos diretos na Paleta `⌘K`.
- **Motor Universal de Áudio & Calibração (v1.5.0):** Rack Master FX real (`STUDIO_BALANCED`, `WARM_WOOD`, `STAGE_CLARITY`, `DRY_MONITOR`) via `sayr-core/audioSignalChain.js`, 11 perfis acústicos (`instrumentAudioRegistry.js`), condicionadores de captura (Mic/Piezo/DI), **Auto-Calibração de Ruído** e botão **Reativar Áudio / Panic Stop**.
- **Pontes para Estúdios Irmãos & Exportação do Caderno (v1.4.0):** links diretos com estado codificado em `#s=...` para *Oud Visualizer*, *Sayr Melograph* e *Sayr FretLab*, além de download em `.json` do caderno da sessão.
- **Arquitetura & Segurança:** Zero-Build, 100% offline via PWA (`sw.js`), CSP estrita, zero `innerHTML`/`eval`, 16 paletas WCAG × 4 arquiteturas visuais e localização completa em **6 idiomas** (PT, EN, ES, FR, AR-RTL, TR).

## Execução Local & Testes

```bash
# Servir localmente em http://localhost:8084
npm run serve

# Testes de integridade (45 módulos ESM, CSP, i18n e motores)
npm run test:integrity

# Smoke test E2E em navegador headless (Desktop + Mobile + RTL + Fases 2 a 15)
npm run test:smoke

# Suíte completa
npm run test:all
```

## Licença

MIT — consulte o arquivo `LICENSE`.
