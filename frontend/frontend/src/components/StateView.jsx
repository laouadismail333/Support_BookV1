/** Affiche chargement / erreur / vide, sinon les enfants. */
export default function StateView({ loading, error, empty, emptyText = 'Aucune donnée.', onRetry, children }) {
  if (error) return (
    <div className="state error">
      {error} {onRetry && <button className="btn btn-light" onClick={onRetry}>Réessayer</button>}
    </div>
  );
  if (loading) return <div className="state">Chargement…</div>;
  if (empty) return <div className="state">{emptyText}</div>;
  return children;
}
