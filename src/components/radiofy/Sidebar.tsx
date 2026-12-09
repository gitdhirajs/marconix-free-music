import { useState } from 'react';
import { Library, Play, Plus, Radio, X } from 'lucide-react';
import { CustomPlaylist, LikedTrackItem, RadiofyArtist, RadiofyPlaylist, RadiofyStation } from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

type LibraryFilter = 'all' | 'playlists' | 'artists' | 'stations';

interface SidebarProps {
  activePlaylistId: string | null;
  activeStationRouteId?: string | null;
  activeStationId: string | null;
  isPlaying: boolean;
  likedItems: LikedTrackItem[];
  customPlaylists: CustomPlaylist[];
  featuredPlaylists: RadiofyPlaylist[];
  artists: RadiofyArtist[];
  followedArtists?: string[];
  stations: RadiofyStation[];
  onOpenLiked: () => void;
  onOpenPlaylist: (playlist: RadiofyPlaylist) => void;
  onOpenCustomPlaylist: (custom: CustomPlaylist) => void;
  onOpenArtistRadio: (artistName: string) => void;
  onOpenStation: (station: RadiofyStation) => void;
  onPlayStation: (
    station: RadiofyStation,
    queueIds?: string[],
    artistContext?: string | null,
  ) => void;
  onRequestCreatePlaylist: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  activePlaylistId,
  activeStationRouteId = null,
  activeStationId,
  isPlaying,
  likedItems,
  customPlaylists,
  featuredPlaylists,
  artists,
  followedArtists = [],
  stations,
  onOpenLiked,
  onOpenPlaylist,
  onOpenCustomPlaylist,
  onOpenArtistRadio,
  onOpenStation,
  onPlayStation,
  onRequestCreatePlaylist,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const [filter, setFilter] = useState<LibraryFilter>('all');

  const content = (
    <aside
      aria-label="Your Library"
      className="w-[280px] xl:w-[300px] h-full bg-[#121212] rounded-lg flex flex-col overflow-hidden shrink-0 select-none"
    >
      {/* Library Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 text-[#B3B3B3]">
          <Library className="w-5 h-5 shrink-0" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-white tracking-tight whitespace-nowrap">
            Your Library
          </h2>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRequestCreatePlaylist}
            aria-label="Create playlist"
            title="Create playlist"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white text-xs font-semibold whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create</span>
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close library"
              className="lg:hidden w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-[#282828]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Segmented Buttons */}
      <div className="px-4 pb-3 flex items-center gap-1.5 overflow-x-auto rf-scroll-none shrink-0">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'artists', label: 'Artists' },
            { id: 'stations', label: 'Radios' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-2.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              filter === tab.id
                ? 'bg-white text-black'
                : 'bg-[#232323] text-white hover:bg-[#2E2E2E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable Library Items */}
      <div className="flex-1 overflow-y-auto rf-scroll px-2 pb-4 space-y-0.5">
        {/* Pinned Liked Songs */}
        {(filter === 'all' || filter === 'playlists') && (
          <button
            type="button"
            onClick={() => {
              onOpenLiked();
              onCloseMobile?.();
            }}
            className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
              activePlaylistId === 'liked-songs'
                ? 'bg-[#282828]'
                : 'hover:bg-[#1F1F1F]'
            }`}
          >
            <ArtworkCover coverKey="liked" alt="Liked Songs" sizeClass="w-12 h-12" rounded="sm" />
            <div className="min-w-0 flex-1">
              <div
                className={`text-sm font-semibold truncate ${
                  activePlaylistId === 'liked-songs' ? 'text-[#1DB954]' : 'text-white'
                }`}
              >
                Liked Songs
              </div>
              <div className="text-xs text-[#A7A7A7] truncate">
                Playlist · <span className="font-mono-tabular">{likedItems.length}</span> saved
              </div>
            </div>
          </button>
        )}

        {/* User Custom Playlists */}
        {(filter === 'all' || filter === 'playlists') &&
          customPlaylists.map((pl) => {
            const isActive = activePlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  onOpenCustomPlaylist(pl);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                  isActive ? 'bg-[#282828]' : 'hover:bg-[#1F1F1F]'
                }`}
              >
                <ArtworkCover coverKey="custom" alt={pl.title} sizeClass="w-12 h-12" rounded="sm" />
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-semibold truncate ${
                      isActive ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    {pl.title}
                  </div>
                  <div className="text-xs text-[#A7A7A7] truncate">
                    Playlist · <span className="font-mono-tabular">{pl.stationIds.length}</span>{' '}
                    {pl.stationIds.length === 1 ? 'radio' : 'radios'}
                  </div>
                </div>
              </button>
            );
          })}

        {/* Followed Artists (pinned at top of Your Library like Spotify) */}
        {(filter === 'all' || filter === 'artists') &&
          followedArtists.map((name) => {
            const matched = artists.find((a) => a.name.toLowerCase() === name.toLowerCase());
            const targetId = matched ? `radio-${matched.id}` : '';
            const isActive = Boolean(targetId && activePlaylistId === targetId);
            return (
              <button
                key={`followed-${name.toLowerCase()}`}
                type="button"
                onClick={() => {
                  onOpenArtistRadio(name);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                  isActive ? 'bg-[#282828]' : 'hover:bg-[#1F1F1F]'
                }`}
              >
                <ArtworkCover
                  coverKey={matched?.coverKey ?? 'pop-hits'}
                  alt={name}
                  accentColor={matched?.accentColor ?? '#1DB954'}
                  artistName={name}
                  sizeClass="w-12 h-12"
                  rounded="full"
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-semibold truncate ${
                      isActive ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    {name}
                  </div>
                  <div className="text-xs text-[#A7A7A7] truncate">
                    Artist · Following
                  </div>
                </div>
              </button>
            );
          })}

        {/* Featured / Auto Radio Playlists */}
        {(filter === 'all' || filter === 'playlists') &&
          featuredPlaylists.map((pl) => {
            const isActive = activePlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  onOpenPlaylist(pl);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                  isActive ? 'bg-[#282828]' : 'hover:bg-[#1F1F1F]'
                }`}
              >
                <ArtworkCover
                  coverKey={pl.coverKey}
                  alt={pl.title}
                  accentColor={pl.accentColor}
                  artistName={pl.artistName}
                  sizeClass="w-12 h-12"
                  rounded="sm"
                />
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-semibold truncate ${
                      isActive ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    {pl.title}
                  </div>
                  <div className="text-xs text-[#A7A7A7] truncate">
                    {pl.kind === 'artist-radio' ? 'Artist Radio' : 'Playlist'} ·{' '}
                    <span className="font-mono-tabular">{pl.stationIds.length}</span>{' '}
                    {pl.stationIds.length === 1 ? 'radio' : 'radios'}
                  </div>
                </div>
              </button>
            );
          })}

        {/* Artists */}
        {(filter === 'all' || filter === 'artists') &&
          artists
            .filter(
              (a) =>
                !followedArtists.some((f) => f.toLowerCase() === a.name.toLowerCase()),
            )
            .slice(0, filter === 'artists' ? 20 : 6)
            .map((artist) => {
              const targetId = `radio-${artist.id}`;
              const isActive = activePlaylistId === targetId;
              return (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => {
                    onOpenArtistRadio(artist.name);
                    onCloseMobile?.();
                  }}
                  className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                    isActive ? 'bg-[#282828]' : 'hover:bg-[#1F1F1F]'
                  }`}
                >
                  <ArtworkCover
                    coverKey={artist.coverKey}
                    alt={artist.name}
                    accentColor={artist.accentColor}
                    artistName={artist.name}
                    sizeClass="w-12 h-12"
                    rounded="full"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-semibold truncate ${
                        isActive ? 'text-[#1DB954]' : 'text-white'
                      }`}
                    >
                      {artist.name}
                    </div>
                    <div className="text-xs text-[#A7A7A7] truncate">
                      {artist.liveStationCount > 0 ? (
                        <>
                          Artist · <span className="font-mono-tabular">{artist.liveStationCount}</span>{' '}
                          live {artist.liveStationCount === 1 ? 'radio' : 'radios'}
                        </>
                      ) : (
                        'Artist'
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

        {/* Live Stations */}
        {filter === 'stations' &&
          stations.map((st) => {
            const isCurrent = activeStationId === st.id;
            const isSelectedRoute = activeStationRouteId === st.id;
            return (
              <div
                key={st.id}
                className={`group w-full flex items-center gap-2 p-2 rounded-md transition-colors ${
                  isSelectedRoute || isCurrent ? 'bg-[#282828]' : 'hover:bg-[#1F1F1F]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onOpenStation(st);
                    onCloseMobile?.();
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <ArtworkCover
                    coverKey={st.coverKey}
                    alt={st.name}
                    accentColor={st.accentColor}
                    imageUrl={st.nowPlaying.artworkUrl}
                    artistName={st.nowPlaying.artist || undefined}
                    sizeClass="w-12 h-12"
                    rounded="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-semibold truncate flex items-center gap-1.5 ${
                        isCurrent || isSelectedRoute ? 'text-[#1DB954]' : 'text-white'
                      }`}
                    >
                      <span className="truncate">{st.name}</span>
                    </div>
                    <div className="text-xs text-[#A7A7A7] truncate flex items-center gap-1">
                      <Radio className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{st.nowPlaying.title}</span>
                    </div>
                  </div>
                </button>
                {isCurrent && isPlaying ? (
                  <PlayingEqualizer />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onPlayStation(st, stations.map((s) => s.id), null);
                      onCloseMobile?.();
                    }}
                    aria-label={`Play ${st.name}`}
                    className="w-8 h-8 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  >
                    <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                  </button>
                )}
              </div>
            );
          })}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex h-full shrink-0">{content}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full p-2 bg-black">{content}</div>
        </div>
      )}
    </>
  );
}
