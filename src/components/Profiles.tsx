import { Avatar, AvatarInput } from './Avatar';
import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronRight, Crosshair, Hand, Pencil, Plus, Settings, Settings2, Target } from 'lucide-react';
import { api, messageFrom } from '../api';
import type { AnalysisMetrics, Equipment, MergePreview, Player, ProfileDetail } from '../types';
import { dateLabel, allFormats } from './Analysis';
import { PageTitle, PlayerSearch, averageLabel } from './DashboardUi';
import { useWriteState } from './WriteStatus';

interface ProfilesProps {
  syncVersion: number;
  refreshDashboard: () => Promise<void>;
  onStatistics: (id: number | null) => void;
  initialSelected: number | null;
}

export default function Profiles({ syncVersion, refreshDashboard, onStatistics, initialSelected }: ProfilesProps) {
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [selected, setSelected] = useState(initialSelected);
  const [query, setQuery] = useState('');
  const [archive, setArchive] = useState(false);
  const [guests, setGuests] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [guest, setGuest] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const writes = useWriteState();
  const disabled = busy || writes === 'unknown' || writes === 'pending';

  useEffect(() => {
    let live = true;
    api.profiles().then(result => {
      if (!live) return;
      setPlayers(result.players);
      const initial = result.players.find(p => p.id === initialSelected);
      if (initial) setArchive(initial.archived);
      setSelected(initial?.id ?? null);
    }).catch(e => { if (live) setError(messageFrom(e)); });
    return () => { live = false; };
  }, [initialSelected]);

  useEffect(() => {
    if (!syncVersion) return;
    let live=true;
    api.profiles().then(result=>{
      if (live && !document.querySelector('.pd-editor')) setPlayers(result.players);
    }).catch(e=>{ if(live) setError(messageFrom(e)); });
    return ()=>{live=false;};
  },[syncVersion]);

  const run = async (operation: () => Promise<unknown>, refreshAfter = true) => {
    if (disabled) return;
    setBusy(true);
    setError('');
    try {
      await operation();
      if (refreshAfter) {
        setPlayers((await api.profiles()).players);
        await refreshDashboard();
      }
    } catch (e) { setError(messageFrom(e)); }
    finally { setBusy(false); }
  };

  const term = query.trim().toLocaleLowerCase('pl-PL');
  const filtered = (players ?? []).filter(p => p.archived === archive && (!guests || p.is_guest) &&
    [p.name, p.nickname, p.club].some(field => field?.toLocaleLowerCase('pl-PL').includes(term)));
  const current = filtered.find(p => p.id === selected) ?? filtered[0];

  return <>
    <PageTitle title="Gracze">
      <button className="pd-primary" aria-expanded={adding} disabled={disabled}
        onClick={() => setAdding(!adding)}><Plus />Dodaj gracza</button>
    </PageTitle>
    {error && <p role="alert">{error}</p>}
    {adding && <form className="pd-surface pd-create" onSubmit={event => {
      event.preventDefault();
      void run(async () => {
        const created = await api.createPlayer(name, guest);
        setName(''); setGuest(false); setQuery(''); setGuests(false);
        setArchive(false); setSelected(created.id); setAdding(false);
      });
    }}>
      <p>Profile są publiczne. Archiwizacja zachowuje historię rozgrywek.</p>
      <label>Nowy zawodnik<input autoFocus required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></label>
      <label><input type="checkbox" checked={guest} onChange={e => setGuest(e.target.checked)} /> Gość (bez konta)</label>
      <button className="button button-primary" disabled={disabled || !name.trim()}>Dodaj profil</button>
      <button className="button button-secondary" type="button" disabled={busy} onClick={() => setAdding(false)}>Anuluj</button>
    </form>}
    <div className="pd-profiles">
      <section aria-label="Lista graczy">
        <PlayerSearch value={query} onChange={setQuery} />
        <div className="pd-tabs">
          <button aria-pressed={!archive} onClick={() => setArchive(false)}>Aktywni</button>
          <button aria-pressed={archive} onClick={() => setArchive(true)}>Archiwum</button>
          {players?.some(p => p.is_guest) && <button aria-pressed={guests} onClick={() => setGuests(!guests)}>Goście</button>}
        </div>
        <div className="pd-roster">
          {filtered.map(p => <button key={p.id} disabled={busy} aria-pressed={current?.id === p.id}
            onClick={() => setSelected(p.id)} title={'Profil #' + p.id}>
            <span><Avatar player={p} />{p.name}{p.is_guest && <small> · gość</small>}{!!p.merged_into && <small> → #{p.merged_into}</small>}</span>
            <ChevronRight />
          </button>)}
        </div>
        {!current && !error && <p className="pd-empty">{players ? 'Brak graczy w tym widoku.' : 'Wczytywanie graczy…'}</p>}
      </section>
      {current && players && <ProfileCard key={current.id + ':' + current.profile_revision}
        id={current.id} players={players} disabled={disabled} onStatistics={onStatistics} run={run}
        selectTarget={id => {
          setQuery(''); setGuests(false); setArchive(!!players.find(p => p.id === id)?.archived); setSelected(id);
        }} />}
    </div>
    {!current && players && <button className="pd-link" onClick={() => onStatistics(null)}>Analiza wszystkich profili <ArrowUpRight /></button>}
  </>;
}

function ProfileCard({ id, players, disabled, run, onStatistics, selectTarget }: {
  id: number;
  players: Player[];
  disabled: boolean;
  run: (operation: () => Promise<unknown>, refresh?: boolean) => Promise<void>;
  onStatistics: ProfilesProps['onStatistics'];
  selectTarget: (id: number) => void;
}) {
  const [detail, setDetail] = useState<ProfileDetail | null>(null);
  const [draft, setDraft] = useState<Player | null>(null);
  const [metrics, setMetrics] = useState<AnalysisMetrics | null | undefined>();
  const [error, setError] = useState('');
  const [loadingPhoto,setLoadingPhoto] = useState(false);
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const [merge, setMerge] = useState<MergePreview | null>(null);
  const [gear, setGear] = useState<Partial<Equipment>>({ name: '', weight: null, notes: '', archived: 0 });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const failed = (e: unknown) => { if (!signal.aborted) setError(messageFrom(e)); };
    api.profile(id, signal).then(result => {
      if (signal.aborted) return;
      setDetail(result); setDraft(result.player);
    }).catch(failed);
    api.analysis({ ...allFormats, player_id: String(id) }, signal).then(result => {
      if (!signal.aborted) setMetrics(result.players[0]?.metrics ?? null);
    }).catch(failed);
    return () => controller.abort();
  }, [id, players]);

  if (!draft || !detail) return error ? <p role="alert">{error}</p> : <p role="status">Wczytywanie profilu…</p>;
  const set = (key: keyof Player, value: unknown) => setDraft(prev => prev && ({ ...prev, [key]: value }));
  const player = detail.player;
  const hand = ({right:'Prawa', left:'Lewa', both:'Obie'} as Record<string, string>)[player.throwing_hand ?? ''];
  return <section className="pd-surface pd-profile" aria-label="Profil gracza">
    <div className="pd-between">
      <h2><Avatar player={player} />{player.name}</h2>
      {!player.merged_into && <button className="pd-outline" disabled={loadingPhoto} aria-expanded={editing}
        onClick={() => { setEditing(!editing); setDraft(player); }}><Pencil />{editing ? 'Anuluj' : 'Edytuj profil'}</button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {editing && <div className="pd-editor">
      <p>Zmiany w profilu są widoczne dla wszystkich użytkowników panelu.</p>
      <form onSubmit={e=>{e.preventDefault();if(!loadingPhoto)void run(async () => { await api.saveProfile(draft); setEditing(false); });}}>
        <AvatarInput player={draft} loading={loadingPhoto} setLoading={setLoadingPhoto} change={image=>set('avatar',image)} />
        <div className="analysis-filters">
        {([['name','Nazwa wyświetlana',40],['nickname','Pseudonim',120],['club','Klub / drużyna (metadane)',160]] as const).map(([key,label,max])=><label key={key}>{label}<input value={draft[key]??''} maxLength={max} required={key==='name'} onChange={e=>set(key,e.target.value)}/></label>)}
        <label>Ręka rzucająca<select value={draft.throwing_hand??''} onChange={e=>set('throwing_hand',e.target.value||null)}>{[['','Brak danych'],['right','Prawa'],['left','Lewa'],['both','Obie']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Preferowany double<select value={draft.preferred_double??''} onChange={e=>set('preferred_double',e.target.value||null)}><option value="">Brak ustawienia</option>{Array.from({length:20},(_,i)=>`D${i+1}`).concat('50').map(v=><option key={v}>{v}</option>)}</select></label>
        <label>Podpowiedzi<select value={draft.hints_enabled===null?'':String(draft.hints_enabled)} onChange={e=>set('hints_enabled',e.target.value===''?null:e.target.value==='true')}><option value="">Brak ustawienia (wyłączone)</option><option value="false">Wyłączone</option><option value="true">Włączone</option></select></label><label><input type="checkbox" checked={draft.is_guest} onChange={e=>set('is_guest',e.target.checked)}/> Gość — odznacz, aby przekształcić w trwały profil</label><label>Notatka<textarea maxLength={1000} value={draft.notes??''} onChange={e=>set('notes',e.target.value)}/></label>
      </div><button className="button button-primary" disabled={disabled || loadingPhoto}>Zapisz profil</button></form>
    </div>}
    <dl className="pd-numbers" aria-label="Zakończone mecze we wszystkich formatach">
      <div><dt>Mecze</dt><dd>{metrics === undefined ? '—' : metrics?.games ?? 0}</dd></div>
      <div><dt>Wygrane</dt><dd>{metrics === undefined ? '—' : metrics?.wins ?? 0}</dd></div>
      <div><dt>Średnia 3</dt><dd>{averageLabel(metrics?.average3)}</dd></div>
    </dl>
    <button className="pd-link pd-full" onClick={() => onStatistics(detail.canonical_id)}>Pełne statystyki <ArrowUpRight /></button>
    {player.merged_into ? <p>Ten profil jest aliasem. Zachowano historię ID #{id}.
      <button className="pd-link" onClick={() => selectTarget(detail.canonical_id)}>Otwórz profil #{detail.canonical_id}</button></p> : <>
      <dl className="pd-attributes">
        {player.nickname && <div><dt>Pseudonim</dt><dd>{player.nickname}</dd></div>}
        {player.club && <div><dt>Klub</dt><dd>{player.club}</dd></div>}
        {player.notes && <div><dt>Notatka</dt><dd>{player.notes}</dd></div>}
        <div><dt><Hand />Ręka rzucająca</dt><dd>{hand ?? 'Brak danych'}</dd></div>
        <div><dt><Crosshair />Ulubiony double</dt><dd>{player.preferred_double || '—'}</dd></div>
        <div><dt><Settings2 />Podpowiedzi zejść</dt><dd>{player.hints_enabled ? 'Włączone' : 'Wyłączone'}</dd></div>
      </dl>
      <details className="pd-fold"><summary><Target />Zestawy lotek</summary><p>Zmiana nazwy lub archiwizacja zestawu zachowuje przypisania i zapisaną nazwę w meczu.</p>{detail.equipment.map(g=><button className="button button-secondary" key={g.id} onClick={()=>setGear({...g})}>#{g.id} {g.name}{g.archived?' (archiwalny)':''}</button>)}<button className="button button-secondary" onClick={()=>setGear({name:'',weight:null,notes:'',archived:0})}>Nowy zestaw</button><form onSubmit={e=>{e.preventDefault();void run(async()=>{await api.equipment(draft.id,gear);setGear({name:'',weight:null,notes:'',archived:0});});}}><div className="analysis-filters"><label>Nazwa zestawu<input required maxLength={120} value={gear.name??''} onChange={e=>setGear({...gear,name:e.target.value})}/></label><label>Masa (g, opcjonalnie)<input type="number" min={1} max={100} step="0.1" value={gear.weight??''} onChange={e=>setGear({...gear,weight:e.target.value===''?null:Number(e.target.value)})}/></label><label>Notatka zestawu<textarea value={gear.notes??''} onChange={e=>setGear({...gear,notes:e.target.value})}/></label><label><input type="checkbox" checked={!!gear.archived} onChange={e=>setGear({...gear,archived:e.target.checked?1:0})}/> Archiwalny zestaw</label></div><button className="button button-secondary" disabled={disabled}>Zapisz zestaw</button></form></details>
      <details className="pd-fold">
        <summary><Settings />Zarządzanie profilem</summary>
        <button className="pd-link" onClick={() => onStatistics(null)}>Analiza wszystkich profili <ArrowUpRight /></button>
        <p>Profil publiczny #{id} · {dateLabel(player.created_at)} · Aliasy analizy {detail.alias_ids.join(', ')}</p>
        <p>Archiwizacja zachowuje historię rozgrywek.</p>
        <button className="button button-secondary" disabled={disabled} onClick={()=>run(()=>api.archiveProfile(detail.player,!detail.player.archived))}>{detail.player.archived?'Przywróć profil':'Zarchiwizuj profil'}</button>
        <details><summary>Połącz duplikat z profilem docelowym</summary><p>Ten profil #{draft.id} stanie się trwałym aliasem wybranego celu. Aktywny mecz lub spotkanie obu osób blokuje scalenie. Nie przepisujemy uczestników dawnych meczów.</p><label>Profil docelowy<select value={target} onChange={e=>{setTarget(e.target.value);setMerge(null);}}><option value="">Wybierz cel</option>{players.filter(p=>p.id!==draft.id&&!p.merged_into).map(p=><option key={p.id} value={p.id}>{p.name} #{p.id}</option>)}</select></label><label>Uzasadnienie scalenia<input value={reason} maxLength={1000} onChange={e=>{setReason(e.target.value);setMerge(null);}}/></label><button className="button button-secondary" disabled={disabled||!target||!reason.trim()} onClick={()=>run(async()=>setMerge(await api.mergePreview(draft.id,Number(target),reason)),false)}>Przygotuj podgląd scalenia</button>
        {merge&&<div className="merge-preview"><p>Źródło #{draft.id} → cel #{target}. Mecze: {merge.games}, wizyty: {merge.visits} (także wycofane), zapisane lotki: {merge.darts}.</p>{merge.conflicts.map((c,i)=><p key={i}>Mecz #{c.game_id}: {c.reason}</p>)}<button className="button button-primary" disabled={disabled||!merge.can_apply} onClick={()=>run(async()=>{await api.mergeProfiles(draft.id,Number(target),reason,merge.preview_token);setMerge(null);})}>Potwierdzam pokazane połączenie profili</button><button className="button button-secondary" onClick={()=>setMerge(null)}>Anuluj podgląd scalenia</button></div>}</details>
      </details>
    </>}
    {detail.merges.length>0&&<details><summary>Ślad połączeń</summary>{detail.merges.map((m,i)=><p key={i}>#{m.source_id} → #{m.target_id}: {m.reason} · {dateLabel(m.created_at)}</p>)}</details>}
  </section>;
}
