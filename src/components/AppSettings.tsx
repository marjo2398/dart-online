import { useCallback, useEffect, useRef, useState } from 'react';
import { api, connectionObservation, messageFrom, pendingCommand, trustedApkUrl } from '../api';
import { APP_VERSION, savePreferences, usePreferences } from '../preferences';
import WriteStatus from './WriteStatus';

export default function AppSettings({onBack}:{onBack?:()=>void}){
  const prefs=usePreferences();const [error,setError]=useState('');const [status,setStatus]=useState(connectionObservation().status);const [last,setLast]=useState(()=>connectionObservation().lastConfirmed?new Date(connectionObservation().lastConfirmed).toLocaleString('pl-PL'):'');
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
      if(request===latestCheck.current){setCap(info);setStatus('API odpowiada · dostęp WWW publiczny');setLast(new Date().toLocaleString('pl-PL'));setError('');}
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
  return <section className="panel app-settings">{onBack&&<button className="button button-ghost" onClick={onBack}>Wróć do meczu</button>}<h1>Ustawienia aplikacji</h1><p>Preferencje tej przeglądarki. Zapis nie zmienia wspólnych profili, reguł meczu ani ustawień pozostałych osób.</p>{error&&<p role="alert">{error}</p>}
    <h2>Dźwięk i wpisywanie</h2><label className="check-option"><input type="checkbox" checked={prefs.voice} onChange={e=>update({voice:e.target.checked})}/>Domyślnie komunikaty głosowe</label>
    <label>Dostępny polski głos<select value={prefs.voiceName} onChange={e=>update({voiceName:e.target.value})}><option value="">Domyślny głos systemu</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name}{v.localService?' · lokalny':' · wymaga sieci'}</option>)}</select></label><button className="button button-secondary" disabled={!voices.length} onClick={testVoice}>Próba głosu</button>{!voices.length&&<p>Brak dostępnego polskiego głosu lub przeglądarka jeszcze go nie udostępniła. Obsługa głosu zależy od systemu i przeglądarki.</p>}
    <div className="form-grid"><label>Domyślne wpisywanie<select value={prefs.input} onChange={e=>update({input:e.target.value as typeof prefs.input})}><option value="score">Zdobyte</option><option value="remaining">Pozostało</option><option value="darts">Pojedyncze lotki</option></select></label><label>Domyślny poziom zapisu<select value={prefs.recording} onChange={e=>update({recording:e.target.value as typeof prefs.recording})}><option value="quick">Szybki</option><option value="extended">Rozszerzony · pytaj o próby</option><option value="detailed">Szczegółowy · rzeczywiste pola</option></select></label></div>
    <p>Domyślne wartości dotyczą otwieranego ekranu meczu. Nie zmieniają jego konfiguracji. Utrzymywanie ekranu podczas gry jest ustawieniem APK.</p>
    <h2>Połączenie i synchronizacja</h2><p>WWW używa tego serwera i wspólnej historii. Sesja techniczna chroni zapis przed CSRF; nie identyfikuje osoby.</p><p>{status} · ostatnie potwierdzenie: {last||'brak'}. Rola: publiczny panel, bez terminu logowania.</p>
    <div className="secondary-controls"><button className="button button-secondary" disabled={busy} onClick={()=>void check()}>Sprawdź połączenie</button><button className="button button-secondary" disabled={busy} onClick={()=>{window.dispatchEvent(new Event('dart-refresh'));void check();}}>Odśwież stan</button><button className="button button-secondary" disabled={busy} onClick={()=>void check()}>Połącz ponownie</button></div>
    <label className="check-option"><input type="checkbox" checked={prefs.autoRefresh} onChange={e=>update({autoRefresh:e.target.checked})}/>Automatycznie odświeżaj stan otwartego meczu</label><p>Import i udostępnianie lokalnej gry zlecasz w APK. Archiwum nie daje wspólnego sterowania. Powrót internetu nie przekazuje meczu.</p><WriteStatus onRecovered={check}/>
    <details><summary>Zaawansowane: adres serwera</summary><p>{window.location.origin+window.location.pathname}</p><p>WWW jest związane z adresem otwartej strony. Zmiana serwera wymaga wejścia na jego stronę; kolejka tej karty pozostaje przy obecnym API.</p></details>
    <h2>Analiza i prezentacja</h2><label>Domyślny okres<select value={prefs.days} onChange={e=>update({days:Number(e.target.value)})}>{[0,7,30,90,365].map(n=><option value={n} key={n}>{n?`Ostatnie ${n} dni`:'Cała historia'}</option>)}</select></label><p>Źródło WWW: wspólna historia serwera. Niezsynchronizowane dane telefonu są dostępne wyłącznie w APK.</p>
    <label className="check-option"><input type="checkbox" checked={prefs.rememberFilters} onChange={e=>update({rememberFilters:e.target.checked})}/>Zapamiętuj filtry analizy w tej przeglądarce</label><label className="check-option"><input type="checkbox" checked={prefs.definitions} onChange={e=>update({definitions:e.target.checked})}/>Domyślnie rozwijaj definicje statystyk</label>
    <h2>Dane i diagnostyka</h2><p>WWW {APP_VERSION} · API {cap?.version??'jeszcze nie sprawdzono'} · schema {cap?.schema??'—'}. {cap&&(cap.rules_contract==='dart-lens-x01/1'&&cap.operations===2?'Zgodny kontrakt gry.':'Serwer wymaga aktualizacji kontraktu.')}</p><p>Eksport danych znajdziesz w raporcie meczu i analizie aktywnych filtrów.</p>
    {apkUrl ? <a className="button button-secondary" href={apkUrl} target="_blank" rel="noreferrer">Pobierz aktualne APK z Dysku Google</a>
      : <p role="status">{busy?'Sprawdzanie odnośnika do APK…':'Odnośnik do aktualnego APK jest niedostępny.'}</p>}
    <button className="button button-secondary" onClick={diagnostic}>Pobierz diagnostykę bez sekretów</button>
  </section>;
}
