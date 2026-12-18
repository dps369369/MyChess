import type React from 'react';
import { defaultPieces, type PieceRenderObject } from 'react-chessboard';
import type { BoardThemeId, PieceStyleId } from '../types/chess';
import type { CapturedPieceSymbol } from '../utils/pgnReplay';

export interface BoardThemePalette {
  id: BoardThemeId;
  label: string;
  lightSquare: string;
  darkSquare: string;
  lightNotationColor: string;
  darkNotationColor: string;
  highlightSquare: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemePalette> = {
  chesscom_green: {
    id: 'chesscom_green',
    label: 'Chess.com Green',
    lightSquare: '#EBECD0',
    darkSquare: '#739552',
    lightNotationColor: '#739552',
    darkNotationColor: '#EBECD0',
    highlightSquare: 'rgba(245, 246, 130, 0.58)',
  },
  walnut_wood: {
    id: 'walnut_wood',
    label: 'Walnut Wood',
    lightSquare: '#EAD2B5',
    darkSquare: '#9E6B47',
    lightNotationColor: '#9E6B47',
    darkNotationColor: '#EAD2B5',
    highlightSquare: 'rgba(245, 215, 110, 0.55)',
  },
  slate_blue: {
    id: 'slate_blue',
    label: 'Tournament Blue',
    lightSquare: '#DEE3E6',
    darkSquare: '#7696B5',
    lightNotationColor: '#7696B5',
    darkNotationColor: '#DEE3E6',
    highlightSquare: 'rgba(250, 224, 108, 0.55)',
  },
  tournament_emerald: {
    id: 'tournament_emerald',
    label: 'My Chess Emerald',
    lightSquare: '#E6EFEA',
    darkSquare: '#2F6F5E',
    lightNotationColor: '#2F6F5E',
    darkNotationColor: '#E6EFEA',
    highlightSquare: 'rgba(250, 204, 21, 0.52)',
  },
};

type PieceSvgProps = {
  fill?: string;
  square?: string;
  svgStyle?: React.CSSProperties;
};

function createNeoPiece(type: 'P' | 'N' | 'B' | 'R' | 'Q' | 'K', side: 'w' | 'b') {
  const fill = side === 'w' ? '#FFFFFF' : '#26292E';
  const accent = side === 'w' ? '#E4E7EB' : '#3C414A';
  const stroke = side === 'w' ? '#2B2F36' : '#121417';
  const detail = side === 'w' ? '#2B2F36' : '#D5D9DF';

  return (props?: PieceSvgProps): React.JSX.Element => (
    <svg
      viewBox="0 0 45 45"
      width="100%"
      height="100%"
      style={{
        filter: 'drop-shadow(0 1.5px 1.2px rgba(0,0,0,0.28))',
        ...props?.svgStyle,
      }}
    >
      {type === 'P' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="13.5" r="4.8" />
          <path d="M17.2 21.5c0-2.6 2.3-4.6 5.3-4.6s5.3 2 5.3 4.6c0 1.9-1.1 3.4-2.4 4.2 2.4 2 4.6 5.8 5.2 10.8H14.4c.6-5 2.8-8.8 5.2-10.8-1.3-.8-2.4-2.3-2.4-4.2z" />
          <rect x="12.5" y="36.2" width="20" height="3.3" rx="1.6" fill={accent} />
        </g>
      )}
      {type === 'R' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 10.5h3.5v3h3v-3h6v3h3v-3H32v6.5l-2.8 2.4v12.8l2.5 2.5v2H13.3v-2l2.5-2.5V19.4L13 17z" />
          <rect x="11.5" y="36.2" width="22" height="3.5" rx="1.5" fill={accent} />
          <path d="M16 19.4h13" stroke={detail} strokeWidth="1.2" />
          <path d="M16 32.2h13" stroke={detail} strokeWidth="1.2" />
        </g>
      )}
      {type === 'N' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 36.2c.6-6.2 3.8-10.5 6.8-12.7-1.7.7-4.5 1.3-6.6.6-2-.7-3.4-2.5-2.5-4.7 1.1-2.7 3.8-5.9 6.6-8.4.4-1.3 1-2.4 2.1-3.1.9 1 1.3 2 1.4 3 4.8.4 8.5 3.6 9.9 9.5 1.1 4.6 1 10.6.3 15.8z" />
          <circle cx="17.8" cy="17.2" r="1.2" fill={detail} stroke="none" />
          <rect x="12" y="36.2" width="21" height="3.4" rx="1.5" fill={accent} />
        </g>
      )}
      {type === 'B' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="8.8" r="2.2" />
          <path d="M22.5 11.5c-4.5 3.5-7 8-7 13 0 3.7 1.8 6.5 3.8 8.3l-2.3 3.4h11l-2.3-3.4c2-1.8 3.8-4.6 3.8-8.3 0-5-2.5-9.5-7-13z" />
          <path d="M19.8 20.5l5.4 5.4M25.2 20.5l-5.4 5.4" stroke={detail} strokeWidth="1.5" />
          <rect x="12" y="36.2" width="21" height="3.4" rx="1.5" fill={accent} />
        </g>
      )}
      {type === 'Q' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10.5" cy="14" r="2" />
          <circle cx="16.3" cy="10.8" r="2" />
          <circle cx="22.5" cy="9.5" r="2.1" />
          <circle cx="28.7" cy="10.8" r="2" />
          <circle cx="34.5" cy="14" r="2" />
          <path d="M11.5 16.2l4.5 10.3 1-13.5 5.5 12.8 5.5-12.8 1 13.5 4.5-10.3-2.7 17.5H14.2z" />
          <rect x="12.5" y="35.8" width="20" height="3.6" rx="1.5" fill={accent} />
        </g>
      )}
      {type === 'K' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 7.2v6.2M19.5 10.2h6" strokeWidth="2.2" />
          <path d="M22.5 14c-2.8-1.8-7.8-1.4-9.8 2.4-2 3.8.5 8.8 3.6 12.4l-1.5 6.8h15.4l-1.5-6.8c3.1-3.6 5.6-8.6 3.6-12.4-2-3.8-7-4.2-9.8-2.4z" />
          <path d="M22.5 14.5v13.5" stroke={detail} strokeWidth="1.3" />
          <rect x="12.5" y="35.8" width="20" height="3.6" rx="1.5" fill={accent} />
        </g>
      )}
    </svg>
  );
}

function createMinimalPiece(type: 'P' | 'N' | 'B' | 'R' | 'Q' | 'K', side: 'w' | 'b') {
  const fill = side === 'w' ? '#FFFFFF' : '#1E242E';
  const stroke = side === 'w' ? '#1E242E' : '#F8FAFC';
  return (props?: PieceSvgProps): React.JSX.Element => (
    <svg viewBox="0 0 45 45" width="100%" height="100%" style={props?.svgStyle}>
      {type === 'P' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2">
          <circle cx="22.5" cy="15.5" r="5" />
          <path d="M15 37.5c0-6.5 3.4-12.5 7.5-12.5s7.5 6 7.5 12.5z" />
        </g>
      )}
      {type === 'R' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M14 12h4v3.5h3V12h3v3.5h3V12h4v7l-2.5 2.5V37h-12V21.5L14 19z" />
        </g>
      )}
      {type === 'N' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          <path d="M15 37c0-7 3.5-12 6.5-14-3 1-6.5.5-7.5-2-.8-2.2 3.2-7.5 7-10l2-2c5 1 9.5 5.5 9.5 13 0 5-.5 10.5-1 15z" />
        </g>
      )}
      {type === 'B' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          <circle cx="22.5" cy="9.5" r="2.2" />
          <path d="M22.5 12.5c-4.8 4.2-6.8 9.2-6.8 14.5 0 4 2 7 3.8 10h6c1.8-3 3.8-6 3.8-10 0-5.3-2-10.3-6.8-14.5z" />
        </g>
      )}
      {type === 'Q' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M11 16l5 10 2-12 4.5 11 4.5-11 2 12 5-10-3 21H14z" />
          <circle cx="11" cy="14" r="1.8" />
          <circle cx="18" cy="12" r="1.8" />
          <circle cx="22.5" cy="10" r="1.8" />
          <circle cx="27" cy="12" r="1.8" />
          <circle cx="34" cy="14" r="1.8" />
        </g>
      )}
      {type === 'K' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M22.5 8v6M19.5 11h6" />
          <path d="M14.5 37l-1.5-15c0-4.2 3.2-7 6.5-7 1.5 0 2.5.8 3 1.5.5-.7 1.5-1.5 3-1.5 3.3 0 6.5 2.8 6.5 7L30.5 37z" />
        </g>
      )}
    </svg>
  );
}

const PIECE_TYPES: Array<'P' | 'N' | 'B' | 'R' | 'Q' | 'K'> = ['P', 'N', 'B', 'R', 'Q', 'K'];

export const NEO_PIECES: PieceRenderObject = Object.fromEntries(
  (['w', 'b'] as const).flatMap((side) =>
    PIECE_TYPES.map((t) => [`${side}${t}`, createNeoPiece(t, side)]),
  ),
);

export const MINIMAL_PIECES: PieceRenderObject = Object.fromEntries(
  (['w', 'b'] as const).flatMap((side) =>
    PIECE_TYPES.map((t) => [`${side}${t}`, createMinimalPiece(t, side)]),
  ),
);

export function getPiecesForStyle(style: PieceStyleId): PieceRenderObject {
  switch (style) {
    case 'classic':
      return defaultPieces;
    case 'minimal':
      return MINIMAL_PIECES;
    case 'neo':
    default:
      return NEO_PIECES;
  }
}

export function CapturedPieceGlyph({
  symbol,
  pieceColor,
  pieceStyle,
}: {
  symbol: CapturedPieceSymbol;
  pieceColor: 'w' | 'b';
  pieceStyle: PieceStyleId;
}) {
  const key = `${pieceColor}${symbol.toUpperCase()}`;
  const set = getPiecesForStyle(pieceStyle);
  const renderPiece = set[key];
  if (!renderPiece) return null;
  return (
    <span className="inline-block w-4 h-4 -ml-1 first:ml-0" aria-hidden="true">
      {renderPiece({ svgStyle: { width: '100%', height: '100%' } })}
    </span>
  );
}
