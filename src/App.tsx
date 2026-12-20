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
      :root{--ink:#131923;--paper:#f1eee5;--paper2:#e7e2d6;--lime:#d8f34a;--red:#f15b42;--line:rgba(19,25,35,.18)}
      *{box-sizing:border-box} body{margin:0;background:var(--paper);color:var(--ink);font-family:'Manrope',sans-serif;background-image:radial-gradient(rgba(19,25,35,.12) .6px,transparent .6px);background-size:7px 7px}
      .matchday-shell{min-height:100vh;overflow:hidden} header{height:74px;background:var(--ink)!important;color:var(--paper)!important;border:0!important;padding:0 clamp(16px,5vw,68px)!important;box-shadow:0 6px 0 var(--lime);position:relative;z-index:5} header h1,header h2{color:var(--paper)!important;font-family:'Archivo Black',sans-serif!important;letter-spacing:-.06em!important;text-transform:uppercase} header p,header span{color:#bfc7c8!important} header img{filter:grayscale(1)}
      main{width:min(1120px,100%)!important;max-width:none!important;margin:0 auto!important;padding:clamp(28px,5vw,64px) clamp(16px,5vw,60px) 76px!important}
      .lineup-hero{position:relative;isolation:isolate;overflow:hidden;min-height:clamp(250px,33vw,390px);display:flex;flex-direction:column;justify-content:flex-end;background:var(--red);color:var(--ink);border:2px solid var(--ink);border-radius:3px;padding:clamp(22px,5vw,58px);margin:0 0 30px;box-shadow:9px 9px 0 var(--ink);transform:rotate(-.35deg)}
      .lineup-hero:before{content:'90′';position:absolute;z-index:-1;right:-.04em;top:-.26em;font:clamp(9rem,27vw,24rem)/.9 'Archivo Black',sans-serif;letter-spacing:-.12em;color:rgba(19,25,35,.12)}
      .lineup-hero:after{content:'';position:absolute;z-index:-1;right:5%;top:12%;width:clamp(110px,21vw,240px);aspect-ratio:1;border:1px solid rgba(19,25,35,.45);border-radius:50%;box-shadow:0 0 0 20px rgba(19,25,35,.04),0 0 0 42px rgba(19,25,35,.04)}
      .lineup-kicker{display:flex;align-items:center;gap:10px;font:500 11px 'DM Mono',monospace;letter-spacing:.14em;text-transform:uppercase}.lineup-kicker:before{content:'●';color:var(--lime);font-size:17px;text-shadow:1px 1px var(--ink)}
      .lineup-hero h1{max-width:760px;margin:18px 0 12px;font:clamp(3.2rem,10vw,8.1rem)/.82 'Archivo Black',sans-serif;letter-spacing:-.085em;text-transform:uppercase}.lineup-hero h1 br{display:block}.lineup-hero p{max-width:480px;margin:0;font-size:clamp(14px,1.5vw,17px);font-weight:600;line-height:1.55}
      main section{background:#fbfaf5;border:1.5px solid var(--ink);border-radius:3px;padding:clamp(17px,3vw,30px);box-shadow:5px 5px 0 var(--ink)}main section+section{margin-top:18px}main section label{color:var(--ink)!important;font:500 10px 'DM Mono',monospace!important;letter-spacing:.12em!important;text-transform:uppercase}
      main section h2,main section h3{color:var(--ink)} main input,main select,main textarea{background:#fffdf7!important;border:1.5px solid var(--ink)!important;border-radius:2px!important;color:var(--ink)!important;box-shadow:3px 3px 0 var(--paper2)!important}main input:focus,main select:focus,main textarea:focus{outline:2px solid var(--red)!important;outline-offset:1px!important;box-shadow:3px 3px 0 var(--red)!important}
      main button{border-radius:2px!important;font-weight:800!important;transition:transform .16s ease,box-shadow .16s ease,background .16s ease!important}main button:not(:disabled):hover{transform:translate(-2px,-2px)!important;box-shadow:4px 4px 0 var(--ink)!important}
      main button[class*='bg-emerald-'],main button[class*='bg-[#176b45]']{background:var(--lime)!important;color:var(--ink)!important;border:1.5px solid var(--ink)!important;box-shadow:3px 3px 0 var(--ink)!important}main button[class*='bg-slate-900'],main button[class*='bg-slate-950']{background:var(--ink)!important;color:var(--paper)!important}
      main input,main textarea{font-size:16px!important}main [class*='rounded-3xl']{border-radius:3px!important}main [class*='rounded-2xl']{border-radius:3px!important}main [class*='rounded-xl']{border-radius:2px!important}
      footer{margin:0 clamp(16px,5vw,60px)!important;padding:20px 0!important;color:var(--ink)!important;border-color:var(--ink)!important;font:10px 'DM Mono',monospace!important;text-transform:uppercase;letter-spacing:.11em}
      @media(max-width:640px){header{height:66px;padding:0 16px!important}main{padding:26px 17px 58px!important}.lineup-hero{min-height:300px;padding:25px 20px;margin:2px 4px 28px;box-shadow:6px 6px 0 var(--ink)}.lineup-hero h1{font-size:clamp(3rem,14vw,5.4rem);max-width:100%;line-height:.83}.lineup-hero:after{right:-20px;top:15px}main section{padding:17px!important}main button{min-height:44px}footer{margin:0 17px!important}}
      
      .space-y-5>div:first-child{position:relative;overflow:hidden;background:var(--ink)!important;color:var(--paper)!important;border:2px solid var(--ink)!important;box-shadow:8px 8px 0 var(--red)!important;border-radius:3px!important}.space-y-5>div:first-child:after{content:'MATCH / 90';position:absolute;right:18px;top:16px;color:rgba(241,238,229,.13);font:clamp(2rem,7vw,5rem)/1 'Archivo Black',sans-serif;letter-spacing:-.08em;pointer-events:none}.space-y-5>div:first-child h1{color:var(--paper)!important;font-family:'Archivo Black',sans-serif!important;text-transform:uppercase;letter-spacing:-.07em!important}.space-y-5>div:first-child p{color:#c3c6c2!important}.space-y-5>div:first-child button{color:var(--lime)!important}.space-y-5>div:first-child [class*='text-emerald-']{color:var(--lime)!important}
      .space-y-5>section{background:var(--lime)!important;border:2px solid var(--ink)!important;box-shadow:5px 5px 0 var(--ink)!important;border-radius:3px!important}.space-y-5>section h2{font-family:'Archivo Black',sans-serif!important;text-transform:uppercase;letter-spacing:-.04em!important}.space-y-5>section [role='meter']{height:10px!important;border:1px solid var(--ink);background:var(--paper)!important}.space-y-5>section [role='meter']>div{background:var(--red)!important}
      .space-y-5>div.grid>section{position:relative;overflow:hidden;background:#fbfaf5!important;border:2px solid var(--ink)!important;border-radius:3px!important;box-shadow:7px 7px 0 var(--ink)!important}.space-y-5>div.grid>section:before{content:'';position:absolute;left:0;top:0;right:0;height:8px;background:var(--lime)}.space-y-5>div.grid>section:nth-child(2):before{background:var(--red)}.space-y-5>div.grid>section>div:first-child{padding-top:7px;border-color:var(--ink)!important;border-bottom-style:dashed!important}.space-y-5>div.grid>section>div.my-4{background:var(--ink)!important;border-radius:2px!important;color:var(--paper)!important}.space-y-5>div.grid>section>div.my-4 p:first-child{color:#c4c6bf!important}.space-y-5>div.grid>section>div.my-4 p:nth-child(2){color:var(--lime)!important;font-family:'Archivo Black',sans-serif!important}.space-y-5>div.grid>section>div.my-4 span{background:var(--paper)!important;color:var(--ink)!important}
      .space-y-5>div.grid>section>div.space-y-2{counter-reset:shirt}.space-y-5>div.grid>section>div.space-y-2>button{counter-increment:shirt;background:#fffdf7!important;border:1.5px solid var(--ink)!important;border-radius:2px!important;box-shadow:3px 3px 0 var(--paper2)!important;min-height:64px}.space-y-5>div.grid>section>div.space-y-2>button:before{content:counter(shirt,decimal-leading-zero);display:grid;place-items:center;align-self:stretch;width:34px;flex:0 0 34px;background:var(--lime);color:var(--ink);font:700 11px 'DM Mono',monospace;border-right:1px solid var(--ink);margin:-12px 0 -12px -12px}.space-y-5>div.grid>section:nth-child(2)>div.space-y-2>button:before{background:var(--red);color:white}.space-y-5>div.grid>section>div.space-y-2>button>span:first-child{border-radius:50%!important}.space-y-5>div.grid>section>div.space-y-2>button>span:last-child{background:var(--lime)!important;color:var(--ink)!important;border-radius:2px!important}.space-y-5>div.grid>section:nth-child(2)>div.space-y-2>button>span:last-child{background:#fee0d9!important}
      .space-y-5>div.grid>section>div.mt-4 span{font:500 9px 'DM Mono',monospace!important;text-transform:uppercase;border:1px solid var(--ink)!important;border-radius:2px!important}
      @media(max-width:640px){.space-y-5>div:first-child{padding:16px!important}.space-y-5>div:first-child:after{right:10px;top:8px;font-size:2.4rem}.space-y-5>div:first-child h1{font-size:clamp(2.4rem,11vw,4rem)!important;line-height:.92!important}.space-y-5>div.grid>section{box-shadow:5px 5px 0 var(--ink)!important}.space-y-5>div.grid>section>div.space-y-2>button:before{margin-left:-12px}}
      @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
    `}</style>
    <Header />
    <main className='flex-grow container mx-auto px-4 py-6 max-w-4xl'>
      {view === 'setup' && <section className='lineup-hero'><div className='lineup-kicker'>La previa empieza aquí · 01 / Matchday system</div><h1>Que ruede<br/>el balón.</h1><p>El grupo ya está hecho. Pega la lista, reparte el talento y que hable el césped.</p></section>}
      {view === 'setup' ? <SetupForm playersData={playersData} setPlayersData={setPlayersData} mode={mode} setMode={setMode} onStartRandom={handleStartRandom} onStartManual={handleStartManual} team1Color={team1Color} setTeam1Color={setTeam1Color} team2Color={team2Color} setTeam2Color={setTeam2Color}/> : <TeamView team1={team1} team2={team2} mode={mode} team1Color={team1Color} team2Color={team2Color} selectedPlayer={selectedPlayer} onPlayerClick={handlePlayerClick} onMovePlayer={movePlayer} onBack={handleBack} onShuffle={handleStartRandom}/>}
    </main>
    <footer>LineUp Pro · Hecho para el partido · {new Date().getFullYear()}</footer>
  </div>;
};
export default App;
