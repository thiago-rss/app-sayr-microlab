const CACHE_NAME = 'sayr-microlab-v3.3.0';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './styles/micro.css',
  './styles/atelier.css',
  './js/main.js',
  './js/core/themes.js',
  './js/core/microI18n.js',
  './js/core/urlState.js',
  './js/core/computerKeyboard.js',
  './js/core/sayrSyncBridge.js',
  './js/core/sisterStudioLinks.js',
  './js/core/microManualContent.js',
  './js/security/securityGuard.js',
  './js/theory/scalaKbm.js',
  './js/theory/microExporters.js',
  './js/theory/listenSeeLessons.js',
  './js/theory/dissonanceAndFifths.js',
  './js/theory/progressionPlayer.js',
  './js/theory/microEarTrainer.js',
  './js/theory/hardwarePro.js',
  './js/theory/teacherAndSheets.js',
  './js/theory/studentSessionReport.js',
  './js/theory/edoAndRatiosGenerator.js',
  './js/theory/sessionPracticeLog.js',
  './js/theory/systemComparator.js',
  './js/theory/stageSetlist.js',
  './js/theory/phraseTrailDiagnostics.js',
  './js/theory/earSpacedReview.js',
  './js/theory/handsFreePedal.js',
  './js/theory/rhythmSpeedTools.js',
  './js/audio/audioSignalChain.js',
  './js/audio/instrumentAudioRegistry.js',
  './js/audio/midiMpeBridge.js',
  './js/audio/bleMidiBridge.js',
  './js/audio/workletPitchBridge.js',
  './js/audio/worklets/yinPitchWorklet.js',
  './js/audio/pianoSynthEngine.js',
  './js/audio/micTuningCapture.js',
  './js/audio/modalDroneEngine.js',
  './js/ui/keyboardRenderer.js',
  './js/ui/opticsView.js',
  './js/ui/commandPalette.js',
  './js/ui/acousticsLabView.js',
  './js/ui/printableSheetView.js',
  './js/ui/studioDiagnosticsView.js',
  './js/ui/systemComparatorView.js',
  './js/ui/stageSetlistView.js',
  './js/ui/phraseTrailView.js',
  './js/ui/earSrsView.js',
  './js/ui/handsFreePedalView.js',
  './js/ui/atelierCompartments.js',
  './js/ui/atelierIcons.js',
  './js/ui/capsuleView.js',
  './js/ui/bottomDockView.js',
  './js/ui/systemDossierView.js',
  './js/ui/audioCalibrationPanel.js',
  './js/audio/rhythmEngine.js',
  './js/theory/modalityCatalog.js',
  './js/core/themeGraphics.js',
  './js/ui/studioHelpModalView.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
// sw-rev: 2026-12-14-v3.3.0-suite-reorg-isolated-e2e
