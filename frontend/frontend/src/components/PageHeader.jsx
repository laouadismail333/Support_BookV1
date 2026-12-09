import { Home } from 'lucide-react';

export default function PageHeader({ title, subtitle, icon: Icon = Home, children }) {
  return (
    <header className="page-header">
      <div className="page-title">
        <span className="page-icon"><Icon size={18} /></span>
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      <div className="page-actions">{children}</div>
    </header>
  );
}
