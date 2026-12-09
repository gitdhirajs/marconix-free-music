import { CoverKey } from './types';
import coverKishoreRetro from '../assets/images/cover_kishore_retro_1796717926042.jpg';
import coverBollywoodHits from '../assets/images/cover_bollywood_hits_1796717927242.jpg';
import studioPunjabiSufi from '../assets/images/studio_punjabi_sufi_1796722716929.jpg';
import studioPopNeon from '../assets/images/studio_pop_neon_1796722715446.jpg';
import studioHiphopBooth from '../assets/images/studio_hiphop_booth_1796722716118.jpg';
import studioLatinWorld from '../assets/images/studio_latin_world_1796722718026.jpg';
import studioElectronicDj from '../assets/images/studio_electronic_dj_1796722718228.jpg';
import coverClassicRock from '../assets/images/cover_classic_rock_1796717927617.jpg';
import coverMidnightJazz from '../assets/images/cover_midnight_jazz_1796717927014.jpg';
import coverClassicalSymphony from '../assets/images/cover_classical_symphony_1796717927778.jpg';
import coverLofiChill from '../assets/images/cover_lofi_chill_1796717930177.jpg';
import studioIndieVinyl from '../assets/images/studio_indie_vinyl_1796722722581.jpg';

export interface CoverVisualConfig {
  imageUrl?: string;
  gradient: string;
  label: string;
}

export const COVER_VISUALS: Record<CoverKey, CoverVisualConfig> = {
  'kishore-retro': {
    imageUrl: coverKishoreRetro,
    gradient: 'linear-gradient(135deg, #9A2B1D 0%, #3E110C 100%)',
    label: 'Bollywood Retro Classics',
  },
  'bollywood-hits': {
    imageUrl: coverBollywoodHits,
    gradient: 'linear-gradient(135deg, #8D1E63 0%, #2D0B28 100%)',
    label: 'Hindi & Bollywood Hits',
  },
  'punjabi-sufi': {
    imageUrl: studioPunjabiSufi,
    gradient: 'linear-gradient(135deg, #C2410C 0%, #7C2D12 55%, #2B0F06 100%)',
    label: 'Punjabi, Ghazal & Sufi',
  },
  'pop-hits': {
    imageUrl: studioPopNeon,
    gradient: 'linear-gradient(135deg, #E11D48 0%, #9F1239 55%, #3B0718 100%)',
    label: 'Global Pop & Top 40',
  },
  'hiphop-rnb': {
    imageUrl: studioHiphopBooth,
    gradient: 'linear-gradient(135deg, #D97706 0%, #78350F 55%, #271204 100%)',
    label: 'Hip-Hop & R&B',
  },
  'latin-reggaeton': {
    imageUrl: studioLatinWorld,
    gradient: 'linear-gradient(135deg, #EA580C 0%, #9A3412 55%, #3B1306 100%)',
    label: 'Latin, Salsa & Bossa',
  },
  'kpop-jpop': {
    imageUrl: studioPopNeon,
    gradient: 'linear-gradient(135deg, #DB2777 0%, #7E22CE 55%, #2E1065 100%)',
    label: 'K-Pop & J-Pop',
  },
  'afrobeats-world': {
    imageUrl: studioLatinWorld,
    gradient: 'linear-gradient(135deg, #15803D 0%, #0F766E 55%, #063129 100%)',
    label: 'Afrobeats, Reggae & World',
  },
  'electronic-dance': {
    imageUrl: studioElectronicDj,
    gradient: 'linear-gradient(135deg, #0284C7 0%, #4338CA 55%, #17144A 100%)',
    label: 'Electronic & Dance',
  },
  'classic-rock': {
    imageUrl: coverClassicRock,
    gradient: 'linear-gradient(135deg, #B45309 0%, #2C1504 100%)',
    label: 'Classic Rock Airwaves',
  },
  'midnight-jazz': {
    imageUrl: coverMidnightJazz,
    gradient: 'linear-gradient(135deg, #1D4E89 0%, #0A1B33 100%)',
    label: 'Midnight Jazz & Lounge',
  },
  'classical-symphony': {
    imageUrl: coverClassicalSymphony,
    gradient: 'linear-gradient(135deg, #5B3E96 0%, #1F1238 100%)',
    label: 'Classical & Symphony',
  },
  'lofi-chill': {
    imageUrl: coverLofiChill,
    gradient: 'linear-gradient(135deg, #3F4E6C 0%, #141B29 100%)',
    label: 'Chill & Lo-Fi Beats',
  },
  liked: {
    gradient: 'linear-gradient(135deg, #450AF5 0%, #8E8EE5 55%, #C4EFD9 100%)',
    label: 'Liked Songs',
  },
  'pop-80s': {
    imageUrl: studioIndieVinyl,
    gradient: 'linear-gradient(135deg, #1E6F50 0%, #0D3D2A 55%, #091E15 100%)',
    label: '80s & Classic Pop',
  },
  'indie-alt': {
    imageUrl: studioIndieVinyl,
    gradient: 'linear-gradient(135deg, #0F766E 0%, #134E4A 55%, #072625 100%)',
    label: 'Indie & Alternative',
  },
  'world-live': {
    imageUrl: studioElectronicDj,
    gradient: 'linear-gradient(135deg, #0284C7 0%, #1E3A8A 100%)',
    label: 'Global Airwaves',
  },
  custom: {
    imageUrl: studioHiphopBooth,
    gradient: 'linear-gradient(135deg, #282828 0%, #121212 100%)',
    label: 'Custom MarconiX Playlist',
  },
};
