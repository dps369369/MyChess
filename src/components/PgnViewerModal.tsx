import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { StoredChessGame } from '../types/chess';
import { formatUnixDate } from '../utils/chessStats';
import { extractOpeningNameFromEcoUrl } from '../utils/gameNormalizer';

interface PgnViewerModalProps {
  game: StoredChessGame | null;
  onClose: () => void;
}

export function PgnViewerModal({ game, onClose }: PgnViewerModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!game) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [game, onClose]);

  if (!game) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(game.pgn || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pgn-modal-title"
      onClick={onClose}
    >
      <div
        className="max-w-2xl w-full rounded-xl border border-slate-200 dark:border-[#252B36] bg-white dark:bg-[#13171D] p-5 sm:p-6 space-y-4 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="pgn-modal-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-[#F3F5F7] truncate"
            >
              {game.chessUsername} vs {game.opponentUsername}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#8B949E]">
              {game.timeClass.toUpperCase()} · {formatUnixDate(game.endTime)} ·{' '}
              {extractOpeningNameFromEcoUrl(game.eco)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PGN viewer"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1A1F27] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <pre className="flex-1 overflow-auto rounded-lg border border-slate-200 dark:border-[#252B36] bg-slate-50 dark:bg-[#0B0E11] p-4 text-xs font-mono leading-relaxed text-slate-800 dark:text-[#D1D5DB] whitespace-pre-wrap break-words">
          {game.pgn || 'PGN data not provided by Chess.com for this game.'}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <a
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            <span>Open on Chess.com</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied PGN</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy PGN</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
