# Sayr MicroLab (v1.2.0)

**Microtonal Piano, Historical Temperaments, Plomp–Levelt Acoustics Lab, Editable Circle of Fifths, Microphone-to-Scala Capture, A/B Progression Loop Player, Microtonal Ear Trainer, Live BroadcastChannel Sync, Teacher & Student .sayrpack Workflow, N-EDO/Ratios .scl Generator, Modal Drone, Diagnostics, Printable Sheets & USB/BLE MIDI Studio** — parte da suíte **Sayr Audio Labs**.

## Principais Recursos

- **Paridade de Estúdio (v1.2.0):**
  - **Gerador N-EDO / Razões → `.scl`:** crie divisões de 2 a 72-EDO ou escalas em razões justas (`9/8, 5/4, 4/3, 3/2...`) e aplique direto no palco;
  - **Drone Modal Contínuo (`1 + 5`):** acompanhamento sustentado na tônica e quinta atualizado ao vivo ao trocar temperamento ou A4;
  - **Diagnóstico do Estúdio:** telemetria local consolidada de módulos ESM, capacidade de `AudioWorklet`, `BroadcastChannel` e armazenamento local.
- **Dual Manual & Relatório do Aluno (v1.1.0):** Manual Duplo (`dual_manual`) e relatório `.sayrpack` (`kind: "student-report"`).
- **Estúdio Completo (v1.0.0):** Modo Professor (`.sayrpack` Assignments) e Pranchas Imprimíveis (`CSP-safe` + `@media print`).
- **8 Modelos Visuais de Teclado SVG (DOM API pura):** `12-TET`, `24-TET`, `32-TET`, `EDO / Scala`, **Wicki-Hayden** (4×8), **Harmonic Table** (4×8), **Jankó** (4×9) e **Manual Duplo**.
- **Arquitetura & Segurança:** Zero-Build, 100% offline via PWA (`sw.js`), CSP estrita, zero `innerHTML`/`eval`, 16 paletas WCAG × 4 arquiteturas visuais e localização completa em **6 idiomas** (PT, EN, ES, FR, AR-RTL, TR).

## Execução Local & Testes

```bash
# Servir localmente em http://localhost:8084
npm run serve

# Testes de integridade (33 módulos ESM, CSP, i18n e motores)
npm run test:integrity

# Smoke test E2E em navegador headless (Desktop + Mobile + RTL + Fases 2 a 8)
npm run test:smoke

# Suíte completa
npm run test:all
```

## Licença

MIT — consulte o arquivo `LICENSE`.
