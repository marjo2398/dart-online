import { useRef } from 'react';
import { createPortal } from 'react-dom';
import type { GameSnapshot } from '../types';

const thresholds = [0,25,30,35,40,45,50,55,60,70,80,90,100];
const labels = ['Trafiasz w ścianę?', 'Lipa w chuj', 'Słabiutko', 'Coś się dzieje',
  'Przeciętnie', 'Przyzwoicie', 'Dobra gra', 'Bardzo dobrze', 'Mocny zawodnik',
  'Lokalny kozak', 'Pan profesor', 'Dzwońcie do PDC', 'Ja pierdolę!'];
const pace = ['56+','47–56','40–47','35–40','31–35','28–31','26–28','24–26','20–24','18–20','16–18','14–16','≤14'];

export function trainingRating(s: GameSnapshot, pid:number) {
  let points=0, darts=0, opened=s.game.config.scoring.in==='straight';
  const done=()=>darts>=45 || points===451 || (points>=461 && points<=499 && points%2===1);
  for (const visit of s.visits) {
    if (visit.player_id!==pid || visit.leg_no!==s.game.current_leg) continue;
    const fields=s.darts.filter(d=>d.visit_id===visit.id);
    if (fields.length===visit.darts_used && fields.length>0) {
      const before=points;
      for (const [i,{field}] of fields.entries()) {
        const double=field==='50'||field.startsWith('D');
        opened ||= double || (s.game.config.scoring.in==='master' && field.startsWith('T'));
        if (opened) points+=field==='MISS'?0:field==='25'||field==='50'?Number(field):
          Number(field.slice(1))*(double?2:field.startsWith('T')?3:1);
        darts++;
        if (visit.is_bust && i===fields.length-1) points=before;
        if (done()) return {points,darts};
      }
      points=before+visit.applied_score;
    } else {
      if (darts+visit.darts_used>45) break;
      points+=visit.applied_score;
      darts+=visit.darts_used;
    }
    if (done()) break;
  }
  return {points,darts};
}

export function Training({snapshot,pid}:{snapshot?:GameSnapshot;pid?:number}) {
  const ref=useRef<HTMLDialogElement>(null);
  const score=snapshot && pid!=null?trainingRating(snapshot,pid):null;
  const avg=score?.darts?score.points*3/score.darts:null;
  const index=avg==null?-1:thresholds.filter(t=>avg>=t).length-1;
  return <>
    <button className="training-link" type="button" aria-label="Ocena gry" onClick={()=>{
      const dialog=ref.current;
      dialog?.showModal();
      dialog?.querySelector('tr[aria-current]')?.scrollIntoView({block:'center'});
    }}>{snapshot?'ⓘ':'Ocena gry · 501'}</button>
    {createPortal(<dialog className="training-sheet" ref={ref} aria-label="Ocena gry">
      <form method="dialog"><button className="button button-secondary">Zamknij</button></form>
      <h2>{snapshot && snapshot.players.find(p=>p.id===pid)?.name+" · "}Trening 501</h2>
      {score && <p>Średnia punktowania <b>{avg?.toFixed(2)??'—'}</b> · {score.darts} lotek</p>}
      <p>Do pierwszego pozostawienia doubla lub 45 lotek. Przy sumach liczy się koniec kolejki. D20 oznacza orientacyjną liczbę lotek do zdobycia 461 punktów.</p>
      <table><thead><tr><th>Śr. od</th><th>D20</th><th>Ocena</th><th>Poziom</th></tr></thead>
        <tbody>{labels.map((label,i)=><tr key={label} aria-current={index===i?true:undefined}>
          <td>{thresholds[i]}</td><td>{pace[i]}</td><td>{i<10?(i+1)+'/10':['💎','🔥','👑'][i-10]}</td><td>{label}</td>
        </tr>)}</tbody></table>
    </dialog>,document.body)}
  </>;
}
