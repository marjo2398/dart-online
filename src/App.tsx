import { Activity, ChevronLeft, ChevronRight, Globe, Monitor, Smartphone } from 'lucide-react';
import { Brand, RouteHint } from './components/Brand';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, LoaderCircle, Play, Plus, RotateCcw, Target, Trash2, Settings2 } from 'lucide-react';
import { api, messageFrom } from './api';
import { originLabel } from './presentation';
import DartGame from './components/DartGame';
import Devices from './components/Devices';
import AppSettings from './components/AppSettings';
import GameSetup from './components/GameSetup';
import Profiles from './components/Profiles';
import { phaseNames } from './components/MatchManagement';
import WriteStatus, { useWriteState } from './components/WriteStatus';
import type { DashboardData, GameSnapshot, GameSummary } from './types';

type Page = 'stats' | 'home' | 'setup' | 'games' | 'profiles' | 'connections' | 'settings';
function GameCard({ game, busy, onResume, onDelete }: { game: GameSummary; busy: boolean; onResume: (id: number) => Promise<void>; onDelete: (id: number) => Promise<void> }) {
  return <article className="game-card">
    <div className="game-card-score"><div><strong>{game.player1.name}</strong><span>{game.player1.remaining}</span></div>
      <b>{game.config.match.unit === 'sets' ? game.player1.sets : game.player1.legs} : {game.config.match.unit === 'sets' ? game.player2.sets : game.player2.legs}<small>{game.config.match.unit === 'sets' ? 'sety' : 'legi'}</small></b>
      <div><strong>{game.player2.name}</strong><span>{game.player2.remaining}</span></div></div>
    <div className="game-card-meta"><span>{game.format_description}</span><span>{phaseNames[game.operation_state]} · leg {game.current_leg} · {game.visit_count} wizyt</span><span>{originLabel(game)}</span></div>
    <div className="game-card-actions"><button className="button button-primary" disabled={busy} onClick={() => onResume(game.id)}><RotateCcw aria-hidden="true" />{game.origin?.read_only ? 'Otwórz archiwum' : 'Wznów'}</button>
      <button className="button button-danger-ghost button-icon" disabled={busy || game.visit_count > 0 || game.origin?.read_only} onClick={() => onDelete(game.id)} title="Usuń wyłącznie pusty mecz" aria-label={`Usuń pusty mecz ${game.player1.name} kontra ${game.player2.name}`}><Trash2 aria-hidden="true" /></button></div>
  </article>;
}
export default function App() {
  const [start,setStart] = useState(501);
  const [tv,setTv] = useState(false);
  const [preview,setPreview] = useState<GameSnapshot|null>(null);
  const [booting, setBooting] = useState(true);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [currentGame, setCurrentGame] = useState<GameSnapshot | null>(null);
  const [page, setPage] = useState<Page>('home');
  const [profile,setProfile]=useState<number|null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const writeState = useWriteState(); const busyRef = useRef(false);
  const navigationRef = useRef(0); const bootRef = useRef(0);
  const refreshDashboard = async () => setDashboard(await api.dashboard());
  const locked = async (operation: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(null);
    try { await operation(); } catch (caught) { setError(messageFrom(caught)); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const restoreLocation = async () => {
    const generation = ++navigationRef.current;
    const id = Number(new URLSearchParams(window.location.hash.slice(1)).get('game'));
    const playerId=Number(new URLSearchParams(window.location.hash.slice(1)).get('profile'));
    if(Number.isSafeInteger(playerId)&&playerId>0){setProfile(playerId);setPage('profiles');}
    if (Number.isSafeInteger(id) && id > 0) {
      const game = await api.game(id);
      if (generation === navigationRef.current) setCurrentGame(game);
    } else if (generation === navigationRef.current) setCurrentGame(null);
  };
  const boot = async () => {
    const generation = ++bootRef.current;
    setBooting(true); setError(null);
    try {
      const session = await api.session();
      if (session.access !== 'public') throw new Error('Serwer wymaga aktualizacji obsługi publicznego WWW.');
      if (generation !== bootRef.current) return;
      const data = await api.dashboard();
      if (generation !== bootRef.current) return;
      setDashboard(data);
      await restoreLocation();
    } catch (caught) { if (generation === bootRef.current) setError(messageFrom(caught)); }
    finally { if (generation === bootRef.current) setBooting(false); }
  };
  useEffect(() => {
    void boot();
    const navigateHash = () => { setCurrentGame(null); void locked(restoreLocation); };
    window.addEventListener('hashchange',navigateHash);
    return () => { bootRef.current++; navigationRef.current++; window.removeEventListener('hashchange',navigateHash); };
  }, []);
  const openSnapshot = (snapshot: GameSnapshot) => { navigationRef.current++; window.history.replaceState(null, '', `#game=${snapshot.game.id}`); setCurrentGame(snapshot); };
  const openGame = (id: number, asTv=false) => locked(async () => {
    const snapshot = await api.game(id);
    setTv(asTv);
    openSnapshot(snapshot);
  });
  const deleteGame = (id: number) => {
    if (!window.confirm('Usunąć pusty mecz? Historia zapisanych wizyt jest chroniona.')) return Promise.resolve();
    return locked(async () => { const game = await api.game(id); await api.deleteGame(id, game.game.revision); await refreshDashboard(); });
  };
  const navigate = (next: Page) => { setPage(next); setError(null); void locked(refreshDashboard); };
  const exitGame = async () => { setTv(false); navigationRef.current++; await refreshDashboard(); window.history.replaceState(null, '', window.location.pathname + window.location.search); setCurrentGame(null); setPage('games'); };
  const resume = dashboard?.active_games[0];
  useEffect(() => {
    if (page !== 'home' || !resume || currentGame) return;
    let live = true;
    let controller: AbortController | undefined;
    setPreview(null);
    const update = () => {
      controller?.abort();
      if (document.hidden) return;
      controller = new AbortController();
      const { signal } = controller;
      api.game(resume.id, signal).then(game => {
        if (!live || signal.aborted) return;
        if (game.game.status==='finished') return refreshDashboard();
        setPreview(game);
      }).catch(() => { if (live && !signal.aborted) setPreview(null); });
    };
    update();
    document.addEventListener('visibilitychange',update);
    return () => { live = false; controller?.abort(); document.removeEventListener('visibilitychange',update); };
  }, [page, resume, currentGame]);
  if (booting) return <main className="center-screen"><LoaderCircle className="spinner" aria-hidden="true" /><p>Łączenie z PASZE DARTS…</p></main>;
  if (currentGame) return <DartGame initialTv={tv} key={currentGame.game.id} initialSnapshot={currentGame} onRematch={openSnapshot} onExit={exitGame} />;
  const errorNotice = error && <div className="error-notice" role="alert"><AlertTriangle aria-hidden="true" /><span>{error}</span><button onClick={() => setError(null)} aria-label="Zamknij komunikat">×</button></div>;
  if (!dashboard) return <main className="center-screen"><Target /><h1>PASZE DARTS</h1>{errorNotice}<button className="button button-primary" onClick={() => void boot()}>Połącz ponownie</button></main>;
  const writesBlocked = busy || writeState === 'unknown' || writeState === 'pending';
  const choices = [301,501,701];
  const offset = choices.indexOf(start);
  const shift = (delta:number) => setStart(choices[(choices.indexOf(start)+delta+3)%3]);
  const home = page==='home';
  const labels = {home:'Start', games:'Mecze', profiles:'Gracze', stats:'Statystyki', connections:'Połączenia'};
  const live = preview?.game.id===resume?.id && preview?.game.status==='active' ? preview : null;
  const game = live?.game ?? resume;
  return <main className="app-shell pd-app">
    <header className="pd-header">
      <Brand/>
      <nav aria-label="Nawigacja aplikacji">
        {Object.entries(labels).map(([id,label])=><button key={id} disabled={busy} aria-current={page===id?'page':undefined} onClick={()=>navigate(id as Page)}>{label}</button>)}
      </nav>
      <span className="pd-online">{error?'Sprawdź połączenie':'Online'}</span>
      <button aria-label="Ustawienia aplikacji" onClick={()=>navigate('settings')}><Settings2/></button>
    </header>
    <div className={home?'pd-home':'dashboard-layout'}>{errorNotice}<WriteStatus compact={home} onRecovered={refreshDashboard} onAuthError={e => setError(messageFrom(e))} />
      {home && <>
        <section className="pd-hero">
          <div className="pd-picker">
            <h1>Punkty startowe</h1>
            <div className="pd-options">
              <button aria-label="Poprzedni format" onClick={()=>shift(-1)}><ChevronLeft/></button>
              {[choices[(offset+2)%3],start,choices[(offset+1)%3]].map(n=><button key={n} aria-pressed={start===n} onClick={()=>setStart(n)}>{n}</button>)}
              <button aria-label="Następny format" onClick={()=>shift(1)}><ChevronRight/></button>
            </div>
            <button className="pd-rules" onClick={()=>navigate('setup')}>Double out · Do 2 wygranych legów <Settings2/></button>
            <button className="pd-go" onClick={()=>navigate('setup')}>Wybierz graczy <span>→</span></button>
          </div>
        </section>
        <section className="pd-current">
          <div className="pd-between"><h2>Aktywny mecz</h2><button onClick={()=>navigate('games')}>Zobacz wszystkie →</button></div>
          {game && resume ? <article>
            <div className="pd-between"><b>{game.starting_score} · Leg {game.current_leg}</b><span><Activity/>{game.operation_state==='playing'?'W grze':phaseNames[game.operation_state]}</span></div>
            <div className="pd-row"><span/>{game.config.match.unit==='sets'?'Sety':'Legi'}<span>Pozostało</span></div>
            {(live?.players ?? [resume.player1,resume.player2]).map(p=>{
              const active=game.operation_state==='playing'&&p.id===game.current_player_id;
              return <div key={p.id} className={'pd-row pd-player'+(active?' on':'')}>
                <div><strong>{p.name}</strong>
                  {active && live && p.remaining<=170 && live.profile_preferences?.[p.id]?.hints_enabled!==false && <RouteHint key={live.game.revision} snapshot={live}/>}
                </div>
                <b>{game.config.match.unit==='sets'?p.sets:p.legs}</b><b>{p.remaining}</b>
              </div>;
            })}
            <button className="pd-resume" disabled={writesBlocked} onClick={()=>openGame(game.id)}><Play/>Wznów mecz</button>
          </article> : <p className="muted">Brak aktywnych meczów. Wybierz graczy, by rozpocząć.</p>}
        </section>
        <footer className="pd-footer"><span><Globe/>Panel publiczny · Bez logowania</span>
          {game && <button onClick={()=>openGame(game.id,true)} disabled={busy}><Monitor/>Tryb TV</button>}
          <button onClick={()=>navigate('connections')}><Smartphone/>Połącz telefon</button>
        </footer>
      </>}
      {page==='stats' && <Profiles view="stats" refreshDashboard={refreshDashboard} onOpenGame={openGame}/>}
      {page!=='setup'&&!home&&<button className="button button-primary pd-new" onClick={()=>navigate('setup')}><Plus/>Nowa gra</button>}
      {page === 'setup' && <><button className="button button-ghost back-link" onClick={() => navigate('home')}><ArrowLeft />Start</button>{dashboard.players.length < 2 && <section className="panel"><p>Do nowej gry potrzebujesz dwóch aktywnych profili.</p><button className="button button-primary" onClick={() => navigate('profiles')}>Dodaj graczy</button></section>}<GameSetup start={start} players={dashboard.players} templates={dashboard.templates} busy={writesBlocked} run={locked} onCreated={openSnapshot} refresh={refreshDashboard} /></>}
      {page === 'games' && <><section className="panel"><div className="section-heading"><h2>Wznów grę</h2><span className="counter">{dashboard.active_games.length}</span></div>{dashboard.active_games.length ? <div className="game-list">{dashboard.active_games.map(game => <GameCard key={game.id} game={game} busy={writesBlocked} onResume={openGame} onDelete={deleteGame} />)}</div> : <p className="muted">Brak aktywnych meczów. Zakończone znajdziesz w historii poniżej.</p>}</section><Profiles view="history" refreshDashboard={refreshDashboard} onOpenGame={openGame} /></>}
      {page === 'profiles' && <Profiles initialSelected={profile} refreshDashboard={refreshDashboard} onOpenGame={openGame} />}
      {page === 'settings' && <AppSettings/>}
      {page === 'connections' && <><section className="panel"><h1>Połączenia z APK</h1><p>Przeglądarka działa publicznie. APK i urządzenia nadal wymagają własnej autoryzacji lub kodu z odpowiednią rolą. Kamera wyłącznie proponuje wynik.</p><p>Udostępnij mecz na telefonie i potwierdź przekazanie prowadzenia serwerowi. Synchronizacja zakończonego archiwum udostępnia historię do odczytu.</p></section><Devices /></>}
    </div>
  </main>;
}
