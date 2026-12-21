import { Avatar } from './Avatar';
import { Activity, ChevronDown, Pause, Play, Plus, Trash2 } from 'lucide-react';
import type { GameSummary, Player } from '../types';
import { originLabel } from '../presentation';
import AnalysisLibrary from './Analysis';
import { PageTitle } from './DashboardUi';
import { phaseNames } from './MatchManagement';

interface MatchesProps {
  syncVersion: number;
  games: GameSummary[];
  players: Player[];
  busy: boolean;
  onNew: () => void;
  onOpen: (id: number) => void;
  onDelete: (id: number) => void;
}

export default function Matches({ syncVersion, games, players, busy, onNew, onOpen, onDelete }: MatchesProps) {
  return <>
    <PageTitle title="Mecze">
      <button className="pd-primary" onClick={onNew} disabled={busy}><Plus />Nowy mecz</button>
    </PageTitle>
    <section className="pd-active">
      <h2>Aktywne mecze</h2>
      {!games.length && <p className="pd-empty">Brak aktywnych meczów. Wybierz „Nowy mecz”, aby rozpocząć grę.</p>}
      <div className="pd-cards">
        {games.map(game => {
          const playing = game.operation_state === 'playing';
          const sets = game.config.match.unit === 'sets';
          const readOnly = game.origin?.read_only;
          const Status = game.operation_state === 'paused' ? Pause : Activity;
          return <article className="pd-surface pd-card" key={game.id}>
            <details className="pd-match-meta">
              <summary className="pd-between">
                <b>{game.starting_score} · {sets && 'Sety · '}Leg {game.current_leg}<ChevronDown /><span className="sr-only">Szczegóły meczu #{game.id}</span></b>
                <span className={playing ? '' : 'pd-hold'}><Status />{playing ? 'W grze' : phaseNames[game.operation_state]}</span>
              </summary>
              <p>Mecz #{game.id} · {game.format_description} · {game.visit_count} wizyt · {originLabel(game)}</p>
              {game.visit_count === 0 && !readOnly && <button className="button button-danger-ghost" disabled={busy}
                onClick={() => onDelete(game.id)}><Trash2 />Usuń pusty mecz</button>}
            </details>
            <div className="pd-row"><span>Gracz</span><span>{sets ? 'Sety' : 'Legi'}</span><span>Pozostało</span></div>
            {[game.player1, game.player2].map(player => {
              const active = playing && player.id === game.current_player_id;
              return <div key={player.id} className={'pd-row pd-player' + (active ? ' on' : '')}>
                <strong><Avatar player={players.find(p=>p.id===player.id)}/>{active && <span className="sr-only">Rzuca </span>}{player.name}</strong>
                <b>{sets ? player.sets : player.legs}</b><b>{player.remaining}</b>
              </div>;
            })}
            <button className="pd-resume" disabled={busy} onClick={() => onOpen(game.id)}>
              <Play />{readOnly ? 'Otwórz archiwum' : 'Wznów mecz'}
            </button>
          </article>;
        })}
      </div>
    </section>
    <AnalysisLibrary syncVersion={syncVersion} allHistory onOpenGame={onOpen} />
  </>;
}
