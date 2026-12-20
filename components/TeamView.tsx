import React, { useState } from 'react';
import { Player, TeamID, Position, GameMode } from '../types';

interface TeamViewProps {
  team1: Player[]; team2: Player[]; mode: GameMode; team1Color?: string; team2Color?: string;
  selectedPlayer: { id: string; team: TeamID } | null;
  onPlayerClick: (id: string, team: TeamID) => void;
  onMovePlayer: (id: string, from: TeamID, to: TeamID) => void;
  onBack: () => void; onShuffle: () => void;
}
interface PlayerItemProps { player: Player; team: TeamID; isSelected: boolean; onPlayerClick: TeamViewProps['onPlayerClick']; onDragStart: (e: React.DragEvent, id: string, from: TeamID) => void; }

const PlayerItem: React.FC<PlayerItemProps> = ({ player, team, isSelected, onPlayerClick, onDragStart }) => (
  <button type="button" draggable aria-pressed={isSelected}
    aria-label={player.name + ', nivel ' + player.rating + ', ' + player.position + '. Pulsa para intercambiar'}
    onDragStart={(e) => onDragStart(e, player.id, team)} onClick={() => onPlayerClick(player.id, team)}
    className={'group w-full flex items-center gap-3 rounded-2xl border px-3 py-3.5 text-left transition-all sm:px-4 ' + (isSelected ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200 shadow-sm' : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm')}>
    <span className={'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ' + (isSelected ? 'bg-emerald-600 text-white' : team === 'team1' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700')}>
      {player.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold text-slate-900">{player.name}</span>
      <span className="mt-1 flex flex-wrap items-center gap-1.5">
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">{player.position === 'N/A' ? 'Sin posición' : player.position}</span>
        <span className="text-[11px] text-slate-500">Nivel {player.rating}/5</span>
      </span>
    </span>
    <span className="flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800" aria-label={'Nivel ' + player.rating}>{player.rating}<span aria-hidden="true">★</span></span>
  </button>
);

const TeamPanel: React.FC<{
  players: Player[]; team: TeamID; name: string; color: string; total: number;
  selectedPlayer: TeamViewProps['selectedPlayer']; onPlayerClick: TeamViewProps['onPlayerClick'];
  onDragStart: PlayerItemProps['onDragStart']; dragOver: boolean;
  onDragOver: (e: React.DragEvent, team: TeamID) => void; onDrop: (e: React.DragEvent, team: TeamID) => void; onDragLeave: () => void;
}> = ({ players, team, name, color, total, selectedPlayer, onPlayerClick, onDragStart, dragOver, onDragOver, onDrop, onDragLeave }) => {
  const positions: Position[] = ['POR', 'DEF', 'MED', 'DEL', 'N/A'];
  const counts = positions.map(position => ({ position, count: players.filter(player => player.position === position).length }));
  return (
    <section onDragOver={(e) => onDragOver(e, team)} onDrop={(e) => onDrop(e, team)} onDragLeave={onDragLeave} aria-label={name + ', ' + players.length + ' jugadores'}
      className={'!p-4 sm:!p-5 rounded-3xl border-2 transition-all ' + (dragOver ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white')}>
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className={'grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-sm font-black ' + (team === 'team1' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-900 text-white')}>{team === 'team1' ? 'A' : 'B'}</span>
          <div className="min-w-0"><h2 className="truncate text-lg font-bold text-slate-950 sm:text-xl">{name}</h2><p className="text-xs text-slate-500">Color: {color}</p></div>
        </div>
        <div className="shrink-0 rounded-xl bg-slate-50 px-3 py-2 text-right"><div className="text-lg font-bold leading-none text-slate-900">{players.length}</div><div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">jugadores</div></div>
      </div>
      <div className="my-4 flex items-end justify-between rounded-2xl bg-slate-50 px-4 py-3">
        <div><p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Nivel total</p><p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{total}<span className="ml-1 text-sm font-semibold text-slate-400">/ {players.length * 5}</span></p></div>
        <span className="mb-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-sm">★ {players.length ? (total / players.length).toFixed(1) : '0.0'} media</span>
      </div>
      <div className="space-y-2">
        {players.map(player => <PlayerItem key={player.id} player={player} team={team} isSelected={selectedPlayer?.id === player.id} onPlayerClick={onPlayerClick} onDragStart={onDragStart} />)}
        {!players.length && <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">Arrastra aquí a un jugador</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Jugadores por posición">
        {counts.filter(item => item.count > 0).map(item => <span key={item.position} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600">{item.position === 'N/A' ? 'Sin posición' : item.position} <span className="text-slate-400">{item.count}</span></span>)}
        {!players.length && <span className="text-[10px] text-slate-400">Sin jugadores asignados</span>}
      </div>
    </section>
  );
};

export const TeamView: React.FC<TeamViewProps> = ({ team1, team2, mode, team1Color, team2Color, selectedPlayer, onPlayerClick, onMovePlayer, onBack, onShuffle }) => {
  const [copying, setCopying] = useState(false);
  const [dragOverTeam, setDragOverTeam] = useState<TeamID | null>(null);
  const total1 = team1.reduce((sum, player) => sum + player.rating, 0);
  const total2 = team2.reduce((sum, player) => sum + player.rating, 0);
  const difference = Math.abs(total1 - total2);
  const allStars = total1 + total2 || 1;
  const shareText = () => {
    const list = (players: Player[]) => players.map((player, index) => String(index + 1) + '. ' + player.name + ' · ' + (player.position === 'N/A' ? 'Sin posición' : player.position) + ' · nivel ' + player.rating + '/5').join('\n');
    return '⚽ EQUIPOS DEL PARTIDO · FÚTBOL ' + mode + '\n\n🟢 ' + (team1Color || 'Equipo A') + ' (' + team1.length + ')\n' + list(team1) + '\n\n⚫ ' + (team2Color || 'Equipo B') + ' (' + team2.length + ')\n' + list(team2) + '\n\nEquilibrio: ' + total1 + ' – ' + total2 + ' puntos\nCreado con LineUp Pro';
  };
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(shareText()); setCopying(true); window.setTimeout(() => setCopying(false), 1800); }
    catch (error) { console.error('No se pudo copiar la alineación', error); }
  };
  const handleShare = () => window.open('https://wa.me/?text=' + encodeURIComponent(shareText()), '_blank', 'noopener,noreferrer');
  const balanceLabel = difference <= 2 ? 'Muy igualados' : difference <= 5 ? 'Partido parejo' : 'Hay margen para ajustar';
  const balanceText = difference <= 2 ? 'La diferencia es mínima' : difference <= 5 ? 'Una pequeña diferencia de nivel' : 'Prueba a intercambiar jugadores para acercar los niveles';
  const onDragStart = (event: React.DragEvent, id: string, from: TeamID) => { event.dataTransfer.setData('playerId', id); event.dataTransfer.setData('fromTeam', from); event.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (event: React.DragEvent, team: TeamID) => { event.preventDefault(); setDragOverTeam(team); };
  const onDrop = (event: React.DragEvent, toTeam: TeamID) => { event.preventDefault(); setDragOverTeam(null); const playerId = event.dataTransfer.getData('playerId'); const fromTeam = event.dataTransfer.getData('fromTeam') as TeamID; if (playerId && fromTeam && fromTeam !== toTeam) onMovePlayer(playerId, fromTeam, toTeam); };

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-300">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"><span aria-hidden="true">←</span>Volver a la lista</button>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700">Reparto listo · Fútbol {mode}</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Que empiece el partido.</h1><p className="mt-2 text-sm text-slate-600">Toca dos jugadores para intercambiarlos o arrástralos entre equipos.</p></div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button type="button" onClick={onShuffle} className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"><span aria-hidden="true">⟳</span><span>Reequilibrar</span></button>
            <button type="button" onClick={handleCopy} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><span aria-hidden="true">{copying ? '✓' : '▣'}</span><span>{copying ? 'Copiado' : 'Copiar'}</span></button>
            <button type="button" onClick={handleShare} className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#176b45] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#12583a] sm:col-span-1"><span aria-hidden="true">↗</span><span>Enviar por WhatsApp</span></button>
          </div>
        </div>
      </div>
      <section aria-label="Equilibrio del partido" className="!p-4 sm:!p-5 rounded-3xl border border-emerald-100 bg-emerald-50/70 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-widest text-emerald-800">Equilibrio del partido</p><h2 className="mt-1 text-lg font-bold text-slate-950">{balanceLabel}</h2><p className="text-xs text-slate-600">{balanceText}</p></div><div className="rounded-2xl border border-white bg-white px-4 py-2 text-center shadow-sm"><span className="text-lg font-bold text-slate-900">{difference}</span><span className="ml-1 text-xs text-slate-500">puntos de diferencia</span></div></div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white" role="meter" aria-label="Balance de nivel entre equipos" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((total1 / allStars) * 100)}><div className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-lime-400 transition-all duration-500" style={{ width: Math.round((total1 / allStars) * 100) + '%' }} /></div>
        <div className="mt-1 flex justify-between text-[10px] font-semibold text-slate-500"><span>{team1Color || 'Equipo A'} · {total1}</span><span>{team2Color || 'Equipo B'} · {total2}</span></div>
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        <TeamPanel players={team1} team="team1" name={team1Color ? 'Equipo ' + team1Color : 'Equipo A'} color={team1Color || 'blanca'} total={total1} selectedPlayer={selectedPlayer} onPlayerClick={onPlayerClick} onDragStart={onDragStart} dragOver={dragOverTeam === 'team1'} onDragOver={onDragOver} onDrop={onDrop} onDragLeave={() => setDragOverTeam(null)} />
        <TeamPanel players={team2} team="team2" name={team2Color ? 'Equipo ' + team2Color : 'Equipo B'} color={team2Color || 'negra'} total={total2} selectedPlayer={selectedPlayer} onPlayerClick={onPlayerClick} onDragStart={onDragStart} dragOver={dragOverTeam === 'team2'} onDragOver={onDragOver} onDrop={onDrop} onDragLeave={() => setDragOverTeam(null)} />
      </div>
      {selectedPlayer && <div className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-emerald-800 bg-slate-950 px-4 py-3 text-white shadow-2xl sm:inset-x-auto sm:bottom-5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500 font-bold">⇄</span><p className="min-w-0 flex-1 truncate text-xs leading-snug sm:text-sm"><strong>{selectedPlayer.team === 'team1' ? team1.find(player => player.id === selectedPlayer.id)?.name : team2.find(player => player.id === selectedPlayer.id)?.name}</strong><br/><span className="text-slate-300">Elige el segundo jugador para intercambiar</span></p><button type="button" aria-label="Cancelar intercambio" onClick={() => onPlayerClick(selectedPlayer.id, selectedPlayer.team)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white">✕</button></div>}
    </div>
  );
};
