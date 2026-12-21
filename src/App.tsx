import React, { useState, useEffect } from 'react';
import { GameMode, Player, TeamID, Position } from '../types';
import { Header } from '../components/Header';
import { SetupForm } from '../components/SetupForm';
import { TeamView } from '../components/TeamView';

const LOCAL_STORAGE_KEY = 'lineup-pro-state-v6';
interface PlayerData { name: string; rating: number; position: Position; }

const App: React.FC = () => {
  const [playersData, setPlayersData] = useState<PlayerData[]>([]);
  const [mode, setMode] = useState<GameMode>(GameMode.F5);
  const [team1, setTeam1] = useState<Player[]>([]);
  const [team2, setTeam2] = useState<Player[]>([]);
  const [team1Color, setTeam1Color] = useState<string>('');
  const [team2Color, setTeam2Color] = useState<string>('');
  const [view, setView] = useState<'setup' | 'organize'>('setup');
  const [selectedPlayer, setSelectedPlayer] = useState<{ id: string; team: TeamID } | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.playersData)) setPlayersData(parsed.playersData);
      if (parsed.mode) setMode(parsed.mode);
      if (parsed.team1Color) setTeam1Color(parsed.team1Color);
      if (parsed.team2Color) setTeam2Color(parsed.team2Color);
    } catch (error) { console.error('No se pudo recuperar el partido guardado', error); }
  }, []);

  useEffect(() => { localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ playersData, mode, team1Color, team2Color })); }, [playersData, mode, team1Color, team2Color]);

  const generatePlayers = (data: PlayerData[]): Player[] => data.map((p, index) => ({ id: 'p-' + index + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9), name: p.name, rating: p.rating, position: p.position }));
  const getOutfieldRoles = (targetMode: GameMode): Array<'DEF' | 'MED' | 'DEL'> => {
    if (targetMode === GameMode.F7) return ['DEF', 'DEF', 'DEF', 'MED', 'MED', 'DEL'];
    if (targetMode === GameMode.F11) return ['DEF', 'DEF', 'DEF', 'DEF', 'MED', 'MED', 'MED', 'DEL', 'DEL', 'DEL'];
    return ['DEF', 'DEF', 'DEL', 'DEL']; // Fútbol 5: 2-2
  };

  const shuffleArray = <T,>(items: T[]): T[] => {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const arrangeTeamForFormation = (team: Player[], targetMode: GameMode): Player[] => {
    if (team.length <= 1) return [...team];
    const pool = [...team];

    // 1. Goalkeeper slot (slot 0): highest-rated natural POR; otherwise lowest-rated N/A or player overall
    let gkIndex = -1;
    const explicitKeepers = pool
      .map((p, idx) => ({ p, idx }))
      .filter(({ p }) => p.position === 'POR')
      .sort((x, y) => y.p.rating - x.p.rating);

    if (explicitKeepers.length > 0) {
      gkIndex = explicitKeepers[0].idx;
    } else {
      let bestScore = Infinity;
      pool.forEach((p, idx) => {
        const score = p.rating + (p.position === 'N/A' ? 0 : 10);
        if (score < bestScore) {
          bestScore = score;
          gkIndex = idx;
        }
      });
    }
    const gk = pool.splice(gkIndex, 1)[0];

    // 2. Fixed outfield slots matching the mode's formation (2-2, 3-2-1, 4-3-3)
    const allRoles = getOutfieldRoles(targetMode);
    const activeRoles = allRoles.slice(0, Math.min(allRoles.length, pool.length));
    const slotAssignments: Array<Player | null> = new Array(activeRoles.length).fill(null);

    // Sort remaining players by highest individual rating first (random tie-break for fresh shuffles)
    const rankedCandidates = shuffleArray(pool).sort((a, b) => b.rating - a.rating);
    const unassigned: Player[] = [];

    // Pass 1: exact natural position match — highest-rated players ALWAYS get their preferred slot first
    for (const player of rankedCandidates) {
      if (player.position === 'DEF' || player.position === 'MED' || player.position === 'DEL') {
        const freeSlotIdx = activeRoles.findIndex(
          (role, idx) => role === player.position && slotAssignments[idx] === null
        );
        if (freeSlotIdx !== -1) {
          slotAssignments[freeSlotIdx] = player;
          continue;
        }
      }
      unassigned.push(player);
    }

    // Pass 2: fallback placement (still highest-rated first) into closest available open slot
    const fallbackOrder: Record<Position, Array<'DEF' | 'MED' | 'DEL'>> = {
      MED: ['DEL', 'DEF'],
      DEL: ['MED', 'DEF'],
      DEF: ['MED', 'DEL'],
      'N/A': ['MED', 'DEF', 'DEL'],
      POR: ['DEF', 'MED', 'DEL'],
    };

    const bench: Player[] = [];
    for (const player of unassigned) {
      const prefs = fallbackOrder[player.position] ?? ['MED', 'DEF', 'DEL'];
      let placedIdx = -1;
      for (const prefRole of prefs) {
        const candidateIdx = activeRoles.findIndex(
          (role, idx) => role === prefRole && slotAssignments[idx] === null
        );
        if (candidateIdx !== -1) {
          placedIdx = candidateIdx;
          break;
        }
      }
      if (placedIdx === -1) {
        placedIdx = slotAssignments.findIndex(slot => slot === null);
      }
      if (placedIdx !== -1) {
        slotAssignments[placedIdx] = player;
      } else {
        bench.push(player);
      }
    }

    const filledSlots = slotAssignments.filter((p): p is Player => p !== null);
    return [gk, ...filledSlots, ...bench];
  };

  const computePosPenalty = (a: Player[], b: Player[]): number => {
    const weights: Record<Position, number> = { POR: 6, DEF: 2, MED: 2, DEL: 2, 'N/A': 0 };
    const countsA: Record<Position, number> = { POR: 0, DEF: 0, MED: 0, DEL: 0, 'N/A': 0 };
    const countsB: Record<Position, number> = { POR: 0, DEF: 0, MED: 0, DEL: 0, 'N/A': 0 };
    a.forEach(p => { countsA[p.position] += 1; });
    b.forEach(p => { countsB[p.position] += 1; });
    return (['POR', 'DEF', 'MED', 'DEL'] as Position[]).reduce(
      (sum, pos) => sum + Math.abs(countsA[pos] - countsB[pos]) * weights[pos],
      0
    );
  };

  const buildBalancedTeams = (players: Player[]): [Player[], Player[]] => {
    const n = players.length;
    const sizeA = Math.ceil(n / 2);
    const sizeB = Math.floor(n / 2);
    const totalSum = players.reduce((s, p) => s + p.rating, 0);

    let bestDiff = Infinity;
    let bestPosPenalty = Infinity;
    const bestSolutions: Array<[Player[], Player[]]> = [];
    const seenKeys = new Set<string>();

    const RESTARTS = n <= 14 ? 100 : 60;

    for (let r = 0; r < RESTARTS; r++) {
      // Randomized draft sorted by rating (strongest first with random tie-break)
      const draftPool = shuffleArray(players).sort((x, y) => y.rating - x.rating);
      const a: Player[] = [];
      const b: Player[] = [];
      let sumA = 0;
      let sumB = 0;

      for (const p of draftPool) {
        const canA = a.length < sizeA;
        const canB = b.length < sizeB;
        if (canA && !canB) {
          a.push(p);
          sumA += p.rating;
        } else if (!canA && canB) {
          b.push(p);
          sumB += p.rating;
        } else if (sumA < sumB) {
          a.push(p);
          sumA += p.rating;
        } else if (sumB < sumA) {
          b.push(p);
          sumB += p.rating;
        } else if (Math.random() < 0.5) {
          a.push(p);
          sumA += p.rating;
        } else {
          b.push(p);
          sumB += p.rating;
        }
      }

      // Local search: 1-for-1 swaps (strictly prioritize minimizing rating difference)
      let improved = true;
      let curDiff = Math.abs(sumA - sumB);
      let curPos = computePosPenalty(a, b);
      while (improved) {
        improved = false;
        for (let i = 0; i < a.length; i++) {
          for (let j = 0; j < b.length; j++) {
            const newSumA = sumA - a[i].rating + b[j].rating;
            const newSumB = totalSum - newSumA;
            const newDiff = Math.abs(newSumA - newSumB);
            if (newDiff > curDiff) continue;
            const tmp = a[i];
            a[i] = b[j];
            b[j] = tmp;
            const newPos = computePosPenalty(a, b);
            if (newDiff < curDiff || (newDiff === curDiff && newPos < curPos)) {
              sumA = newSumA;
              sumB = newSumB;
              curDiff = newDiff;
              curPos = newPos;
              improved = true;
              break;
            } else {
              // revert
              b[j] = a[i];
              a[i] = tmp;
            }
          }
          if (improved) break;
        }
      }

      // Local search: 2-for-2 swaps when rating difference is still > 0 (fast for <= 24 players)
      if (curDiff > 0 && n <= 24 && a.length >= 2 && b.length >= 2) {
        let twoImproved = true;
        while (twoImproved && curDiff > 0) {
          twoImproved = false;
          outer: for (let i1 = 0; i1 < a.length - 1; i1++) {
            for (let i2 = i1 + 1; i2 < a.length; i2++) {
              const pairA = a[i1].rating + a[i2].rating;
              for (let j1 = 0; j1 < b.length - 1; j1++) {
                for (let j2 = j1 + 1; j2 < b.length; j2++) {
                  const pairB = b[j1].rating + b[j2].rating;
                  const newSumA = sumA - pairA + pairB;
                  const newDiff = Math.abs(totalSum - 2 * newSumA);
                  if (newDiff < curDiff) {
                    const t1 = a[i1];
                    const t2 = a[i2];
                    a[i1] = b[j1];
                    a[i2] = b[j2];
                    b[j1] = t1;
                    b[j2] = t2;
                    sumA = newSumA;
                    sumB = totalSum - newSumA;
                    curDiff = newDiff;
                    curPos = computePosPenalty(a, b);
                    twoImproved = true;
                    break outer;
                  }
                }
              }
            }
          }
        }
      }

      const key = [...a].map(p => p.id).sort().join(',');
      if (curDiff < bestDiff || (curDiff === bestDiff && curPos < bestPosPenalty)) {
        bestDiff = curDiff;
        bestPosPenalty = curPos;
        bestSolutions.length = 0;
        seenKeys.clear();
        seenKeys.add(key);
        bestSolutions.push([[...a], [...b]]);
      } else if (curDiff === bestDiff && curPos === bestPosPenalty && !seenKeys.has(key) && bestSolutions.length < 16) {
        seenKeys.add(key);
        bestSolutions.push([[...a], [...b]]);
      }
    }

    const chosen = bestSolutions[Math.floor(Math.random() * bestSolutions.length)];
    // Randomly flip which team is A vs B for natural shuffle feel
    return Math.random() < 0.5 ? chosen : [chosen[1], chosen[0]];
  };

  const handleStartRandom = () => {
    if (playersData.length < 2) return;
    const players = generatePlayers(playersData);
    const [rawA, rawB] = buildBalancedTeams(players);
    setTeam1(arrangeTeamForFormation(rawA, mode));
    setTeam2(arrangeTeamForFormation(rawB, mode));
    setSelectedPlayer(null);
    setView('organize');
  };

  const handleStartManual = () => {
    if (playersData.length < 2) return;
    const players = generatePlayers(playersData);
    const middle = Math.ceil(players.length / 2);
    setTeam1(arrangeTeamForFormation(players.slice(0, middle), mode));
    setTeam2(arrangeTeamForFormation(players.slice(middle), mode));
    setSelectedPlayer(null);
    setView('organize');
  };

  const movePlayer = (id: string, from: TeamID, to: TeamID) => {
    const source = from === 'team1' ? team1 : team2;
    const player = source.find(p => p.id === id);
    if (!player) return;
    if (from === 'team1') setTeam1(items => items.filter(p => p.id !== id));
    else setTeam2(items => items.filter(p => p.id !== id));
    if (to === 'team1') setTeam1(items => [...items, player]);
    else setTeam2(items => [...items, player]);
  };

  const swapPlayers = (
    first: { id: string; team: TeamID },
    second: { id: string; team: TeamID }
  ) => {
    if (first.id === second.id) {
      setSelectedPlayer(null);
      return;
    }

    if (first.team === second.team) {
      const updateTeam = (items: Player[]) => {
        const idx1 = items.findIndex(p => p.id === first.id);
        const idx2 = items.findIndex(p => p.id === second.id);
        if (idx1 === -1 || idx2 === -1) return items;
        const next = [...items];
        [next[idx1], next[idx2]] = [next[idx2], next[idx1]];
        return next;
      };
      if (first.team === 'team1') setTeam1(updateTeam);
      else setTeam2(updateTeam);
    } else {
      const list1 = first.team === 'team1' ? team1 : team2;
      const list2 = second.team === 'team1' ? team1 : team2;
      const idx1 = list1.findIndex(p => p.id === first.id);
      const idx2 = list2.findIndex(p => p.id === second.id);
      if (idx1 === -1 || idx2 === -1) return;
      const p1 = list1[idx1];
      const p2 = list2[idx2];
      const next1 = [...list1];
      const next2 = [...list2];
      next1[idx1] = p2;
      next2[idx2] = p1;
      if (first.team === 'team1') {
        setTeam1(next1);
        setTeam2(next2);
      } else {
        setTeam2(next1);
        setTeam1(next2);
      }
    }
    setSelectedPlayer(null);
  };

  const changePlayerPosition = (id: string, team: TeamID, targetSlotIndex: number) => {
    const updateTeam = (items: Player[]) => {
      const idx = items.findIndex(p => p.id === id);
      if (idx === -1 || targetSlotIndex < 0 || targetSlotIndex >= items.length || idx === targetSlotIndex) return items;
      const next = [...items];
      [next[idx], next[targetSlotIndex]] = [next[targetSlotIndex], next[idx]];
      return next;
    };

    if (team === 'team1') setTeam1(updateTeam);
    else setTeam2(updateTeam);
    setSelectedPlayer(null);
  };

  const handlePlayerClick = (id: string, team: TeamID) => {
    if (!selectedPlayer) {
      setSelectedPlayer({ id, team });
    } else if (selectedPlayer.id === id) {
      setSelectedPlayer(null);
    } else {
      swapPlayers(selectedPlayer, { id, team });
    }
  };

  const handleDropSwap = (
    from: { id: string; team: TeamID },
    to: { id: string; team: TeamID }
  ) => {
    swapPlayers(from, to);
  };

  const handleClearSelection = () => {
    setSelectedPlayer(null);
  };

  const handleBack = () => {
    setView('setup');
    handleClearSelection();
  };

  return <div className='matchday-shell'>
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Archivo+Black&family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap');
      :root{--ink:#07111d;--paper:#0b1524;--panel:#111d2e;--lime:#c8ff56;--violet:#7562ff;--coral:#ff6b76;--line:rgba(255,255,255,.1)}
      *{box-sizing:border-box}html{background:var(--ink)}body{margin:0;background:radial-gradient(ellipse at 10% 12%,rgba(117,98,255,.14),transparent 30%),radial-gradient(ellipse at 90% 30%,rgba(49,202,132,.09),transparent 33%),var(--ink);color:#f7f9fc;font-family:'Manrope',sans-serif;min-height:100vh}
      .matchday-shell{min-height:100vh;overflow-x:clip;background-image:linear-gradient(115deg,transparent 49.8%,rgba(255,255,255,.016) 50%,transparent 50.2%);background-size:70px 70px}
      .matchday-shell>header{height:76px;background:rgba(7,17,29,.92)!important;color:#f7f9fc!important;border:0!important;border-bottom:1px solid rgba(255,255,255,.1)!important;padding:0 clamp(16px,5vw,68px)!important;box-shadow:0 10px 32px rgba(0,0,0,.18);position:relative;z-index:5;backdrop-filter:blur(16px)}
      .matchday-shell>header h1,.matchday-shell>header h2{color:#f7f9fc!important;font-family:'Archivo Black',sans-serif!important;letter-spacing:-.05em!important;text-transform:uppercase}.matchday-shell>header p,.matchday-shell>header span{color:#aab8ca!important}.matchday-shell>header img{filter:grayscale(1)}
      main{width:min(1180px,100%)!important;max-width:none!important;margin:0 auto!important;padding:clamp(20px,3.5vw,44px) clamp(12px,3vw,40px) 68px!important}
      .lineup-hero{position:relative;isolation:isolate;overflow:hidden;min-height:clamp(260px,31vw,360px);display:flex;flex-direction:column;justify-content:flex-end;background:radial-gradient(ellipse at 85% 22%,rgba(200,255,86,.18),transparent 32%),linear-gradient(135deg,#142438,#101c2a 55%,#102b25);color:#f8fbff;border:1px solid rgba(255,255,255,.13);border-radius:28px;padding:clamp(24px,5vw,54px);margin:0 0 24px;box-shadow:0 26px 70px rgba(0,0,0,.25)}
      .lineup-hero:before{content:'90′';position:absolute;z-index:-1;right:.02em;top:-.12em;font:clamp(8rem,24vw,20rem)/.9 'Archivo Black',sans-serif;letter-spacing:-.13em;color:rgba(240,248,255,.045)}
      .lineup-hero:after{content:'';position:absolute;z-index:-1;right:9%;top:16%;width:clamp(100px,18vw,200px);aspect-ratio:1;border:1px solid rgba(200,255,86,.45);border-radius:50%;box-shadow:0 0 0 18px rgba(200,255,86,.045),0 0 0 38px rgba(200,255,86,.025),inset 0 0 25px rgba(200,255,86,.08)}
      .lineup-kicker{display:flex;align-items:center;gap:10px;font:500 10px 'DM Mono',monospace;letter-spacing:.18em;text-transform:uppercase;color:var(--lime)}.lineup-kicker:before{content:'●';color:var(--lime);font-size:15px;text-shadow:0 0 12px rgba(200,255,86,.8)}
      .lineup-hero h1{max-width:760px;margin:18px 0 12px;font:clamp(3.2rem,8vw,7.2rem)/.86 'Archivo Black',sans-serif;letter-spacing:-.075em;text-transform:uppercase;color:#fff}.lineup-hero h1 span{color:var(--lime)}.lineup-hero p{max-width:480px;margin:0;color:#c3ceda;font-size:clamp(14px,1.4vw,17px);font-weight:500;line-height:1.55}
      main section:not(.lineup-hero):not(.team-view-section){background:linear-gradient(155deg,rgba(20,32,49,.98),rgba(14,24,38,.98))!important;border:1px solid rgba(255,255,255,.11)!important;border-radius:22px!important;padding:clamp(17px,2.4vw,25px)!important;box-shadow:0 12px 30px rgba(0,0,0,.14)!important;color:#eef3f8}main section+section:not(.team-view-section){margin-top:16px}main section:not(.lineup-hero):not(.team-view-section) label{color:#aebbd0!important;font:800 10px 'DM Mono',monospace!important;letter-spacing:.12em!important;text-transform:uppercase}main section:not(.lineup-hero):not(.team-view-section) h2,main section:not(.lineup-hero):not(.team-view-section) h3{color:#f8fbff!important}
      main section:not(.lineup-hero):not(.team-view-section) input,main section:not(.lineup-hero):not(.team-view-section) select,main section:not(.lineup-hero):not(.team-view-section) textarea{background:#0b1524!important;border:1px solid #344258!important;border-radius:13px!important;color:#f7f9fc!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.2)!important}main section:not(.lineup-hero):not(.team-view-section) input::placeholder{color:#718096!important}main section:not(.lineup-hero):not(.team-view-section) input:focus,main section:not(.lineup-hero):not(.team-view-section) select:focus,main section:not(.lineup-hero):not(.team-view-section) textarea:focus{outline:2px solid var(--lime)!important;outline-offset:2px!important;border-color:transparent!important;box-shadow:0 0 0 5px rgba(200,255,86,.12)!important}
      main>.space-y-8 button{border-radius:14px!important;font-weight:800!important;transition:transform .16s ease,box-shadow .16s ease,background .16s ease!important;min-height:42px}main>.space-y-8 button:not(:disabled):hover{transform:translateY(-2px)!important}main>.space-y-8 button[class*='bg-emerald-600']{background:var(--lime)!important;color:#0b1524!important;border:1px solid var(--lime)!important;box-shadow:0 8px 20px rgba(200,255,86,.15)!important}main>.space-y-8 button[class*='border-emerald-500']{background:rgba(200,255,86,.14)!important;border-color:var(--lime)!important;color:var(--lime)!important}main>.space-y-8 button[class*='text-emerald-700']{color:var(--lime)!important}main>.space-y-8 button[class*='bg-emerald-50']{background:rgba(200,255,86,.13)!important;color:var(--lime)!important}
      main>.space-y-8 section [class*='bg-white'],main>.space-y-8 section [class*='bg-slate-50'],main>.space-y-8 section [class*='bg-slate-100']{background:#172539!important;color:#f5f8fc!important;border-color:#344258!important}main>.space-y-8 section [class*='text-slate-900'],main>.space-y-8 section [class*='text-slate-800'],main>.space-y-8 section [class*='text-slate-700']{color:#eef3f8!important}main>.space-y-8 section [class*='text-slate-500'],main>.space-y-8 section [class*='text-slate-400']{color:#9aaac0!important}main>.space-y-8>div:last-child button[class*='bg-white']{background:#172539!important;border-color:#3a4b64!important;color:#edf4fc!important}main input,main textarea{font-size:16px!important}footer{margin:0 clamp(16px,4vw,48px)!important;padding:20px 0!important;color:#8190a4!important;border-color:rgba(255,255,255,.1)!important;font:10px 'DM Mono',monospace!important;text-transform:uppercase;letter-spacing:.11em}
      @media(max-width:640px){.matchday-shell>header{height:66px;padding:0 16px!important}main{padding:16px 10px 56px!important}.lineup-hero{min-height:270px;padding:24px 20px;margin:0 0 20px;border-radius:23px}.lineup-hero h1{font-size:clamp(3rem,13vw,4.7rem);max-width:100%;line-height:.86}.lineup-hero:after{right:-15px;top:20px}main section:not(.lineup-hero):not(.team-view-section){padding:16px!important;border-radius:18px!important}main>.space-y-8 button{min-height:44px}footer{margin:0 14px!important}}
      @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
    `}</style>
    <Header />
    <main className='flex-grow container mx-auto px-4 py-6 max-w-4xl'>
      {view === 'setup' && <section className='lineup-hero'><div className='lineup-kicker'>Noche de partido · 01 / Arma tu equipo</div><h1>Que ruede<br/><span>el balón.</span></h1><p>Pega el grupo, arma los squads y deja que hable la cancha.</p></section>}
      {view === 'setup' ? (
        <SetupForm playersData={playersData} setPlayersData={setPlayersData} mode={mode} setMode={setMode} onStartRandom={handleStartRandom} onStartManual={handleStartManual} team1Color={team1Color} setTeam1Color={setTeam1Color} team2Color={team2Color} setTeam2Color={setTeam2Color}/>
      ) : (
        <TeamView
          team1={team1}
          team2={team2}
          mode={mode}
          team1Color={team1Color}
          team2Color={team2Color}
          selectedPlayer={selectedPlayer}
          onPlayerClick={handlePlayerClick}
          onClearSelection={handleClearSelection}
          onSwapDrop={handleDropSwap}
          onMovePlayer={movePlayer}
          onChangePosition={changePlayerPosition}
          onBack={handleBack}
          onShuffle={handleStartRandom}
        />
      )}
    </main>
    <footer>LineUp Pro · Hecho para el partido · {new Date().getFullYear()}</footer>
  </div>;
};
export default App;
