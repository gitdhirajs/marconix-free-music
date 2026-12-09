import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';

interface CreatePlaylistModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, description: string) => void;
}

export function CreatePlaylistModal({
  open,
  onClose,
  onCreate,
}: CreatePlaylistModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a playlist name.');
      return;
    }
    onCreate(trimmed, description.trim());
    setTitle('');
    setDescription('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-playlist-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl bg-[#282828] p-6 shadow-2xl border border-white/10">
        <div className="flex items-center justify-between mb-5">
          <h2 id="create-playlist-title" className="font-display font-bold text-xl text-white">
            Create Playlist
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create playlist modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="playlist-name-input" className="block text-xs font-semibold text-[#B3B3B3] mb-1.5">
              Playlist Name
            </label>
            <input
              id="playlist-name-input"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Kishore Kumar Late Night"
              className="w-full h-11 px-3.5 rounded-md bg-[#3E3E3E] text-sm text-white placeholder-[#A7A7A7] border border-transparent focus:border-white/60 focus:outline-none"
            />
            {error && <p className="text-xs text-[#F87171] mt-1.5">{error}</p>}
          </div>

          <div>
            <label htmlFor="playlist-desc-input" className="block text-xs font-semibold text-[#B3B3B3] mb-1.5">
              Description (optional)
            </label>
            <textarea
              id="playlist-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add an optional description for your live radio mix..."
              className="w-full p-3 rounded-md bg-[#3E3E3E] text-sm text-white placeholder-[#A7A7A7] border border-transparent focus:border-white/60 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-full text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-6 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black text-sm font-bold transition-colors"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
