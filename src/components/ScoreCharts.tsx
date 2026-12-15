import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { AnalysisMetrics, GameSummary } from '../types';
import { averageLabel } from './DashboardUi';

interface ChartProps {
  metrics?: AnalysisMetrics;
  latest: GameSummary[];
  playerId: number;
  aliases?: Record<number, number>;
  onMatch: (id: number) => void;
}

function Trend({ latest, playerId, aliases, onMatch }: Omit<ChartProps, 'metrics'>) {
  const gradient = useId();
  const [limit, setLimit] = useState(10);
  // History is newest first. Keep gaps for matches without eligible throws.
  const series = latest.slice(0, limit).reverse().map(game => {
    const player = [game.player1, game.player2].find(p => (aliases?.[p.id] ?? p.id) === playerId);
    const eligible = !game.decision || game.decision.kind === 'surrender';
    return { id: game.id, value: eligible && player?.darts ? 3 * player.points / player.darts : null };
  });
  const values = series.flatMap(p => p.value === null ? [] : [p.value]);
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 0;
  const step = [5, 10, 15, 20, 30, 40, 50, 60].find(s =>
    Math.ceil(high / s) - Math.floor(low / s) <= 3) ?? 60;
  const min = values.length ? Math.max(0, Math.floor(low / step) * step - (high - low < step ? step : 0)) : 0;
  const ticks = [3, 2, 1, 0].map(i => min + i * step);
  const points = series.map(({ id, value }, i) => ({
    id, value, x: (i + 0.5) * 100 / series.length, y: (ticks[0] - (value ?? min)) * 100 / (step * 3),
  }));
  const segments: string[][] = [[]];
  for (const point of points) {
    if (point.value === null) segments.push([]);
    else segments[segments.length - 1].push(point.x + ',' + point.y);
  }
  return <section className="pd-surface pd-trend">
    <div className="pd-between">
      <h2>Średnia na 3 lotki</h2>
      <label className="pd-select">
        <select value={limit} aria-label="Zakres wykresu" onChange={e => setLimit(Number(e.target.value))}>
          {[5, 10, 20].map(n => <option key={n} value={n}>Ostatnie {n} meczów</option>)}
        </select><ChevronDown />
      </label>
    </div>
    {values.length ? <div className={points.length > 10 ? 'pd-plot pd-dense' : 'pd-plot'}>
      {ticks.map((tick, i) => <div key={i} style={{ top: i * 100 / 3 + '%' }}><span>{tick}</span></div>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--mint)" stopOpacity=".33"/><stop offset="1" stopColor="var(--mint)" stopOpacity=".02"/>
        </linearGradient></defs>
        {segments.map((part, i) => part.length > 1 && <g key={i}>
          <polygon fill={'url(#' + gradient + ')'} points={part[0].split(',')[0] + ',100 ' + part.join(' ') + ' ' + part[part.length-1].split(',')[0] + ',100'} />
          <polyline points={part.join(' ')} stroke="var(--mint)" strokeWidth="3" vectorEffect="non-scaling-stroke" fill="none" />
        </g>)}
      </svg>
      {points.map((p, i) => {
        const label = 'Mecz #' + p.id + ' · ' + (p.value == null ? 'brak średniej' : averageLabel(p.value));
        return <span key={p.id} className="pd-sample" style={{ left: p.x + '%' }}>
          {p.value !== null && <button aria-label={'Raport · ' + label} title={label} onClick={() => onMatch(p.id)} style={{ top: p.y + '%' }}>
            <span>{averageLabel(p.value)}</span>
          </button>}
          <small title={label}>{p.value == null ? '–' : i + 1}</small>
        </span>;
      })}
    </div> : <p className="pd-empty">Brak punktowanych rzutów w wybranych meczach.</p>}
  </section>;
}

export default function ScoreCharts({ metrics: m, ...trend }: ChartProps) {
  const won = m?.wins ?? 0;
  const lost = m?.losses ?? 0;
  const draws = m?.draws ?? 0;
  const total = won + lost + draws;
  const wins = total ? 100 * won / total : 0;
  const balance = total ? 'conic-gradient(var(--mint) ' + wins + '%, #344753 0 ' +
    (100 * (won + lost) / total) + '%, #ecbc50 0)' : '#28383f';
  return <>
    <dl className="pd-numbers pd-stats-numbers">
      <div><dt>Średnia 3</dt><dd>{averageLabel(m?.average3)}</dd></div>
      <div><dt>Wygrane mecze</dt><dd>{total ? won + ' / ' + total : '—'}</dd></div>
      <div><dt>Najwyższe zejście</dt><dd>{m?.highest_checkout?.value ?? '—'}</dd></div>
      <div><dt>Rzuty 180</dt><dd>{m?.complete_visits ? m.bands['180'] : '—'}</dd></div>
    </dl>
    <div className="pd-charts">
      <Trend {...trend} />
      <section className="pd-surface pd-balance">
        <h2>Bilans meczów</h2>
        <div className="pd-ring" style={{ background: balance }}>
          <div><strong>{total ? wins.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + '%' : '—'}</strong>wygranych</div>
        </div>
        <dl>
          <div><dt>Wygrane</dt><dd>{won}</dd></div>
          <div><dt>Przegrane</dt><dd>{lost}</dd></div>
          {draws > 0 && <div><dt>Remisy</dt><dd>{draws}</dd></div>}
        </dl>
        {m && m.games !== total && <small>Poza bilansem pozostają mecze aktywne i decyzje administracyjne.</small>}
      </section>
    </div>
  </>;
}
