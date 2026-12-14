// @ts-check
/**
 * microManualContent.js — Manual de Instrucoes (8 Capitulos), Atalhos (?) e Tutorial Guiado (4 Passos)
 * nos 6 idiomas do Sayr MicroLab (PT, EN, ES, FR, AR, TR — v1.7.0).
 */

const CONTENT = {
  pt: {
    modalTitle: 'Guia do Estúdio — Sayr MicroLab',
    tabManual: 'Manual (8 Cap.)',
    tabShortcuts: 'Atalhos (?)',
    tabOnboarding: 'Tutorial Guiado',
    btnPrevStep: 'Anterior',
    btnNextStep: 'Próximo',
    btnFinishTour: 'Concluir',
    chapters: [
      { title: '1. Palco Polifônico & 8 Teclados SVG', body: 'Alternância instantânea entre 12-TET, 24-TET, 32-TET, EDO/Scala, grades isomórficas (Wicki-Hayden, Harmonic Table, Jankó) e Manual Duplo, com suporte a toque, mouse e teclado do computador.' },
      { title: '2. Temperamentos Históricos & Comparação A/B', body: 'Compare Meantone 1/4-Coma, Pitagórico, Werckmeister III, Kirnberger e Vallotti contra 12-TET em tempo real usando a barra A/B ou a tecla \, observando a Quinta do Lobo e os batimentos em Hz.' },
      { title: '3. Scala (.scl / .kbm) & Gerador N-EDO / Razões', body: 'Importe arquivos .scl e .kbm ou gere escalas N-EDO (ex.: 19-EDO, 31-EDO, 53-EDO) e razões justas (5-Limit, Série Harmônica) com exportação limpa para sintetizadores e DAWs.' },
      { title: '4. Comparador Microtonal A vs. B (Delta c & Komas 53-TET)', body: 'Inspecione cada grau em cents, o desvio exato em Delta c e a equivalência em komas Holdrianos (53-TET, 1 H = 22.64c), além de exportar a tabela comparativa em CSV.' },
      { title: '5. Acústica Plomp-Levelt & Círculo de Quintas Editável', body: 'Analise a curva de aspereza sensorial do timbre ativo e edite qualquer uma das 12 quintas do círculo para construir seu próprio temperamento histórico e ouvir os batimentos.' },
      { title: '6. Captura Mic/Worklet, Perfis Acústicos & Rack Master FX', body: 'Detecte afinações reais com YIN em AudioWorklet, escolha entre 11 perfis acústicos, calibre o piso de ruído automaticamente e ajuste o Rack Master FX ou use Reativar Áudio / Panic.' },
      { title: '7. USB/BLE MIDI, MPE/MTS & Estúdios Irmãos (#s=...)', body: 'Conecte controladores USB ou Bluetooth MIDI, envie pacotes MTS e MPE, sincronize abas via BroadcastChannel e abra o estado atual direto no Oud Visualizer, Sayr Melograph ou Sayr FretLab.' },
      { title: '8. Setlist de Palco, Modo Zen & Pacotes .sayrpack', body: 'Salve snapshots completos para aula ou recital, navegue por pedal Bluetooth (PageDown / PageUp), use o Modo Zen com HUD flutuante e compartilhe tarefas ou relatórios .sayrpack.' }
    ],
    shortcuts: [
      { keys: 'Cmd+K / Ctrl+K', desc: 'Abrir ou fechar a Paleta de Comandos rápida' },
      { keys: '?', desc: 'Abrir este guia diretamente na aba de Atalhos' },
      { keys: 'PageDown / Alt+Right', desc: 'Avançar para o próximo snapshot do Setlist de Palco' },
      { keys: 'PageUp / Alt+Left', desc: 'Voltar ao snapshot anterior do Setlist de Palco' },
      { keys: 'Alt+0 .. Alt+6', desc: 'Alternar entre os compartimentos do Dock Atelier (0 = Todos)' },
      { keys: 'Space', desc: 'Segurar pedal de Sustain enquanto pressionado' },
      { keys: '[ / ]', desc: 'Transpor oitava do teclado do computador para baixo/cima' },
      { keys: '\\', desc: 'Alternar comparação rápida A/B com 12-TET' },
      { keys: 'Esc', desc: 'Fechar modal aberto ou acionar Panic Stop (silenciar vozes)' }
    ],
    tour: [
      { title: 'Passo 1/4 — Escolha um Temperamento ou Escala', body: 'Selecione um temperamento histórico (como Meantone 1/4-Coma) ou gere um N-EDO/Scala. Toque no palco SVG ou no teclado do computador e compare com 12-TET.' },
      { title: 'Passo 2/4 — Veja e Ouça o Desvio Microtonal', body: 'Observe a Matriz de Batimentos, o Astrolábio 360° e o Comparador A vs. B com komas Holdrianos (53-TET). Ative o Modo Daltonismo / Formas se preferir codificação por contornos.' },
      { title: 'Passo 3/4 — Calibre Áudio, Microfone e Master FX', body: 'No painel de Diagnóstico, escolha o preset do Rack Master FX (ex.: Warm Wood). Na captura por microfone, selecione um dos 11 perfis acústicos e clique em Auto-Calibrar Ruído.' },
      { title: 'Passo 4/4 — Monte seu Setlist de Palco', body: 'Salve snapshots das suas configurações favoritas no Setlist de Palco, entre no Modo Zen e troque instantaneamente com PageDown/PageUp ou pedal Bluetooth.' }
    ]
  },
  en: {
    modalTitle: 'Studio Guide — Sayr MicroLab',
    tabManual: 'Manual (8 Ch.)',
    tabShortcuts: 'Shortcuts (?)',
    tabOnboarding: 'Guided Tour',
    btnPrevStep: 'Previous',
    btnNextStep: 'Next',
    btnFinishTour: 'Finish',
    chapters: [
      { title: '1. Polyphonic Stage & 8 SVG Keyboards', body: 'Switch between 12-TET, 24-TET, 32-TET, EDO/Scala, isomorphic grids (Wicki-Hayden, Harmonic Table, Janko) and Dual Manual with touch, mouse and computer keyboard support.' },
      { title: '2. Historical Temperaments & A/B Comparison', body: 'Compare Quarter-Comma Meantone, Pythagorean, Werckmeister III, Kirnberger and Vallotti against 12-TET live using the A/B toggle or \ key while watching the Wolf Fifth and Hz beating.' },
      { title: '3. Scala (.scl / .kbm) & N-EDO / Ratios Generator', body: 'Load .scl and .kbm files or build N-EDO scales (19-EDO, 31-EDO, 53-EDO) and just ratios (5-Limit, Harmonic Series) with clean export to synths and DAWs.' },
      { title: '4. System Comparator A vs. B (Delta c & 53-TET Commas)', body: 'Inspect each degree in cents, exact Delta c deviation and Holdrian commas (53-TET, 1 H = 22.64c), plus one-click CSV table export.' },
      { title: '5. Plomp-Levelt Acoustics & Editable Circle of Fifths', body: 'Visualize sensory roughness for the active timbre and tweak any of the 12 fifths to design custom historical temperaments and audition beating rates.' },
      { title: '6. Mic/Worklet Capture, Acoustic Profiles & Master FX Rack', body: 'Track real acoustic pitch with AudioWorklet YIN, pick from 11 instrument profiles, run automatic noise-floor calibration and control the Master FX Rack or Rearm Audio / Panic.' },
      { title: '7. USB/BLE MIDI, MPE/MTS & Sister Studios (#s=...)', body: 'Connect USB or Bluetooth MIDI gear, transmit MTS and MPE tuning, sync tabs over BroadcastChannel and launch Oud Visualizer, Sayr Melograph or Sayr FretLab with the active state.' },
      { title: '8. Stage Setlist, Zen Mode & .sayrpack Workflow', body: 'Store complete recital or class snapshots, step through them with Bluetooth pedals (PageDown / PageUp), perform in Zen Mode with floating HUD and exchange .sayrpack assignments or reports.' }
    ],
    shortcuts: [
      { keys: 'Cmd+K / Ctrl+K', desc: 'Open or close the quick Command Palette' },
      { keys: '?', desc: 'Open this studio guide directly on Shortcuts' },
      { keys: 'PageDown / Alt+Right', desc: 'Advance to the next Stage Setlist snapshot' },
      { keys: 'PageUp / Alt+Left', desc: 'Return to the previous Stage Setlist snapshot' },
      { keys: 'Alt+0 .. Alt+6', desc: 'Switch between Atelier Dock compartments (0 = All Panels)' },
      { keys: 'Space', desc: 'Hold Sustain pedal while pressed' },
      { keys: '[ / ]', desc: 'Transpose computer keyboard octave down/up' },
      { keys: '\\', desc: 'Toggle instant A/B comparison with 12-TET' },
      { keys: 'Esc', desc: 'Close active modal or trigger Panic Stop (silence voices)' }
    ],
    tour: [
      { title: 'Step 1/4 — Pick a Temperament or Scale', body: 'Choose a historical temperament (such as Meantone 1/4-Comma) or generate an N-EDO/Scala scale. Play the SVG stage or computer keys and compare with 12-TET.' },
      { title: 'Step 2/4 — Inspect Microtonal Deviations', body: 'Check the Beating Matrix, 360 Astrolabe and System Comparator A vs. B in 53-TET Holdrian commas. Enable Colorblind / Shapes mode for high-contrast pattern cues.' },
      { title: 'Step 3/4 — Calibrate Audio, Mic & Master FX', body: 'Pick a Master FX Rack preset (e.g. Warm Wood) in Diagnostics. In Mic Capture, select one of the 11 acoustic profiles and run Auto-Calibrate Noise.' },
      { title: 'Step 4/4 — Build Your Stage Setlist', body: 'Save your favorite setups as Stage Setlist snapshots, switch to Zen Mode and navigate hands-free using PageDown/PageUp or a Bluetooth pedal.' }
    ]
  },
  es: {
    modalTitle: 'Guía del Estudio — Sayr MicroLab',
    tabManual: 'Manual (8 Cap.)',
    tabShortcuts: 'Atajos (?)',
    tabOnboarding: 'Tour Guiado',
    btnPrevStep: 'Anterior',
    btnNextStep: 'Siguiente',
    btnFinishTour: 'Finalizar',
    chapters: [
      { title: '1. Escenario Polifónico y 8 Teclados SVG', body: 'Cambia entre 12-TET, 24-TET, 32-TET, EDO/Scala, rejillas isomórficas (Wicki-Hayden, Harmonic Table, Janko) y Manual Doble con tacto, ratón y teclado de computadora.' },
      { title: '2. Temperamentos Históricos y Comparación A/B', body: 'Compara Meantone 1/4-Coma, Pitagórico, Werckmeister III, Kirnberger y Vallotti frente a 12-TET en vivo con A/B o la tecla \ viendo la Quinta del Lobo y batimentos Hz.' },
      { title: '3. Scala (.scl / .kbm) y Generador N-EDO / Razones', body: 'Carga archivos .scl y .kbm o genera escalas N-EDO (19-EDO, 31-EDO, 53-EDO) y razones justas con exportación lista para sintetizadores y DAWs.' },
      { title: '4. Comparador A vs. B (Delta c y Komas 53-TET)', body: 'Analiza cada grado en cents, el desvío exacto en Delta c y su equivalencia en komas Holdrianos (53-TET, 1 H = 22.64c), con exportación directa a CSV.' },
      { title: '5. Acústica Plomp-Levelt y Círculo de Quintas Editable', body: 'Explora la curva de aspereza sensorial del timbre activo y ajusta cualquiera de las 12 quintas para crear temperamentos propios.' },
      { title: '6. Captura Mic/Worklet, Perfiles Acústicos y Master FX', body: 'Captura afinaciones reales con YIN en AudioWorklet, elige entre 11 perfiles acústicos, calibra el piso de ruido automáticamente y controla el Rack Master FX o Reactivar Audio.' },
      { title: '7. USB/BLE MIDI, MPE/MTS y Estudios Hermanos (#s=...)', body: 'Conecta controladores USB o BLE MIDI, envía afinación MTS/MPE, sincroniza pestañas por BroadcastChannel y abre el estado actual en Oud Visualizer, Sayr Melograph o Sayr FretLab.' },
      { title: '8. Setlist de Escenario, Modo Zen y .sayrpack', body: 'Guarda snapshots completos para clase o concierto, cambia con pedal Bluetooth (PageDown / PageUp), usa el HUD en Modo Zen y comparte paquetes .sayrpack.' }
    ],
    shortcuts: [
      { keys: 'Cmd+K / Ctrl+K', desc: 'Abrir o cerrar la Paleta de Comandos' },
      { keys: '?', desc: 'Abrir esta guía en la pestaña de Atajos' },
      { keys: 'PageDown / Alt+Right', desc: 'Avanzar al siguiente snapshot del Setlist' },
      { keys: 'PageUp / Alt+Left', desc: 'Volver al snapshot anterior del Setlist' },
      { keys: 'Alt+0 .. Alt+6', desc: 'Cambiar entre compartimentos del Dock Atelier (0 = Todos)' },
      { keys: 'Space', desc: 'Mantener el pedal de Sustain activo' },
      { keys: '[ / ]', desc: 'Subir o bajar octava del teclado de PC' },
      { keys: '\\', desc: 'Alternar comparación rápida A/B con 12-TET' },
      { keys: 'Esc', desc: 'Cerrar modal abierto o ejecutar Panic Stop' }
    ],
    tour: [
      { title: 'Paso 1/4 — Elige Temperamento o Escala', body: 'Selecciona un temperamento histórico o genera una escala N-EDO/Scala y compárala al instante con 12-TET.' },
      { title: 'Paso 2/4 — Inspecciona Desvíos y Komas', body: 'Observa la Matriz de Batimentos, el Astrolabio 360° y el Comparador A vs. B en komas 53-TET. Activa Daltonismo / Formas cuando lo necesites.' },
      { title: 'Paso 3/4 — Calibra Audio, Mic y Master FX', body: 'Elige un preset del Rack Master FX en Diagnóstico y selecciona uno de los 11 perfiles acústicos con Auto-Calibrar Ruido.' },
      { title: 'Paso 4/4 — Arma tu Setlist de Escenario', body: 'Guarda snapshots en el Setlist, activa el Modo Zen y navega sin manos con PageDown/PageUp o pedal Bluetooth.' }
    ]
  },
  fr: {
    modalTitle: 'Guide du Studio — Sayr MicroLab',
    tabManual: 'Manuel (8 Ch.)',
    tabShortcuts: 'Raccourcis (?)',
    tabOnboarding: 'Visite Guidée',
    btnPrevStep: 'Précédent',
    btnNextStep: 'Suivant',
    btnFinishTour: 'Terminer',
    chapters: [
      { title: '1. Scène Polyphonique & 8 Claviers SVG', body: 'Basculez entre 12-TET, 24-TET, 32-TET, EDO/Scala, grilles isomorphiques (Wicki-Hayden, Harmonic Table, Janko) et Double Clavier au toucher, à la souris ou au clavier.' },
      { title: '2. Tempéraments Historiques & Comparaison A/B', body: 'Comparez Mésotonique 1/4-Comma, Pythagoricien, Werckmeister III, Kirnberger et Vallotti au 12-TET en direct avec A/B ou la touche \.' },
      { title: '3. Scala (.scl / .kbm) & Générateur N-EDO / Rapports', body: 'Importez vos fichiers .scl/.kbm ou générez des gammes N-EDO et des rapports justes prêts à exporter vers vos synthétiseurs et DAWs.' },
      { title: '4. Comparateur A vs. B (Delta c & Komas 53-TET)', body: 'Examinez chaque degré en cents, son écart exact Delta c et sa valeur en komas Holdriens (53-TET, 1 H = 22.64c), avec export CSV.' },
      { title: '5. Acoustique Plomp-Levelt & Cercle des Quintes Éditable', body: 'Visualisez la rugosité sensorielle du timbre actif et ajustez chacune des 12 quintes pour forger votre propre tempérament.' },
      { title: '6. Capture Micro/Worklet, Profils Acoustiques & Master FX', body: 'Détectez la hauteur réelle en AudioWorklet YIN, choisissez parmi 11 profils acoustiques, calibrez le bruit ambiant et pilotez le Rack Master FX ou Réarmer Audio.' },
      { title: '7. USB/BLE MIDI, MPE/MTS & Studios Sœurs (#s=...)', body: 'Connectez vos contrôleurs USB/BLE MIDI, envoyez MTS/MPE, synchronisez vos onglets via BroadcastChannel et ouvrez Oud Visualizer, Sayr Melograph ou Sayr FretLab.' },
      { title: '8. Setlist de Scène, Mode Zen & Flux .sayrpack', body: 'Enregistrez des snapshots de concert ou de cours, naviguez à la pédale Bluetooth (PageDown / PageUp), profitez du HUD Zen et partagez des fichiers .sayrpack.' }
    ],
    shortcuts: [
      { keys: 'Cmd+K / Ctrl+K', desc: 'Ouvrir ou fermer la Palette de Commandes' },
      { keys: '?', desc: 'Ouvrir ce guide directement sur les Raccourcis' },
      { keys: 'PageDown / Alt+Right', desc: 'Passer au snapshot suivant du Setlist' },
      { keys: 'PageUp / Alt+Left', desc: 'Revenir au snapshot précédent du Setlist' },
      { keys: 'Alt+0 .. Alt+6', desc: 'Basculer entre les compartiments du Dock Atelier (0 = Tous)' },
      { keys: 'Space', desc: 'Maintenir la pédale de Sustain' },
      { keys: '[ / ]', desc: 'Transposer l octave du clavier ordinateur' },
      { keys: '\\', desc: 'Basculer la comparaison rapide A/B 12-TET' },
      { keys: 'Esc', desc: 'Fermer la fenêtre active ou déclencher Panic Stop' }
    ],
    tour: [
      { title: 'Étape 1/4 — Choisissez un Tempérament', body: 'Sélectionnez un tempérament historique ou générez un N-EDO/Scala et écoutez la différence en A/B face au 12-TET.' },
      { title: 'Étape 2/4 — Analysez les Écarts Microtonaux', body: 'Consultez la Matrice de Battements, l Astrolabe 360° et le Comparateur A vs. B en komas 53-TET. Activez Daltonisme / Formes au besoin.' },
      { title: 'Étape 3/4 — Calibrez Audio, Micro & Master FX', body: 'Choisissez un preset Master FX dans Diagnostic et un des 11 profils acoustiques avec Auto-Calibrer le Bruit.' },
      { title: 'Étape 4/4 — Préparez votre Setlist de Scène', body: 'Sauvegardez vos snapshots dans le Setlist, activez le Mode Zen et changez de scène avec PageDown/PageUp ou pédale Bluetooth.' }
    ]
  },
  ar: {
    modalTitle: 'دليل الاستوديو — Sayr MicroLab',
    tabManual: 'الدليل (8 فصول)',
    tabShortcuts: 'الاختصارات (?)',
    tabOnboarding: 'جولة إرشادية',
    btnPrevStep: 'السابق',
    btnNextStep: 'التالي',
    btnFinishTour: 'إنهاء',
    chapters: [
      { title: '1. المسرح متعدد الأصوات و8 لوحات SVG', body: 'انتقل فوراً بين 12-TET و24-TET و32-TET وEDO/Scala والشبكات المتماثلة (Wicki-Hayden وHarmonic Table وJanko) واللوحة المزدوجة باللمس أو الفأرة أو لوحة المفاتيح.' },
      { title: '2. التعديلات التاريخية والمقارنة المباشرة A/B', body: 'قارن Meantone وفيثاغورس وWerckmeister III وVallotti مقابل 12-TET مباشرة عبر زر A/B أو مفتاح \ مع مراقبة النبضات بالهرتز.' },
      { title: '3. ملفات Scala (.scl / .kbm) ومولد N-EDO والنسب', body: 'استورد ملفات .scl و.kbm أو أنشئ سلالم N-EDO ونسباً طبيعية صافية مع تصدير نظيف لأجهزة السينث والـ DAW.' },
      { title: '4. مقارن الأنظمة A مقابل B (سنت وكوما 53-TET)', body: 'افحص كل درجة بالسنت والانحراف الدقيق Delta c وما يعادله بكوما هولدريان (53-TET) مع تصدير الجدول بصيغة CSV.' },
      { title: '5. صوتيات Plomp-Levelt ودائرة الخامس القابلة للتعديل', body: 'حلّل منحنى الخشونة الحسية وعدّل أي خامسة في الدائرة لتصميم تعديل تاريخي مخصص.' },
      { title: '6. التقاط الميكروفون و11 ملفاً صوتياً ومعالج Master FX', body: 'التقط الترددات الحقيقية عبر AudioWorklet YIN واختر من بين 11 ملف آلة وعاير ضوضاء الغرفة تلقائياً مع زر إعادة تنشيط الصوت.' },
      { title: '7. USB/BLE MIDI وMPE/MTS والاستوديوهات الشقيقة', body: 'اربط أجهزة MIDI وBLE وأرسل حزم MTS/MPE وزامن التبويبات عبر BroadcastChannel وافتح الحالة مباشرة في Oud Visualizer وSayr Melograph وSayr FretLab.' },
      { title: '8. قائمة المسرح (Setlist) والوضع الهادئ و.sayrpack', body: 'احفظ لقطات كاملة للحفلات والدروس وتنقل بدواسة البلوتوث (PageDown / PageUp) مع شريط HUD في الوضع الهادئ وتبادل ملفات .sayrpack.' }
    ],
    shortcuts: [
      { keys: 'Cmd+K / Ctrl+K', desc: 'فتح أو إغلاق لوحة الأوامر السريعة' },
      { keys: '?', desc: 'فتح هذا الدليل مباشرة على الاختصارات' },
      { keys: 'PageDown / Alt+Right', desc: 'الانتقال إلى اللقطة التالية في قائمة المسرح' },
      { keys: 'PageUp / Alt+Left', desc: 'العودة إلى اللقطة السابقة في قائمة المسرح' },
      { keys: 'Alt+0 .. Alt+6', desc: 'التبديل السريع بين أقسام شريط أتيليه (0 = جميع اللوحات)' },
      { keys: 'Space', desc: 'تفعيل دواسة الاستمرار (Sustain) أثناء الضغط' },
      { keys: '[ / ]', desc: 'خفض أو رفع الأوكتاف في لوحة مفاتيح الحاسوب' },
      { keys: '\\', desc: 'تبديل المقارنة السريعة A/B مع 12-TET' },
      { keys: 'Esc', desc: 'إغلاق النافذة المفتوحة أو إيقاف فوري للصوت (Panic)' }
    ],
    tour: [
      { title: 'الخطوة 1/4 — اختر تعديلاً أو سلماً', body: 'اختر تعديلاً تاريخياً أو أنشئ سلم N-EDO/Scala واعزف على المسرح مع المقارنة الفورية مقابل 12-TET.' },
      { title: 'الخطوة 2/4 — راقب الانحرافات والكوما', body: 'اطّلع على مصفوفة النبضات والأسطرلاب 360 ومقارن A مقابل B بكوما 53-TET، وفعّل وضع عمى الألوان والأشكال عند الحاجة.' },
      { title: 'الخطوة 3/4 — عاير الصوت والميكروفون وMaster FX', body: 'اختر إعداد Master FX في التشخيص وحدد أحد الملفات الصوتية الـ 11 ثم اضغط معايرة الضوضاء تلقائياً.' },
      { title: 'الخطوة 4/4 — جهّز قائمة المسرح (Setlist)', body: 'احفظ إعداداتك المفضلة في قائمة المسرح وادخل الوضع الهادئ للتنقل عبر PageDown/PageUp أو دواسة بلوتوث.' }
    ]
  },
  tr: {
    modalTitle: 'Stüdyo Kılavuzu — Sayr MicroLab',
    tabManual: 'Kılavuz (8 Böl.)',
    tabShortcuts: 'Kısayollar (?)',
    tabOnboarding: 'Rehberli Tur',
    btnPrevStep: 'Önceki',
    btnNextStep: 'Sonraki',
    btnFinishTour: 'Bitir',
    chapters: [
      { title: '1. Polifonik Sahne ve 8 SVG Klavye', body: '12-TET, 24-TET, 32-TET, EDO/Scala, izomorfik ızgaralar (Wicki-Hayden, Harmonic Table, Janko) ve Çift Klavye arasında dokunmatik, fare veya bilgisayar klavyesiyle geçiş yapın.' },
      { title: '2. Tarihi Temperamanlar ve A/B Karşılaştırma', body: 'Meantone 1/4-Koma, Pisagor, Werckmeister III, Kirnberger ve Vallotti sistemlerini A/B düğmesi veya \ tuşuyla canlı olarak 12-TET ile karşılaştırın.' },
      { title: '3. Scala (.scl / .kbm) ve N-EDO / Oran Üretici', body: '.scl/.kbm dosyaları yükleyin veya sentezleyiciler ve DAW yazılımları için N-EDO (19/31/53-EDO) ve saf oran dizileri üretin.' },
      { title: '4. A vs. B Sistem Karşılaştırıcı (Sent ve 53-TET Koma)', body: 'Her dereceyi sent, tam Delta c farkı ve Holdrian koması (53-TET, 1 H = 22.64c) cinsinden inceleyin ve tabloyu CSV olarak dışa aktarın.' },
      { title: '5. Plomp-Levelt Akustiği ve Düzenlenebilir Beşliler Çemberi', body: 'Aktif tınının duyusal pürüzlülük eğrisini görün ve 12 beşliden herhangi birini düzenleyerek kendi temperamanınızı oluşturun.' },
      { title: '6. Mikrofon/Worklet Yakalama, 11 Akustik Profil ve Master FX', body: 'AudioWorklet YIN ile gerçek perde yakalayın, 11 enstrüman profilinden birini seçin, gürültü tabanını otomatik kalibre edin ve Master FX veya Panic Stop kullanın.' },
      { title: '7. USB/BLE MIDI, MPE/MTS ve Kardeş Stüdyolar (#s=...)', body: 'USB veya Bluetooth MIDI bağlayın, MTS/MPE gönderin, BroadcastChannel ile sekmeleri eşitleyin ve durumu doğrudan Oud Visualizer, Sayr Melograph veya Sayr FretLab ile açın.' },
      { title: '8. Sahne Setlisti, Zen Modu ve .sayrpack İş Akışı', body: 'Ders veya konser anlık görüntülerini kaydedin, Bluetooth pedal (PageDown / PageUp) ile gezinin, Zen HUD kullanın ve .sayrpack dosyaları paylaşın.' }
    ],
    shortcuts: [
      { keys: 'Cmd+K / Ctrl+K', desc: 'Hızlı Komut Paletini aç veya kapat' },
      { keys: '?', desc: 'Bu kılavuzu doğrudan Kısayollar sekmesinde aç' },
      { keys: 'PageDown / Alt+Right', desc: 'Sonraki Sahne Setlist anlık görüntüsüne geç' },
      { keys: 'PageUp / Alt+Left', desc: 'Önceki Sahne Setlist anlık görüntüsüne dön' },
      { keys: 'Alt+0 .. Alt+6', desc: 'Atelier Dock bölmeleri arasında hızlı geçiş (0 = Tüm Paneller)' },
      { keys: 'Space', desc: 'Basılı tutulduğu sürece Sustain pedalını etkinleştir' },
      { keys: '[ / ]', desc: 'Bilgisayar klavyesi oktavını düşür/yükselt' },
      { keys: '\\', desc: '12-TET ile anlık A/B karşılaştırmasını aç/kapat' },
      { keys: 'Esc', desc: 'Açık pencereyi kapat veya Panic Stop (sesleri sustur)' }
    ],
    tour: [
      { title: 'Adım 1/4 — Bir Temperaman veya Dizi Seçin', body: 'Tarihi bir temperaman seçin ya da N-EDO/Scala üretin; SVG sahnesinde çalıp 12-TET ile A/B karşılaştırın.' },
      { title: 'Adım 2/4 — Mikrotonal Sapmaları İnceleyin', body: 'Vuruş Matrisi, 360 Astrolab ve 53-TET komalı A vs. B Karşılaştırıcıyı izleyin. Gerekirse Renk Körlüğü / Şekiller modunu açın.' },
      { title: 'Adım 3/4 — Ses, Mikrofon ve Master FX Ayarlayın', body: 'Tanılama bölümünde Master FX ön ayarını seçin; Mikrofon yakalamada 11 profilden birini seçip Gürültü Otomatik Kalibrasyon çalıştırın.' },
      { title: 'Adım 4/4 — Sahne Setlistinizi Oluşturun', body: 'Favori kurulumlarınızı Setlist içine kaydedin, Zen Moduna geçin ve PageDown/PageUp veya Bluetooth pedal ile yönetin.' }
    ]
  }
};

export function getMicroManualContent(lang = 'pt') {
  return CONTENT[lang] || CONTENT.en;
}
