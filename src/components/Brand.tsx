import { useEffect, useState } from 'react';
import { api } from '../api';
import type { GameSnapshot } from '../types';

export function Brand() {
  return <strong className="pd-logo"><span aria-hidden="true">P<i>D</i></span>PASZE DARTS</strong>;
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
