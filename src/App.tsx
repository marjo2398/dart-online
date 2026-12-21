import { Activity, ChevronLeft, ChevronRight, Globe, Monitor, Smartphone } from 'lucide-react';
import { Brand, RouteHint } from './components/Brand';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, LoaderCircle, Play, Target, Settings2 } from 'lucide-react';
import { api, messageFrom } from './api';
import Matches from './components/Matches';
import AnalysisLibrary from './components/Analysis';
import DartGame from './components/DartGame';
import Devices from './components/Devices';
import AppSettings from './components/AppSettings';
import GameSetup from './components/GameSetup';
import Profiles from './components/Profiles';
import { phaseNames } from './components/MatchManagement';
import WriteStatus, { useWriteState } from './components/WriteStatus';
import type { DashboardData, GameSnapshot } from './types';

type Page = 'stats' | 'home' | 'setup' | 'games' | 'profiles' | 'connections' | 'settings';
export default function App() {
  const [start,setStart] = useState(501);
  const [tv,setTv] = useState(false);
  const [preview,setPreview] = useState<GameSnapshot|null>(null);
  const [booting, setBooting] = useState(true);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [currentGame, setCurrentGame] = useState<GameSnapshot | null>(null);
  const [page, setPage] = useState<Page>('home');
  const [statsPlayer, setStatsPlayer] = useState<number | null>();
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
  const navigate = (next: Page, playerId?: number | null) => {
    if (next === 'stats') setStatsPlayer(playerId);
    setPage(next);
    setError(null);
    window.scrollTo(0, 0);
    void locked(refreshDashboard);
  };
  const exitGame = async () => { setTv(false); navigationRef.current++; await refreshDashboard(); window.history.replaceState(null, '', window.location.pathname + window.location.search); setCurrentGame(null); setPage('games'); };
  const resume = dashboard?.active_games[0];
  const lastIndex = useRef('');
  const [syncVersion,setSyncVersion] = useState(0);
  useEffect(() => {
    if (currentGame || booting || !['home','profiles','stats','games','setup'].includes(page)) return;
    let running = false;
    const controller = new AbortController();
    const update = async () => {
      if (running || document.hidden || busyRef.current || document.querySelector('.pd-editor,.pd-create')) return;
      running = true;
      try {
        const revision = JSON.stringify(await api.syncIndex(controller.signal));
        if (controller.signal.aborted) return;
        if (lastIndex.current && lastIndex.current !== revision) {
          const fresh = await api.dashboard();
          if (controller.signal.aborted || busyRef.current || document.querySelector('.pd-editor,.pd-create')) return;
          setDashboard(fresh);
          setSyncVersion(n=>n+1);
        }
        lastIndex.current = revision;
      } catch { /* Leave the last confirmed view in place during network loss. */ }
      finally { running = false; }
    };
    void update();
    const timer = window.setInterval(update,5000);
    document.addEventListener('visibilitychange',update);
    window.addEventListener('online',update);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange',update);
      window.removeEventListener('online',update);
    };
  },[page,currentGame,booting]);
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
  if (page === 'settings') return <main><AppSettings onBack={() => navigate('home')} backLabel="Wróć na start" /></main>;
  const subpage = !home && page !== 'setup';
  const footer = (
    <footer className="pd-footer"><span><Globe/>Panel publiczny · Bez logowania</span>
      {resume && <button onClick={()=>openGame(resume.id,true)} disabled={busy}><Monitor/>Tryb TV</button>}
      <button onClick={()=>navigate('connections')}><Smartphone/>Połącz telefon</button>
    </footer>
  );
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
    <div className={home ? 'pd-home' : subpage ? 'pd-pages' : 'dashboard-layout'}>{errorNotice}<WriteStatus compact={home || subpage} onRecovered={refreshDashboard} onAuthError={e => setError(messageFrom(e))} />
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
      </>}
      {page === 'stats' && <AnalysisLibrary syncVersion={syncVersion} selectedPlayer={statsPlayer} onOpenGame={openGame}
        defaultPlayer={dashboard.history.find(g => !g.decision)?.player1.id ?? dashboard.players[0]?.id} />}
      {page === 'setup' && <><button className="button button-ghost back-link" onClick={() => navigate('home')}><ArrowLeft />Start</button>{dashboard.players.length < 2 && <section className="panel"><p>Do nowej gry potrzebujesz dwóch aktywnych profili.</p><button className="button button-primary" onClick={() => navigate('profiles')}>Dodaj graczy</button></section>}<GameSetup start={start} players={dashboard.players} templates={dashboard.templates} busy={writesBlocked} run={locked} onCreated={openSnapshot} refresh={refreshDashboard} /></>}
      {page === 'games' && <Matches syncVersion={syncVersion} players={dashboard.players} games={dashboard.active_games} busy={writesBlocked} onNew={() => navigate('setup')} onOpen={openGame} onDelete={deleteGame} />}
      {page === 'profiles' && <Profiles syncVersion={syncVersion} initialSelected={profile} refreshDashboard={refreshDashboard}
        onStatistics={id => navigate('stats', id)} />}
      {page === 'connections' && <Devices />}
    </div>
    {(home || subpage) && footer}
  </main>;
}
