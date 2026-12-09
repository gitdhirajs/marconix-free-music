import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveStationCatalog,
  dialPositionToFrequency,
  evaluateReception,
  formatFrequencyReading,
  frequencyToDialPosition,
  getStationsForBand,
  stepWaveband,
} from './stations';

test('dialPositionToFrequency maps boundaries accurately per waveband', () => {
  assert.equal(dialPositionToFrequency('VHF', 0), 86.0);
  assert.equal(dialPositionToFrequency('VHF', 1), 100.5);
  assert.equal(dialPositionToFrequency('SW', 0), 3.2);
  assert.equal(dialPositionToFrequency('SW', 1), 21.8);
  assert.equal(dialPositionToFrequency('MED', 0), 185);
  assert.equal(dialPositionToFrequency('MED', 1), 575);
  assert.equal(dialPositionToFrequency('LONG', 0), 1150);
  assert.equal(dialPositionToFrequency('LONG', 1), 2050);
  assert.equal(dialPositionToFrequency('GRAM', 0.3), 78);
});

test('frequencyToDialPosition round-trips VHF and MED frequencies', () => {
  const vhfPos = frequencyToDialPosition('VHF', 93.25);
  assert.ok(Math.abs(vhfPos - 0.5) < 0.001);

  const medPos = frequencyToDialPosition('MED', 380);
  assert.ok(Math.abs(medPos - 0.5) < 0.001);
});

test('evaluateReception locks strongly onto exact station center and matches exact printed frequency', () => {
  const vhfHome = getStationsForBand('VHF').find((s) => s.id === 'vhf-home');
  assert.ok(vhfHome, 'expected BBC Home Service on VHF');

  const locked = evaluateReception('VHF', vhfHome.dialPosition);
  assert.equal(locked.isLocked, true);
  assert.equal(locked.lockedStation?.id, 'vhf-home');
  assert.equal(locked.frequency, 93.5);
  assert.equal(locked.formattedFrequency, '93.5 MC/S');
  assert.ok(locked.signalStrength > 0.99);
  assert.equal(locked.heterodyneHz, 0);

  const medLux = getStationsForBand('MED').find((s) => s.id === 'mw-luxemburg');
  assert.ok(medLux);
  const lockedLux = evaluateReception('MED', medLux.dialPosition);
  assert.equal(lockedLux.frequency, 208);
  assert.equal(lockedLux.formattedFrequency, '208 MTRS');

  const staticSpot = evaluateReception('VHF', 0.03);
  assert.equal(staticSpot.isLocked, false);
  assert.equal(staticSpot.lockedStation, null);
  assert.ok(staticSpot.signalStrength < 0.15);
});

test('AM/LW off-center tuning generates realistic heterodyne whistle while VHF stays whistle-free', () => {
  const medLux = getStationsForBand('MED').find((s) => s.id === 'mw-luxemburg');
  assert.ok(medLux);

  const offCenterMed = evaluateReception('MED', medLux.dialPosition + 0.022);
  assert.ok(offCenterMed.heterodyneHz > 200, `expected AM heterodyne > 200Hz, got ${offCenterMed.heterodyneHz}`);

  const deadCenterMed = evaluateReception('MED', medLux.dialPosition);
  assert.equal(deadCenterMed.heterodyneHz, 0);

  const vhfLight = getStationsForBand('VHF').find((s) => s.id === 'vhf-light');
  assert.ok(vhfLight);
  const offCenterVhf = evaluateReception('VHF', vhfLight.dialPosition + 0.02);
  assert.equal(offCenterVhf.heterodyneHz, 0);
});

test('GRAM band always locks to turntable phono input with full strength', () => {
  const gram = evaluateReception('GRAM', 0.12);
  assert.equal(gram.isLocked, true);
  assert.equal(gram.signalStrength, 1);
  assert.equal(gram.formattedFrequency, 'PHONO · 78 RPM');
});

test('formatFrequencyReading and stepWaveband behave deterministically including Shortwave', () => {
  assert.equal(formatFrequencyReading('VHF', 89.1), '89.1 MC/S');
  assert.equal(formatFrequencyReading('SW', 9.41), '9.41 MHz');
  assert.equal(formatFrequencyReading('MED', 247), '247 MTRS');
  assert.equal(formatFrequencyReading('LONG', 1500), '1500 MTRS');

  assert.equal(stepWaveband('GRAM', -1), 'GRAM');
  assert.equal(stepWaveband('GRAM', 1), 'LONG');
  assert.equal(stepWaveband('LONG', 1), 'MED');
  assert.equal(stepWaveband('MED', 1), 'SW');
  assert.equal(stepWaveband('SW', 1), 'VHF');
  assert.equal(stepWaveband('VHF', 1), 'VHF');

  // Model-specific waveband stepping (e.g. non-SW Ekco U319 skips SW)
  assert.equal(stepWaveband('MED', 1, ['GRAM', 'LONG', 'MED', 'VHF']), 'VHF');
  // SW-capable Sony CRF-230 steps LONG -> MED -> SW -> VHF
  assert.equal(stepWaveband('MED', 1, ['LONG', 'MED', 'SW', 'VHF']), 'SW');
});

test('Shortwave (SW) locks cleanly onto world stations and generates heterodyne when off-center', () => {
  const bbcWorld = getStationsForBand('SW').find((s) => s.id === 'sw-bbcws');
  assert.ok(bbcWorld, 'expected BBC World Service on SW');

  const locked = evaluateReception('SW', bbcWorld.dialPosition);
  assert.equal(locked.isLocked, true);
  assert.equal(locked.formattedFrequency, '9.41 MHz');
  assert.equal(locked.heterodyneHz, 0);

  const offCenter = evaluateReception('SW', bbcWorld.dialPosition + 0.02);
  assert.ok(offCenter.heterodyneHz > 250, `expected SW heterodyne > 250Hz, got ${offCenter.heterodyneHz}`);
});

test('buildLiveStationCatalog classifies bands authentically with zero cross-band duplication', () => {
  // Simulate a small island nation (like Maldives) with only 4 stations including an FM station
  const maldivesMock = [
    {
      id: 'mv-1',
      name: 'Dhivehi FM',
      dialLabel: 'DHIVEHI FM',
      location: 'Maldives',
      countryCode: 'MV',
      streamUrl: 'https://radio.psm.mv/fmair',
      tags: 'fm · music',
    },
    {
      id: 'mv-2',
      name: 'Dhivehi Raajjeyge Adu',
      dialLabel: 'DHIVEHI',
      location: 'Maldives',
      countryCode: 'MV',
      streamUrl: 'https://radio.psm.mv/draair',
      tags: 'news · talk',
    },
    {
      id: 'mv-3',
      name: 'Dheenuge Adu',
      dialLabel: 'DHEENUGE ADU',
      location: 'Maldives',
      countryCode: 'MV',
      streamUrl: 'https://radio.psm.mv/dheenugeaduair',
      tags: 'radio',
    },
    {
      id: 'mv-4',
      name: 'Island Breeze FM',
      dialLabel: 'ISLAND FM',
      location: 'Maldives',
      countryCode: 'MV',
      streamUrl: 'https://streams.example.org/island-fm.mp3',
      tags: 'fm · pop',
    },
  ];

  const catalog = buildLiveStationCatalog(maldivesMock);
  const vhf = getStationsForBand('VHF', catalog);
  const med = getStationsForBand('MED', catalog);
  const longW = getStationsForBand('LONG', catalog);
  const sw = getStationsForBand('SW', catalog);

  // Explicit FM stations stay on VHF/FM and NEVER leak onto SW or LW!
  assert.ok(vhf.some((s) => s.dialLabel === 'DHIVEHI FM'));
  assert.ok(!sw.some((s) => s.dialLabel === 'DHIVEHI FM'));
  assert.ok(!longW.some((s) => s.dialLabel === 'DHIVEHI FM'));
  assert.ok(!med.some((s) => s.dialLabel === 'DHIVEHI FM'));

  // Non-FM local talk/radio stations sit on MW (MED)
  assert.ok(med.some((s) => s.dialLabel === 'DHIVEHI'));

  // Every band has stations and ZERO streamUrl is duplicated across any two bands
  assert.ok(vhf.length >= 2);
  assert.ok(med.length >= 4);
  assert.ok(longW.length >= 4);
  assert.ok(sw.length >= 5);

  const allUrls = [...vhf, ...med, ...longW, ...sw].map((s) => s.streamUrl);
  assert.equal(new Set(allUrls).size, allUrls.length, 'expected zero duplicate streams across bands');

  // Exact lock on first VHF and first SW live station
  const lockedVhf = evaluateReception('VHF', vhf[0].dialPosition, catalog);
  assert.equal(lockedVhf.isLocked, true);
  assert.equal(lockedVhf.lockedStation?.streamUrl, 'https://radio.psm.mv/fmair');

  const lockedSw = evaluateReception('SW', sw[0].dialPosition, catalog);
  assert.equal(lockedSw.isLocked, true);
  assert.ok(lockedSw.lockedStation?.streamUrl);
});
