export default function Badge({ label, color = '#64748b' }) {
  return <span className="badge" style={{ background: `${color}1f`, color }}>{label}</span>;
}
