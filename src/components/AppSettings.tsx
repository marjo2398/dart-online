import { useCallback, useEffect, useRef, useState } from 'react';
import { api, connectionObservation, messageFrom, pendingCommand, trustedApkUrl } from '../api';
import { APP_VERSION, savePreferences, usePreferences } from '../preferences';
import WriteStatus from './WriteStatus';

import { Activity, ChartNoAxesCombined, CheckCircle2, ChevronDown, Database, Download, Link2, Play, Radio, RefreshCw, Volume2, Wifi } from 'lucide-react';
import { Training } from './Training';
import { DetailHeader } from './Brand';

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="pd-toggle">{label}<input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} /></label>;
}

export default function AppSettings({onBack,backLabel='Wróć do meczu'}:{onBack:()=>void;backLabel?:string}){
  const prefs=usePreferences();const [error,setError]=useState('');const [status,setStatus]=useState(connectionObservation().status);const [last,setLast]=useState(()=>connectionObservation().lastConfirmed?new Date(connectionObservation().lastConfirmed).toLocaleTimeString('pl-PL'):'');
  const [cap,setCap]=useState<Awaited<ReturnType<typeof api.capabilities>>|null>(null);const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);const [busy,setBusy]=useState(true);
  const latestCheck=useRef(0);
  const apkUrl=trustedApkUrl(cap?.apk_url);
  const update=(next:Partial<typeof prefs>)=>{try{savePreferences({...prefs,...next});setError('');}catch{setError('Nie zapisano preferencji w tej przeglądarce.');}};
  useEffect(()=>{if(!('speechSynthesis' in window))return;const read=()=>setVoices(window.speechSynthesis.getVoices().filter(v=>v.lang.startsWith('pl')));read();window.speechSynthesis.addEventListener('voiceschanged',read);return()=>window.speechSynthesis.removeEventListener('voiceschanged',read);},[]);
  const check=useCallback(async ()=>{
    const request=++latestCheck.current;
    setBusy(true);
    try {
      await api.session();
      const info=await api.capabilities();
      if(request===latestCheck.current){setCap(info);setStatus('API odpowiada · dostęp WWW publiczny');setLast(new Date().toLocaleTimeString('pl-PL'));setError('');}
    } catch(e){
      if(request===latestCheck.current){setCap(null);setStatus('Brak potwierdzenia połączenia');setError(messageFrom(e));}
    } finally { if(request===latestCheck.current)setBusy(false); }
  },[]);
  useEffect(()=>{void check();return ()=>{latestCheck.current++;};},[check]);
  const testVoice=()=>{if(!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance('PASZE DARTS. Pozostało sto osiemdziesiąt.');u.lang='pl-PL';u.voice=voices.find(v=>v.voiceURI===prefs.voiceName)??null;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);};
  const diagnostic = () => {
    try {
      const command = pendingCommand();
      const queue = command ? { action: command.action, id: command.body.command_id, created_at: command.created_at } : null;
      const data = { app: APP_VERSION, server: location.origin + location.pathname, access: 'public-web',
        status, last_confirmed: last || null, api: cap, queue };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Dart-Lens-diagnostyka-bez-sekretow.json';
      try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    } catch (caught) { setError(messageFrom(caught)); }
  };
  return <section className="pd-detail">
    <DetailHeader state={busy?'checking':cap?'online':'offline'} onBack={onBack} label={backLabel} />
    <div className="pd-detail-body pd-prefs">
      <h1>Ustawienia aplikacji</h1><Training/>
      <p className="pd-detail-note">Zmiany zapisują się tylko w tej przeglądarce.</p>
      {error && <p role="alert">{error}</p>}
      <section className="pd-block">
        <h2><Volume2 />Dźwięk i wpisywanie</h2>
        <Toggle label="Komunikaty głosowe" checked={prefs.voice} onChange={voice=>update({voice})} />
        <div className="pd-prefs-voice">
          <select aria-label="Dostępny polski głos" value={voices.some(v=>v.voiceURI===prefs.voiceName)?prefs.voiceName:''} onChange={e=>update({voiceName:e.target.value})}>
            <option value="">Domyślny głos systemu</option>
            {voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · PL{v.localService?'':' · sieć'}</option>)}
          </select>
          <button disabled={!voices.length} onClick={testVoice}><Play />Próba głosu</button>
        </div>
        {!voices.length && <small>Przeglądarka nie udostępniła polskiego głosu.</small>}
        <div className="pd-prefs-pair">
          <label>Wpisywanie punktów
            <select aria-label="Domyślne wpisywanie" value={prefs.input} onChange={e=>update({input:e.target.value as typeof prefs.input})}>
              <option value="score">Zdobyte</option><option value="remaining">Pozostało</option><option value="darts">Pojedyncze lotki</option>
            </select>
          </label>
          <label>Poziom zapisu
            <select value={prefs.recording} onChange={e=>update({recording:e.target.value as typeof prefs.recording})}>
              <option value="quick">Szybki</option><option value="extended">Rozszerzony · pytaj o próby</option><option value="detailed">Szczegółowy · rzeczywiste pola</option>
            </select>
          </label>
        </div>
        {prefs.recording==='detailed' && <small>Szczegółowy zapis wymaga pojedynczych lotek.</small>}
      </section>
      <section className="pd-block">
        <h2><Wifi />Połączenie i synchronizacja</h2>
        <div className="pd-prefs-status" role="status">
          {cap ? <CheckCircle2 /> : <Activity />}
          <strong>{busy?'Sprawdzam…':cap?'Połączono':'Brak połączenia'}</strong>
          <span>Ostatnia odpowiedź serwera · {last||'—'}</span>
        </div>
        <Toggle label="Odświeżaj mecz automatycznie" checked={prefs.autoRefresh} onChange={autoRefresh=>update({autoRefresh})} />
        <div className="pd-prefs-actions">
          <button disabled={busy} onClick={()=>void check()}><Radio />Sprawdź połączenie</button>
          <button disabled={busy} onClick={()=>{window.dispatchEvent(new Event('dart-refresh'));void check();}}><RefreshCw />Odśwież stan</button>
          <button disabled={busy} onClick={()=>void check()}><Link2 />Połącz ponownie</button>
        </div>
        <WriteStatus compact onRecovered={check} />
        <details className="pd-server">
          <summary>Adres serwera<ChevronDown /></summary>
          <p>{window.location.origin+window.location.pathname}</p>
          <p>Każdy serwer ma własną kolejkę zapisów. Aby go zmienić, otwórz stronę właściwego serwera.</p>
        </details>
      </section>
      <section className="pd-block">
        <h2><ChartNoAxesCombined />Analiza i prezentacja</h2>
        <label className="pd-period">Domyślny okres
          <select value={prefs.days} onChange={e=>update({days:Number(e.target.value)})}>
            {[0,7,30,90,365].map(n=><option value={n} key={n}>{n?`Ostatnie ${n} dni`:'Cała historia'}</option>)}
          </select>
        </label>
        <Toggle label="Zapamiętuj filtry" checked={prefs.rememberFilters} onChange={rememberFilters=>update({rememberFilters})} />
        <Toggle label="Rozwijaj definicje statystyk" checked={prefs.definitions} onChange={definitions=>update({definitions})} />
      </section>
      <details className="pd-block">
        <summary><Database />Dane i diagnostyka<ChevronDown /></summary>
        <p>Panel publiczny · schema {cap?.schema??'—'}. {cap&&(cap.rules_contract==='dart-lens-x01/1'&&cap.operations===2?'Zgodny kontrakt gry.':'Serwer wymaga aktualizacji kontraktu.')}</p>
        <p>Raport meczu i analiza pozwalają wyeksportować dane zapisane na serwerze.</p>
        <button onClick={diagnostic}>Pobierz diagnostykę bez sekretów</button>
      </details>
      <footer>
        <span>WWW {APP_VERSION}　·　API {cap?.version??'—'}</span>
        {apkUrl ? <a href={apkUrl} aria-label="Pobierz aktualne APK z Dysku Google" target="_blank" rel="noreferrer"><Download />Pobierz APK</a>
        : <span role="status">{busy?'Sprawdzanie APK…':'Odnośnik do APK jest niedostępny.'}</span>}
      </footer>
    </div>
  </section>;
}
