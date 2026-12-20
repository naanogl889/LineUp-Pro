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
  const handleStartRandom = () => {
    if (playersData.length < 2) return;
    const groups: Record<Position, Player[]> = { POR: [], DEF: [], MED: [], DEL: [], 'N/A': [] };
    generatePlayers(playersData).forEach(player => groups[player.position].push(player));
    const a: Player[] = [], b: Player[] = [];
    let scoreA = 0, scoreB = 0;
    (['POR', 'DEF', 'MED', 'DEL', 'N/A'] as Position[]).forEach(position => {
      groups[position].sort(() => Math.random() - .5).sort((x, y) => y.rating - x.rating).forEach(player => {
        if (scoreA < scoreB || (scoreA === scoreB && a.length <= b.length)) { a.push(player); scoreA += player.rating; }
        else { b.push(player); scoreB += player.rating; }
      });
    });
    setTeam1(a); setTeam2(b); setView('organize');
  };
  const handleStartManual = () => {
    if (playersData.length < 2) return;
    const players = generatePlayers(playersData); const middle = Math.ceil(players.length / 2);
    setTeam1(players.slice(0, middle)); setTeam2(players.slice(middle)); setView('organize');
  };
  const movePlayer = (id: string, from: TeamID, to: TeamID) => {
    const source = from === 'team1' ? team1 : team2; const player = source.find(p => p.id === id); if (!player) return;
    if (from === 'team1') setTeam1(items => items.filter(p => p.id !== id)); else setTeam2(items => items.filter(p => p.id !== id));
    if (to === 'team1') setTeam1(items => [...items, player]); else setTeam2(items => [...items, player]);
  };
  const swapPlayers = (first: { id: string; team: TeamID }, second: { id: string; team: TeamID }) => {
    const one = (first.team === 'team1' ? team1 : team2).find(p => p.id === first.id);
    const two = (second.team === 'team1' ? team1 : team2).find(p => p.id === second.id);
    if (!one || !two) return;
    setTeam1(items => items.map(p => p.id === one.id ? two : p.id === two.id ? one : p));
    setTeam2(items => items.map(p => p.id === one.id ? two : p.id === two.id ? one : p));
    setSelectedPlayer(null);
  };
  const handlePlayerClick = (id: string, team: TeamID) => {
    if (!selectedPlayer) setSelectedPlayer({ id, team });
    else if (selectedPlayer.id === id) setSelectedPlayer(null);
    else swapPlayers(selectedPlayer, { id, team });
  };
  const handleBack = () => { setView('setup'); setSelectedPlayer(null); };

  return <div className='matchday-shell'>
    <style>{`@import url('https://fonts.googleapis.com/css2?family=Archivo+Black&family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&display=swap');
      :root{--ink:#07111d;--paper:#0b1524;--panel:#111d2e;--lime:#c8ff56;--violet:#7562ff;--coral:#ff6b76;--line:rgba(255,255,255,.1)}
      *{box-sizing:border-box}html{background:var(--ink)}body{margin:0;background:radial-gradient(ellipse at 10% 12%,rgba(117,98,255,.14),transparent 30%),radial-gradient(ellipse at 90% 30%,rgba(49,202,132,.09),transparent 33%),var(--ink);color:#f7f9fc;font-family:'Manrope',sans-serif;min-height:100vh}
      .matchday-shell{min-height:100vh;overflow:hidden;background-image:linear-gradient(115deg,transparent 49.8%,rgba(255,255,255,.016) 50%,transparent 50.2%);background-size:70px 70px}
      .matchday-shell>header{height:76px;background:rgba(7,17,29,.92)!important;color:#f7f9fc!important;border:0!important;border-bottom:1px solid rgba(255,255,255,.1)!important;padding:0 clamp(16px,5vw,68px)!important;box-shadow:0 10px 32px rgba(0,0,0,.18);position:relative;z-index:5;backdrop-filter:blur(16px)}
      .matchday-shell>header h1,.matchday-shell>header h2{color:#f7f9fc!important;font-family:'Archivo Black',sans-serif!important;letter-spacing:-.05em!important;text-transform:uppercase}.matchday-shell>header p,.matchday-shell>header span{color:#aab8ca!important}.matchday-shell>header img{filter:grayscale(1)}
      main{width:min(1180px,100%)!important;max-width:none!important;margin:0 auto!important;padding:clamp(24px,4.5vw,56px) clamp(16px,4vw,48px) 68px!important}
      .lineup-hero{position:relative;isolation:isolate;overflow:hidden;min-height:clamp(260px,31vw,360px);display:flex;flex-direction:column;justify-content:flex-end;background:radial-gradient(ellipse at 85% 22%,rgba(200,255,86,.18),transparent 32%),linear-gradient(135deg,#142438,#101c2a 55%,#102b25);color:#f8fbff;border:1px solid rgba(255,255,255,.13);border-radius:28px;padding:clamp(24px,5vw,54px);margin:0 0 24px;box-shadow:0 26px 70px rgba(0,0,0,.25)}
      .lineup-hero:before{content:'90′';position:absolute;z-index:-1;right:.02em;top:-.12em;font:clamp(8rem,24vw,20rem)/.9 'Archivo Black',sans-serif;letter-spacing:-.13em;color:rgba(240,248,255,.045)}
      .lineup-hero:after{content:'';position:absolute;z-index:-1;right:9%;top:16%;width:clamp(100px,18vw,200px);aspect-ratio:1;border:1px solid rgba(200,255,86,.45);border-radius:50%;box-shadow:0 0 0 18px rgba(200,255,86,.045),0 0 0 38px rgba(200,255,86,.025),inset 0 0 25px rgba(200,255,86,.08)}
      .lineup-kicker{display:flex;align-items:center;gap:10px;font:500 10px 'DM Mono',monospace;letter-spacing:.18em;text-transform:uppercase;color:var(--lime)}.lineup-kicker:before{content:'●';color:var(--lime);font-size:15px;text-shadow:0 0 12px rgba(200,255,86,.8)}
      .lineup-hero h1{max-width:760px;margin:18px 0 12px;font:clamp(3.2rem,8vw,7.2rem)/.86 'Archivo Black',sans-serif;letter-spacing:-.075em;text-transform:uppercase;color:#fff}.lineup-hero h1 span{color:var(--lime)}.lineup-hero p{max-width:480px;margin:0;color:#c3ceda;font-size:clamp(14px,1.4vw,17px);font-weight:500;line-height:1.55}
      main section:not(.lineup-hero){background:linear-gradient(155deg,rgba(20,32,49,.98),rgba(14,24,38,.98))!important;border:1px solid rgba(255,255,255,.11)!important;border-radius:22px!important;padding:clamp(17px,2.4vw,25px)!important;box-shadow:0 12px 30px rgba(0,0,0,.14)!important;color:#eef3f8}main section+section{margin-top:16px}main section:not(.lineup-hero) label{color:#aebbd0!important;font:800 10px 'DM Mono',monospace!important;letter-spacing:.12em!important;text-transform:uppercase}main section:not(.lineup-hero) h2,main section:not(.lineup-hero) h3{color:#f8fbff!important}
      main section:not(.lineup-hero) input,main section:not(.lineup-hero) select,main section:not(.lineup-hero) textarea{background:#0b1524!important;border:1px solid #344258!important;border-radius:13px!important;color:#f7f9fc!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.2)!important}main section:not(.lineup-hero) input::placeholder{color:#718096!important}main section:not(.lineup-hero) input:focus,main section:not(.lineup-hero) select:focus,main section:not(.lineup-hero) textarea:focus{outline:2px solid var(--lime)!important;outline-offset:2px!important;border-color:transparent!important;box-shadow:0 0 0 5px rgba(200,255,86,.12)!important}
      main button{border-radius:14px!important;font-weight:800!important;transition:transform .16s ease,box-shadow .16s ease,background .16s ease!important}main button:not(:disabled):hover{transform:translateY(-2px)!important}main button[class*='bg-emerald-600']{background:var(--lime)!important;color:#0b1524!important;border:1px solid var(--lime)!important;box-shadow:0 8px 20px rgba(200,255,86,.15)!important}main button[class*='border-emerald-500']{background:rgba(200,255,86,.14)!important;border-color:var(--lime)!important;color:var(--lime)!important}main button[class*='text-emerald-700']{color:var(--lime)!important}main button[class*='bg-emerald-50']{background:rgba(200,255,86,.13)!important;color:var(--lime)!important}
      main>.space-y-8 section [class*='bg-white'],main>.space-y-8 section [class*='bg-slate-50'],main>.space-y-8 section [class*='bg-slate-100']{background:#172539!important;color:#f5f8fc!important;border-color:#344258!important}main>.space-y-8 section [class*='text-slate-900'],main>.space-y-8 section [class*='text-slate-800'],main>.space-y-8 section [class*='text-slate-700']{color:#eef3f8!important}main>.space-y-8 section [class*='text-slate-500'],main>.space-y-8 section [class*='text-slate-400']{color:#9aaac0!important}main>.space-y-8>div:last-child button[class*='bg-white']{background:#172539!important;border-color:#3a4b64!important;color:#edf4fc!important}main input,main textarea{font-size:16px!important}main button{min-height:42px}footer{margin:0 clamp(16px,4vw,48px)!important;padding:20px 0!important;color:#8190a4!important;border-color:rgba(255,255,255,.1)!important;font:10px 'DM Mono',monospace!important;text-transform:uppercase;letter-spacing:.11em}
      @media(max-width:640px){.matchday-shell>header{height:66px;padding:0 16px!important}main{padding:22px 14px 52px!important}.lineup-hero{min-height:270px;padding:24px 20px;margin:0 0 20px;border-radius:23px}.lineup-hero h1{font-size:clamp(3rem,13vw,4.7rem);max-width:100%;line-height:.86}.lineup-hero:after{right:-15px;top:20px}main section:not(.lineup-hero){padding:16px!important;border-radius:18px!important}main button{min-height:44px}footer{margin:0 14px!important}}
      @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
    `}</style>
    <Header />
    <main className='flex-grow container mx-auto px-4 py-6 max-w-4xl'>
      {view === 'setup' && <section className='lineup-hero'><div className='lineup-kicker'>Noche de partido · 01 / Arma tu equipo</div><h1>Que ruede<br/><span>el balón.</span></h1><p>Pega el grupo, arma los squads y deja que hable la cancha.</p></section>}
      {view === 'setup' ? <SetupForm playersData={playersData} setPlayersData={setPlayersData} mode={mode} setMode={setMode} onStartRandom={handleStartRandom} onStartManual={handleStartManual} team1Color={team1Color} setTeam1Color={setTeam1Color} team2Color={team2Color} setTeam2Color={setTeam2Color}/> : <TeamView team1={team1} team2={team2} mode={mode} team1Color={team1Color} team2Color={team2Color} selectedPlayer={selectedPlayer} onPlayerClick={handlePlayerClick} onMovePlayer={movePlayer} onBack={handleBack} onShuffle={handleStartRandom}/>}
    </main>
    <footer>LineUp Pro · Hecho para el partido · {new Date().getFullYear()}</footer>
  </div>;
};
export default App;
