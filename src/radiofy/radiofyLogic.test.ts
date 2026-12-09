import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedStations, RADIOFY_GENRES } from './catalogSeed';
import {
  getCountriesByContinent,
  resolveCountryQuery,
  WORLD_CONTINENTS,
  WORLD_COUNTRIES,
  WORLDWIDE_DISCOVERY_COUNTRY_CODES,
} from './countries';
import { getLocationProfile, getSimilarArtistsForArtist } from './locationCharts';
import {
  addStationToUserPlaylist,
  buildArtistRadioPlaylist,
  buildEditorialPlaylists,
  canonicalizeArtistName,
  computeRadioPopularityScore,
  createUserPlaylist,
  deleteUserPlaylist,
  evaluateArtistSongEnd,
  extractArtistsFromCatalog,
  extractPrimaryArtistName,
  findOtherRadiosForArtist,
  formatElapsedTime,
  getLiveTrackKey,
  getPopularRadiosForCountry,
  getPopularRadiosForRegion,
  getSimilarRadiosForStation,
  hasLiveSongChanged,
  isDedicatedArtistStationName,
  parseIcyStreamTitle,
  pickNextCrossRadioStation,
  removeStationFromUserPlaylist,
  scoreStationForArtist,
  searchRadiofyCatalog,
  shouldActOnArtistSongTransition,
  splitArtistNames,
  toggleLikedStationTrack,
} from './radiofyLogic';

test('parseIcyStreamTitle parses standard Artist - Title ICY metadata', () => {
  const parsed = parseIcyStreamTitle('Kishore Kumar - Mere Sapnon Ki Rani [128 kbps]');
  assert.ok(parsed);
  assert.equal(parsed.artist, 'Kishore Kumar');
  assert.equal(parsed.title, 'Mere Sapnon Ki Rani');
});

test('parseIcyStreamTitle parses "Title by Artist" and filters ads/station jingles', () => {
  const byStyle = parseIcyStreamTitle('Roop Tera Mastana by Kishore Kumar');
  assert.ok(byStyle);
  assert.equal(byStyle.artist, 'Kishore Kumar');
  assert.equal(byStyle.title, 'Roop Tera Mastana');

  assert.equal(parseIcyStreamTitle('Commercial'), null);
  assert.equal(parseIcyStreamTitle('https://example.com'), null);
  assert.equal(parseIcyStreamTitle('181.FM - THIS STATION IS SPONSORED'), null);
  assert.equal(parseIcyStreamTitle('Kishore Kumar Hits Radio', 'Kishore Kumar Hits Radio'), null);

  const halfTicket = parseIcyStreamTitle(
    'HALF TICKET - AAKE SIDHI LAGI',
    'Kishore Kumar Hits Radio',
    ['Kishore Kumar', 'Lata Mangeshkar'],
  );
  assert.ok(halfTicket);
  assert.equal(halfTicket.artist, 'Kishore Kumar');
  assert.equal(halfTicket.title, 'Aake Sidhi Lagi (Half Ticket)');

  const retroRafi = parseIcyStreamTitle(
    'Aap Ke Haseen Rukh Pe - Mohammed Rafi, Dharmendra',
    'Radio Retro Bollywood',
    ['Kishore Kumar', 'Mohammed Rafi'],
  );
  assert.ok(retroRafi);
  assert.equal(retroRafi.artist, 'Mohammed Rafi');
  assert.equal(retroRafi.title, 'Aap Ke Haseen Rukh Pe');

  const ytSuffix = parseIcyStreamTitle('Badan Pe Sitare Lapete Huye_J5oR8p86FQw');
  assert.ok(ytSuffix);
  assert.equal(ytSuffix.title, 'Badan Pe Sitare Lapete Huye');
});

test('canonicalizeArtistName normalizes common singer aliases like Mohd. Rafi -> Mohammed Rafi', () => {
  assert.equal(canonicalizeArtistName('Mohd. Rafi'), 'Mohammed Rafi');
  assert.equal(canonicalizeArtistName('Mohammad Rafi'), 'Mohammed Rafi');
  assert.equal(canonicalizeArtistName('A. R. Rahman'), 'A.R. Rahman');
  assert.equal(canonicalizeArtistName('Hemlata'), 'Hemlata');
});

test('buildArtistRadioPlaylist separates live artist matches from scheduled radios and excludes Hemlata / Arijit Singh from Kishore Kumar Radio', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  // Simulate Radio Retro Bollywood playing Hemlata - Akhiyon Ke Jharokon Se (NOT Kishore Kumar!)
  const retro = stations.find((s) => s.id === 'rf-bolly-retro-gold')!;
  retro.nowPlaying = {
    title: 'Akhiyon Ke Jharokon Se',
    artist: 'Hemlata',
    source: 'icy-live',
    updatedAt: 1_700_000_005_000,
  };
  // Simulate Bollywood Gaane Purane actually playing Kishore Kumar live
  const purane = stations.find((s) => s.id === 'rf-gaane-purane')!;
  purane.nowPlaying = {
    title: 'Pal Pal Dil Ke Paas',
    artist: 'Kishore Kumar',
    source: 'icy-live',
    updatedAt: 1_700_000_005_000,
  };
  // Simulate Radio Hungama Bollywood Dil Se playing Arijit Singh - Lo Maan Liya
  const dilSe = stations.find((s) => s.id === 'rf-bolly-dil-se')!;
  dilSe.nowPlaying = {
    title: 'Lo Maan Liya',
    artist: 'Arijit Singh',
    source: 'icy-live',
    updatedAt: 1_700_000_005_000,
  };
  // Simulate Mohammed Rafi Radio playing a solo Rafi song
  const rafi = stations.find((s) => s.id === 'rf-rafi-evergreen')!;
  rafi.nowPlaying = {
    title: 'Janewalo Zara Mudke Dekho',
    artist: 'Mohammed Rafi',
    source: 'icy-live',
    updatedAt: 1_700_000_005_000,
  };

  const playlist = buildArtistRadioPlaylist('Kishore Kumar', stations);
  assert.equal(playlist.title, 'Kishore Kumar Radio');
  assert.equal(playlist.kind, 'artist-radio');
  // Live Kishore Kumar ICY match comes first, followed by dedicated Kishore Kumar Hits Radio
  assert.equal(playlist.stationIds[0], 'rf-gaane-purane');
  assert.ok(playlist.stationIds.includes('rf-kishore-classics'));
  // Hemlata's Akhiyon Ke Jharokon Se must NOT appear in live Kishore Kumar stationIds!
  assert.equal(playlist.stationIds.includes('rf-bolly-retro-gold'), false);
  // Instead, Radio Retro Bollywood and Vividh Bharati are watched in scheduledStationIds for upcoming Kishore Kumar songs
  assert.ok(playlist.scheduledStationIds?.includes('rf-bolly-retro-gold'));
  assert.ok(playlist.scheduledStationIds?.includes('rf-vividh-bharati'));
  assert.equal(playlist.stationIds.includes('rf-bolly-dil-se'), false);
  assert.equal(playlist.stationIds.includes('rf-rafi-evergreen'), false);
  assert.equal(playlist.stationIds.includes('rf-lata-melodies'), false);
  assert.equal(new Set(playlist.stationIds).size, playlist.stationIds.length);
});

test('pickNextCrossRadioStation always switches to a DIFFERENT radio and prioritizes live ICY artist matches over scheduled radios', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  // Make rf-gaane-purane play Mohammed Rafi live right now
  const purane = stations.find((s) => s.id === 'rf-gaane-purane')!;
  purane.nowPlaying = {
    title: 'Yeh Duniya Yeh Mehfil',
    artist: 'Mohammed Rafi',
    source: 'icy-live',
    updatedAt: 1_700_000_005_000,
  };

  const rafiPlaylist = buildArtistRadioPlaylist('Mohammed Rafi', stations);
  assert.ok(rafiPlaylist.stationIds.includes('rf-rafi-evergreen'));
  assert.ok(rafiPlaylist.stationIds.includes('rf-gaane-purane'));
  assert.ok((rafiPlaylist.scheduledStationIds?.length ?? 0) >= 2);

  // When song finishes on rf-rafi-evergreen, it MUST switch to rf-gaane-purane (live Rafi match)
  const next1 = pickNextCrossRadioStation({
    currentStationId: 'rf-rafi-evergreen',
    artistName: 'Mohammed Rafi',
    queueIds: rafiPlaylist.stationIds,
    stations,
    recentlyPlayedStationIds: ['rf-rafi-evergreen'],
  });
  assert.ok(next1);
  assert.equal(next1.station.id, 'rf-gaane-purane');
  assert.notEqual(next1.station.id, 'rf-rafi-evergreen');

  // When song finishes on rf-gaane-purane and rf-rafi-evergreen was just played,
  // it switches to another radio (never staying on rf-gaane-purane)
  const next2 = pickNextCrossRadioStation({
    currentStationId: 'rf-gaane-purane',
    artistName: 'Mohammed Rafi',
    queueIds: rafiPlaylist.stationIds,
    stations,
    recentlyPlayedStationIds: ['rf-rafi-evergreen', 'rf-gaane-purane'],
  });
  assert.ok(next2);
  assert.notEqual(next2.station.id, 'rf-gaane-purane');
});

test('hasLiveSongChanged detects real ICY song transitions accurately', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const st = { ...stations[0] };
  st.nowPlaying = {
    title: 'Yeh Duniya Yeh Mehfil',
    artist: 'Mohammed Rafi',
    source: 'icy-live',
    updatedAt: 1,
  };
  const first = hasLiveSongChanged(null, st);
  assert.equal(first.changed, false);
  assert.ok(first.nextKey);

  const same = hasLiveSongChanged(first.nextKey, st);
  assert.equal(same.changed, false);

  const nextSt = {
    ...st,
    nowPlaying: {
      title: 'Chaudhvin Ka Chand Ho',
      artist: 'Mohammed Rafi',
      source: 'icy-live' as const,
      updatedAt: 3,
    },
  };
  const transitioned = hasLiveSongChanged(first.nextKey, nextSt);
  assert.equal(transitioned.changed, true);
  assert.notEqual(transitioned.nextKey, first.nextKey);
});

test('findOtherRadiosForArtist excludes currently playing station and surfaces live + scheduled radios', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const others = findOtherRadiosForArtist('Kishore Kumar', 'rf-kishore-classics', stations, 5);
  assert.ok(others.length >= 2);
  assert.ok(others.every((o) => o.station.id !== 'rf-kishore-classics'));
  assert.ok(others.some((o) => o.station.id === 'rf-bolly-retro-gold'));
});

test('Global catalog includes 15 genres, 40+ verified stations, and worldwide artists without Sher-E-Punjab', () => {
  assert.ok(RADIOFY_GENRES.length >= 15);
  const stations = createInitialSeedStations(1_700_000_000_000);
  assert.ok(stations.length >= 42);
  assert.equal(
    stations.some((s) => s.id === 'rf-sher-punjab'),
    false,
    'Sher-E-Punjab prayer/talk station should not be in music catalog',
  );

  const artists = extractArtistsFromCatalog(stations);
  const playlists = buildEditorialPlaylists(stations);
  assert.ok(playlists.length >= 14);

  for (const expectedArtist of [
    'Kishore Kumar',
    'Mohammed Rafi',
    'Taylor Swift',
    'BTS',
    'Drake',
    'Burna Boy',
    'Bad Bunny',
    'Daft Punk',
    'Miles Davis',
  ]) {
    assert.ok(
      artists.some((a) => a.name === expectedArtist),
      `Expected global artist ${expectedArtist} in catalog`,
    );
  }

  const res = searchRadiofyCatalog('kishore', stations, artists, playlists);
  assert.ok(res.stations.length >= 3);
  assert.equal(res.artists[0]?.name, 'Kishore Kumar');
  assert.equal(res.topArtistSuggestion, 'Kishore Kumar');
});

test('Library CRUD: toggleLikedStationTrack and custom playlists add/remove/delete cleanly', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const kishore = stations[0];

  const liked1 = toggleLikedStationTrack([], kishore, 1000);
  assert.equal(liked1.added, true);
  assert.equal(liked1.next.length, 1);

  const liked2 = toggleLikedStationTrack(liked1.next, kishore, 2000);
  assert.equal(liked2.added, false);
  assert.equal(liked2.next.length, 0);

  const { next: pls1, created } = createUserPlaylist([], 'Evening Retro Mix', '', [kishore.id], 1000);
  assert.equal(pls1.length, 1);
  assert.equal(created.stationIds.length, 1);

  const pls2 = addStationToUserPlaylist(pls1, created.id, stations[1].id);
  assert.equal(pls2[0].stationIds.length, 2);

  // Deduplication check
  const plsDup = addStationToUserPlaylist(pls2, created.id, stations[1].id);
  assert.equal(plsDup[0].stationIds.length, 2);

  const plsRemoved = removeStationFromUserPlaylist(plsDup, created.id, kishore.id);
  assert.deepEqual(plsRemoved[0].stationIds, [stations[1].id]);

  const plsDeleted = deleteUserPlaylist(plsRemoved, created.id);
  assert.equal(plsDeleted.length, 0);
});

test('formatElapsedTime formats mm:ss accurately', () => {
  assert.equal(formatElapsedTime(0), '0:00');
  assert.equal(formatElapsedTime(65), '1:05');
  assert.equal(formatElapsedTime(612), '10:12');
});

test('ICY parser fixes reversed Indian Song - Artist tags, dedicated station movie suffixes, and garbage stream IDs', () => {
  // Dedicated Rafi station sending "Song (Eng Sub) [Full Song] (HQ) With Lyrics - Movie_ytid"
  const rafiDosti = parseIcyStreamTitle(
    'Chahoonga Main Tujhe Saanj Savere (Eng Sub) [Full Song] (HQ) With Lyrics - Dosti_2vMaYA6E6pc',
    'Mohammed Rafi Radio',
    ['Mohammed Rafi', 'S.D. Burman'],
  );
  assert.ok(rafiDosti);
  assert.equal(rafiDosti.artist, 'Mohammed Rafi');
  assert.equal(rafiDosti.title, 'Chahoonga Main Tujhe Saanj Savere (Dosti)');

  // Reversed Bollywood Dil Se: "Song - Artist"
  const amaal = parseIcyStreamTitle(
    'Hua Hai Aaj Pehli Var - Amaal Malik',
    'Radio Hungama Bollywood Dil Se',
    ['Arijit Singh'],
  );
  assert.ok(amaal);
  assert.equal(amaal.artist, 'Amaal Mallik');
  assert.equal(amaal.title, 'Hua Hai Aaj Pehli Var');

  // Reversed Hum FM with video credits
  const bpraak = parseIcyStreamTitle(
    'Baarish Ki Jaaye - B Praak Ft Nawazuddin Siddiqui Sunanda Sharma - Jaani - Arvindr Khaira - DM',
    'Hum FM 106.2 Dubai',
    ['Arijit Singh'],
  );
  assert.ok(bpraak);
  assert.equal(bpraak.artist, 'B Praak');
  assert.equal(bpraak.title, 'Baarish Ki Jaaye');

  // Semicolon & Soundtrack Version cleanup
  const alka = parseIcyStreamTitle(
    'Alka Yagnik; Abhijeet - Aap Mujhe Achche Lagne Lage (Aap Mujhe Achche Lagne Lage / Soundtrack Version)',
  );
  assert.ok(alka);
  assert.equal(alka.artist, 'Alka Yagnik, Abhijeet');
  assert.equal(alka.title, 'Aap Mujhe Achche Lagne Lage');

  // Non-Latin artist with English alias
  assert.equal(canonicalizeArtistName('지코 (ZICO)'), 'ZICO');
  assert.equal(canonicalizeArtistName('아이유 (IU)'), 'IU');
  assert.deepEqual(splitArtistNames('Silk City ftg. Dua Lipa'), ['Silk City', 'Dua Lipa']);
  assert.deepEqual(splitArtistNames('M-22 f/Medina'), ['M-22', 'Medina']);

  // Garbage/non-song ICY tags rejected
  assert.equal(parseIcyStreamTitle('5639 - 5639'), null);
  assert.equal(parseIcyStreamTitle('nrjaudio_573035 - nrjaudio_573035'), null);
  assert.equal(parseIcyStreamTitle('Kranti Part 1 - Kranti Part 1'), null);
  assert.equal(parseIcyStreamTitle('news'), null);
  assert.equal(parseIcyStreamTitle('SukhmaniSahib'), null);
  assert.equal(parseIcyStreamTitle('music masala on indi pop episode 226 07-12-2026'), null);
});

test('Honest Artist Radio never puts unrelated stations in live stationIds and maps Global artists to their real genre', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);

  // Nobody is currently spinning Rahat Fateh Ali Khan -> stationIds must be empty, watched stations in scheduledStationIds
  const rahatIdle = buildArtistRadioPlaylist('Rahat Fateh Ali Khan', stations);
  assert.equal(rahatIdle.stationIds.length, 0);
  assert.ok((rahatIdle.scheduledStationIds?.length ?? 0) >= 2);
  assert.equal(rahatIdle.scheduledStationIds?.includes('rf-sher-punjab'), false);

  // When Bollywood Love FM plays Rahat Fateh Ali Khan live, it immediately moves into stationIds!
  const loveFm = stations.find((s) => s.id === 'rf-bolly-love-uber')!;
  loveFm.nowPlaying = {
    title: 'Bol Na Halke Halke',
    artist: 'Mahalakshmi Iyer and Rahat Fateh Ali Khan',
    source: 'icy-live',
    updatedAt: 1_700_000_010_000,
  };
  const rahatLive = buildArtistRadioPlaylist('Rahat Fateh Ali Khan', stations);
  assert.deepEqual(rahatLive.stationIds, ['rf-bolly-love-uber']);

  // Global chart artist like Billie Eilish must NEVER fall back to bollywood-retro
  const billie = buildArtistRadioPlaylist('Billie Eilish', stations);
  assert.equal(billie.genreId, 'pop-hits');
  assert.ok((billie.scheduledStationIds?.length ?? 0) >= 2);

  // "The Weekend" typo canonicalizes to "The Weeknd" and matches Exclusively The Weeknd (NEVER Zara Larsson / Power 181!)
  assert.equal(canonicalizeArtistName('The Weekend'), 'The Weeknd');
  const weeknd = buildArtistRadioPlaylist('The Weekend', stations);
  assert.equal(weeknd.title, 'The Weeknd Radio');
  assert.ok(weeknd.stationIds.includes('rf-artist-theweeknd'));
  assert.equal(weeknd.stationIds.includes('rf-181-power'), false);
  assert.equal(weeknd.stationIds.includes('rf-capital-uk'), false);

  // Dedicated 24/7 Arijit Singh Radio is in live stationIds
  const arijit = buildArtistRadioPlaylist('Arijit Singh', stations);
  assert.ok(arijit.stationIds.includes('rf-artist-arijit'));
});

test('Location selector has strictly 5 regions (Global, India, Europe, Asia, Australia) with legacy code normalization', async () => {
  const { SUPPORTED_LOCATIONS } = await import('./locationCharts');
  assert.deepEqual(
    SUPPORTED_LOCATIONS.map((l) => l.shortLabel),
    ['Global', 'India', 'Europe', 'Asia', 'Australia'],
  );

  assert.deepEqual(splitArtistNames('Listen.FM'), []);
  assert.deepEqual(splitArtistNames('181.FM'), []);
  assert.deepEqual(splitArtistNames('Alka Yagnik & Kumar Sanu'), ['Alka Yagnik', 'Kumar Sanu']);

  assert.equal(getLocationProfile('GLOBAL').code, 'GLOBAL');
  assert.equal(getLocationProfile('GLOBAL').curatedTopArtists[0].name, 'The Weeknd');
  assert.equal(getLocationProfile('IN').code, 'INDIA');
  assert.ok(getLocationProfile('INDIA').curatedTopArtists.some((a) => a.name === 'Arijit Singh'));
  assert.equal(getLocationProfile('GB').code, 'EUROPE');
  assert.ok(getLocationProfile('EUROPE').curatedTopArtists.some((a) => a.name === 'Dua Lipa'));
  assert.equal(getLocationProfile('ID').code, 'ASIA');
  assert.ok(getLocationProfile('ASIA').curatedTopArtists.some((a) => a.name === 'Tulus'));
  assert.equal(getLocationProfile('AU').code, 'AUSTRALIA');
  assert.ok(getLocationProfile('AUSTRALIA').curatedTopArtists.some((a) => a.name === 'Tame Impala'));

  const simWeeknd = getSimilarArtistsForArtist({
    artistName: 'The Weeknd',
    genreId: 'pop-hits',
    catalogArtists: [],
    limit: 6,
  });
  assert.ok(simWeeknd.length >= 4);
  assert.ok(simWeeknd.every((s) => s.name !== 'The Weeknd'));

  const simTame = getSimilarArtistsForArtist({
    artistName: 'Tame Impala',
    genreId: 'indie-alt',
    catalogArtists: [],
    limit: 6,
  });
  assert.ok(simTame.length >= 4);
});

test('isDedicatedArtistStationName rejects unrelated venue/DJ stations like Drake Hall Memphis and stops playback cleanly when song ends', () => {
  assert.equal(isDedicatedArtistStationName('Exclusively Drake', 'Drake'), true);
  assert.equal(isDedicatedArtistStationName('Kishore Kumar Hits Radio', 'Kishore Kumar'), true);
  assert.equal(isDedicatedArtistStationName('Arijit Singh Radio', 'Arijit Singh'), true);
  assert.equal(isDedicatedArtistStationName('Drake Hall Memphis', 'Drake'), false);
  assert.equal(isDedicatedArtistStationName('Radio Drake University', 'Drake'), false);

  const stations = createInitialSeedStations(1_700_000_000_000);
  const drakeHall = {
    ...stations[0],
    id: 'rb-drake-hall-memphis',
    name: 'Drake Hall Memphis',
    nowPlaying: {
      title: 'Lift Up Your Heads',
      artist: 'Unknown Gospel Choir',
      source: 'icy-live' as const,
      updatedAt: 1,
    },
  };
  assert.equal(scoreStationForArtist(drakeHall, 'Drake'), 0);

  // Exclusively SZA plays "Rich Baby Daddy" (Drake feat. Sexyy Red) -> matches Drake live (100)
  const szaIdx = stations.findIndex((s) => s.id === 'rf-artist-sza');
  const drakeIdx = stations.findIndex((s) => s.id === 'rf-artist-drake');
  assert.ok(szaIdx >= 0 && drakeIdx >= 0);

  const szaPlayingDrake = {
    ...stations[szaIdx],
    nowPlaying: {
      title: 'Rich Baby Daddy',
      artist: 'Drake feat. Sexyy Red & SZA',
      source: 'icy-live' as const,
      updatedAt: 1000,
    },
  };
  const drakeStationLive = {
    ...stations[drakeIdx],
    nowPlaying: {
      title: 'Going Bad',
      artist: 'Meek Mill feat. Drake',
      source: 'icy-live' as const,
      updatedAt: 1000,
    },
  };
  const prevKey = getLiveTrackKey(szaPlayingDrake);
  assert.equal(scoreStationForArtist(szaPlayingDrake, 'Drake'), 100);

  // Song ends on Exclusively SZA -> now playing "Kill Bill" by SZA (with Drake still in recentTracks)
  const szaAfterSongEnded = {
    ...szaPlayingDrake,
    nowPlaying: {
      title: 'Kill Bill',
      artist: 'SZA',
      source: 'icy-live' as const,
      updatedAt: 2000,
    },
    recentTracks: [{ title: 'Rich Baby Daddy', artist: 'Drake', heardAt: 1000 }],
  };
  // Drops immediately from Live On Air Drake list!
  assert.equal(scoreStationForArtist(szaAfterSongEnded, 'Drake'), 0);

  const updatedStations = stations.map((s) => {
    if (s.id === szaAfterSongEnded.id) return szaAfterSongEnded;
    if (s.id === drakeStationLive.id) return drakeStationLive;
    return s;
  });

  // With default autoSwitch=false, playback STOPS and surfaces Exclusively Drake in otherLiveStations!
  const decision = evaluateArtistSongEnd({
    prevTrackKey: prevKey,
    activeStation: szaAfterSongEnded,
    artistName: 'Drake',
    stations: [...updatedStations, drakeHall],
    autoSwitch: false,
  });
  assert.equal(decision.action, 'stop');
  assert.ok(decision.otherLiveStations.some((s) => s.id === 'rf-artist-drake'));
  assert.equal(
    decision.otherLiveStations.some((s) => s.id === 'rb-drake-hall-memphis'),
    false,
  );
});

test('getPopularRadiosForRegion returns most-listened flagship broadcasters per region and caps dedicated artist clones', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);

  const globalTop = getPopularRadiosForRegion(stations, 'GLOBAL', 12);
  assert.equal(globalTop.length, 12);
  // Top 5 global popular radios should be flagship multi-song broadcasters, not exclusively-artist clones
  assert.ok(
    globalTop.slice(0, 5).every((s) => !s.isDedicatedArtist),
    'Top 5 global popular radios should prioritize flagship multi-song broadcasters',
  );
  // Dedicated artist stations capped to at most 2 in the Popular Radios list
  assert.ok(globalTop.filter((s) => s.isDedicatedArtist).length <= 2);

  const indiaTop = getPopularRadiosForRegion(stations, 'INDIA', 8);
  assert.ok(indiaTop.length >= 4);
  assert.ok(indiaTop.some((s) => s.name.includes('Vividh Bharati') || s.country === 'India'));

  const europeTop = getPopularRadiosForRegion(stations, 'EUROPE', 8);
  assert.ok(europeTop.length >= 4);
  assert.ok(
    europeTop.some(
      (s) =>
        s.name.includes('BBC') ||
        s.name.includes('Capital') ||
        s.country === 'UK' ||
        s.country === 'France' ||
        s.country === 'Germany',
    ),
  );

  const asiaTop = getPopularRadiosForRegion(stations, 'ASIA', 8);
  assert.ok(asiaTop.length >= 2);

  const auTop = getPopularRadiosForRegion(stations, 'AUSTRALIA', 8);
  assert.ok(auTop.length >= 2);
  assert.ok(auTop.some((s) => s.country === 'Australia' || s.country === 'New Zealand'));
});

test('searchRadiofyCatalog distinguishes Radio Station vs Artist queries, handles typos/aliases, multi-word queries, and chart artists', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const artists = extractArtistsFromCatalog(stations);
  const playlists = buildEditorialPlaylists(stations);

  // 1. Searching a radio station name returns topResultKind = 'station'
  const vividh = searchRadiofyCatalog('Vividh Bharati', stations, artists, playlists);
  assert.equal(vividh.topResultKind, 'station');
  assert.ok(vividh.topStationResult?.name.includes('Vividh Bharati'));
  assert.ok(vividh.stations.some((s) => s.id === 'rf-vividh-bharati'));

  const bbc = searchRadiofyCatalog('BBC Radio', stations, artists, playlists);
  assert.equal(bbc.topResultKind, 'station');
  assert.ok(bbc.topStationResult?.name.startsWith('BBC Radio'));
  assert.ok(bbc.stations.length >= 3);

  const capital = searchRadiofyCatalog('Capital FM', stations, artists, playlists);
  assert.equal(capital.topResultKind, 'station');
  assert.equal(capital.topStationResult?.id, 'rf-capital-uk');

  // 2. Searching an artist with typo/alias returns topResultKind = 'artist' and canonical name
  const weekndTypo = searchRadiofyCatalog('the weekend', stations, artists, playlists);
  assert.equal(weekndTypo.topResultKind, 'artist');
  assert.equal(weekndTypo.topArtistSuggestion, 'The Weeknd');
  assert.ok(weekndTypo.artists.some((a) => a.name === 'The Weeknd'));

  const rahmanCompact = searchRadiofyCatalog('ar rahman', stations, artists, playlists);
  assert.equal(rahmanCompact.topResultKind, 'artist');
  assert.equal(rahmanCompact.topArtistSuggestion, 'A.R. Rahman');

  // 3. Multi-word cross-field query ("london pop") finds London pop stations
  const londonPop = searchRadiofyCatalog('london pop', stations, artists, playlists);
  assert.ok(londonPop.stations.length >= 1);
  assert.ok(londonPop.stations.some((s) => s.city.toLowerCase().includes('london')));

  // 4. Curated chart artists (e.g. Tame Impala) are always searchable
  const tame = searchRadiofyCatalog('Tame Impala', stations, artists, playlists);
  assert.equal(tame.topResultKind, 'artist');
  assert.equal(tame.topArtistSuggestion, 'Tame Impala');
  assert.ok(tame.artists.some((a) => a.name === 'Tame Impala'));

  // 5. getSimilarRadiosForStation excludes self and returns same-genre / regional matches
  const capitalStation = stations.find((s) => s.id === 'rf-capital-uk')!;
  const similar = getSimilarRadiosForStation(capitalStation, stations, 6);
  assert.ok(similar.length >= 4);
  assert.equal(similar.some((s) => s.id === capitalStation.id), false);
});

test('resolveCountryQuery resolves country names, aliases, and radio wrapper phrases without false positives', () => {
  assert.equal(resolveCountryQuery('India')?.code, 'IN');
  assert.equal(resolveCountryQuery('Bharat')?.code, 'IN');
  assert.equal(resolveCountryQuery('USA')?.code, 'US');
  assert.equal(resolveCountryQuery('United States')?.code, 'US');
  assert.equal(resolveCountryQuery('UK')?.code, 'GB');
  assert.equal(resolveCountryQuery('England')?.code, 'GB');
  assert.equal(resolveCountryQuery('Brazil')?.code, 'BR');
  assert.equal(resolveCountryQuery('Deutschland')?.code, 'DE');
  assert.equal(resolveCountryQuery('radios in Japan')?.code, 'JP');
  assert.equal(resolveCountryQuery('France FM')?.code, 'FR');
  assert.equal(resolveCountryQuery('top radio stations from South Korea')?.code, 'KR');

  // Must NOT false-trigger on ambiguous 2-letter English words, artists, or station names
  assert.equal(resolveCountryQuery('in'), null);
  assert.equal(resolveCountryQuery('is'), null);
  assert.equal(resolveCountryQuery('it'), null);
  assert.equal(resolveCountryQuery('no'), null);
  assert.equal(resolveCountryQuery('The Weeknd'), null);
  assert.equal(resolveCountryQuery('Vividh Bharati'), null);
});

test('Country radio search returns ALL matching country stations ranked strictly by popularity', () => {
  const seedStations = createInitialSeedStations(1_700_000_000_000);
  const template = seedStations[0];
  const brazilStations = [
    {
      ...template,
      id: 'rb-br-small',
      name: 'Radio Sul Small',
      city: 'Curitiba',
      country: 'Brazil',
      countryCode: 'BR',
      listenersScore: 70,
      clickCount: 400,
    },
    {
      ...template,
      id: 'rb-br-giant',
      name: 'Jovem Pan FM Brasil',
      city: 'Sao Paulo',
      country: 'Brazil',
      countryCode: 'BR',
      listenersScore: 80,
      clickCount: 55_000,
    },
    {
      ...template,
      id: 'rb-br-mid',
      name: 'Antena 1 Brasil',
      city: 'Rio de Janeiro',
      country: 'Brazil',
      countryCode: 'BR',
      listenersScore: 80,
      clickCount: 8_500,
    },
  ];

  const allStations = [...seedStations, ...brazilStations];
  const artists = extractArtistsFromCatalog(allStations);
  const playlists = buildEditorialPlaylists(allStations);

  const brCountry = resolveCountryQuery('Brazil')!;
  const rankedBr = getPopularRadiosForCountry(allStations, brCountry, 100);
  const rankedBrIds = rankedBr.map((s) => s.id);
  assert.ok(rankedBrIds.includes('rf-bossa-brasil'));
  assert.equal(rankedBrIds[0], 'rb-br-giant');
  assert.equal(rankedBrIds[1], 'rb-br-mid');
  assert.ok(rankedBrIds.indexOf('rb-br-mid') < rankedBrIds.indexOf('rb-br-small'));
  assert.ok(rankedBr.every((s) => s.country === 'Brazil' || s.countryCode === 'BR'));

  const brSearch = searchRadiofyCatalog('Brazil', allStations, artists, playlists);
  assert.equal(brSearch.matchedCountry?.code, 'BR');
  assert.equal(brSearch.topResultKind, 'station');
  assert.equal(brSearch.topArtistSuggestion, null);
  assert.deepEqual(
    brSearch.stations.map((s) => s.id),
    rankedBrIds,
  );

  const indiaSearch = searchRadiofyCatalog('India', allStations, artists, playlists);
  assert.equal(indiaSearch.matchedCountry?.code, 'IN');
  assert.ok(indiaSearch.stations.length >= 6);
  assert.ok(
    indiaSearch.stations.every((s) => s.country === 'India' || s.countryCode === 'IN'),
    'India country search should only include Indian stations',
  );

  const ukSearch = searchRadiofyCatalog('UK', allStations, artists, playlists);
  assert.equal(ukSearch.matchedCountry?.code, 'GB');
  assert.ok(ukSearch.stations.length >= 4);
  assert.ok(
    ukSearch.stations.every(
      (s) => s.country === 'UK' || s.country === 'United Kingdom' || s.countryCode === 'GB',
    ),
  );
});

test('extractPrimaryArtistName extracts lead artist from collabs while preserving classic duos/bands', () => {
  assert.equal(extractPrimaryArtistName('The Weeknd, JENNIE and Lily Rose Depp'), 'The Weeknd');
  assert.equal(extractPrimaryArtistName('Arijit Singh feat. Shreya Ghoshal'), 'Arijit Singh');
  assert.equal(extractPrimaryArtistName('Kishore Kumar & Lata Mangeshkar'), 'Kishore Kumar');
  assert.equal(extractPrimaryArtistName('Simon & Garfunkel'), 'Simon & Garfunkel');
  assert.equal(extractPrimaryArtistName('Florence + The Machine'), 'Florence + The Machine');
  assert.equal(extractPrimaryArtistName('Mohd. Rafi ft. Asha Bhosle'), 'Mohammed Rafi');
});

test('computeRadioPopularityScore keeps curated flagships ahead of low-click discovered streams', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const bbc1 = stations.find((s) => s.id === 'rf-bbc-radio-1')!;
  const capital = stations.find((s) => s.id === 'rf-capital-uk')!;

  const lowClickDiscovered = {
    ...capital,
    id: 'rb-low-click-vinyl',
    name: 'Classic Vinyl HD',
    isDiscovered: true,
    listenersScore: 88,
    clickCount: 3_700,
    votes: 120,
  };
  const megaDiscovered = {
    ...capital,
    id: 'rb-mega-station',
    name: 'Mega Global Hits FM',
    isDiscovered: true,
    listenersScore: 95,
    clickCount: 120_000,
    votes: 25_000,
  };

  assert.ok(
    computeRadioPopularityScore(bbc1) > computeRadioPopularityScore(lowClickDiscovered),
    'Curated BBC Radio 1 should outrank a 3.7k-click discovered stream',
  );
  assert.ok(
    computeRadioPopularityScore(capital) > computeRadioPopularityScore(lowClickDiscovered),
    'Curated Capital FM should outrank a 3.7k-click discovered stream',
  );
  assert.ok(
    computeRadioPopularityScore(megaDiscovered) > computeRadioPopularityScore(lowClickDiscovered),
    'Mega discovered streams should outrank low-click discovered streams',
  );
});

test('buildEditorialPlaylists generates Spotify-style Daily Mixes 1-4 alongside editorial mixes', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const playlists = buildEditorialPlaylists(stations);

  for (const mixId of ['pl-daily-mix-1', 'pl-daily-mix-2', 'pl-daily-mix-3', 'pl-daily-mix-4']) {
    const mix = playlists.find((p) => p.id === mixId);
    assert.ok(mix, `Expected ${mixId} in editorial playlists`);
    assert.ok(mix.stationIds.length >= 3, `Expected ${mixId} to contain live stations`);
  }
  assert.ok(playlists.some((p) => p.title.includes("Today's Top Hits")));
  assert.ok(playlists.some((p) => p.title.includes('RapCaviar')));
});

test('WORLD_COUNTRIES covers 195+ unique countries across all 7 world regions with worldwide discovery codes', () => {
  assert.ok(WORLD_COUNTRIES.length >= 195, `Expected 195+ countries, got ${WORLD_COUNTRIES.length}`);
  const uniqueCodes = new Set(WORLD_COUNTRIES.map((c) => c.code));
  assert.equal(uniqueCodes.size, WORLD_COUNTRIES.length, 'Every country code must be unique');

  for (const continent of WORLD_CONTINENTS) {
    const list = getCountriesByContinent(continent);
    assert.ok(list.length >= 10, `Expected 10+ countries in ${continent}, got ${list.length}`);
  }
  assert.ok(WORLDWIDE_DISCOVERY_COUNTRY_CODES.length >= 45);

  // Newly added countries across every continent resolve accurately without 2-letter false positives
  assert.equal(resolveCountryQuery('Albania')?.code, 'AL');
  assert.equal(resolveCountryQuery('Botswana')?.code, 'BW');
  assert.equal(resolveCountryQuery('Fiji')?.code, 'FJ');
  assert.equal(resolveCountryQuery('Bhutan')?.code, 'BT');
  assert.equal(resolveCountryQuery('Uruguay')?.code, 'UY');
  assert.equal(resolveCountryQuery('Iraq')?.code, 'IQ');
  assert.equal(resolveCountryQuery('fm'), null);
});

test('extractArtistsFromCatalog matches buildArtistRadioPlaylist live radio counts 1:1 and deduplicates identical live broadcasts', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const kishoreSeed = stations.find((s) => s.id === 'rf-kishore-classics')!;
  kishoreSeed.nowPlaying = {
    title: 'With Asha Vol 1 (Hits Of Kk)',
    artist: 'Kishore Kumar',
    source: 'icy-live',
    updatedAt: 1_700_000_010_000,
  };
  const retro = stations.find((s) => s.id === 'rf-bolly-retro-gold')!;
  retro.nowPlaying = {
    title: 'Gir Gaya Jhumka',
    artist: 'Kishore Kumar',
    source: 'icy-live',
    updatedAt: 1_700_000_010_000,
  };
  // Mirror clone playing the EXACT same live track title as kishoreSeed
  const dupMirror = {
    ...kishoreSeed,
    id: 'rb-kishore-dup-mirror',
    name: 'Kishore Kumar Radio',
    isDiscovered: true,
    listenersScore: 82,
    nowPlaying: {
      title: 'With Asha Vol 1 (Hits Of Kk)',
      artist: 'Kishore Kumar',
      source: 'icy-live' as const,
      updatedAt: 1_700_000_010_000,
    },
  };

  const catalog = [...stations, dupMirror];
  const playlist = buildArtistRadioPlaylist('Kishore Kumar', catalog);
  const artists = extractArtistsFromCatalog(catalog);
  const kishoreArtist = artists.find((a) => a.name === 'Kishore Kumar')!;

  // Duplicate live track mirror must be filtered out, keeping curated flagship
  assert.equal(playlist.stationIds.includes('rb-kishore-dup-mirror'), false);
  assert.equal(playlist.stationIds.includes('rf-kishore-classics'), true);
  assert.equal(playlist.stationIds.includes('rf-bolly-retro-gold'), true);

  // Sidebar/catalog artist liveStationCount MUST equal Artist Radio playlist count 1:1
  assert.equal(kishoreArtist.liveStationCount, playlist.stationIds.length);
});

test('Next-New -> Unplayed-Before -> Stop progression across top-to-last, jumped-to-last, and brand-new live station', () => {
  const base = createInitialSeedStations(1_700_000_000_000)[0];
  const makeStation = (id: string, name: string, title: string) => ({
    ...base,
    id,
    name,
    nowPlaying: {
      title,
      artist: 'Kishore Kumar',
      source: 'icy-live' as const,
      updatedAt: 1_700_000_010_000,
    },
  });

  const s1 = makeStation('st-1', 'Radio 1', 'Roop Tera Mastana');
  const s2 = makeStation('st-2', 'Radio 2', 'Mere Sapnon Ki Rani');
  const s3 = makeStation('st-3', 'Radio 3', 'Pal Pal Dil Ke Paas');
  const s4 = makeStation('st-4', 'Radio 4', 'O Mere Dil Ke Chain');
  const queue = [s1.id, s2.id, s3.id, s4.id];
  const list = [s1, s2, s3, s4];

  // Scenario 1: Listening top to last (1 -> 2 -> 3 -> 4), then at 4 with no new -> STOP (null)
  const step1 = pickNextCrossRadioStation({
    currentStationId: 'st-1',
    artistName: 'Kishore Kumar',
    queueIds: queue,
    stations: list,
    playedStationIds: ['st-1'],
    playedTrackKeys: [getLiveTrackKey(s1)!],
  });
  assert.equal(step1?.station.id, 'st-2');

  const stepAtLastAllPlayed = pickNextCrossRadioStation({
    currentStationId: 'st-4',
    artistName: 'Kishore Kumar',
    queueIds: queue,
    stations: list,
    playedStationIds: ['st-1', 'st-2', 'st-3', 'st-4'],
    playedTrackKeys: list.map((s) => getLiveTrackKey(s)!),
  });
  assert.equal(stepAtLastAllPlayed, null, 'Must STOP when all radios from top to last have been played');

  // Scenario 2: At last (st-4) after playing 1..4, a brand-new live radio st-5 appears -> move to st-5!
  const s5 = makeStation('st-5', 'Radio 5 New', 'Chala Jata Hoon');
  const stepBrandNew = pickNextCrossRadioStation({
    currentStationId: 'st-4',
    artistName: 'Kishore Kumar',
    queueIds: queue,
    stations: [...list, s5],
    playedStationIds: ['st-1', 'st-2', 'st-3', 'st-4'],
    playedTrackKeys: list.map((s) => getLiveTrackKey(s)!),
  });
  assert.equal(stepBrandNew?.station.id, 'st-5', 'Must move to newly appeared live radio');

  // Scenario 3: User jumped straight to last (st-4) while st-1, st-2, st-3 are unplayed -> move to st-1!
  const stepUnplayedBefore = pickNextCrossRadioStation({
    currentStationId: 'st-4',
    artistName: 'Kishore Kumar',
    queueIds: queue,
    stations: list,
    playedStationIds: ['st-4'],
    playedTrackKeys: [getLiveTrackKey(s4)!],
  });
  assert.equal(stepUnplayedBefore?.station.id, 'st-1', 'Must move to first unplayed radio earlier in list');

  // Scenario 4: User played st-1 and jumped to st-4 (st-2, st-3 unplayed) -> skips st-1, moves to st-2!
  const stepSkipPlayed = pickNextCrossRadioStation({
    currentStationId: 'st-4',
    artistName: 'Kishore Kumar',
    queueIds: queue,
    stations: list,
    playedStationIds: ['st-1', 'st-4'],
    playedTrackKeys: [getLiveTrackKey(s1)!, getLiveTrackKey(s4)!],
  });
  assert.equal(stepSkipPlayed?.station.id, 'st-2', 'Must skip already-played st-1 and move to unplayed st-2');

  // Scenario 5: evaluateArtistSongEnd with autoSwitch=true STOPS when all stations/songs were played
  const s4Ended = {
    ...s4,
    nowPlaying: {
      title: 'Some Other Artist Song',
      artist: 'Other Singer',
      source: 'icy-live' as const,
      updatedAt: 1_700_000_020_000,
    },
  };
  const endDecision = evaluateArtistSongEnd({
    prevTrackKey: getLiveTrackKey(s4),
    activeStation: s4Ended,
    artistName: 'Kishore Kumar',
    stations: [s1, s2, s3, s4Ended],
    autoSwitch: true,
    queueIds: queue,
    playedStationIds: ['st-1', 'st-2', 'st-3', 'st-4'],
    playedTrackKeys: list.map((s) => getLiveTrackKey(s)!),
  });
  assert.equal(endDecision.action, 'stop');
  if (endDecision.action === 'stop') {
    assert.equal(endDecision.allPlayed, true);
  }
});

test('shouldActOnArtistSongTransition catches stale-at-click wrong-artist songs immediately at 0s while keeping 3s grace for same-artist transitions', () => {
  const stations = createInitialSeedStations(1_700_000_000_000);
  const base = stations.find((s) => s.id === 'rf-bolly-retro-gold')!;

  // Case 1: User clicked "Galliyan" (Ankit Tiwari) right after it ended, and station is now playing a DIFFERENT artist
  const nowOtherArtist = {
    ...base,
    id: 'st-galliyan-ended',
    name: 'Bollywood Hits FM',
    nowPlaying: {
      title: 'Tum Hi Ho',
      artist: 'Arijit Singh',
      source: 'icy-live' as const,
      updatedAt: 1_700_000_030_000,
    },
  };
  const otherLiveSameArtist = {
    ...base,
    id: 'st-ankit-live-2',
    name: 'Hindi Love Radio',
    nowPlaying: {
      title: 'Sun Raha Hai',
      artist: 'Ankit Tiwari',
      source: 'icy-live' as const,
      updatedAt: 1_700_000_030_000,
    },
  };

  const staleClickDecision = evaluateArtistSongEnd({
    prevTrackKey: 'galliyan|ankit tiwari',
    activeStation: nowOtherArtist,
    artistName: 'Ankit Tiwari',
    stations: [nowOtherArtist, otherLiveSameArtist],
    autoSwitch: true,
    queueIds: ['st-galliyan-ended', 'st-ankit-live-2'],
    playedStationIds: ['st-galliyan-ended'],
    playedTrackKeys: ['galliyan|ankit tiwari'],
  });
  assert.equal(staleClickDecision.action, 'switch');
  assert.equal(
    shouldActOnArtistSongTransition(staleClickDecision, 0),
    true,
    'Must act IMMEDIATELY at 0s when clicked song already ended and radio is playing another artist',
  );

  // Case 2: Station transitioned to another song by the SAME artist right at 1s -> keep playing smoothly
  const nowSameArtistNewSong = {
    ...base,
    id: 'st-ankit-dedicated',
    name: 'Ankit Tiwari Radio',
    nowPlaying: {
      title: 'Sun Raha Hai',
      artist: 'Ankit Tiwari',
      source: 'icy-live' as const,
      updatedAt: 1_700_000_030_000,
    },
  };
  const sameArtistDecision = evaluateArtistSongEnd({
    prevTrackKey: 'galliyan|ankit tiwari',
    activeStation: nowSameArtistNewSong,
    artistName: 'Ankit Tiwari',
    stations: [nowSameArtistNewSong, otherLiveSameArtist],
    autoSwitch: true,
    queueIds: ['st-ankit-dedicated', 'st-ankit-live-2'],
    playedStationIds: ['st-ankit-dedicated'],
    playedTrackKeys: ['galliyan|ankit tiwari'],
  });
  assert.equal(
    shouldActOnArtistSongTransition(sameArtistDecision, 1),
    false,
    'Same-artist transition within first 3s should continue smoothly without abrupt jump',
  );
  assert.equal(
    shouldActOnArtistSongTransition(sameArtistDecision, 4),
    true,
    'Same-artist song finish after 3s should advance cleanly',
  );
});





