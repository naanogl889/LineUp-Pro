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
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap'); body{background:radial-gradient(ellipse at 50% 0%,#1b3234 0%,#101820 52%);color:#eef3eb;font-family:'DM Sans',sans-serif} header{background:#172a2c!important;border-bottom:1px solid #2d4845!important;box-shadow:0 6px 24px rgba(6,15,16,.22)} header h1,header h2{color:#f7f6ed!important;font-family:'Space Grotesk',sans-serif;letter-spacing:-.035em} header p,header span,header small{color:#b8c9c1!important} main h1,main h2,main h3{font-family:'Space Grotesk',sans-serif;letter-spacing:-.035em} main{max-width:920px!important;padding-top:42px!important;padding-bottom:52px!important} .lineup-hero{position:relative;overflow:hidden;background:#d9ef69;color:#17251f;border-radius:28px;padding:clamp(28px,6vw,52px);margin-bottom:26px;isolation:isolate;box-shadow:0 18px 40px rgba(0,0,0,.18)} .lineup-hero:after{content:'';position:absolute;z-index:-1;width:270px;height:270px;right:-70px;bottom:-150px;border:1px solid rgba(29,78,50,.34);border-radius:50%;box-shadow:0 0 0 28px rgba(29,78,50,.06),0 0 0 58px rgba(29,78,50,.06)} .lineup-hero h1{font-size:clamp(2.2rem,7vw,4.2rem);line-height:.98;max-width:650px;margin:14px 0;color:#14251e} .lineup-hero p{color:#354b3c;max-width:560px;line-height:1.6;margin:0} .lineup-kicker{color:#285d3b!important;font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase} main section{background:#fffefa;border:1px solid #e6e7dc;border-radius:22px;padding:22px;box-shadow:0 10px 28px rgba(0,0,0,.14)} main section label{color:#33483c!important;letter-spacing:.08em!important} main input,main select{background:#f5f7ef!important;border:1px solid #d6dfd3!important;border-radius:14px!important;color:#1c3028!important} main input::placeholder{color:#617168!important;opacity:1} main input:focus,main select:focus{border-color:#4b795d!important;box-shadow:0 0 0 3px rgba(75,121,93,.16)!important} main button{transition:transform .18s ease,box-shadow .18s ease,background .18s ease} main button:not(:disabled):hover{transform:translateY(-1px)} main button:disabled{opacity:1!important;filter:none!important;background:#dce4dd!important;color:#45574c!important;border-color:#c5d1c7!important} footer{color:#afbeb5!important;border-color:#2a3b3e!important} @media(max-width:640px){main{padding-left:16px!important;padding-right:16px!important;padding-top:24px!important}main section{padding:17px}.lineup-hero{border-radius:22px}}`}</style>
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
