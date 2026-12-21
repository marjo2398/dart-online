import { useState } from 'react';
import type { Player } from '../types';

export function Avatar({ player }: { player?: Pick<Player,'name'|'avatar'> }) {
  if (!player) return null;
  return player.avatar
    ? <img alt="" loading="lazy" decoding="async" className="pd-mini" src={'data:image/jpeg;base64,' + player.avatar} />
    : <span aria-hidden="true" className="pd-mini" data-initial={Array.from(player.name)[0]?.toLocaleUpperCase('pl')} />;
}

async function thumbnail(file: File) {
  if (!['image/jpeg','image/webp','image/png'].includes(file.type) || file.size > 12 * 1024 * 1024)
    throw Error('Wybierz zdjęcie JPG, PNG lub WebP do 12 MB.');
  const picture = await createImageBitmap(file);
  try {
    const side = Math.min(picture.width, picture.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(224, side);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Nie można przygotować zdjęcia.');
    ctx.drawImage(picture, (picture.width-side)/2, (picture.height-side)/2, side, side, 0, 0, canvas.width, canvas.height);
    for (const quality of [.85,.7,.5]) {
      const encoded = canvas.toDataURL('image/jpeg',quality).split(',')[1];
      if (encoded && encoded.length <= 65536) return encoded;
    }
    throw Error('Wybierz inne zdjęcie.');
  } finally { picture.close(); }
}

export function AvatarInput({ player, change, loading, setLoading }: {
  player: Player; change: (avatar:string)=>void; loading:boolean; setLoading:(busy:boolean)=>void
}) {
  const [error,setError] = useState('');
  return <div className="pd-photo">
    <Avatar player={player} />
    <label className="pd-outline">{loading ? 'Przygotowuję…' : player.avatar ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
      <input type="file" aria-label="Zdjęcie profilowe" accept="image/jpeg,image/png,image/webp" disabled={loading}
        onChange={async event=>{
          const file=event.target.files?.[0];
          event.target.value='';
          if (!file) return;
          setError(''); setLoading(true);
          try { change(await thumbnail(file)); }
          catch (e) { setError(e instanceof Error && !(e instanceof DOMException) ? e.message : 'Nie udało się odczytać obrazu.'); }
          finally { setLoading(false); }
        }}/>
    </label>
    {player.avatar && <button className="pd-link" type="button" disabled={loading} onClick={()=>change('')}>Usuń zdjęcie</button>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
