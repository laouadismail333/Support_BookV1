import { Play, Square } from 'lucide-react';
import { useTimer } from '../timer';

/** Bouton ▶ / ■ pour chronométrer une intervention ou une tâche du planning. */
export default function TimerButton({ interventionId, planningId, label = false }) {
  const { start, stop, isRunning } = useTimer();
  const target = interventionId ? { interventionId } : { planningId };
  const running = isRunning(target);

  return (
    <button
      type="button"
      className={`icon-btn timer-btn${running ? ' running' : ''}`}
      title={running ? 'Arrêter le chronomètre' : 'Démarrer le chronomètre'}
      onClick={(e) => { e.stopPropagation(); running ? stop() : start(target); }}
    >
      {running ? <Square size={14} /> : <Play size={14} />}
      {label && <span>{running ? 'Arrêter' : 'Chronométrer'}</span>}
    </button>
  );
}
