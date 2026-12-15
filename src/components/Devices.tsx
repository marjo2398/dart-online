import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, Clock, KeyRound, Smartphone } from 'lucide-react';
import { PageTitle } from './DashboardUi';
import { api, messageFrom } from '../api';
import type { Device, MatchPermission } from '../types';
import { useWriteState } from './WriteStatus';

const permissionLabels: Record<MatchPermission, string> = {
  score: 'Zapis wyniku i zatwierdzanie propozycji',
  correct_last: 'Cofanie i korekta ostatniego zapisu',
  history: 'Korekta wcześniejszej historii',
  pause: 'Pauza i wznowienie',
  adjudicate: 'Rozstrzygnięcia administracyjne',
  confirm: 'Zatwierdzenie wyniku',
  reopen: 'Ponowne otwarcie wyniku',
};
const roles = { operator: 'Operator', camera: 'Kamera', viewer: 'Widz' };

export default function Devices({ gameId = null }: { gameId?: number | null }) {
  const [open, setOpen] = useState(gameId === null);
  const [loading, setLoading] = useState(true);
  const [devices, setDevices] = useState<Device[]>([]);
  const [role, setRole] = useState<Device['role']>('operator');
  const [hours, setHours] = useState(24);
  const [permissions, setPermissions] = useState<MatchPermission[]>(['score','correct_last']);
  const [grant, setGrant] = useState<{ code: string; role: Device['role']; hours: number; deadline: number }>();
  const deadline = grant?.deadline ?? 0;
  const [clock, setClock] = useState(Date.now);
  const [history, setHistory] = useState(false);
  const [pairingSession] = useState(() => {
    const key = 'dart-lens.pairing-slot.' + (gameId ?? 'all');
    try {
      const current = sessionStorage.getItem(key);
      if (current) return current;
      const id = crypto.randomUUID();
      sessionStorage.setItem(key, id);
      return id;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const writeState = useWriteState();
  const disabled = busy || writeState === 'pending' || writeState === 'unknown';
  useEffect(() => {
    if (!open) return;
    const now = Date.now();
    const expiry = Math.min(...devices.filter(d => !d.revoked && d.expires_at * 1000 > now).map(d => d.expires_at * 1000));
    const next = Math.min(deadline > now ? Math.min(1000, deadline - now) : Infinity, expiry - now);
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(() => setClock(Date.now()), Math.min(next, 2147483647));
    return () => clearTimeout(timer);
  }, [open, clock, deadline, devices]);
  const refresh = async () => {
    setDevices((await api.devices()).devices);
    setClock(Date.now());
  };
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true); setClock(Date.now());
    api.devices().then(result => { if (active) { setDevices(result.devices); setClock(Date.now()); } }).catch(e => { if (active) setError(messageFrom(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, gameId]);
  const run = async (operation: () => Promise<void>) => {
    if (disabled) return;
    setBusy(true); setError('');
    try { await operation(); } catch (e) { setError(messageFrom(e)); } finally { setBusy(false); }
  };
  const standalone = gameId === null;
  const displayed = devices.filter(d => history === (d.revoked || d.expires_at * 1000 <= clock));
  const remaining = Math.max(0, Math.ceil((deadline - clock) / 1000));
  const generate = () => run(async () => {
    if (!pairingSession) return;
    const result = await api.pairCode(role, gameId, hours, role === 'operator' ? permissions : [], pairingSession);
    const now = Date.now();
    setClock(now);
    setGrant({ code: result.code, role, hours, deadline: now + Math.max(0, result.expires_at - result.server_time) * 1000 });
  });
  const revoke = (device: Device) => {
    if (window.confirm('Cofnąć dostęp urządzenia „' + device.name + '”?')) {
      void run(async () => { await api.revoke(device.id); await refresh(); });
    }
  };

  return <section className={standalone ? 'pd-connections' : 'panel device-panel'}>
    {standalone ? <PageTitle title="Połączenia" /> :
      <button type="button" className="button button-secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        Dołącz APK i zarządzaj urządzeniami
      </button>}
    {open && <>
      <div className={standalone ? 'pd-pairing' : ''}>
        <section className={standalone ? 'pd-surface pd-connect' : ''}>
          <h2><Smartphone />Połącz telefon</h2>
          <p>Wpisz PIN w aplikacji na telefonie.</p>
          <div className={standalone ? 'pd-grant' : 'form-grid'}>
            <label>Rola
              <span className="pd-select">
                <select value={role} disabled={disabled} onChange={e => setRole(e.target.value as Device['role'])}>
                  <option value="operator">Operator</option>
                  {!standalone && <><option value="camera">Kamera</option><option value="viewer">Widz</option></>}
                </select>
                {standalone && <ChevronDown />}
              </span>
            </label>
            <label>Czas dostępu
              <span className="pd-select">
                <select value={hours} disabled={disabled} onChange={e => setHours(Number(e.target.value))}>
                  {[1, 12, 24, 72, 168].map(h => <option key={h} value={h}>{h} godz.</option>)}
                </select>
                {standalone && <ChevronDown />}
              </span>
            </label>
          </div>
          {role === 'operator' ? <details className="pd-rights">
            <summary>Uprawnienia operatora</summary>
            <p>{standalone ? 'Operator ma dostęp do wspólnej listy graczy i tworzenia meczów.' : 'Dostęp do meczu #' + gameId + '.'} Zmiany dotyczą tylko nowego dostępu.</p>
            {(Object.keys(permissionLabels) as MatchPermission[]).map(key =>
              <label className="check-option" key={key}>
                <input type="checkbox" disabled={disabled} checked={permissions.includes(key)}
                  onChange={e => setPermissions(current => e.target.checked ? [...current, key] : current.filter(p => p !== key))} />
                {permissionLabels[key]}
              </label>)}
          </details> : <p>{role === 'viewer' ? 'Widz ma tylko podgląd tego meczu.' : 'Kamera może tylko proponować rzuty w tym meczu.'}</p>}
          <button type="button" className={standalone ? 'pd-primary' : 'button button-primary'} disabled={disabled || !pairingSession}
            onClick={generate}><KeyRound />{grant ? 'Wygeneruj nowy PIN' : 'Wygeneruj PIN'}</button>
          {!pairingSession && <p role="alert">Aby utworzyć PIN, zezwól na zapis sesji w przeglądarce i odśwież stronę.</p>}
          {grant && <div className="pair-code">
            <p role="status">{remaining ? <>PIN <strong>{grant.code}</strong> · {roles[grant.role]} · {grant.hours} godz.</> : 'PIN wygasł'}</p>
            {!!remaining && <><span>Pozostało {remaining} s</span>
              <button className="button button-secondary" onClick={async () => {
                try { await navigator.clipboard.writeText(grant.code); }
                catch { setError('Kopiowanie niedostępne. Przepisz widoczny PIN.'); }
              }}>Kopiuj PIN</button></>}
            <p>Wpisz wszystkie 4 cyfry, również początkowe zero. Nowy PIN zastąpi poprzedni z tej sesji.</p>
          </div>}
          <p className="pd-validity"><Clock />PIN jest ważny 5 minut.</p>
        </section>
        {standalone && <figure className="pd-surface pd-devices-art">
          <div className="pd-pair-image" aria-hidden="true" />
          <figcaption>Dostęp dla kamery i widza ustawisz w meczu.</figcaption>
        </figure>}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="pd-device-heading">
        <h2>{history ? 'Historia dostępu' : 'Urządzenia'}</h2>
        <button className="pd-link" onClick={() => setHistory(!history)}>
          {history ? 'Aktualnie uprawnione' : 'Historia dostępu'} <ArrowUpRight />
        </button>
      </div>
      {displayed.length ? <table className="pd-table pd-devices">
        <thead><tr><th>Urządzenie</th><th>Rola</th><th>Dostęp do</th><th className="sr-only">Stan dostępu</th></tr></thead>
        <tbody>{displayed.map(device => <tr key={device.id}>
          <td><details>
            <summary><Smartphone /><b>{device.name}</b></summary>
            {device.game_id ? 'Mecz #' + device.game_id : 'Dostęp ogólny'}
            <p>{device.permissions.map(p => permissionLabels[p]).join(', ')}</p>
          </details></td>
          <td>{roles[device.role]}</td>
          <td>{new Date(device.expires_at * 1000).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })}</td>
          <td>{history ? (device.revoked ? 'Cofnięty' : 'Wygasły') :
            <button type="button" className="pd-outline" disabled={disabled} onClick={() => revoke(device)}>Cofnij dostęp</button>}
          </td>
        </tr>)}</tbody>
      </table> : <p className="pd-empty">{loading ? 'Wczytywanie urządzeń…' : history ? 'Brak cofniętych i wygasłych dostępów.' : 'Brak urządzeń z aktywnym dostępem.'}</p>}
      <div className="pd-device-foot">
        <button className="pd-link" disabled={disabled || loading} onClick={() => run(refresh)}>Odśwież listę</button>
        <details><summary>Jak działa dostęp?</summary>
          <p>Ważny dostęp nie potwierdza połączenia urządzenia. Po cofnięciu uprawnień telefon może dołączyć nowym PIN-em. Poprzedni token pozostaje nieważny.</p>
          <p>Panel jest publiczny. W aplikacji internetowej kamera tylko proponuje wynik, który zatwierdza operator. Grę lokalną udostępnisz z telefonu, potwierdzając przekazanie jej serwerowi. Archiwum pozostaje tylko do odczytu.</p>
        </details>
      </div>
    </>}
  </section>;
}
