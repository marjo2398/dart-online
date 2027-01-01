import { Avatar } from './Avatar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DetailHeader } from './Brand';
import { Activity, BookOpen, ChartNoAxesCombined, FileText, History, Info, Printer, RefreshCw, ArrowUpRight, Calendar, ChevronDown, Download, Layers, Settings2, UserRound } from 'lucide-react';
import { PageTitle, PlayerSearch, averageLabel } from './DashboardUi';
import ScoreCharts from './ScoreCharts';
import { api, downloadAnalysis, messageFrom } from '../api';
import type { AnalysisFilters, AnalysisMetrics, AnalysisPackage, HistoryPage, MetricRecord, Player, PlayerAnalysis } from '../types';
import { decisionNames, phaseNames } from './MatchManagement';
import { originLabel } from '../presentation';
import { periodStart, readFilters, readPreferences, saveFilters, usePreferences } from '../preferences';

export const defaultFilters:AnalysisFilters={from:'',to:'',player_id:'',opponent:'',start:'501',in:'straight',out:'double',unit:'legs',status:'completed',recording:'all',completeness:'all',kind:'all',venue:'',equipment_id:'',q:''};
export const allFormats: AnalysisFilters = { ...defaultFilters, start: 'all', in: 'all', out: 'all', unit: 'all' };
const dateFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'short', timeStyle: 'short' });
const dayFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric' });
export function dateLabel(value: string, format = dateFormat) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Brak daty' : format.format(date);
}
const number=(v:number | null, digits=2)=>v===null || v===undefined?'Brak danych':v.toLocaleString('pl-PL',{maximumFractionDigits:digits});

function ExportButtons({filters}:{filters:AnalysisFilters}) {
  const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
  const save=async(format:'json'|'csv',dataset:string)=>{if(busy)return;setBusy(true);setError('');try{await downloadAnalysis(filters,format,dataset);}catch(e){setError(messageFrom(e));}finally{setBusy(false);}};
  return <div className="export-buttons no-print">{[['Arkusz wyników','csv','summary'],['Arkusz wizyt','csv','visits'],['Arkusz lotek','csv','darts'],['Pełna historia','json','summary']].map(([label,format,set])=><button key={label} className="button button-secondary" disabled={busy} onClick={()=>save(format as 'json'|'csv',set)}>{label}</button>)}{error&&<p role="alert">{error}</p>}</div>;
}

function RecordLink({record,onMatch}:{record:MetricRecord | null;onMatch:(id:number)=>void}) {
  return record===null?<span>Brak danych</span>:<button className="text-link" onClick={()=>onMatch(record.game_id)}>{number(record.value)} · mecz #{record.game_id}</button>;
}

function Counts({values}:{values:Record<string,number>}) { return <table><thead><tr><th>Kategoria</th><th>Liczba</th></tr></thead><tbody>{Object.entries(values).sort(([a],[b])=>parseInt(a)-parseInt(b)).map(([k,v])=><tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>; }

function MetricDefinitions({report=false}:{report?:boolean}){const prefs=usePreferences();const [open,setOpen]=useState(prefs.definitions);return <details className={report?"pd-block":undefined} open={open} onToggle={e=>setOpen(e.currentTarget.open)}><summary>{report?<><BookOpen />Definicje wskaźników<ChevronDown /></>:"Definicje i brakujące dane"}</summary><p>AVG3 = 3 × punkty / faktyczne lotki. Bust daje 0 punktów. First-nine wymaga dziewięciu znanych lotek w legu. Brak danych nie oznacza 0. Checkout z prób lotką uwzględnia wyłącznie jawne deklaracje; checkout z wizyt używa pełnych wizyt z matematyczną możliwością zejścia. Możliwość nie dowodzi zamiaru. Brak mianownika oznacza „nie dotyczy” lub brak próby, a nie 0%. Sum wizyt nie rozbijamy na fikcyjne pola. Anulowane i wyłączone mecze są poza punktowaniem; decyzje administracyjne są osobno od bilansu normalnej gry.</p></details>;}

export function SummaryComparison({players}:{players:PlayerAnalysis[]}){
  const value = (n:number|null)=>n===null?'—':number(n);
  const rows:[string,(m:AnalysisMetrics)=>string][]=[
    ['Średnia na 3 lotki',m=>value(m.average3)],
    ['Pierwsze 9 lotek',m=>value(m.first9)],
    ['Checkouty',m=>String(m.checkouts)],
    ['Skuteczność checkoutów',m=>m.checkout_attempt_pct===null?'—':number(m.checkout_attempt_pct)+'%'],
    ['Wizyty z możliwością zejścia',m=>String(m.opportunities)],
    ['Skuteczność wizyt',m=>m.opportunities?number(m.checkout_visit_pct)+'%':'Nie dotyczy'],
    ['Rzuty 180',m=>String(m.bands['180']??0)],
    ['Najlepszy leg',m=>m.best_leg?String(m.best_leg.value)+' lotek':'—'],
  ];
  return <div className="summary-comparison">
    <h2>Porównanie zawodników</h2>
    <table><thead><tr><th>Wskaźnik</th>{players.map(p=><th key={p.player.id}>
      <a href={'#profile='+p.player.id}>{p.player.name} <ArrowUpRight /></a>
    </th>)}</tr></thead>
    <tbody>{rows.map(([label,read])=><tr key={label}>
      <th scope="row">{label}</th>{players.map(p=><td key={p.player.id}>{read(p.metrics)}</td>)}
    </tr>)}</tbody></table>
  </div>;
}

function MetricDetails({data, onMatch, compact, hideDefinitions}: {hideDefinitions?: boolean; data: PlayerAnalysis; onMatch: (id: number) => void; compact?: boolean}) {
  const m=data.metrics;
  return <article className="metrics-player"><h3>{data.player.name} · #{data.player.id}</h3>
    <p>Źródło: wspólna historia serwera. Rzeczywiste pola: {m.field_visits}/{m.visits} wizyt ({m.visits?number(100*m.field_visits/m.visits)+'%':'nie dotyczy'}). Brak danych prób w {m.complete_visits-m.known_attempt_visits} pełnych wizytach.</p>{!hideDefinitions&&<MetricDefinitions/>}
    <p>Próbka: {m.games} meczów ({m.confirmed} zatwierdzonych, {m.pending} oczekujących, {m.active} aktywnych), {m.scoring_games} w punktowaniu; {m.won_legs+m.lost_legs} ukończonych legów, {m.visits} wizyt i {m.darts} lotek.</p>
    <dl className="analysis-kpis"><div><dt>Średnia 3 lotek</dt><dd>{number(m.average3)}</dd></div><div><dt>Średnia 1 lotki</dt><dd>{number(m.average1)}</dd></div><div><dt>First-nine</dt><dd>{number(m.first9)}</dd><small>{m.first9_known}/{m.first9_eligible} prób gracz-leg</small></div><div><dt>Wygrane / przegrane / remisy</dt><dd>{m.wins} / {m.losses} / {m.draws}</dd></div></dl>
    <p>Administracyjne osobno: {Object.entries(m.administrative).map(([k,v])=>`${decisionNames[k as keyof typeof decisionNames] ?? k}: ${v}`).join(', ')||'0'}. Legi {m.won_legs}:{m.lost_legs}, sety {m.won_sets}:{m.lost_sets}.</p>
    {!compact && <MetricSections data={data} onMatch={onMatch} expanded />}
    <details><summary>Rozwój w czasie — Europe/Warsaw</summary>{Object.keys(m.timeline).length>0&&<div className="trend" role="img" aria-label="Dzienne średnie trzy lotki; dokładne wartości w tabeli">{Object.entries(m.timeline).map(([day,v])=><div className="trend-column" key={day} title={`${day}: ${number(v.average3)}`}><span style={{height:`${Math.max(1,(v.average3??0)/180*140)}px`}}/><small>{day.slice(5)}</small></div>)}</div>}<table><thead><tr><th>Dzień</th><th>Mecze / W:P:R</th><th>Administracyjne</th><th>Punkty</th><th>Lotki</th><th>AVG3</th></tr></thead><tbody>{Object.entries(m.timeline).map(([day,v])=><tr key={day}><th>{day}</th><td>{v.games} / {v.wins}:{v.losses}:{v.draws}</td><td>{v.administrative}</td><td>{v.points}</td><td>{v.darts}</td><td>{number(v.average3)}</td></tr>)}</tbody></table><p>Oś słupków: średnia0–180, początek0. Bez średniej ze średnich.</p></details>
    {data.last_legs&&<details><summary>Ostatnie 10 / 50 / 100 ukończonych legów</summary><p>W obrębie aktywnych filtrów; obejmuje także przegrane legi. Kolejność: data utworzenia meczu, ID, numer lega malejąco.</p><table><thead><tr><th>Okno</th><th>Legi w próbce</th><th>Punkty / lotki</th><th>AVG3</th></tr></thead><tbody>{[10,50,100].map(n=>{const x=data.last_legs![n];return <tr key={n}><th>{n}</th><td>{x.won_legs+x.lost_legs}</td><td>{x.points}/{x.darts}</td><td>{number(x.average3)}</td></tr>;})}</tbody></table></details>}
  </article>;
}

export function MatchReport({id,onBack,onOpen,onRematch,onHistory}:{id:number;onBack:()=>void;onOpen?:(id:number)=>void;onRematch?:()=>void;onHistory?:()=>void}) {
  const [data,setData]=useState<AnalysisPackage | null>(null);const [error,setError]=useState('');
  useEffect(()=>{let live=true;setData(null);setError('');api.matchAnalysis(id).then(d=>{if(live)setData(d);}).catch(e=>{if(live)setError(messageFrom(e));});return()=>{live=false;};},[id]);
  const s=data?.matches?.[0];const playerName=(id:number|null)=>s?.players.find(p=>p.id===id)?.name??'Nieznany';
  const sets = s?.game.config.match.unit === 'sets';
  const unit = sets ? 'sets' : 'legs';
  const sortedPlayers = s?.players.map(player=>data?.players.find(p=>p.player.id===player.id));
  const players = sortedPlayers?.filter((p):p is PlayerAnalysis=>!!p) ?? [];
  const comparison = players.length===2 ? players : data?.players ?? [];
  const config=s?.game.config;
  const target=config?.match.target;
  const rules=config && (config.match.unit==='fixed'
    ? 'Stała liczba legów · '+target
    : target===1 ? (sets?'Do 1 wygranego seta':'Do 1 wygranego lega')
    : 'Do '+target+' wygranych '+(sets?'setów':'legów'));
  const returnToGame = onOpen ? ()=>onOpen(id) : onBack;
  const rematch = onRematch ?? (()=>{window.location.hash='game='+id+'&rematch=1';});
  return <section className="pd-detail analysis-report">
    <DetailHeader state={error?'offline':data?'online':'checking'} onBack={returnToGame} label={s?.game.origin?.read_only?'Wróć do archiwum':'Wróć do meczu'}/>
    <div className="pd-detail-body">
      <div className="pd-report-title">
        <div><h1>Raport meczu <em>#{id}</em></h1>{s&&<p>{dateLabel(s.game.created_at).replace(', ', '　·　')}</p>}</div>
        {s&&<div className="pd-report-actions no-print">
          <button onClick={()=>window.print()}><Printer />Drukuj</button>
          <details>
            <summary>Eksport<ChevronDown /></summary>
            <ExportButtons filters={{game_id:String(id)}}/>
          </details>
        </div>}
      </div>
      {error&&<p role="alert">{error}</p>}
      {!data&&!error&&<p>Odczytywanie historii…</p>}
      {s&&<>
        <div className="pd-report-score">
          <div className="pd-result-state"><Activity />{s.game.operation_state==='playing'?'W grze':phaseNames[s.game.operation_state]}</div>
          <div className="pd-result-pair">
            <span>{s.players[0].name}</span>
            <b>{s.players[0][unit]} <em>:</em> {s.players[1][unit]}</b>
            <span>{s.players[1].name}</span>
          </div>
          <div className="pd-result-unit">{sets?'Sety':'Legi'}</div>
          {sets&&<p>Legi {s.players[0].legs} : {s.players[1].legs}</p>}
          {s.game.decision?<p>{decisionNames[s.game.decision.kind]}</p>:s.game.result==='draw'?<p>Remis</p>:s.game.winner_id?<p>Wygrywa {playerName(s.game.winner_id)}</p>:null}
          <div className="pd-rule-band">{s.game.starting_score}　·　{s.game.config.scoring.in}-in / {s.game.config.scoring.out}-out　·　{rules}</div>
        </div>
        <SummaryComparison players={comparison} />
        <p className="pd-report-info"><Info />{!s.included_scoring?'Mecz poza punktowaniem. Szczegóły w danych meczu.':!s.visits.length?'Brak zapisanych wizyt. Kreska oznacza brak danych.':'Kreska oznacza brak danych. Zera to zapisane wartości.'}</p>
        <details className="pd-block">
          <summary><ChartNoAxesCombined />Statystyki graczy<ChevronDown /></summary>
          {comparison.map(p=><MetricDetails key={p.player.id} data={p} onMatch={()=>window.scrollTo(0,0)} hideDefinitions />)}
        </details>
        <details className="pd-block">
          <summary><FileText />Dane meczu i jakość zapisu<ChevronDown /></summary>
          <p>{s.game.format_description}</p>
      <p>{originLabel(s.game)}</p><p>Rodzaj: {({training:'trening',friendly:'towarzyski',official:'oficjalny — deklaracja operatora'})[s.game.context_kind??'']??'nieznany'} · miejsce/stanowisko: {s.game.venue??'nieznane'}. Zestawy: {s.equipment.map(e=>`${playerName(e.player_id)}: ${e.name_snapshot} (#${e.equipment_id}, ${e.weight_snapshot??'nieznana masa'} g)`).join('; ')||'nieznane'}.</p>
      {!s.included_scoring&&<p>Faktyczne rzuty poza agregatami: {s.players.map(p=>`${p.name}: ${p.points} pkt / ${p.darts} lotek, AVG3 ${p.darts?number(p.average):'brak danych'}`).join('; ')}.</p>}
      {s.game.decision&&<p>Decyzja: {s.game.decision.reason}; przyznany wynik: {s.game.decision.award?`${s.game.decision.award.player1}:${s.game.decision.award.player2} ${s.game.decision.award.unit}`:'nie dotyczy'}. {s.included_scoring?'Faktyczne rzuty w analizie.':'Mecz wyłączony z punktowania; historia pozostaje widoczna.'}</p>}
      <p>Jakość: rzeczywiste pola {s.quality.field_visits}/{s.quality.visits} wizyt; próby {s.quality.attempt_visits}/{s.quality.visits}; częściowe {s.quality.partial_visits}; poprzednie wersje {s.quality.previous_versions}; wycofane wizyty {s.quality.withdrawn_visits} (nie doliczane).</p>
      <h3>Leg po legu</h3><div className="table-scroll"><table><thead><tr><th>Leg / set</th><th>Rozpoczyna</th><th>Wygrywa</th><th>Lotki zwycięzcy</th><th>Hold/break</th><th>Faza</th></tr></thead><tbody>{s.leg_results.map(l=><tr key={l.leg_no}><th>{l.leg_no} / {l.set_no}</th><td>{playerName(l.starter_id)}</td><td>{playerName(l.winner_id)}</td><td>{l.darts}</td><td>{l.kind}</td><td>{l.phase}{l.finish==='bull'?' · dogrywka na bulla':''}</td></tr>)}</tbody></table></div>
      <h3>Chronologiczna historia obowiązujących wizyt</h3><div className="table-scroll"><table><thead><tr><th>ID / leg / set</th><th>Zawodnik</th><th>Przed → po</th><th>Wynik / lotki</th><th>Pola / cel / próba</th><th>Jakość</th></tr></thead><tbody>{s.visits.map(v=><tr key={v.id}><th>#{v.id} / {v.leg_no} / {s.visit_contexts[v.id].set_no}</th><td>{playerName(v.player_id)}</td><td>{s.visit_contexts[v.id].remaining} → {s.visit_contexts[v.id].remaining-v.applied_score}</td><td>{v.applied_score} / {v.darts_used}{v.is_bust?' BUST':''}{v.is_checkout?' CHECK':''}{v.is_complete?'':' w trakcie'}</td><td>{v.mode==='aggregate'?'Suma — brak pól':s.darts.filter(d=>d.visit_id===v.id).map(d=>`${d.field} (cel ${d.target??'nieznany'}, próba ${d.checkout_attempt===null?'nieznana':d.checkout_attempt?'tak':'nie'})`).join(', ')}</td><td>{v.recording_level??'dawny zapis'} · {v.source??'nieznane pochodzenie'} · próby: {v.checkout_attempts??'brak danych'}</td></tr>)}</tbody></table></div>
        </details>
        <MetricDefinitions report />
      </>}
      <div className="pd-report-bottom no-print">
        <button onClick={onHistory??onBack} aria-label={onHistory?'Powrót do historii':'Wróć z raportu'}><History />Powrót do historii</button>
        {s&&!s.game.origin?.read_only&&<button onClick={rematch}><RefreshCw />Rewanż</button>}
      </div>
    </div>
  </section>;
}

function Filters({value,onChange,players}:{value:AnalysisFilters;onChange:(v:AnalysisFilters)=>void;players:Player[]}) {
  const set=(k:string,v:string)=>onChange({...value,[k]:v});
  return <fieldset className="analysis-filters"><legend>Wspólne filtry historii i analizy</legend><label>Od dnia (Warszawa)<input type="date" value={value.from} onChange={e=>set('from',e.target.value)}/></label><label>Do dnia (włącznie)<input type="date" value={value.to} onChange={e=>set('to',e.target.value)}/></label>
    {['player_id','opponent'].map(k=><label key={k}>{k==='player_id'?'Zawodnik':'Przeciwnik'}<select value={value[k]} onChange={e=>set(k,e.target.value)}><option value="">Wszyscy</option>{players.map(p=><option key={p.id} value={p.id}>{p.name} #{p.id}{p.archived?' (archiwalny)':''}</option>)}</select></label>)}
    <label>Wynik startowy<input value={value.start} onChange={e=>set('start',e.target.value)} placeholder="501 lub all"/></label>
    {(['in','out'] as const).map(k=><label key={k}>{k==='in'?'Wejście':'Zakończenie'}<select value={value[k]} onChange={e=>set(k,e.target.value)}>{['all','straight','double','master'].map(v=><option key={v}>{v}</option>)}</select></label>)}
    <label>Format<select value={value.unit} onChange={e=>set('unit',e.target.value)}>{[['legs','Legi'],['sets','Sety'],['fixed','Wszystkie N legów'],['all','Wszystkie — możliwa mieszanka']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label>Status<select value={value.status} onChange={e=>set('status',e.target.value)}>{[['completed','Zakończone, także oczekujące'],['confirmed','Tylko zatwierdzone'],['pending','Oczekujące na zatwierdzenie'],['active','Aktywne (także pauza)'],['paused','Pauza'],['all','Wszystkie'],...Object.entries(decisionNames)].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label>Sposób/pochodzenie<select value={value.recording} onChange={e=>set('recording',e.target.value)}>{[['all','Wszystkie'],['aggregate','Z sumami'],['darts','Z pojedynczymi polami'],['manual','Z wpisem ręcznym'],['camera-confirmed','Z zaakceptowaną kamerą'],['correction','Z korektą'],['unknown','Z nieznanym pochodzeniem']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label>Kompletność<select value={value.completeness} onChange={e=>set('completeness',e.target.value)}>{[['all','Wszystkie'],['fields','Wszystkie wizyty mają pola'],['attempts','Wszystkie wizyty mają próby'],['partial','Dane częściowe']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label>Rodzaj<select value={value.kind} onChange={e=>set('kind',e.target.value)}>{[['all','Wszystkie'],['unknown','Nieznany'],['training','Trening'],['friendly','Towarzyski'],['official','Oficjalny (deklaracja operatora)']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label>Miejsce/stanowisko (dokładnie)<input value={value.venue} onChange={e=>set('venue',e.target.value)}/></label><label>ID zestawu lotek<input inputMode="numeric" value={value.equipment_id} onChange={e=>set('equipment_id',e.target.value)}/></label><label>Szukaj nazwy lub ID meczu<input value={value.q} onChange={e=>set('q',e.target.value)}/></label>
    <button className="button button-secondary" type="button" onClick={()=>onChange({...defaultFilters})}>Przywróć standardowe 501</button>
  </fieldset>;
}

function PeriodComparison({filters}:{filters:AnalysisFilters}) {
  const [a,setA]=useState({from:'',to:''});const [b,setB]=useState({from:'',to:''});const [data,setData]=useState<AnalysisPackage[] | null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  useEffect(()=>{setData(null);},[JSON.stringify(filters)]);
  return <details><summary>Porównaj dwa okresy dla wybranego zawodnika</summary><p>Te same filtry zasad i przeciwnika; jawne daty obu okresów. Brak próby pozostaje brakiem danych.</p><div className="analysis-columns">{[[a,setA,'A'],[b,setB,'B']].map(([v,set,label]:any)=><fieldset key={label}><legend>Okres {label}</legend><label>Od<input type="date" value={v.from} onChange={e=>{set({...v,from:e.target.value});setData(null);}}/></label><label>Do<input type="date" value={v.to} onChange={e=>{set({...v,to:e.target.value});setData(null);}}/></label></fieldset>)}</div>
    <button className="button button-secondary" disabled={busy||!filters.player_id||!a.from||!a.to||!b.from||!b.to} onClick={async()=>{setBusy(true);setError('');try{setData(await Promise.all([api.analysis({...filters,...a}),api.analysis({...filters,...b})]));}catch(e){setError(messageFrom(e));}finally{setBusy(false);}}}>Porównaj okresy A i B</button>{error&&<p role="alert">{error}</p>}{data&&<><p>Okres A: {a.from}–{a.to}; okres B: {b.from}–{b.to}. Różne długości okresów zmieniają liczebność próbki.</p><table><thead><tr><th>Okres</th><th>Mecze / lotki</th><th>AVG3</th><th>Próby lotką %</th><th>Wizyty z możliwością %</th></tr></thead><tbody>{data.map((d,i)=>{const m=d.players[0]?.metrics;return <tr key={i}><th>{i===0?'A':'B'}</th><td>{d.sample_games} / {m?.darts??0}</td><td>{number(m?.average3??null)}</td><td>{number(m?.checkout_attempt_pct??null)}</td><td>{number(m?.checkout_visit_pct??null)}</td></tr>;})}</tbody></table></>}</details>;
}

function MetricSections({ data, onMatch, expanded = false }: {
  data: PlayerAnalysis; onMatch: (id: number) => void; expanded?: boolean;
}) {
  const m = data.metrics;
  return <div className={expanded ? "analysis-columns" : "pd-metric-sections"}>
    <details open={expanded}><summary>Punktowanie</summary><div><Counts values={m.bands}/><p>Bust: {m.busts}; częściowe wizyty poza rozkładem: {m.partial_visits}.</p><p>Najwyższa wizyta: <RecordLink record={m.highest_visit} onMatch={onMatch}/></p><p>Najwyższy checkout: <RecordLink record={m.highest_checkout} onMatch={onMatch}/> · checkouty100+: {m.checkout_100}</p></div></details>
    <details open={expanded}><summary>Kończenie legów</summary><div><p>Jawne próby lotką: <strong>{number(m.checkout_attempt_pct)}{m.checkout_attempt_pct===null?'':'%'}</strong> ({m.attempt_wins} zakończeń / {m.attempts} zadeklarowanych prób).</p><p>Pokrycie prób w wizytach z możliwością checkoutu: <strong>{m.opportunities?String(m.known_opportunities)+"/"+String(m.opportunities):'Nie dotyczy — brak kwalifikujących wizyt'}</strong>. Jawne dane we wszystkich wizytach: {m.known_attempt_visits}/{m.complete_visits}.</p><p>Wizyty z możliwością checkoutu: <strong>{number(m.checkout_visit_pct)}{m.checkout_visit_pct===null?'':'%'}</strong> ({m.opportunity_wins}/{m.opportunities}). Możliwość zejścia nie dowodzi zamiaru.</p><p>Rzeczywiste pola: {m.field_visits}/{m.visits} wizyt. Znane pochodzenie: {m.known_source_visits}/{m.visits}. Nieznane próby i cele nie są zerem.</p>
    <details><summary>Legi i double</summary><p>Najlepszy leg: <RecordLink record={m.best_leg} onMatch={onMatch}/> lotek · średnia wygranego lega: {number(m.average_won_leg)} lotek. Hold {m.holds}, break {m.breaks}, nieznany starter {m.unknown_starters}. Decidery {m.decider_wins}:{m.decider_losses}.</p><h4>Długości wygranych legów (lotki)</h4><Counts values={m.leg_lengths}/>
      <h4>Jawne próby z zadeklarowanym celem double</h4>{Object.keys(m.doubles).length?<table><thead><tr><th>Cel</th><th>Próby</th><th>Trafienia celu</th><th>Checkouty</th></tr></thead><tbody>{Object.entries(m.doubles).map(([k,v])=><tr key={k}><th>{k}</th><td>{v.attempts}</td><td>{v.hits} ({number(100*v.hits/v.attempts)}%)</td><td>{v.checkouts}</td></tr>)}</tbody></table>:<p>Brak zadeklarowanych celów i prób; samo trafione double nie dowodzi zamiaru.</p>}</details></div></details>
    <details open={expanded}><summary>Trafione sektory</summary><div>{Object.keys(m.sectors).length?<Counts values={m.sectors}/>:<p>Brak pól — sum nie rozbijamy na lotki.</p>}</div></details>
  </div>;
}

function HistoryList({ history, players, onReport }: { history: HistoryPage; players: Player[]; onReport: (id: number) => void }) {
  if (!history.items.length) return <p className="pd-empty">Brak meczów spełniających wybrane kryteria.</p>;
  return <table className="pd-table pd-history">
    <thead><tr><th>Data</th><th>Format</th><th>Zawodnicy</th><th>Legi</th><th className="sr-only">Raport</th></tr></thead>
    <tbody>{history.items.map(g => <tr key={g.id}>
      <td><time dateTime={g.created_at} title={dateLabel(g.created_at)}>{dateLabel(g.created_at, dayFormat)}</time></td>
      <td title={g.format_description}>{g.starting_score}{g.config.match.unit === 'sets' && ' · sety'}</td>
      <td><strong><Avatar player={players.find(p=>p.id===g.player1.id)} />{g.player1.name} – <Avatar player={players.find(p=>p.id===g.player2.id)} />{g.player2.name}</strong>
        {g.decision && <small>{decisionNames[g.decision.kind]}</small>}
        {g.status === 'active' && <small>{phaseNames[g.operation_state]}</small>}
        {g.origin?.kind === 'android' && <small>{originLabel(g)}</small>}
      </td>
      <td><b>{g.player1.legs} : {g.player2.legs}</b>
        {g.config.match.unit === 'sets' && <small>Sety {g.player1.sets} : {g.player2.sets}</small>}
      </td>
      <td><button className="pd-link" aria-label={'Raport #' + g.id} onClick={() => onReport(g.id)}>Raport <ArrowUpRight /></button></td>
    </tr>)}</tbody>
  </table>;
}

function QuickFilters({ value, players, apply }: {
  value: AnalysisFilters; players: Player[]; apply: (next: AnalysisFilters) => void;
}) {
  const periods = [0, 7, 30, 90, 365];
  const period = value.to ? undefined : periods.find(days => periodStart(days) === value.from);
  const preset = ['all', '301', '501', '701', '901'].includes(value.start) &&
    value.in === 'all' && value.out === 'all' && value.unit === 'all';
  return <>
    <label className="pd-select"><UserRound />
      <select aria-label="Gracz" value={value.player_id} onChange={e => apply({ ...value, player_id: e.target.value })}>
        <option value="">Wszyscy gracze</option>
        {players.filter(p => !p.merged_into || String(p.id) === value.player_id).map(p =>
          <option value={p.id} key={p.id}>{p.name}{p.archived ? ' (archiwum)' : ''}</option>)}
      </select><ChevronDown />
    </label>
    <label className="pd-select"><Calendar />
      <select aria-label="Okres" value={period ?? 'custom'} onChange={e => apply({ ...value, from: periodStart(Number(e.target.value)), to: '' })}>
        {period == null && <option value="custom" disabled>Własne daty</option>}
        {periods.map(days => <option value={days} key={days}>{days ? 'Ostatnie ' + days + ' dni' : 'Cały okres'}</option>)}
      </select><ChevronDown />
    </label>
    <label className="pd-select"><Layers />
      <select aria-label="Format gry" value={preset ? value.start : 'custom'}
        onChange={e => apply({ ...value, in: 'all', out: 'all', unit: 'all', start: e.target.value })}>
        {!preset && <option value="custom" disabled>{value.start === 'all' ? 'Własne zasady' : value.start + ' · własne zasady'}</option>}
        <option value="all">Wszystkie formaty</option>
        {[301, 501, 701, 901].map(n => <option key={n}>{n}</option>)}
      </select><ChevronDown />
    </label>
  </>;
}

function Comparison({ players, select, profiles }: { players: PlayerAnalysis[]; select: (id: number) => void; profiles: Player[] }) {
  const [first,setFirst] = useState(0);
  const [second,setSecond] = useState(0);
  const left = players.find(p=>p.player.id===first) ?? players[0];
  const right = players.find(p=>p.player.id===second && p!==left) ?? players.find(p=>p!==left);
  const choose = (label:string, id:number, other:number, change:(n:number)=>void) =>
    <label>{label}<select value={id} onChange={e=>change(Number(e.target.value))}>
      {players.map(({player:p})=><option key={p.id} value={p.id} disabled={p.id===other}>{p.name}</option>)}
    </select></label>;
  return <>
    {left && right ? <section className="pd-duel">
      <div className="pd-pair">
        {choose('Pierwszy gracz',left.player.id,right.player.id,setFirst)}
        {choose('Drugi gracz',right.player.id,left.player.id,setSecond)}
      </div>
      <SummaryComparison players={[left,right]} />
      <p>Wyniki obu graczy obejmują wszystkie mecze zgodne z filtrami.</p>
    </section> : <p>Do porównania potrzeba wyników dwóch graczy. Sprawdź filtry.</p>}
    <div className="table-scroll">
    <table className="pd-table"><thead><tr><th>Gracz</th><th>Średnia 3</th><th>Wygrane</th><th>Mecze</th><th>Najwyższe zejście</th><th>180</th></tr></thead>
      <tbody>{players.map(({ player, metrics: m }) => <tr key={player.id}>
        <td><button className="pd-link" onClick={() => select(player.id)}><Avatar player={profiles.find(p=>p.id===player.id)} />{player.name}<ArrowUpRight /></button></td>
        <td>{averageLabel(m.average3)}</td><td>{m.wins}</td><td>{m.games}</td>
        <td>{m.highest_checkout?.value ?? '—'}</td><td>{m.complete_visits ? m.bands['180'] : '—'}</td>
      </tr>)}</tbody>
    </table>
  </div></>;
}

export default function AnalysisLibrary({ syncVersion, selectedPlayer, defaultPlayer, onOpenGame, allHistory = false }: {
  syncVersion: number; selectedPlayer?: number | null; defaultPlayer?: number; onOpenGame: (id: number) => void; allHistory?: boolean;
}) {
  const storageKey = allHistory ? 'history' : 'analysis';
  const [players, setPlayers] = useState<Player[]>([]);
  const [filters, setFilters] = useState<AnalysisFilters>(() => {
    // A profile links to the same all-time sample as its summary card.
    if (selectedPlayer !== undefined) return { ...allFormats, player_id: selectedPlayer ? String(selectedPlayer) : '' };
    return {
      ...allFormats,
      player_id: defaultPlayer ? String(defaultPlayer) : '',
      from: periodStart(readPreferences().days),
      ...readFilters(storageKey),
    };
  });
  const [draft, setDraft] = useState(filters);
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState(filters.q);
  const [data, setData] = useState<AnalysisPackage | null>(null);
  const [history, setHistory] = useState<HistoryPage | null>(null);
  const [latest, setLatest] = useState<HistoryPage['items']>([]);
  const [report, setReport] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [analysisError, setAnalysisError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [stack, setStack] = useState(['']);
  const cursor = stack[stack.length - 1];
  const busy = (!data && !analysisError) || (!history && !historyError);
  const comparison = !filters.player_id;
  const advanced = Object.keys(filters).some(key =>
    !(allHistory ? ['q'] : ['player_id', 'from', 'to', 'start', 'in', 'out', 'unit']).includes(key) && filters[key] !== allFormats[key]);

  useEffect(() => {
    let live = true;
    api.profiles().then(result => { if (live) setPlayers(result.players); })
      .catch(e => { if (live) setError(messageFrom(e)); });
    return () => { live = false; };
  }, [syncVersion]);

  const apply = useCallback((next: AnalysisFilters) => {
    setFilters(next);
    setDraft(next);
    setStack(['']);
    setSearch(next.q);
    setShowFilters(false);
    setError('');
    try { saveFilters(storageKey, next); }
    catch { setError('Filtry zastosowano, ale nie zapisano preferencji przeglądarki.'); }
  }, [storageKey]);

  useEffect(() => {
    if (!allHistory || showFilters || search === filters.q) return;
    const timer = setTimeout(() => apply({ ...filters, q: search }), 300);
    return () => clearTimeout(timer);
  }, [allHistory, apply, filters, search, showFilters]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setData(null);
    setLatest([]);
    setAnalysisError('');
    api.analysis(filters, signal).then(result => {
      if (!signal.aborted) setData(result);
    }).catch(e => { if (!signal.aborted) setAnalysisError(messageFrom(e)); });
    return () => controller.abort();
  }, [filters,syncVersion]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setHistory(null);
    setHistoryError('');
    api.history(filters, cursor, signal).then(result => {
      if (signal.aborted) return;
      setHistory(result);
      if (!cursor) setLatest(result.items);
    }).catch(e => { if (!signal.aborted) setHistoryError(messageFrom(e)); });
    return () => controller.abort();
  }, [filters, cursor, syncVersion]);

  const reportFrame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (report !== null) reportFrame.current?.focus();
  }, [report]);

  if (report !== null) return <div ref={reportFrame} tabIndex={-1} className="pd-report-frame" aria-label="Raport meczu" role="region">
    <MatchReport id={report} onBack={() => setReport(null)} onOpen={onOpenGame} />
  </div>;
  const paging = history && <div className="pd-paging">
    {stack.length > 1 && <button className="pd-link" onClick={() => setStack(s => s.slice(0, -1))}>Poprzednia strona</button>}
    {(stack.length > 1 || history.next_cursor) && <span>Strona {stack.length}</span>}
    {history.next_cursor && <button className="pd-link" onClick={() => setStack(s => [...s, history.next_cursor!])}>Następna strona</button>}
    <button className="pd-link" onClick={() => apply({ ...filters })}>Odśwież od początku</button>
  </div>;
  const matches = history && <><HistoryList players={players} history={history} onReport={setReport} />{paging}</>;
  const player = data?.players[0];
  return <section className={'pd-library' + (allHistory ? ' pd-archive' : '')}>
    {!allHistory && <PageTitle title="Statystyki">
      <details className="pd-export"><summary className="pd-primary"><Download />Eksportuj<ChevronDown /></summary>
        <ExportButtons filters={filters} />
      </details>
    </PageTitle>}
    <div className="pd-filters">
      {allHistory ? <><h2>Historia meczów</h2><PlayerSearch value={search} onChange={q => {
        setSearch(q);
        if (showFilters) setDraft({ ...draft, q });
      }} /></> : <QuickFilters value={filters} players={players} apply={apply} />}
      <button className="pd-outline" aria-expanded={showFilters} onClick={() => {
        setDraft({ ...filters, q: search }); setShowFilters(!showFilters);
      }}><Settings2 />Filtry{advanced && ' •'}</button>
      {!allHistory && <button className="pd-link" onClick={() => apply({
        ...filters, player_id: comparison ? String(player?.player.id ?? players[0]?.id ?? '') : '',
      })} disabled={comparison && players.length === 0}>{comparison ? 'Wyniki gracza' : 'Porównaj graczy'} <ArrowUpRight /></button>}
    </div>
    {showFilters && <form className="pd-advanced" onSubmit={event => { event.preventDefault(); apply({ ...draft }); }}>
      <Filters value={draft} onChange={setDraft} players={players} />
      <button className="button button-primary">Zastosuj filtry</button>
      <button className="button button-secondary" type="button" onClick={() => apply({ ...allFormats })}>Wyczyść filtry</button>
    </form>}
    {error && <p role="alert">{error}</p>}
    {analysisError && <p role="alert">Statystyki · {analysisError}</p>}
    {historyError && <p role="alert">Historia · {historyError}</p>}
    {busy && <p role="status">Odczytywanie danych…</p>}
    {allHistory && matches}
    {!allHistory && data && (comparison
      ? data.players.length ? <Comparison profiles={players} players={data.players} select={id => apply({ ...filters, player_id: String(id) })} />
        : <p className="pd-empty">Brak meczów dla tych filtrów.</p>
      : <>
        <ScoreCharts metrics={player?.metrics} latest={latest} aliases={data.aliases}
          playerId={player?.player.id ?? Number(filters.player_id)} onMatch={setReport} />
        {player && <MetricSections data={player} onMatch={setReport} />}
      </>)}
    {data && <details className="pd-more analysis-library">
      <summary>{allHistory ? 'Analiza i eksport historii' : 'Szczegóły analizy i porównanie okresów'}</summary>
      <p className="active-filters">Aktywne filtry · {Object.entries(filters).filter(([,v])=>v!==''&&v!=='all').map(([k,v])=>k+'='+v).join(' · ')}. Dni w Europe/Warsaw.</p>
      <p>{data.policy}</p>
      <p>Liczba meczów {data.sample_games}. Reguły · {Object.entries(data.rule_groups).map(([r,n])=>r+' × '+n).join(' · ') || 'Brak danych'}.</p>
      {data.mixed_rules && <p className="sync-warning">Wyniki obejmują różne zasady gry. Zawęź filtry przed porównaniem.</p>}
      {allHistory && <ExportButtons filters={filters} />}
      {data.players.map(p => <MetricDetails key={p.player.id} data={p} onMatch={setReport} compact={!allHistory && !comparison} />)}
      <PeriodComparison filters={filters} />
    </details>}
    {!allHistory && <details className="pd-more"><summary>Historia meczów</summary>{matches}</details>}
  </section>;
}
