// sw-rev: 2026-12-14-v5.2.0-marco3-complete-theory-hub
const CACHE_NAME = 'sayr-microlab-v5.2.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './styles/atelier-v4.css',
  './js/main.js',
  './js/state/store.js',
  './js/core/themes.js',
  './js/core/themeGraphics.js',
  './js/core/v4I18n.js',
  './js/core/svgIcons.js',
  './js/core/qwertyProfiles.js',
  './js/core/qwertyMapper.js',
  './js/core/sisterStudioLinks.js',
  './js/security/securityGuard.js',
  './js/theory/scalaKbm.js',
  './js/theory/temperamentCatalogV4.js',
  './js/theory/modalityCatalog.js',
  './js/theory/harmonicField.js',
  './js/theory/acousticsEngineV4.js',
  './js/theory/earSrsEngineV4.js',
  './js/theory/listenSeeLessons.js',
  './js/theory/microEarTrainer.js',
  './js/theory/progressionPlayer.js',
  './js/theory/exportersV4.js',
  './js/audio/audioSignalChain.js',
  './js/audio/instrumentAudioRegistry.js',
  './js/audio/pianoSynthEngine.js',
  './js/audio/rhythmEngine.js',
  './js/audio/midiMpeBridge.js',
  './js/audio/bleMidiBridge.js',
  './js/audio/workletPitchBridge.js',
  './js/audio/worklets/yinPitchWorklet.js',
  './js/ui/audioCalibrationPanel.js',
  './js/views/keyboardArtisticForms.js',
  './js/views/concertKeyboardView.js',
  './js/views/qwertyLegendView.js',
  './js/views/headerAndPopoversView.js',
  './js/views/commandCapsuleView.js',
  './js/views/bottomDockAndDossierView.js',
  './js/views/acousticsPillarView.js',
  './js/views/studyPillarView.js',
  './js/views/toolsPillarView.js',
  './js/core/sayrSyncBridgeV5.js',
  './js/core/sayrSyncBridge.js',
  './js/audio/midiInputRouter.js',
  './js/views/studioHelpModalView.js',
  './js/views/curriculumAndTeacherView.js',
  './js/theory/teacherStudentPack.js',
  './js/theory/theoryCurriculumAndGlossary.js',
  './js/views/harmonicSeriesSubView.js',
  './js/theory/harmonicSeriesTonnetz.js',
  './js/theory/soundPhysicsEngine.js',
  './js/views/modulationRadarSubView.js',
  './js/views/chordBuilderSubView.js',
  './js/views/microtonalStaffView.js',
  './js/theory/modulationRadarEngine.js',
  './js/theory/chordBuilderEngine.js'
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
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
