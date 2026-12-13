# Sayr MicroLab (v1.0.0)

**Microtonal Piano, Historical Temperaments, Plomp–Levelt Acoustics Lab, Editable Circle of Fifths, Microphone-to-Scala Capture, A/B Progression Loop Player, Microtonal Ear Trainer, Live BroadcastChannel Sync, Teacher Mode (.sayrpack), Printable Sheets & USB/BLE MIDI Studio** — parte da suíte **Sayr Audio Labs**.

## Principais Recursos

- **Estúdio Completo (v1.0.0):**
  - **Modo Professor (`.sayrpack` Assignments):** criação e exportação de tarefas docentes (`kind: "teacher-assignment"`) com critério de meta auditiva e afinação configurada;
  - **Pranchas Imprimíveis (`CSP-safe` + `@media print`):** tabela de graus em cents, frequências em Hz, desvios vs. 12-TET e métricas do Círculo de Quintas sem scripts inline ou `innerHTML`.
- **7 Modelos Visuais de Teclado SVG (DOM API pura, 1 oitava inicial expansível para 2 ou 3 oitavas):** `12-TET`, `24-TET`, `32-TET`, `EDO / Scala`, **Wicki-Hayden** (4×8), **Harmonic Table** (4×8) e **Jankó** (4×9).
- **12 Temperamentos Históricos & Comparador A/B:** 1/4-Coma Meantone, Pitagórico, Just Intonation 5-Limit, Werckmeister III, Kirnberger III, Vallotti, 24-TET Árabe, 53-TET Otomano, curva **Railsback** e comparação instantânea com 12-TET.
- **Sincronização Viva & Hardware Pro (v0.5.0):** ponte `BroadcastChannel("sayr-audio-labs-sync")` com guarda anti-eco, curvas de *velocity* (`Linear`, `Soft`, `Hard`, `Fixed`), envio **MTS SysEx de Oitava + Nota de Referência A4** e bancos customizados do *Oriental Scale Tuner*.
- **Performance & Pedagogia (v0.4.0):** Reprodutor de Progressões A/B em Loop (5 cadências com BPM), Treinador Auditivo Microtonal (4 categorias, 11 intervalos, placar e *streak*) e Guia *Ouvir & Ver* (6 lições nos 6 idiomas).
- **Laboratório Acústico Profundo (v0.3.0):** Curva de Dissonância Sensorial (**Plomp–Levelt / Sethares**), Círculo de Quintas Editável (com fechamento da Quinta do Lobo `G#–Eb`) e Captura de Afinação pelo Microfone (`AudioWorklet` + YIN → `.scl`).
- **Arquitetura & Segurança:** Zero-Build, 100% offline via PWA (`sw.js`), CSP estrita, zero `innerHTML`/`eval`, 16 paletas WCAG × 4 arquiteturas visuais e localização completa em **6 idiomas** (PT, EN, ES, FR, AR-RTL, TR).

## Execução Local & Testes

```bash
# Servir localmente em http://localhost:8084
npm run serve

# Testes de integridade (29 módulos ESM, CSP, i18n e motores)
npm run test:integrity

# Smoke test E2E em navegador headless (Desktop + Mobile + RTL + Fases 2 a 6)
npm run test:smoke

# Suíte completa
npm run test:all
```

## Licença

MIT — consulte o arquivo `LICENSE`.
