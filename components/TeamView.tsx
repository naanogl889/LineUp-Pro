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
const POSITION_ORDER: Position[] = ['DEL', 'MED', 'DEF', 'POR', 'N/A'];
const POSITION_LABEL: Record<Position, string> = { DEL: 'Delantera', MED: 'Mediocampo', DEF: 'Defensa', POR: 'Portería', 'N/A': 'Polivalentes' };
const KIT: Record<string, string> = { Blanco: '#dce7f1', Negro: '#364152', Rojo: '#ff5b67', Azul: '#4389ff', Verde: '#40d79a', Amarillo: '#f5dc45', Naranja: '#ff934d' };
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();

const PlayerCard: React.FC<{ player: Player; team: TeamID; selected: boolean; accent: string; onClick: () => void; onDragStart: DragStart }> = ({ player, team, selected, accent, onClick, onDragStart }) => (
  <button type="button" draggable aria-pressed={selected}
    aria-label={player.name + ', ' + POSITION_LABEL[player.position] + ', nivel ' + player.rating + '. Pulsa para intercambiar'}
    onDragStart={(event) => onDragStart(event, player.id, team)} onClick={onClick}
    className={'relative flex min-h-[112px] min-w-0 flex-col items-center justify-between overflow-hidden rounded-2xl border p-2 text-center transition duration-200 active:scale-95 ' + (selected ? 'border-white bg-white text-slate-950 ring-4 ring-lime-300 shadow-[0_0_24px_rgba(192,255,86,.5)]' : 'border-white/30 bg-slate-950/85 text-white shadow-[0_10px_24px_rgba(4,17,14,.22)] hover:-translate-y-1 hover:border-white/70')}>
    <span className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />
    <span className="flex w-full items-center justify-between pt-1 text-[9px] font-black uppercase tracking-wider opacity-80"><span>{POSITION_LABEL[player.position]}</span><span>{player.rating}★</span></span>
    <span className="grid h-10 w-10 place-items-center rounded-full border-2 text-xs font-black shadow-inner" style={{ background: accent, color: '#101827', borderColor: 'rgba(255,255,255,.55)' }}>{initials(player.name)}</span>
    <span className="w-full truncate text-xs font-extrabold leading-tight sm:text-sm">{player.name}</span>
    <span className="rounded-full px-2 py-0.5 text-[9px] font-bold" style={{ background: accent, color: '#101827' }}>NIV {player.rating}/5</span>
  </button>
);

const TeamPanel: React.FC<{
  players: Player[]; team: TeamID; name: string; color: string; total: number;
  selectedPlayer: TeamViewProps['selectedPlayer']; onPlayerClick: TeamViewProps['onPlayerClick']; onDragStart: DragStart;
  dragOver: boolean; onDragOver: (event: React.DragEvent, team: TeamID) => void;
  onDrop: (event: React.DragEvent, team: TeamID) => void; onDragLeave: () => void;
}> = ({ players, team, name, color, total, selectedPlayer, onPlayerClick, onDragStart, dragOver, onDragOver, onDrop, onDragLeave }) => {
  const accent = KIT[color] || (team === 'team1' ? '#c8ff56' : '#ff766d');
  const groups = POSITION_ORDER.map(position => ({ position, players: players.filter(player => player.position === position) })).filter(group => group.players.length > 0);
  return (
    <section aria-label={name + ', ' + players.length + ' jugadores'} onDragOver={(event) => onDragOver(event, team)} onDrop={(event) => onDrop(event, team)} onDragLeave={onDragLeave}
      className={'!p-3 sm:!p-4 rounded-[26px] border transition-all ' + (dragOver ? 'border-lime-300 bg-lime-100 ring-4 ring-lime-300/30' : 'border-slate-700 bg-[#101a29]')}>
      <header className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[.04] p-3 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-sm font-black text-slate-950" style={{ background: accent }}>{team === 'team1' ? 'A' : 'B'}</span>
          <div className="min-w-0"><h2 className="truncate text-lg font-black tracking-tight text-white sm:text-xl">{name}</h2><p className="text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">KIT · {color}</p></div>
        </div>
        <div className="shrink-0 text-right"><div className="text-xl font-black text-white">{players.length}</div><div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">JUGADORES</div></div>
      </header>
      <div className="mb-3 flex items-center justify-between rounded-xl bg-[#0b111c] px-3 py-2 text-white">
        <div><span className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Rating del squad</span><strong className="ml-2 text-sm" style={{ color: accent }}>{players.length ? (total / players.length).toFixed(1) : '0.0'}</strong></div>
        <span className="text-[10px] font-bold text-slate-400">TOTAL {total}</span>
      </div>
      <div className={'relative isolate overflow-hidden rounded-[22px] border border-white/30 bg-gradient-to-b from-[#167e55] via-[#126b4a] to-[#0b533b] p-3 ' + (dragOver ? 'ring-2 ring-lime-300' : '')}>
        <div className="pointer-events-none absolute inset-2 rounded-[17px] border border-white/35" />
        <div className="pointer-events-none absolute inset-x-2 top-1/2 border-t border-white/25" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" />
        <div className="pointer-events-none absolute left-1/2 top-2 h-5 w-28 -translate-x-1/2 rounded-b-xl border border-t-0 border-white/30" />
        <div className="pointer-events-none absolute bottom-2 left-1/2 h-5 w-28 -translate-x-1/2 rounded-t-xl border border-b-0 border-white/30" />
        <div className="relative z-10 mb-3 flex items-center justify-between px-1 text-[9px] font-black uppercase tracking-[.2em] text-white/70"><span>ATAQUE</span><span>↟</span></div>
        <div className="relative z-10 space-y-3">
          {(['DEL', 'MED', 'DEF', 'POR'] as Position[]).map(position => { const group = groups.find(item => item.position === position); return group ? (
            <div key={group.position}>
              <div className="mb-1.5 flex justify-center"><span className="rounded-full border border-white/25 bg-slate-950/35 px-2.5 py-1 text-[8px] font-black uppercase tracking-[.18em] text-white/90">{group.position} · {POSITION_LABEL[group.position]}</span></div>
              <div className="mx-auto grid max-w-sm grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
                {group.players.map(player => <PlayerCard key={player.id} player={player} team={team} selected={selectedPlayer?.id === player.id} accent={accent} onClick={() => onPlayerClick(player.id, team)} onDragStart={onDragStart} />)}
              </div>
            </div>
          ) : <div key={position} className="h-3 sm:h-4" />; })}
          {groups.filter(group => group.position === 'N/A').map(group => (
            <div key={group.position} className="rounded-2xl border border-dashed border-white/40 bg-slate-950/20 p-2">
              <div className="mb-2 text-center text-[8px] font-black uppercase tracking-[.18em] text-white/70">POLIVALENTES · TAMBIÉN ENTRAN AL CAMPO</div>
              <div className="mx-auto grid max-w-sm grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
                {group.players.map(player => <PlayerCard key={player.id} player={player} team={team} selected={selectedPlayer?.id === player.id} accent={accent} onClick={() => onPlayerClick(player.id, team)} onDragStart={onDragStart} />)}
              </div>
            </div>
          ))}
          {!players.length && <p className="relative z-10 rounded-xl border border-dashed border-white/50 bg-black/20 p-8 text-center text-sm font-semibold text-white">Arrastra un jugador a esta cancha</p>}
        </div>
        <div className="relative z-10 mt-3 flex justify-between px-1 text-[9px] font-black uppercase tracking-[.2em] text-white/65"><span>DEFENSA</span><span>PORTERÍA · FONDO</span></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {POSITION_ORDER.filter(position => players.some(player => player.position === position)).map(position => (
          <span key={position} className="rounded-full border border-white/10 bg-white/[.05] px-2 py-1 text-[9px] font-bold text-slate-300">{position} <b className="ml-1" style={{ color: accent }}>{players.filter(player => player.position === position).length}</b></span>
        ))}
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
    const list = (players: Player[]) => players.map((player, index) => String(index + 1) + '. ' + player.name + ' · ' + POSITION_LABEL[player.position] + ' · nivel ' + player.rating + '/5').join('\n');
    return '⚽ EQUIPOS DEL PARTIDO · FÚTBOL ' + mode + '\n\n🟢 ' + (team1Color || 'Equipo A') + ' (' + team1.length + ')\n' + list(team1) + '\n\n🔵 ' + (team2Color || 'Equipo B') + ' (' + team2.length + ')\n' + list(team2) + '\n\nEquilibrio: ' + total1 + ' – ' + total2 + ' puntos\nCreado con LineUp Pro';
  };
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(shareText()); setCopying(true); window.setTimeout(() => setCopying(false), 1800); }
    catch (error) { console.error('No se pudo copiar la alineación', error); }
  };
  const handleShare = () => window.open('https://wa.me/?text=' + encodeURIComponent(shareText()), '_blank', 'noopener,noreferrer');
  const balanceLabel = difference <= 2 ? 'MUY IGUALADOS' : difference <= 5 ? 'PARTIDO PAREJO' : 'HAY MARGEN PARA AJUSTAR';
  const balanceText = difference <= 2 ? 'La diferencia es mínima' : difference <= 5 ? 'Una pequeña diferencia de nivel' : 'Intercambia cartas para acercar los niveles';
  const onDragStart: DragStart = (event, id, from) => { event.dataTransfer.setData('playerId', id); event.dataTransfer.setData('fromTeam', from); event.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (event: React.DragEvent, team: TeamID) => { event.preventDefault(); setDragOverTeam(team); };
  const onDrop = (event: React.DragEvent, toTeam: TeamID) => { event.preventDefault(); setDragOverTeam(null); const playerId = event.dataTransfer.getData('playerId'); const fromTeam = event.dataTransfer.getData('fromTeam') as TeamID; if (playerId && fromTeam && fromTeam !== toTeam) onMovePlayer(playerId, fromTeam, toTeam); };
  const accent1 = KIT[team1Color || ''] || '#c8ff56';
  const accent2 = KIT[team2Color || ''] || '#ff766d';
  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-300">
      <div className="rounded-[26px] border border-slate-700 bg-[#101a29] p-4 text-white shadow-[0_14px_40px_rgba(2,8,18,.28)] sm:p-6">
        <button type="button" onClick={onBack} className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"><span aria-hidden="true">←</span>Volver a la lista</button>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-[10px] font-black uppercase tracking-[.2em] text-lime-300">EQUIPOS LISTOS · FÚTBOL {mode}</p><h1 className="mt-1 text-3xl font-black uppercase leading-[.95] tracking-tight text-white sm:text-5xl">Tus equipos.<br/><span className="text-lime-300">Tu partido.</span></h1><p className="mt-2 text-sm text-slate-400">Toca dos cartas para intercambiarlas. Arrastra para mover entre canchas.</p></div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button type="button" onClick={onShuffle} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-lime-300/30 bg-lime-300 px-3 py-2.5 text-sm font-black text-slate-950 transition hover:bg-lime-200"><span aria-hidden="true">⟳</span><span>Otra mezcla</span></button>
            <button type="button" onClick={handleCopy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.06] px-3 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"><span aria-hidden="true">{copying ? '✓' : '▣'}</span><span>{copying ? 'Copiado' : 'Copiar'}</span></button>
            <button type="button" onClick={handleShare} className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#25d366] px-4 py-2.5 text-sm font-black text-[#062712] shadow-[0_6px_18px_rgba(37,211,102,.2)] transition hover:bg-[#57e589] sm:col-span-1"><span aria-hidden="true">↗</span><span>WhatsApp</span></button>
          </div>
        </div>
      </div>
      <section aria-label="Equilibrio del partido" className="!p-4 sm:!p-5 rounded-[24px] border border-white/10 bg-[#151f30] text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[9px] font-black uppercase tracking-[.2em] text-slate-400">EQUILIBRIO DEL PARTIDO</p><h2 className="mt-1 text-lg font-black text-white">{balanceLabel}</h2><p className="text-xs text-slate-400">{balanceText}</p></div><div className="rounded-xl border border-white/10 bg-slate-950/60 px-4 py-2 text-center"><span className="text-2xl font-black text-white">{difference}</span><span className="ml-1 text-[10px] text-slate-400">puntos</span></div></div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-950" role="meter" aria-label="Balance de nivel entre equipos" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((total1 / allStars) * 100)}><div className="h-full rounded-full transition-all duration-500" style={{ width: Math.round((total1 / allStars) * 100) + '%', background: 'linear-gradient(90deg, ' + accent1 + ', ' + accent2 + ')' }} /></div>
        <div className="mt-1 flex justify-between text-[10px] font-black text-slate-400"><span>{team1Color || 'Equipo A'} · {total1}</span><span>{team2Color || 'Equipo B'} · {total2}</span></div>
      </section>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:gap-5">
        <TeamPanel players={team1} team="team1" name={team1Color ? 'Squad ' + team1Color : 'Squad A'} color={team1Color || 'Verde lima'} total={total1} selectedPlayer={selectedPlayer} onPlayerClick={onPlayerClick} onDragStart={onDragStart} dragOver={dragOverTeam === 'team1'} onDragOver={onDragOver} onDrop={onDrop} onDragLeave={() => setDragOverTeam(null)} />
        <TeamPanel players={team2} team="team2" name={team2Color ? 'Squad ' + team2Color : 'Squad B'} color={team2Color || 'Coral'} total={total2} selectedPlayer={selectedPlayer} onPlayerClick={onPlayerClick} onDragStart={onDragStart} dragOver={dragOverTeam === 'team2'} onDragOver={onDragOver} onDrop={onDrop} onDragLeave={() => setDragOverTeam(null)} />
      </div>
      {selectedPlayer && <div className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-lime-300/30 bg-slate-950 px-4 py-3 text-white shadow-2xl"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-300 font-black text-slate-950">⇄</span><p className="min-w-0 flex-1 truncate text-xs leading-snug sm:text-sm"><strong>{selectedPlayer.team === 'team1' ? team1.find(player => player.id === selectedPlayer.id)?.name : team2.find(player => player.id === selectedPlayer.id)?.name}</strong><br/><span className="text-slate-300">Elige la segunda carta para intercambiar</span></p><button type="button" aria-label="Cancelar intercambio" onClick={() => onPlayerClick(selectedPlayer.id, selectedPlayer.team)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white">✕</button></div>}
    </div>
  );
};
