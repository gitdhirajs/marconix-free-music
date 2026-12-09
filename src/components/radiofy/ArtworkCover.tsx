import { useLayoutEffect, useRef, useState } from 'react';
import { Disc3, Heart, ListMusic, Radio } from 'lucide-react';
import { COVER_VISUALS } from '../../radiofy/covers';
import { CoverKey } from '../../radiofy/types';
import { useArtistArtwork } from '../../radiofy/artistArtCache';

interface ArtworkCoverProps {
  coverKey: CoverKey;
  alt: string;
  sizeClass?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
  accentColor?: string;
  monogram?: string;
  imageUrl?: string;
  artistName?: string;
  className?: string;
}

export function ArtworkCover({
  coverKey,
  alt,
  sizeClass = 'w-full aspect-square',
  rounded = 'md',
  accentColor,
  monogram,
  imageUrl,
  artistName,
  className = '',
}: ArtworkCoverProps) {
  const fetchedArtistArt = useArtistArtwork(!imageUrl ? artistName : undefined);
  const dynamicUrl = imageUrl || fetchedArtistArt || undefined;
  const imgRef = useRef<HTMLImageElement | null>(null);
  // Key load/failure state by exact URL to prevent useEffect race conditions from hiding cached images
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const dynamicLoaded = Boolean(dynamicUrl && loadedUrl === dynamicUrl);
  const dynamicFailed = Boolean(dynamicUrl && failedUrl === dynamicUrl);

  // Immediately reveal images already present in browser memory cache
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (dynamicUrl && img && img.complete && img.naturalWidth > 0) {
      setLoadedUrl(dynamicUrl);
    }
  }, [dynamicUrl]);

  const config = COVER_VISUALS[coverKey] ?? COVER_VISUALS.custom;
  const radiusClass =
    rounded === 'full'
      ? 'rounded-full'
      : rounded === 'lg'
        ? 'rounded-lg'
        : rounded === 'sm'
          ? 'rounded'
          : 'rounded-md';

  const bgStyle =
    accentColor && !config.imageUrl
      ? { background: `linear-gradient(135deg, ${accentColor} 0%, #141414 100%)` }
      : { background: config.gradient };

  const hasDynamic = Boolean(dynamicUrl && !dynamicFailed);
  const hasFallback = Boolean(config.imageUrl && !fallbackFailed);

  if (hasDynamic || hasFallback) {
    return (
      <div
        style={bgStyle}
        className={`relative overflow-hidden shrink-0 select-none bg-[#282828] ${radiusClass} ${sizeClass} ${className}`}
      >
        {hasFallback && (
          <img
            src={config.imageUrl}
            alt={hasDynamic && dynamicLoaded ? '' : alt}
            aria-hidden={hasDynamic && dynamicLoaded ? true : undefined}
            decoding="async"
            onError={() => setFallbackFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
        {hasDynamic && dynamicUrl && (
          <img
            ref={imgRef}
            key={dynamicUrl}
            src={dynamicUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            decoding="async"
            onLoad={() => setLoadedUrl(dynamicUrl)}
            onError={() => setFailedUrl(dynamicUrl)}
            className={`${
              hasFallback ? 'absolute inset-0' : ''
            } w-full h-full object-cover transition-opacity duration-200 ${
              hasFallback && !dynamicLoaded ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}
      </div>
    );
  }

  return (
    <div
      style={bgStyle}
      aria-label={alt}
      className={`relative overflow-hidden shrink-0 select-none flex items-center justify-center ${radiusClass} ${sizeClass} ${className}`}
    >
      {coverKey === 'liked' ? (
        <Heart className="w-[42%] h-[42%] text-white fill-white drop-shadow" aria-hidden="true" />
      ) : coverKey === 'custom' ? (
        <ListMusic className="w-[42%] h-[42%] text-white/80" aria-hidden="true" />
      ) : monogram ? (
        <span className="font-display font-extrabold text-white/95 tracking-tight text-[clamp(0.85rem,35%,2.25rem)] drop-shadow">
          {monogram}
        </span>
      ) : coverKey === 'indie-alt' || coverKey === 'pop-80s' ? (
        <Disc3 className="w-[42%] h-[42%] text-white/85" aria-hidden="true" />
      ) : (
        <Radio className="w-[42%] h-[42%] text-white/85" aria-hidden="true" />
      )}
    </div>
  );
}

export function PlayingEqualizer({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-end gap-[2px] h-3.5 w-3.5 shrink-0 ${className}`}
      aria-hidden="true"
    >
      <span className="rf-eq-bar w-[3px] h-full rounded-[1px] bg-[#1DB954]" />
      <span className="rf-eq-bar w-[3px] h-full rounded-[1px] bg-[#1DB954]" />
      <span className="rf-eq-bar w-[3px] h-full rounded-[1px] bg-[#1DB954]" />
    </span>
  );
}
