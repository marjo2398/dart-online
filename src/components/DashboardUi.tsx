import type { ReactNode } from 'react';
import { Search } from 'lucide-react';

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="pd-title"><h1>{title}</h1>{children}</div>;
}

export function PlayerSearch({ value, onChange }: { value: string; onChange: (q: string) => void }) {
  return <label className="pd-search">
    <Search aria-hidden="true" />
    <input type="search" aria-label="Szukaj gracza" placeholder="Szukaj gracza" value={value}
      onChange={event => onChange(event.target.value)} />
  </label>;
}

export const averageLabel = (value: number | null | undefined) =>
  value == null ? '—' : value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
