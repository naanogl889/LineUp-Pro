import React, { useState } from 'react';
import { Player, TeamID, Position, GameMode } from '../types';

interface TeamViewProps {
  team1: Player[]; team2: Player[]; mode: GameMode; team1Color?: string; team2Color?: string;
  selectedPlayer: { id: string; team: TeamID } | null;
  onPlayerClick: (id: string, team: TeamID) => void;
  onMovePlayer: (id: string, from: TeamID, to: TeamID) => void;
  onBack: () => void; onShuffle: () => void;
}
type DragStart = (event: React.DragEvent, id: string, from: TeamID) => void;
const POSITION_LABEL: Record<Position, string> = { DEL: 'Delantera', MED: 'Mediocampo', DEF: 'Defensa', POR: 'Portería', 'N/A': 'Sin posición' };
const KIT: Record<string, string> = { Blanco: '#e5eef7', Negro: '#94a3b8', Rojo: '#ff5b67', Azul: '#4389ff', Verde: '#40d79a', Amarillo: '#f5dc45', Naranja: '#ff934d' };
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
const formationFor = (mode: GameMode): number[] => {
  const value = String(mode);
  if (value.includes('11')) return [4, 3, 3];
  if (value.includes('7')) return [3, 2, 1];
  return [1, 2, 2];
};
const positionRank: Record<Position, number> = { DEF: 0, MED: 1, DEL: 2, 'N/A': 1, POR: 3 };
const sortForField = (players: Player[]) => [...players].sort((a, b) => positionRank[a.position] - positionRank[b.position] || b.rating - a.rating);
const chooseGoalkeeper = (players: Player[]) => {
  if (!players.length) return null;
  const keepers = players.filter(player => player.position === 'POR');
  if (keepers.length) return [...keepers].sort((a, b) => a.rating - b.rating)[0];
  const flexible = players.filter(player => player.position === 'N/A');
  return [...(flexible.length ? flexible : players)].sort((a, b) => a.rating - b.rating)[0];
};

const PlayerCard: React.FC<{ player: Player; team: TeamID; selected: boolean; accent: string; onClick: () => void; onDragStart: DragStart; goalkeeper?: boolean }> = ({ player, team, selected, accent, onClick, onDragStart, goalkeeper }) => {
  const shirtFill = accent === '#94a3b8' ? '#171c26' : accent;
  const shirtStroke = accent === '#e5eef7' ? '#354052' : accent === '#94a3b8' ? '#e2e8f0' : '#09111b';
  const stars = '★'.repeat(player.rating) + '☆'.repeat(Math.max(0, 5 - player.rating));
  const position = goalkeeper ? 'POR' : player.position;
  const positionLabel = player.position === 'N/A' && !goalkeeper ? 'SIN POSICIÓN' : position;
  return (
    <button type="button" draggable aria-pressed={selected}
      aria-label={player.name + ', ' + (goalkeeper ? 'Portería' : POSITION_LABEL[player.position]) + ', ' + player.rating + ' de 5 estrellas. Pulsa para intercambiar'}
      onDragStart={(event) => onDragStart(event, player.id, team)} onClick={onClick}
      style={{ minHeight: 60, height: 60, width: 'calc((100vw - 40px) / 4)', maxWidth: 90, minWidth: 56, borderColor: selected ? '#ffffff' : accent, borderRadius: 10, background: selected ? '#ffffff' : '#0b1524', color: selected ? '#07111d' : '#ffffff' }}
      className="relative flex shrink-0 flex-col items-center justify-between overflow-hidden border px-1 py-1 text-center shadow-sm transition active:scale-95">
      <span className="flex w-full min-w-0 items-center justify-center gap-1">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" style={{ fill: shirtFill, stroke: shirtStroke, strokeWidth: 1.2, strokeLinejoin: 'round' }}><path d="M8 3 10 1.8h4L16 3l4 2.2-2 4-2-1.1V21H8V8.1L6 9.2l-2-4L8 3Z" /></svg>
        <span className="min-w-0 truncate text-[9px] font-extrabold leading-tight">{player.name}</span>
      </span>
      <span className="w-full truncate text-[7px] font-black uppercase tracking-[.12em]" style={{ color: selected ? '#223047' : accent }}>{positionLabel}</span>
      <span aria-label={player.rating + ' de 5 estrellas'} className="whitespace-nowrap text-[9px] leading-none tracking-[.04em]" style={{ color: selected ? '#182334' : accent }}>{stars}</span>
    </button>
  );
};

const TeamHalf: React.FC<{
  players: Player[]; team: TeamID; name: string; color: string; mode: GameMode; reverse: boolean;
  total: number; selectedPlayer: TeamViewProps['selectedPlayer']; onPlayerClick: TeamViewProps['onPlayerClick']; onDragStart: DragStart;
  dragOver: boolean; onDragOver: (event: React.DragEvent, team: TeamID) => void; onDrop: (event: React.DragEvent, team: TeamID) => void; onDragLeave: () => void;
}> = ({ players, team, name, color, mode, reverse, total, selectedPlayer, onPlayerClick, onDragStart, dragOver, onDragOver, onDrop, onDragLeave }) => {
  const accent = KIT[color] || (team === 'team1' ? '#c8ff56' : '#ff766d');
  const formation = formationFor(mode);
  const goalkeeper = chooseGoalkeeper(players);
  const outfield = sortForField(players.filter(player => player.id !== goalkeeper?.id));
  const rows: Player[][] = formation.map(size => outfield.splice(0, size));
  while (outfield.length) rows.push(outfield.splice(0, Math.min(4, outfield.length)));
  const shownRows = reverse ? [...rows].reverse() : rows;
  const goalkeeperCard = goalkeeper ? <PlayerCard key={goalkeeper.id} player={goalkeeper} team={team} selected={selectedPlayer?.id === goalkeeper.id} accent={accent} goalkeeper onClick={() => onPlayerClick(goalkeeper.id, team)} onDragStart={onDragStart} /> : null;
  const rowCards = shownRows.map((row, rowIndex) => row.length ? (
    <div key={rowIndex} className="mx-auto flex w-full max-w-[390px] justify-center gap-1">
      {row.map(player => <PlayerCard key={player.id} player={player} team={team} selected={selectedPlayer?.id === player.id} accent={accent} onClick={() => onPlayerClick(player.id, team)} onDragStart={onDragStart} />)}
    </div>
  ) : null);
  const formationText = formation.join('–') + ' + POR';
  const teamRating = players.length ? (total / players.length).toFixed(1) : '0.0';
  return (
    <div aria-label={name + ', ' + players.length + ' jugadores'} onDragOver={(event) => onDragOver(event, team)} onDrop={(event) => onDrop(event, team)} onDragLeave={onDragLeave}
      style={{ minHeight: '50%', background: dragOver ? 'rgba(200,255,86,.12)' : 'transparent' }} className="relative flex flex-col justify-center gap-1.5 px-2 py-2 transition-colors">
      <div className="relative z-10 flex min-h-8 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-[9px] font-black text-[#07111d]" style={{ background: accent }}>{team === 'team1' ? 'A' : 'B'}</span>
          <div className="min-w-0"><div className="truncate text-[10px] font-black uppercase tracking-wide text-white">{name} <span className="text-[8px] font-bold text-white/60">· {players.length}</span></div><div className="text-[7px] font-bold text-white/55">{formationText}</div></div>
        </div>
        <div className="shrink-0 text-right leading-tight"><div className="text-[7px] font-bold uppercase tracking-wide text-white/55">RATING · ESTRELLAS</div><div className="text-[10px] font-black text-white">{teamRating} <span style={{ color: accent }}>· {total}★</span></div></div>
      </div>
      <div className="relative z-10 flex flex-col gap-1.5">
        {reverse && rowCards}
        {goalkeeperCard && <div className="mx-auto w-[min(42%,150px)]">{goalkeeperCard}</div>}
        {!reverse && rowCards}
        {!players.length && <div className="py-2 text-center text-[9px] font-medium text-white/70">Equipo vacío</div>}
      </div>
    </div>
  );
};

export const TeamView: React.FC<TeamViewProps> = ({ team1, team2, mode, team1Color, team2Color, selectedPlayer, onPlayerClick, onMovePlayer, onBack, onShuffle }) => {
  const [copying, setCopying] = useState(false);
  const [dragOverTeam, setDragOverTeam] = useState<TeamID | null>(null);
  const total1 = team1.reduce((sum, player) => sum + player.rating, 0);
  const total2 = team2.reduce((sum, player) => sum + player.rating, 0);
  const difference = Math.abs(total1 - total2);
  const shareText = () => {
    const list = (players: Player[]) => players.map((player, index) => String(index + 1) + '. ' + player.name + ' · ' + POSITION_LABEL[player.position] + ' · nivel ' + player.rating + '/5').join('\n');
    return 'EQUIPOS DEL PARTIDO · FÚTBOL ' + mode + '\n\n' + (team1Color || 'Equipo A') + ' (' + team1.length + ')\n' + list(team1) + '\n\n' + (team2Color || 'Equipo B') + ' (' + team2.length + ')\n' + list(team2) + '\n\nEquilibrio: ' + total1 + ' – ' + total2 + ' puntos\nCreado con LineUp Pro';
  };
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(shareText()); setCopying(true); window.setTimeout(() => setCopying(false), 1800); }
    catch (error) { console.error('No se pudo copiar la alineación', error); }
  };
  const handleShare = () => window.open('https://wa.me/?text=' + encodeURIComponent(shareText()), '_blank', 'noopener,noreferrer');
  const onDragStart: DragStart = (event, id, from) => { event.dataTransfer.setData('playerId', id); event.dataTransfer.setData('fromTeam', from); event.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (event: React.DragEvent, team: TeamID) => { event.preventDefault(); setDragOverTeam(team); };
  const onDrop = (event: React.DragEvent, toTeam: TeamID) => { event.preventDefault(); setDragOverTeam(null); const playerId = event.dataTransfer.getData('playerId'); const fromTeam = event.dataTransfer.getData('fromTeam') as TeamID; if (playerId && fromTeam && fromTeam !== toTeam) onMovePlayer(playerId, fromTeam, toTeam); };
  const accent1 = KIT[team1Color || ''] || '#c8ff56';
  const accent2 = KIT[team2Color || ''] || '#ff766d';
  const formationLabel = formationFor(mode).join('–') + ' + portero';
  return (
    <div className="mx-auto w-full max-w-3xl animate-in fade-in duration-200">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} aria-label="Volver a la lista" style={{ minHeight: 32, height: 32 }} className="rounded-lg border border-white/10 bg-white/[.04] px-2 text-[10px] font-bold text-white/80">← Lista</button>
        <div className="min-w-0 flex-1 text-center"><div className="text-[9px] font-black uppercase tracking-[.16em] text-lime-300">Fútbol {mode}</div><div className="text-[10px] font-bold text-white/60">Formación {formationLabel} · diferencia {difference}</div></div>
        <button type="button" onClick={onShuffle} aria-label="Otra mezcla" title="Otra mezcla" style={{ minHeight: 32, height: 32 }} className="rounded-lg border border-lime-300/30 bg-lime-300 px-2 text-[10px] font-black text-slate-950">↻ Mezclar</button>
      </div>
      <div className="mb-2 flex justify-end gap-1.5">
        <button type="button" onClick={handleCopy} style={{ minHeight: 30, height: 30 }} className="rounded-lg border border-white/15 bg-white/[.06] px-2 text-[9px] font-bold text-white">{copying ? '✓ Copiado' : 'Copiar'}</button>
        <button type="button" onClick={handleShare} style={{ minHeight: 30, height: 30 }} className="rounded-lg bg-[#25d366] px-2 text-[9px] font-black text-[#062712]">WhatsApp</button>
      </div>
      <div aria-label="Campo con los dos equipos" className="relative isolate overflow-hidden rounded-[18px] border border-white/45 bg-gradient-to-b from-[#167e55] via-[#126b4a] to-[#0b533b] shadow-[0_12px_30px_rgba(0,0,0,.24)]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-1.5 rounded-[13px] border border-white/30" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-1.5 top-1/2 border-t border-dashed border-white/45" />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/35 bg-[#126b4a]" />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1.5 h-3 w-16 -translate-x-1/2 rounded-b-lg border border-t-0 border-white/30" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1/2 h-3 w-16 -translate-x-1/2 rounded-t-lg border border-b-0 border-white/30" />
        <TeamHalf players={team1} team="team1" name={team1Color || 'Equipo A'} color={team1Color || 'Verde'} mode={mode} reverse={false} total={total1} selectedPlayer={selectedPlayer} onPlayerClick={onPlayerClick} onDragStart={onDragStart} dragOver={dragOverTeam === 'team1'} onDragOver={onDragOver} onDrop={onDrop} onDragLeave={() => setDragOverTeam(null)} />
        <TeamHalf players={team2} team="team2" name={team2Color || 'Equipo B'} color={team2Color || 'Coral'} mode={mode} reverse={true} total={total2} selectedPlayer={selectedPlayer} onPlayerClick={onPlayerClick} onDragStart={onDragStart} dragOver={dragOverTeam === 'team2'} onDragOver={onDragOver} onDrop={onDrop} onDragLeave={() => setDragOverTeam(null)} />
      </div>
      {selectedPlayer && <div className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-sm items-center gap-2 rounded-xl border border-lime-300/30 bg-slate-950 px-3 py-2 text-white shadow-2xl"><span className="text-sm font-black text-lime-300">⇄</span><p className="min-w-0 flex-1 truncate text-[10px]"><strong>{selectedPlayer.team === 'team1' ? team1.find(player => player.id === selectedPlayer.id)?.name : team2.find(player => player.id === selectedPlayer.id)?.name}</strong> · elige otra carta</p><button type="button" aria-label="Cancelar intercambio" style={{ minHeight: 28, height: 28 }} onClick={() => onPlayerClick(selectedPlayer.id, selectedPlayer.team)} className="rounded-lg px-2 text-white/70">✕</button></div>}
      <p className="mt-1 text-center text-[8px] text-slate-400">Toca dos cartas para intercambiarlas. Portero asignado por posición o nivel.</p>
    </div>
  );
};
