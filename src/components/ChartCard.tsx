import type { ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function ChartCard({ title, subtitle, children }: Props) {
  return (
    <div className="card">
      <div className="card-head">
        <h2 className="card-title">{title}</h2>
        {subtitle && <div className="card-subtitle">{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}
