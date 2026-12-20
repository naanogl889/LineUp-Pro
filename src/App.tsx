import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameMode, Player, TeamID, Position } from '../types';
import { Header } from '../components/Header';
import { SetupForm } from '../components/SetupForm';
import { TeamView } from '../components/TeamView';

const LOCAL_STORAGE_KEY = 'lineup-pro-state-v6';

interface PlayerData {
  name: string;
  rating: number;
  position: Position;
}

const App: React.FC = () => {
  const [playersData, setPlayersData] = useState<PlayerData[]>([]);
  const [mode, setMode] = useState<GameMode>(GameMode.F5);
  const [team1, setTeam1] = useState<Player[]>([]);
  const [team2, setTeam2] = useState<Player[]>([]);
  const [team1Color, setTeam1Color] = useState<string>('Blanco');
  const [team2Color, setTeam2Color] = useState<string>('Negro');
  const [view, setView] = useState<'setup' | 'organize'>('setup');
  const [selectedPlayer, setSelectedPlayer] = useState<{ id: string; team: TeamID } | null>(null);

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.playersData)) setPlayersData(parsed.playersData);
        if (parsed.mode) setMode(parsed.mode);
        setTeam1Color(parsed.team1Color || 'Blanco');
        setTeam2Color(parsed.team2Color || 'Negro');
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ playersData, mode, team1Color, team2Color }));
  }, [playersData, mode, team1Color, team2Color]);

  const generatePlayers = (data: PlayerData[]): Player[] => {
    return data.map((p, index) => ({
      id: `p-${index}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: p.name,
      rating: p.rating,
      position: p.position
    }));
  };

  const handleStartRandom = () => {
    if (playersData.length < 2) return;
    const players = generatePlayers(playersData);
    
    const groups: Record<Position, Player[]> = {
      'POR': [], 'DEF': [], 'MED': [], 'DEL': [], 'N/A': []
    };

    players.forEach(p => groups[p.position].push(p));

    const t1: Player[] = [];
    const t2: Player[] = [];
    let score1 = 0;
    let score2 = 0;

    const positionOrder: Position[] = ['POR', 'DEF', 'MED', 'DEL', 'N/A'];
    
    positionOrder.forEach(pos => {
      const sortedGroup = groups[pos]
        .sort(() => Math.random() - 0.5)
        .sort((a, b) => b.rating - a.rating);

      sortedGroup.forEach(player => {
        if (score1 < score2) {
          t1.push(player);
          score1 += player.rating;
        } else if (score2 < score1) {
          t2.push(player);
          score2 += player.rating;
        } else {
          if (t1.length <= t2.length) {
            t1.push(player);
            score1 += player.rating;
          } else {
            t2.push(player);
            score2 += player.rating;
          }
        }
      });
    });

    setTeam1(t1);
    setTeam2(t2);
    setView('organize');
  };

  const handleStartManual = () => {
    if (playersData.length < 2) return;
    const players = generatePlayers(playersData);
    const mid = Math.ceil(players.length / 2);
    setTeam1(players.slice(0, mid));
    setTeam2(players.slice(mid));
    setView('organize');
  };

  const movePlayer = (playerId: string, from: TeamID, to: TeamID) => {
    let movingPlayer: Player | undefined;

    if (from === 'team1') {
      movingPlayer = team1.find(p => p.id === playerId);
      if (movingPlayer) setTeam1(prev => prev.filter(p => p.id !== playerId));
    } else {
      movingPlayer = team2.find(p => p.id === playerId);
      if (movingPlayer) setTeam2(prev => prev.filter(p => p.id !== playerId));
    }

    if (!movingPlayer) return;

    if (to === 'team1') setTeam1(prev => [...prev, movingPlayer!]);
    else setTeam2(prev => [...prev, movingPlayer!]);
  };

  const swapPlayers = (p1: { id: string; team: TeamID }, p2: { id: string; team: TeamID }) => {
    const getPlayer = (id: string, team: TeamID) => {
      if (team === 'team1') return team1.find(p => p.id === id);
      return team2.find(p => p.id === id);
    };

    const player1 = getPlayer(p1.id, p1.team);
    const player2 = getPlayer(p2.id, p2.team);

    if (!player1 || !player2) return;

    const newT1 = [...team1];
    const newT2 = [...team2];

    const removeFromTeam = (p: Player, t: TeamID) => {
      if (t === 'team1') {
        const idx = newT1.findIndex(x => x.id === p.id);
        if (idx > -1) newT1.splice(idx, 1);
      } else {
        const idx = newT2.findIndex(x => x.id === p.id);
        if (idx > -1) newT2.splice(idx, 1);
      }
    };

    const addToTeam = (p: Player, t: TeamID) => {
      if (t === 'team1') newT1.push(p);
      else newT2.push(p);
    };

    removeFromTeam(player1, p1.team);
    removeFromTeam(player2, p2.team);
    addToTeam(player1, p2.team);
    addToTeam(player2, p1.team);

    setTeam1(newT1);
    setTeam2(newT2);
    setSelectedPlayer(null);
  };

  const handlePlayerClick = (playerId: string, team: TeamID) => {
    if (!selectedPlayer) {
      setSelectedPlayer({ id: playerId, team });
    } else {
      if (selectedPlayer.id === playerId) {
        setSelectedPlayer(null);
      } else {
        swapPlayers(selectedPlayer, { id: playerId, team });
      }
    }
  };

  const handleBack = () => {
    setView('setup');
    setSelectedPlayer(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap'); body{background:linear-gradient(180deg,#eaf2ec 0%,#f4f6f2 360px);color:#183127;font-family:'DM Sans',sans-serif} header{background:#123d30!important;border-bottom:1px solid #285745!important;box-shadow:0 6px 22px rgba(13,52,39,.14)} header h1,header h2{color:#fff!important;font-family:'Space Grotesk',sans-serif;letter-spacing:-.035em} header p,header span,header small{color:#c6d9cd!important} main h1,main h2,main h3{font-family:'Space Grotesk',sans-serif;letter-spacing:-.035em} main{max-width:920px!important;padding-top:38px!important;padding-bottom:52px!important} .lineup-hero{position:relative;overflow:hidden;background:linear-gradient(118deg,#103c2e 0%,#15563b 72%,#1d6845 100%);color:#f7f8f2;border-radius:26px;padding:clamp(28px,6vw,50px);margin-bottom:24px;isolation:isolate;box-shadow:0 16px 34px rgba(17,61,44,.18)} .lineup-hero:before{content:'';position:absolute;z-index:-1;width:310px;height:310px;right:-100px;top:-135px;border-radius:50%;background:radial-gradient(circle,rgba(190,230,110,.38) 0%,rgba(190,230,110,0) 68%);animation:lineupGlow 8s ease-in-out infinite alternate} .lineup-hero:after{content:'';position:absolute;z-index:-1;width:280px;height:174px;right:-34px;bottom:-34px;border:1px solid rgba(235,246,236,.22);border-radius:14px;background:radial-gradient(circle at 50% 50%,transparent 0 34px,rgba(235,246,236,.22) 35px 36px,transparent 37px),linear-gradient(90deg,transparent calc(50% - .5px),rgba(235,246,236,.2) calc(50% - .5px) calc(50% + .5px),transparent calc(50% + .5px));opacity:.85} .lineup-hero>*{position:relative;z-index:1} .lineup-hero h1{font-size:clamp(2.2rem,7vw,4.2rem);line-height:.98;max-width:650px;margin:14px 0;color:#fff} .lineup-hero p{color:#d5e5da;max-width:560px;line-height:1.6;margin:0} .lineup-kicker{color:#c9ef76!important;font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase} @keyframes lineupGlow{from{transform:translate(-8px,0) scale(.94);opacity:.65}to{transform:translate(8px,12px) scale(1.08);opacity:1}} main section{background:#fff;border:1px solid #dfe8e0;border-radius:20px;padding:22px;box-shadow:0 8px 24px rgba(26,59,39,.07)} main section label{color:#294a37!important;letter-spacing:.08em!important} main input,main select{background:#fbfcf9!important;border:1px solid #d7e1d8!important;border-radius:13px!important;color:#1c3428!important} main input::placeholder{color:#6b7c70!important;opacity:1} main input:focus,main select:focus{border-color:#43815a!important;box-shadow:0 0 0 3px rgba(67,129,90,.15)!important} main button{transition:transform .18s ease,box-shadow .18s ease,background .18s ease} main button:not(:disabled):hover{transform:translateY(-1px)} main button:disabled{opacity:1!important;filter:none!important;background:#e1e9e2!important;color:#4b6251!important;border-color:#cddacf!important} footer{color:#65786c!important;border-color:#dbe5dc!important} @media(max-width:640px){main{padding-left:16px!important;padding-right:16px!important;padding-top:24px!important}main section{padding:17px}.lineup-hero{border-radius:20px}.lineup-hero:after{width:205px;height:130px;right:-70px;bottom:-30px;opacity:.65}} @media(prefers-reduced-motion:reduce){.lineup-hero:before{animation:none}}`}</style>
      <Header />
      
      <main className="flex-grow container mx-auto px-4 py-6 max-w-4xl">
        {view === 'setup' && <section className="lineup-hero"><div className="lineup-kicker">La previa empieza aquí · 01</div><h1>Pega la lista del partido.</h1><p>Copia aquí quién se ha apuntado por WhatsApp. Detectamos los nombres y los configuramos uno a uno para montar los equipos.</p></section>}
        {view === 'setup' ? (
          <SetupForm 
            playersData={playersData}
            setPlayersData={setPlayersData}
            mode={mode}
            setMode={setMode}
            onStartRandom={handleStartRandom}
            onStartManual={handleStartManual}
            team1Color={team1Color}
            setTeam1Color={setTeam1Color}
            team2Color={team2Color}
            setTeam2Color={setTeam2Color}
          />
        ) : (
          <TeamView 
            team1={team1}
            team2={team2}
            mode={mode}
            team1Color={team1Color}
            team2Color={team2Color}
            selectedPlayer={selectedPlayer}
            onPlayerClick={handlePlayerClick}
            onMovePlayer={movePlayer}
            onBack={handleBack}
            onShuffle={handleStartRandom}
          />
        )}
      </main>

      <footer className="py-4 text-center text-slate-400 text-sm border-t border-slate-100">
        LineUp Pro &copy; {new Date().getFullYear()} — Sin fricción, solo fútbol.
      </footer>
    </div>
  );
};

export default App;
