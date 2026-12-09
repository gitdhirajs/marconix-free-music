import { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Home,
  Menu,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { SUPPORTED_LOCATIONS } from '../../radiofy/locationCharts';

interface TopBarProps {
  activeTab: 'home' | 'search' | 'radar' | 'detail';
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchFocus: () => void;
  onSearchSubmit?: (query: string) => void;
  onGoHome: () => void;
  onGoRadar: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  isScanning: boolean;
  icyLiveCount: number;
  locationCode: string;
  onSelectLocation: (code: string) => void;
  onRefreshScan: () => void;
  onOpenMobileMenu: () => void;
}

export function TopBar({
  activeTab,
  searchQuery,
  onSearchChange,
  onSearchFocus,
  onSearchSubmit,
  onGoHome,
  onGoRadar,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  icyLiveCount,
  locationCode,
  onSelectLocation,
  onOpenMobileMenu,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        onSearchFocus();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSearchFocus]);

  return (
    <header className="h-16 px-3 sm:px-4 bg-black flex items-center justify-between gap-3 shrink-0 select-none">
      {/* Zone 1: Brand Wordmark + History Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open library menu"
          className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#1F1F1F] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          aria-label="MarconiX Home"
          className="flex items-center gap-1.5 sm:gap-2.5 px-1 py-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[#1DB954] group shrink-0"
        >
          <span className="w-9 h-[30px] sm:w-[42px] sm:h-[34px] flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
            <svg
              viewBox="0 0 60 48"
              className="w-9 h-[30px] sm:w-[42px] sm:h-[34px]"
              fill="none"
              aria-hidden="true"
            >
              {/* Flat 2D Spotify-style portable radio mark */}
              <line
                x1="34"
                y1="14.5"
                x2="15"
                y2="4"
                stroke="#1DB954"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="14.5" cy="3.8" r="2.1" fill="#1DB954" />

              {/* Flat carry handle arch */}
              <path
                d="M9 17.5 L11.2 11.4 Q12.2 9.2 15.2 9.2 L44.8 9.2 Q47.8 9.2 48.8 11.4 L51 17.5"
                stroke="#1DB954"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />

              {/* Solid flat radio cabinet */}
              <rect x="5" y="14.5" width="50" height="29.5" rx="7" fill="#1DB954" />

              {/* Flat speaker grille cutouts on left */}
              <rect x="10.5" y="21" width="16.5" height="2.6" rx="1.3" fill="#000000" />
              <rect x="10.5" y="26.2" width="16.5" height="2.6" rx="1.3" fill="#000000" />
              <rect x="10.5" y="31.4" width="16.5" height="2.6" rx="1.3" fill="#000000" />
              <rect x="10.5" y="36.6" width="16.5" height="2.6" rx="1.3" fill="#000000" />

              {/* Flat circular tuning dial cutout on right */}
              <circle cx="40.5" cy="29.2" r="9.2" fill="#000000" />
              <circle cx="40.5" cy="29.2" r="6.2" fill="#1DB954" />
              <line
                x1="35.8"
                y1="31.5"
                x2="45.2"
                y2="26.9"
                stroke="#000000"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="40.5" cy="29.2" r="2.3" fill="#000000" />
            </svg>
          </span>
          <span className="font-display font-extrabold text-[1.16rem] tracking-tight text-white whitespace-nowrap">
            Marconi<span className="text-[#1DB954]">X</span>
          </span>
        </button>

        <div className="hidden md:flex items-center gap-1 ml-1">
          <button
            type="button"
            onClick={onBack}
            disabled={!canGoBack}
            aria-label="Go back"
            className="w-8 h-8 rounded-full bg-[#121212] flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onForward}
            disabled={!canGoForward}
            aria-label="Go forward"
            className="w-8 h-8 rounded-full bg-[#121212] flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Zone 2: Center Home Button + Global Search Pill (mobile uses bottom nav + SearchView input) */}
      <div className="hidden sm:flex items-center gap-2 flex-1 max-w-[540px] min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Home"
          title="Home"
          className={`hidden sm:flex w-11 h-11 rounded-full items-center justify-center shrink-0 transition-colors ${
            activeTab === 'home'
              ? 'bg-[#282828] text-white'
              : 'bg-[#1F1F1F] text-[#B3B3B3] hover:text-white hover:bg-[#2A2A2A]'
          }`}
        >
          <Home className="w-5 h-5" />
        </button>

        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#B3B3B3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={searchQuery}
            onFocus={onSearchFocus}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onSearchFocus();
                onSearchSubmit?.(searchQuery);
              }
            }}
            placeholder="Search radios, countries, artists, or songs..."
            aria-label="Search radios, countries, artists, or songs"
            className="w-full h-11 pl-10 pr-9 rounded-full bg-[#1F1F1F] hover:bg-[#2A2A2A] focus:bg-[#242424] text-sm text-white placeholder-[#A7A7A7] border border-transparent focus:border-white/70 focus:outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Zone 3: Location Chart Selector + Live Airwaves Radar */}
      <div className="flex items-center gap-2 shrink-0">
        <label className="relative inline-flex items-center h-10 rounded-full bg-[#1F1F1F] hover:bg-[#2A2A2A] px-3 gap-1.5 text-xs font-semibold text-white transition-colors cursor-pointer">
          <Globe className="w-3.5 h-3.5 text-[#1DB954] shrink-0" aria-hidden="true" />
          <select
            aria-label="Choose location for top artist charts"
            value={locationCode}
            onChange={(e) => onSelectLocation(e.target.value)}
            className="bg-transparent text-xs font-semibold text-white pr-1 focus:outline-none cursor-pointer max-w-[115px]"
          >
            {SUPPORTED_LOCATIONS.map((loc) => (
              <option key={loc.code} value={loc.code} className="bg-[#181818] text-white">
                {loc.shortLabel}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onGoRadar}
          className={`hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'radar'
              ? 'bg-white text-black'
              : 'bg-[#1F1F1F] text-white hover:bg-[#2A2A2A]'
          }`}
        >
          <Radio
            className={`w-3.5 h-3.5 ${activeTab === 'radar' ? 'text-black' : 'text-[#1DB954]'}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Live Airwaves</span>
          {icyLiveCount > 0 && (
            <span className="font-mono-tabular opacity-80">({icyLiveCount})</span>
          )}
        </button>
      </div>
    </header>
  );
}
