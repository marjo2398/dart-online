import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import type { GameSnapshot } from '../types';

export function Brand() {
  return <strong className="pd-logo"><span aria-hidden="true">P<i>D</i></span>PASZE DARTS</strong>;
}

export function DetailHeader({ state, onBack, label }: {
  state: 'checking' | 'online' | 'offline'; onBack: () => void; label: string;
}) {
  return <header className="pd-detail-header no-print">
    <Brand />
    <span className="pd-online" data-state={state}>{state === 'online' ? 'Online' : state === 'checking' ? 'Łączenie…' : 'Offline'}</span>
    <button type="button" onClick={onBack}><ArrowLeft aria-hidden />{label}</button>
  </header>;
}

export function RouteHint({ snapshot }: { snapshot: GameSnapshot }) {
  const { id, revision, current_player_id } = snapshot.game;
  const preferred = snapshot.profile_preferences?.[current_player_id ?? 0]?.preferred_double ?? '';
  const [route, setRoute] = useState<string>('');
  useEffect(() => {
    let live = true;
    setRoute('');
    api.hints(id, preferred).then(h => {
      if (live && h.revision === revision) setRoute(h.routes[0]?.join(' → ') ?? '');
    }).catch(() => { /* An optional hint never blocks score entry. */ });
    return () => { live = false; };
  }, [id, revision, preferred]);
  return route ? <span className="pd-route" aria-label={'Sugerowane zejście ' + route}>{route}</span> : null;
}
