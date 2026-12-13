# Sayr MicroLab (v0.3.0)

**Microtonal Piano, Historical Temperaments, Plomp–Levelt Acoustics Lab, Editable Circle of Fifths, Microphone-to-Scala Capture & USB/BLE MIDI Studio** — parte da suíte **Sayr Audio Labs**.

## Principais Recursos

- **5 Modelos Visuais de Teclado SVG (DOM API pura, 1 oitava inicial expansível para 2 ou 3 oitavas):**
  - `12-TET` Clássico (12 teclas/oitava) com destaque de Tônica e Quinta do Lobo;
  - `24-TET` Árabe / Maqam (24 teclas/oitava com quartos de tom);
  - `32-TET` Microtonal (32 passos/oitava);
  - `EDO / Scala` (17, 19, 22, 24, 31, 53-EDO e arquivos `.scl` / `.kbm` customizados);
  - **Grade Isomórfica Wicki-Hayden** (matriz escalonada 4×8 adaptativa).
- **12 Temperamentos Históricos & Comparador A/B:** 1/4-Coma Meantone, Pitagórico, Just Intonation 5-Limit, Werckmeister III, Kirnberger III, Vallotti, 24-TET Árabe, 53-TET Otomano, entre outros, com curva de estiramento **Railsback** e comparação instantânea com 12-TET.
- **Laboratório Acústico Profundo (v0.3.0):**
  - **Curva de Dissonância Sensorial (Plomp–Levelt / Sethares):** gráfico SVG em tempo real adaptado ao espectro do timbre ativo (`0–1200c`), destacando vales de consonância e sobrepondo os graus da escala ativa;
  - **Círculo de Quintas Editável:** ajuste fino das 11 quintas em frações de coma sintônica/pitagórica com fechamento exato na Quinta do Lobo (`G#–Eb`), erro médio das terças maiores e aplicação instantânea no palco como `.scl`;
  - **Captura de Afinação pelo Microfone (`AudioWorklet` + YIN → `.scl`):** mede notas reais de um piano ou instrumento acústico, agrupa graus por mediana robusta e gera uma escala `.scl` ativa.
- **Oriental Scale Tuner (Maqam ao Vivo):** 12 alavancas individuais em passos de ±25c (presets *Rast*, *Bayati*, *Saba*, *Sikah*, *Hijaz*).
- **Óptica Acústica em Tempo Real:** **Astrolábio Polifônico 360°** e **Matriz de Batimentos (Hz)** par-a-par com detecção de consonância pura/suave/rápida.
- **Produtividade & Pedagogia:**
  - **Paleta de Comandos (`Ctrl+K` / `Cmd+K`)** com busca rápida;
  - **Modo Zen** focado no palco e óptica;
  - **Construtor de Acordes (Hold)** para empilhar e inspecionar vozes sem manter teclas pressionadas;
  - **Guia Interativo "Ouvir & Ver"** com 6 experiências acústicas prontas nos 6 idiomas.
- **Conectividade & Interoperabilidade:**
  - **Web MIDI USB + BLE MIDI GATT** com saída **MPE Thru** e pacotes **MTS SysEx**;
  - Importação/Exportação de **`.scl`**, **`.kbm`**, **MIDI Microtonal (`.mid` SMF0 + RPN ±2st)** e pacotes portáteis **`.sayrpack` (`sayrpack/v1`)**;
  - Links cruzados `#s=...` integrados ao Portal **Sayr Audio Labs** (*Oud Visualizer*, *Sayr Melograph*, *Sayr FretLab*).
- **Arquitetura & Segurança:** Zero-Build, 100% offline via PWA (`sw.js`), CSP estrita, zero `innerHTML`/`eval`, 16 paletas WCAG × 4 arquiteturas visuais e localização completa em **6 idiomas** (PT, EN, ES, FR, AR-RTL, TR).

## Execução Local & Testes

```bash
# Servir localmente em http://localhost:8084
npm run serve

# Testes de integridade (23 módulos ESM, CSP, i18n, motor microtonal, Plomp-Levelt, YIN e exportadores)
npm run test:integrity

# Smoke test E2E em navegador headless (Desktop + Mobile + RTL + Fases 2 e 3)
npm run test:smoke

# Suíte completa
npm run test:all
```

## Licença

MIT — consulte o arquivo `LICENSE`.
