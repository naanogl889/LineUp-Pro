import React, { useState, useMemo } from 'react';
import { Player, TeamID, Position, GameMode } from '../types';

export interface TeamViewProps {
  team1: Player[];
  team2: Player[];
  mode: GameMode;
  team1Color?: string;
  team2Color?: string;
  selectedPlayer: { id: string; team: TeamID } | null;
  onPlayerClick: (id: string, team: TeamID) => void;
  onClearSelection: () => void;
  onSwapDrop: (
    from: { id: string; team: TeamID },
    to: { id: string; team: TeamID }
  ) => void;
  onMovePlayer: (id: string, from: TeamID, to: TeamID) => void;
  onChangePosition: (id: string, team: TeamID, targetSlotIndex: number) => void;
  onBack: () => void;
  onShuffle: () => void;
}

type TacticalRole = 'POR' | 'DEF' | 'MED' | 'DEL';

interface PlacedPlayer {
  player: Player;
  slotIndex: number;
  slotRole: TacticalRole;
  x: number;
  y: number;
  isKeeper: boolean;
}

interface FormationRowConfig {
  role: TacticalRole;
  count: number;
}

interface FixedFormationConfig {
  label: string;
  rows: FormationRowConfig[];
  availableRoles: TacticalRole[];
  rowLocalYs: number[];
}

const FIXED_FORMATIONS: Record<GameMode, FixedFormationConfig> = {
  [GameMode.F5]: {
    label: '2-2',
    rows: [
      { role: 'DEF', count: 2 },
      { role: 'DEL', count: 2 },
    ],
    availableRoles: ['POR', 'DEF', 'DEL'],
    rowLocalYs: [0.43, 0.77],
  },
  [GameMode.F7]: {
    label: '3-2-1',
    rows: [
      { role: 'DEF', count: 3 },
      { role: 'MED', count: 2 },
      { role: 'DEL', count: 1 },
    ],
    availableRoles: ['POR', 'DEF', 'MED', 'DEL'],
    rowLocalYs: [0.37, 0.61, 0.84],
  },
  [GameMode.F11]: {
    label: '4-3-3',
    rows: [
      { role: 'DEF', count: 4 },
      { role: 'MED', count: 3 },
      { role: 'DEL', count: 3 },
    ],
    availableRoles: ['POR', 'DEF', 'MED', 'DEL'],
    rowLocalYs: [0.37, 0.61, 0.84],
  },
};

interface KitPalette {
  primary: string;
  secondary: string;
  trim: string;
  stroke: string;
  accent: string;
  badgeText: string;
  isLight?: boolean;
}

const POSITION_LABEL: Record<Position, string> = {
  POR: 'Portero',
  DEF: 'Defensa',
  MED: 'Medio',
  DEL: 'Delantero',
  'N/A': 'Comodín',
};

const KIT_PALETTES: Record<string, KitPalette> = {
  Blanco: {
    primary: '#f1f5f9',
    secondary: '#cbd5e1',
    trim: '#0f172a',
    stroke: '#334155',
    accent: '#e2e8f0',
    badgeText: '#0f172a',
    isLight: true,
  },
  Negro: {
    primary: '#1f2937',
    secondary: '#0f172a',
    trim: '#e2e8f0',
    stroke: '#94a3b8',
    accent: '#cbd5e1',
    badgeText: '#0f172a',
  },
  Rojo: {
    primary: '#e11d48',
    secondary: '#9f1239',
    trim: '#fde047',
    stroke: '#4c0519',
    accent: '#fb7185',
    badgeText: '#090f18',
  },
  Azul: {
    primary: '#2563eb',
    secondary: '#1d4ed8',
    trim: '#bae6fd',
    stroke: '#0f172a',
    accent: '#60a5fa',
    badgeText: '#07111d',
  },
  Verde: {
    primary: '#10b981',
    secondary: '#047857',
    trim: '#d9f99d',
    stroke: '#022c22',
    accent: '#34d399',
    badgeText: '#052e16',
  },
  Amarillo: {
    primary: '#facc15',
    secondary: '#ca8a04',
    trim: '#0f172a',
    stroke: '#422006',
    accent: '#fde047',
    badgeText: '#1c1917',
    isLight: true,
  },
  Naranja: {
    primary: '#f97316',
    secondary: '#c2410c',
    trim: '#fff7ed',
    stroke: '#431407',
    accent: '#fb923c',
    badgeText: '#1c1917',
  },
};

const DEFAULT_KIT_A: KitPalette = {
  primary: '#c8ff56',
  secondary: '#84cc16',
  trim: '#0f172a',
  stroke: '#1a2e05',
  accent: '#c8ff56',
  badgeText: '#07111d',
  isLight: true,
};

const DEFAULT_KIT_B: KitPalette = {
  primary: '#ff6b76',
  secondary: '#e11d48',
  trim: '#fff1f2',
  stroke: '#4c0519',
  accent: '#ff7b85',
  badgeText: '#07111d',
};

const getKitPalette = (color: string | undefined, team: TeamID): KitPalette => {
  if (color && KIT_PALETTES[color]) return KIT_PALETTES[color];
  return team === 'team1' ? DEFAULT_KIT_A : DEFAULT_KIT_B;
};

const getRatingCardTheme = (rating: number, showRatings: boolean, accent: string) => {
  if (!showRatings) {
    return {
      border: 'rgba(255,255,255,0.28)',
      topBg: '#122031',
      bottomBg: '#091320',
      glow: '0 8px 18px rgba(0,0,0,0.42)',
      posColor: accent,
    };
  }
  if (rating >= 5) {
    return {
      border: '#facc15',
      topBg: '#2c2208',
      bottomBg: '#141006',
      glow: '0 8px 20px rgba(250,204,21,0.28)',
      posColor: '#fde047',
    };
  }
  if (rating === 4) {
    return {
      border: '#a3e635',
      topBg: '#142613',
      bottomBg: '#0b160c',
      glow: '0 8px 18px rgba(163,230,53,0.2)',
      posColor: '#bef264',
    };
  }
  if (rating === 3) {
    return {
      border: '#94a3b8',
      topBg: '#162231',
      bottomBg: '#0b131e',
      glow: '0 8px 16px rgba(0,0,0,0.38)',
      posColor: '#cbd5e1',
    };
  }
  return {
    border: '#d97706',
    topBg: '#26180f',
    bottomBg: '#140c08',
    glow: '0 8px 16px rgba(0,0,0,0.38)',
    posColor: '#fbbf24',
  };
};

const distributeX = (count: number): number[] => {
  if (count <= 0) return [];
  if (count === 1) return [50];
  if (count === 2) return [31, 69];
  if (count === 3) return [20, 50, 80];
  if (count === 4) return [14, 38, 62, 86];
  if (count === 5) return [11, 30.5, 50, 69.5, 89];
  const pad = 10;
  const step = (100 - pad * 2) / (count - 1);
  return Array.from({ length: count }, (_, i) => pad + i * step);
};

const buildTeamLayout = (
  players: Player[],
  mode: GameMode,
  isTopHalf: boolean
): {
  placed: PlacedPlayer[];
  bench: Array<{ player: Player; slotIndex: number }>;
  roleFirstSlot: Partial<Record<TacticalRole, number>>;
  formationText: string;
  rowCount: number;
} => {
  const config = FIXED_FORMATIONS[mode] ?? FIXED_FORMATIONS[GameMode.F5];
  if (!players.length) {
    return {
      placed: [],
      bench: [],
      roleFirstSlot: {},
      formationText: `${config.label} + POR`,
      rowCount: 1 + config.rows.length,
    };
  }

  const toPitchY = (localY: number) => (isTopHalf ? 2.5 + localY * 45 : 97.5 - localY * 45);
  const placed: PlacedPlayer[] = [];
  const roleFirstSlot: Partial<Record<TacticalRole, number>> = {};

  // Slot 0 is ALWAYS Goalkeeper
  placed.push({
    player: players[0],
    slotIndex: 0,
    slotRole: 'POR',
    x: 50,
    y: toPitchY(0.13),
    isKeeper: true,
  });
  roleFirstSlot.POR = 0;

  let cursor = 1;
  config.rows.forEach((row, rowIdx) => {
    const rowItems: Array<{ player: Player; slotIndex: number }> = [];
    for (let i = 0; i < row.count && cursor < players.length; i++, cursor++) {
      rowItems.push({ player: players[cursor], slotIndex: cursor });
    }
    if (rowItems.length > 0 && roleFirstSlot[row.role] === undefined) {
      roleFirstSlot[row.role] = rowItems[0].slotIndex;
    }
    const xs = distributeX(rowItems.length);
    const y = toPitchY(config.rowLocalYs[rowIdx]);
    rowItems.forEach((item, i) => {
      placed.push({
        player: item.player,
        slotIndex: item.slotIndex,
        slotRole: row.role,
        x: xs[i],
        y,
        isKeeper: false,
      });
    });
  });

  const bench: Array<{ player: Player; slotIndex: number }> = [];
  for (; cursor < players.length; cursor++) {
    bench.push({ player: players[cursor], slotIndex: cursor });
  }

  return {
    placed,
    bench,
    roleFirstSlot,
    formationText: `${config.label} + POR`,
    rowCount: 1 + config.rows.length,
  };
};

const JerseyIcon: React.FC<{ kit: KitPalette; isKeeper: boolean; uniqueId: string }> = ({
  kit,
  isKeeper,
  uniqueId,
}) => {
  const fillPrimary = isKeeper ? (kit.isLight ? '#1e293b' : '#f59e0b') : kit.primary;
  const fillSecondary = isKeeper ? (kit.isLight ? '#0f172a' : '#b45309') : kit.secondary;
  const trimColor = isKeeper ? (kit.isLight ? '#f59e0b' : '#111827') : kit.trim;
  const strokeColor = isKeeper ? '#1c1917' : kit.stroke;

  return (
    <svg viewBox="0 0 64 56" className="w-[74%] h-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]" aria-hidden="true">
      <defs>
        <linearGradient id={`j-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={fillPrimary} />
          <stop offset="100%" stopColor={fillSecondary} />
        </linearGradient>
      </defs>
      {/* Jersey Body */}
      <path
        d="M20 5 L25 3 L32 8.5 L39 3 L44 5 L60 15 L53 28 L46 23.5 L46 53 L18 53 L18 23.5 L11 28 L4 15 Z"
        fill={`url(#j-${uniqueId})`}
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Left & Right sleeve cuffs */}
      <path d="M53 28 L60 15 L56.5 13 L50 25.5 Z" fill={trimColor} opacity="0.88" />
      <path d="M11 28 L4 15 L7.5 13 L14 25.5 Z" fill={trimColor} opacity="0.88" />
      {/* Subtle diagonal stadium stripe */}
      <path d="M18 33 L46 18 L46 24 L18 39 Z" fill="#ffffff" opacity="0.16" />
      {/* Collar V-trim */}
      <path
        d="M24 3.5 L32 11 L40 3.5 L38 6.5 L32 13.5 L26 6.5 Z"
        fill={trimColor}
      />
      {/* Side seam accents */}
      <path d="M20 24 L20 52" stroke={trimColor} strokeWidth="1.2" opacity="0.35" />
      <path d="M44 24 L44 52" stroke={trimColor} strokeWidth="1.2" opacity="0.35" />
      {/* Goalkeeper subtle shield/glove emblem on chest */}
      {isKeeper ? (
        <text
          x="32"
          y="36"
          textAnchor="middle"
          fontSize="11"
          fontWeight="900"
          fill={trimColor}
          opacity="0.92"
          style={{ fontFamily: 'Archivo Black, sans-serif' }}
        >
          GK
        </text>
      ) : (
        <circle cx="38" cy="22" r="2.2" fill={trimColor} opacity="0.72" />
      )}
    </svg>
  );
};

interface PitchCardProps {
  placed: PlacedPlayer;
  team: TeamID;
  kit: KitPalette;
  showRatings: boolean;
  isSelected: boolean;
  isDragTarget: boolean;
  compactMode: boolean;
  onClick: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
}

const PitchCard: React.FC<PitchCardProps> = ({
  placed,
  team,
  kit,
  showRatings,
  isSelected,
  isDragTarget,
  compactMode,
  onClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
}) => {
  const { player, slotRole, x, y, isKeeper } = placed;
  const theme = getRatingCardTheme(player.rating, showRatings, kit.accent);
  const fullDisplayName = player.name.trim();
  const shortName =
    fullDisplayName.length > 11 && fullDisplayName.includes(' ')
      ? fullDisplayName.split(/\s+/)[0]
      : fullDisplayName;

  const ariaLabel = showRatings
    ? `${player.name}, ${POSITION_LABEL[slotRole]}, ${player.rating} de 5 estrellas. Pulsa para intercambiar o cambiar posición.`
    : `${player.name}, ${POSITION_LABEL[slotRole]}. Pulsa para intercambiar o cambiar posición.`;

  const cardWidthClass = compactMode
    ? 'w-[clamp(56px,15.5vw,94px)]'
    : 'w-[clamp(62px,17.2vw,106px)]';

  return (
    <button
      type="button"
      draggable
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      title={`${player.name} (${POSITION_LABEL[slotRole]})`}
      onClick={onClick}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: `translate(-50%, -50%) scale(${isSelected || isDragTarget ? 1.09 : 1})`,
        zIndex: isSelected ? 40 : isDragTarget ? 35 : 20,
      }}
      className={`group absolute select-none cursor-grab active:cursor-grabbing ${cardWidthClass} transition-transform duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff56] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b4f34]`}
    >
      {/* Sculpted shield outer border */}
      <div
        className="relative w-full p-[1.5px] transition-shadow duration-150"
        style={{
          clipPath: 'polygon(10% 0%, 90% 0%, 100% 9%, 100% 82%, 50% 100%, 0% 82%, 0% 9%)',
          background: isSelected
            ? 'linear-gradient(160deg, #ffffff 0%, #c8ff56 100%)'
            : isDragTarget
              ? '#c8ff56'
              : `linear-gradient(160deg, ${theme.border} 0%, rgba(255,255,255,0.12) 55%, ${theme.border} 100%)`,
          boxShadow: isSelected ? '0 0 0 2px rgba(200,255,86,0.55), 0 12px 24px rgba(0,0,0,0.55)' : theme.glow,
          filter: isSelected
            ? 'drop-shadow(0 0 10px rgba(200,255,86,0.65))'
            : 'drop-shadow(0 5px 10px rgba(0,0,0,0.45))',
        }}
      >
        {/* Sculpted inner card body */}
        <div
          className="relative flex flex-col items-center overflow-hidden pt-1.5 pb-2 px-1"
          style={{
            clipPath: 'polygon(9% 0%, 91% 0%, 100% 8.5%, 100% 81.5%, 50% 100%, 0% 81.5%, 0% 8.5%)',
            background: `linear-gradient(175deg, ${theme.topBg} 0%, ${theme.bottomBg} 100%)`,
          }}
        >
          {/* Subtle diagonal foil sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -left-6 h-16 w-24 rotate-[-25deg] bg-white/[0.08]"
          />

          {/* Top row: Role code (+ optional numeric rating when toggled ON) */}
          <div className="relative z-10 flex w-full items-center justify-between px-1 leading-none mb-0.5">
            <span
              className="text-[7px] sm:text-[8px] font-black tracking-[0.06em]"
              style={{ color: isKeeper ? '#fbbf24' : theme.posColor }}
            >
              {slotRole}
            </span>
            {showRatings && (
              <span
                className="text-[8px] sm:text-[9px] font-black tabular-nums text-white"
                style={{ fontFamily: 'Archivo Black, sans-serif' }}
              >
                {player.rating}
              </span>
            )}
          </div>

          {/* Jersey crest graphic */}
          <div className="relative z-10 flex w-full items-center justify-center my-0.5">
            <JerseyIcon kit={kit} isKeeper={isKeeper} uniqueId={`${team}-${player.id.replace(/[^a-zA-Z0-9]/g, '')}`} />
          </div>

          {/* Player Nameplate */}
          <div className="relative z-10 w-full mt-0.5 border-t border-white/15 pt-1 text-center">
            <span className="block w-full truncate text-[8.5px] sm:text-[10px] font-extrabold tracking-tight text-white leading-tight">
              {shortName}
            </span>
            {showRatings && (
              <span
                aria-label={`${player.rating} de 5 estrellas`}
                className="mt-0.5 block text-[7.5px] sm:text-[8.5px] leading-none tracking-[0.04em] text-[#fde047]"
              >
                {'★'.repeat(player.rating)}
                <span className="text-white/25">{'★'.repeat(Math.max(0, 5 - player.rating))}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Selected indicator badge below shield tip */}
      {isSelected && (
        <span className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 rounded bg-[#c8ff56] px-1.5 py-[1px] text-[7px] font-black uppercase tracking-wider text-[#07111d] shadow">
          ⇄
        </span>
      )}
    </button>
  );
};

const PitchMarkingsSVG: React.FC = () => (
  <svg
    viewBox="0 0 600 900"
    preserveAspectRatio="none"
    className="pointer-events-none absolute inset-0 h-full w-full"
    aria-hidden="true"
  >
    <g fill="none" stroke="rgba(255,255,255,0.44)" strokeWidth="2.4">
      {/* Outer pitch frame */}
      <rect x="20" y="20" width="560" height="860" rx="4" />

      {/* Halfway line */}
      <line x1="20" y1="450" x2="580" y2="450" />

      {/* Center circle & spot */}
      <circle cx="300" cy="450" r="68" />
      <circle cx="300" cy="450" r="4" fill="rgba(255,255,255,0.68)" stroke="none" />

      {/* Top penalty area & 6-yard box */}
      <rect x="148" y="20" width="304" height="122" />
      <rect x="228" y="20" width="144" height="44" />
      <circle cx="300" cy="106" r="3.5" fill="rgba(255,255,255,0.62)" stroke="none" />
      <path d="M 244 142 A 64 64 0 0 0 356 142" />
      {/* Top goal net suggestion */}
      <rect x="266" y="10" width="68" height="10" fill="rgba(255,255,255,0.12)" strokeWidth="1.6" />

      {/* Bottom penalty area & 6-yard box */}
      <rect x="148" y="758" width="304" height="122" />
      <rect x="228" y="836" width="144" height="44" />
      <circle cx="300" cy="794" r="3.5" fill="rgba(255,255,255,0.62)" stroke="none" />
      <path d="M 244 758 A 64 64 0 0 1 356 758" />
      {/* Bottom goal net suggestion */}
      <rect x="266" y="880" width="68" height="10" fill="rgba(255,255,255,0.12)" strokeWidth="1.6" />

      {/* Corner arcs */}
      <path d="M 20 38 A 18 18 0 0 0 38 20" />
      <path d="M 562 20 A 18 18 0 0 0 580 38" />
      <path d="M 20 862 A 18 18 0 0 1 38 880" />
      <path d="M 562 880 A 18 18 0 0 1 580 862" />
    </g>
  </svg>
);

export const TeamView: React.FC<TeamViewProps> = ({
  team1,
  team2,
  mode,
  team1Color,
  team2Color,
  selectedPlayer,
  onPlayerClick,
  onClearSelection,
  onSwapDrop,
  onMovePlayer,
  onChangePosition,
  onBack,
  onShuffle,
}) => {
  const [showIndividualRatings, setShowIndividualRatings] = useState(false);
  const [copying, setCopying] = useState(false);
  const [dragOverTeam, setDragOverTeam] = useState<TeamID | null>(null);
  const [dragOverPlayerId, setDragOverPlayerId] = useState<string | null>(null);

  const kit1 = getKitPalette(team1Color, 'team1');
  const kit2 = getKitPalette(team2Color, 'team2');

  const team1Name = team1Color ? `Equipo ${team1Color}` : 'Equipo A';
  const team2Name = team2Color ? `Equipo ${team2Color}` : 'Equipo B';

  const total1 = team1.reduce((sum, p) => sum + p.rating, 0);
  const total2 = team2.reduce((sum, p) => sum + p.rating, 0);
  const avg1 = team1.length ? (total1 / team1.length).toFixed(1) : '0.0';
  const avg2 = team2.length ? (total2 / team2.length).toFixed(1) : '0.0';
  const difference = Math.abs(total1 - total2);

  const layout1 = useMemo(() => buildTeamLayout(team1, mode, true), [team1, mode]);
  const layout2 = useMemo(() => buildTeamLayout(team2, mode, false), [team2, mode]);

  const maxRowsHalf = Math.max(layout1.rowCount, layout2.rowCount, 3);
  const compactCards = maxRowsHalf >= 4 || Math.max(team1.length, team2.length) >= 8;

  // Dynamic pitch height so rows always breathe cleanly on mobile and desktop
  const pitchHeightStyle: React.CSSProperties = {
    height: showIndividualRatings
      ? maxRowsHalf >= 4
        ? 'clamp(790px, 112vw, 1020px)'
        : 'clamp(640px, 92vw, 860px)'
      : maxRowsHalf >= 4
        ? 'clamp(720px, 102vw, 960px)'
        : 'clamp(590px, 84vw, 800px)',
  };

  const formatListWithBench = (
    placedList: PlacedPlayer[],
    benchList: Array<{ player: Player; slotIndex: number }>
  ) => {
    const starters = placedList.map((item, idx) => {
      const base = `${idx + 1}. ${item.player.name} (${item.slotRole})`;
      return showIndividualRatings ? `${base} · ${'★'.repeat(item.player.rating)}` : base;
    });
    const subs = benchList.map(item => {
      const base = `• ${item.player.name} (SUP)`;
      return showIndividualRatings ? `${base} · ${'★'.repeat(item.player.rating)}` : base;
    });
    return [...starters, ...subs].join('\n');
  };

  const shareText = () => {
    return [
      `EQUIPOS DEL PARTIDO · FÚTBOL ${mode} (${FIXED_FORMATIONS[mode].label} + POR)`,
      '',
      `${team1Name} (${team1.length}) — Media ${avg1} (${total1} pts)`,
      formatListWithBench(layout1.placed, layout1.bench),
      '',
      `${team2Name} (${team2.length}) — Media ${avg2} (${total2} pts)`,
      formatListWithBench(layout2.placed, layout2.bench),
      '',
      `Equilibrio global: ${total1} – ${total2} (${difference === 0 ? 'clavadísimo' : `diferencia ${difference} pt`})`,
      'Creado con LineUp Pro',
    ].join('\n');
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText())}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText());
      setCopying(true);
      window.setTimeout(() => setCopying(false), 1800);
    } catch (error) {
      console.error('No se pudo copiar la alineación', error);
    }
  };

  const handleCardDragStart = (e: React.DragEvent, id: string, team: TeamID) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ id, team }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const parseDragPayload = (e: React.DragEvent): { id: string; team: TeamID } | null => {
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed?.id && (parsed?.team === 'team1' || parsed?.team === 'team2')) return parsed;
    } catch {
      return null;
    }
    return null;
  };

  const handleCardDrop = (e: React.DragEvent, toId: string, toTeam: TeamID) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverPlayerId(null);
    setDragOverTeam(null);
    const from = parseDragPayload(e);
    if (!from || from.id === toId) return;
    onSwapDrop(from, { id: toId, team: toTeam });
  };

  const handleHalfDrop = (e: React.DragEvent, toTeam: TeamID) => {
    e.preventDefault();
    setDragOverTeam(null);
    setDragOverPlayerId(null);
    const from = parseDragPayload(e);
    if (!from || from.team === toTeam) return;
    onMovePlayer(from.id, from.team, toTeam);
  };

  const formationConfig = FIXED_FORMATIONS[mode] ?? FIXED_FORMATIONS[GameMode.F5];

  const selectedInfo = selectedPlayer
    ? (() => {
        const activeLayout = selectedPlayer.team === 'team1' ? layout1 : layout2;
        const onPitch = activeLayout.placed.find(item => item.player.id === selectedPlayer.id);
        if (onPitch) {
          return {
            player: onPitch.player,
            currentRole: onPitch.slotRole as TacticalRole | 'SUP',
            roleFirstSlot: activeLayout.roleFirstSlot,
          };
        }
        const onBench = activeLayout.bench.find(item => item.player.id === selectedPlayer.id);
        if (onBench) {
          return {
            player: onBench.player,
            currentRole: 'SUP' as const,
            roleFirstSlot: activeLayout.roleFirstSlot,
          };
        }
        return undefined;
      })()
    : undefined;

  const otherTeam: TeamID | null = selectedPlayer
    ? selectedPlayer.team === 'team1'
      ? 'team2'
      : 'team1'
    : null;

  const renderBenchStrip = (
    benchList: Array<{ player: Player; slotIndex: number }>,
    team: TeamID,
    kit: KitPalette
  ) => {
    if (!benchList.length) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-[#062217] px-4 py-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/70">
          Suplentes:
        </span>
        {benchList.map(({ player }) => {
          const isSelected = selectedPlayer?.id === player.id;
          const isDragTarget = dragOverPlayerId === player.id;
          return (
            <button
              key={player.id}
              type="button"
              draggable
              onClick={() => onPlayerClick(player.id, team)}
              onDragStart={e => handleCardDragStart(e, player.id, team)}
              onDragOver={e => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverPlayerId(player.id);
              }}
              onDragLeave={() => setDragOverPlayerId(prev => (prev === player.id ? null : prev))}
              onDrop={e => handleCardDrop(e, player.id, team)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition ${
                isSelected || isDragTarget
                  ? 'border-[#c8ff56] bg-[#c8ff56] text-[#07111d]'
                  : 'border-white/20 bg-[#0d1929] text-white hover:border-white/40'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ background: isSelected || isDragTarget ? '#07111d' : kit.primary }}
              />
              <span className="truncate max-w-[110px]">{player.name}</span>
              {showIndividualRatings && (
                <span className={`tabular-nums text-[10px] ${isSelected ? 'text-[#07111d]' : 'text-[#fde047]'}`}>
                  {player.rating}★
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <section
      aria-label="Alineación de equipos"
      className={`team-view-section mx-auto w-full max-w-[820px] ${selectedPlayer ? 'pb-28' : 'pb-4'}`}
    >
      {/* Top Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-xs font-bold text-slate-200 transition hover:bg-white/[0.12] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff56]"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          Lista
        </button>

        {/* Privacy toggle: individual player ratings hidden by default */}
        <button
          type="button"
          role="switch"
          aria-checked={showIndividualRatings}
          onClick={() => setShowIndividualRatings(prev => !prev)}
          className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff56] ${
            showIndividualRatings
              ? 'border-[#c8ff56] bg-[#c8ff56]/15 text-[#c8ff56]'
              : 'border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
          }`}
        >
          {showIndividualRatings ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
              <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
              <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
              <path d="m2 2 20 20" />
            </svg>
          )}
          <span>{showIndividualRatings ? 'Ocultar rating individual' : 'Mostrar rating individual'}</span>
        </button>

        <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
          <button
            type="button"
            onClick={onShuffle}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#c8ff56] px-3 text-xs font-extrabold text-[#07111d] transition hover:brightness-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
              <path d="m18 2 4 4-4 4" />
              <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
              <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
              <path d="m18 14 4 4-4 4" />
            </svg>
            Mezclar
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-xs font-bold text-white transition hover:bg-white/[0.12] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff56]"
          >
            {copying ? '✓ Copiado' : 'Copiar'}
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#25d366] px-3 text-xs font-extrabold text-[#052e16] transition hover:brightness-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            WhatsApp
          </a>
        </div>
      </div>

      {/* Global Rating Scoreboard (always visible even when individual ratings are hidden) */}
      <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 rounded-2xl border border-white/12 bg-[#0d1929]/95 px-3 py-3 sm:px-5 shadow-lg">
        {/* Team 1 global summary */}
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="h-7 w-7 shrink-0 rounded-lg border border-black/20 flex items-center justify-center text-[11px] font-black shadow-inner"
            style={{ background: kit1.primary, color: kit1.badgeText }}
          >
            A
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs sm:text-sm font-extrabold text-white leading-tight">
              {team1Name}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] sm:text-xs text-slate-300 tabular-nums">
              <span>{team1.length} jug.</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-white">Media {avg1}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: kit1.accent }}>{total1} pts</span>
            </div>
          </div>
        </div>

        {/* Center matchup divider */}
        <div className="text-center px-1 sm:px-3 border-x border-white/10">
          <div
            className="text-[11px] sm:text-xs font-black tracking-widest text-white/90"
            style={{ fontFamily: 'Archivo Black, sans-serif' }}
          >
            F{mode}
          </div>
          <div className="mt-0.5 text-[10px] font-medium text-slate-400 tabular-nums whitespace-nowrap">
            {difference === 0 ? 'Igualados' : `±${difference} pt`}
          </div>
        </div>

        {/* Team 2 global summary */}
        <div className="flex min-w-0 items-center justify-end gap-2.5 text-right">
          <div className="min-w-0">
            <div className="truncate text-xs sm:text-sm font-extrabold text-white leading-tight">
              {team2Name}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center justify-end gap-x-1.5 text-[10px] sm:text-xs text-slate-300 tabular-nums">
              <span className="font-semibold" style={{ color: kit2.accent }}>{total2} pts</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-white">Media {avg2}</span>
              <span aria-hidden="true">·</span>
              <span>{team2.length} jug.</span>
            </div>
          </div>
          <span
            className="h-7 w-7 shrink-0 rounded-lg border border-black/20 flex items-center justify-center text-[11px] font-black shadow-inner"
            style={{ background: kit2.primary, color: kit2.badgeText }}
          >
            B
          </span>
        </div>
      </div>

      {/* Tactical Stadium Pitch Frame */}
      <div className="overflow-hidden rounded-[22px] border border-white/20 bg-[#0b442d] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        {/* Top team label band (off the grass lines) */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#07291c] px-4 py-2 text-[11px] text-emerald-100/90">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: kit1.primary }} />
            <span className="font-bold truncate">{team1Name}</span>
            <span className="text-emerald-200/60 tabular-nums">· {layout1.formationText}</span>
          </div>
          <span className="font-bold tabular-nums text-white shrink-0">
            Global {avg1}
          </span>
        </div>

        {/* Full Pitch Canvas */}
        <div
          aria-label="Campo táctico con las alineaciones"
          className="relative w-full overflow-hidden"
          style={{
            ...pitchHeightStyle,
            background:
              'repeating-linear-gradient(180deg, #16764c 0%, #16764c 8.333%, #126741 8.333%, #126741 16.666%)',
          }}
        >
          {/* Stadium lighting vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.06) 0%, rgba(3,20,13,0.34) 100%)',
            }}
          />

          {/* Crisp SVG Pitch Lines */}
          <PitchMarkingsSVG />

          {/* Interactive drop zones for each half (cross-team drag moves) */}
          <div
            onDragOver={e => {
              e.preventDefault();
              setDragOverTeam('team1');
            }}
            onDragLeave={() => setDragOverTeam(null)}
            onDrop={e => handleHalfDrop(e, 'team1')}
            className={`absolute inset-x-0 top-0 h-1/2 transition-colors ${
              dragOverTeam === 'team1' ? 'bg-[#c8ff56]/12' : ''
            }`}
          />
          <div
            onDragOver={e => {
              e.preventDefault();
              setDragOverTeam('team2');
            }}
            onDragLeave={() => setDragOverTeam(null)}
            onDrop={e => handleHalfDrop(e, 'team2')}
            className={`absolute inset-x-0 bottom-0 h-1/2 transition-colors ${
              dragOverTeam === 'team2' ? 'bg-[#c8ff56]/12' : ''
            }`}
          />

          {/* Team 1 Player Shield Cards */}
          {layout1.placed.map(item => (
            <PitchCard
              key={item.player.id}
              placed={item}
              team="team1"
              kit={kit1}
              showRatings={showIndividualRatings}
              isSelected={selectedPlayer?.id === item.player.id}
              isDragTarget={dragOverPlayerId === item.player.id}
              compactMode={compactCards}
              onClick={() => onPlayerClick(item.player.id, 'team1')}
              onDragStart={e => handleCardDragStart(e, item.player.id, 'team1')}
              onDragOver={e => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverPlayerId(item.player.id);
              }}
              onDragLeave={() => setDragOverPlayerId(prev => (prev === item.player.id ? null : prev))}
              onDrop={e => handleCardDrop(e, item.player.id, 'team1')}
            />
          ))}

          {/* Team 2 Player Shield Cards */}
          {layout2.placed.map(item => (
            <PitchCard
              key={item.player.id}
              placed={item}
              team="team2"
              kit={kit2}
              showRatings={showIndividualRatings}
              isSelected={selectedPlayer?.id === item.player.id}
              isDragTarget={dragOverPlayerId === item.player.id}
              compactMode={compactCards}
              onClick={() => onPlayerClick(item.player.id, 'team2')}
              onDragStart={e => handleCardDragStart(e, item.player.id, 'team2')}
              onDragOver={e => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverPlayerId(item.player.id);
              }}
              onDragLeave={() => setDragOverPlayerId(prev => (prev === item.player.id ? null : prev))}
              onDrop={e => handleCardDrop(e, item.player.id, 'team2')}
            />
          ))}
        </div>

        {/* Bench strips for extra players beyond the fixed formation */}
        {renderBenchStrip(layout1.bench, 'team1', kit1)}
        {renderBenchStrip(layout2.bench, 'team2', kit2)}

        {/* Bottom team label band (off the grass lines) */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#07291c] px-4 py-2 text-[11px] text-emerald-100/90">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: kit2.primary }} />
            <span className="font-bold truncate">{team2Name}</span>
            <span className="text-emerald-200/60 tabular-nums">· {layout2.formationText}</span>
          </div>
          <span className="font-bold tabular-nums text-white shrink-0">
            Global {avg2}
          </span>
        </div>
      </div>

      {/* Subtle helper note */}
      <p className="mt-2.5 text-center text-xs text-slate-400">
        Toca o arrastra dos jugadores para intercambiarlos (incluso dentro del mismo equipo). Los ratings individuales están ocultos al compartir.
      </p>

      {/* Bottom Interactive Position & Swap Dock when a player is selected */}
      {selectedPlayer && selectedInfo && otherTeam && (
        <div
          role="region"
          aria-label="Editar jugador seleccionado"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-lg rounded-2xl border border-[#c8ff56]/40 bg-[#0a1422]/95 p-3 text-white shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold leading-tight">
                {selectedInfo.player.name}
                <span className="ml-2 text-xs font-medium text-slate-400">
                  {selectedPlayer.team === 'team1' ? team1Name : team2Name}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Toca otro jugador para cambiar puestos o elige nueva línea ({formationConfig.label}):
              </p>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Cancelar selección"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {formationConfig.availableRoles.map(role => {
              const targetSlot = selectedInfo.roleFirstSlot[role];
              const isCurrent = selectedInfo.currentRole === role;
              const disabled = targetSlot === undefined;
              return (
                <button
                  key={role}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (targetSlot !== undefined) {
                      onChangePosition(selectedPlayer.id, selectedPlayer.team, targetSlot);
                    }
                  }}
                  className={`h-9 flex-1 min-w-[52px] rounded-lg border text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8ff56] disabled:opacity-40 disabled:cursor-not-allowed ${
                    isCurrent
                      ? 'border-[#c8ff56] bg-[#c8ff56] text-[#07111d]'
                      : 'border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]'
                  }`}
                >
                  {role}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                onMovePlayer(selectedPlayer.id, selectedPlayer.team, otherTeam);
                onClearSelection();
              }}
              className="h-9 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20 whitespace-nowrap"
            >
              ⇄ {otherTeam === 'team1' ? team1Name : team2Name}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
