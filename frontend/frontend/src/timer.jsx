import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from './api/client';

const TimerContext = createContext(null);

/** Formate des secondes en H:MM:SS */
export const fmtChrono = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

/** Chronomètre global : un seul en cours par utilisateur, mesuré par l'horloge du serveur. */
export function TimerProvider({ children }) {
  const [timer, setTimer] = useState(null);   // { libelle, interventionId, planningId, secondes, base }
  const [now, setNow] = useState(Date.now());

  const load = useCallback(() => api.timer.current()
    .then((t) => setTimer(t ? { ...t, base: Date.now() } : null))
    .catch(() => {}), []);

  useEffect(() => { load(); }, [load]);
  // Resynchronise toutes les 60 s (un autre onglet / appareil a pu arrêter le chronomètre)
  useEffect(() => { const id = setInterval(load, 60000); return () => clearInterval(id); }, [load]);
  // Tic chaque seconde tant qu'un chronomètre tourne
  useEffect(() => {
    if (!timer) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const elapsed = timer ? timer.secondes + Math.floor((now - timer.base) / 1000) : 0;

  const changed = () => window.dispatchEvent(new Event('sb:timer'));

  const start = useCallback(async (target) => {
    try {
      const { timer: t, stopped } = await api.timer.start(target);
      if (stopped) toast.success(`Chronomètre précédent arrêté (${stopped.minutes} min reportées)`);
      setTimer({ ...t, base: Date.now() });
      changed();
    } catch (e) { toast.error(e.message); }
  }, []);

  const stop = useCallback(async () => {
    try {
      const r = await api.timer.stop();
      setTimer(null);
      toast.success(r.interventionId
        ? `${r.minutes} min → +${r.heuresAjoutees} h sur l'intervention`
        : `${r.minutes} min ajoutées à la tâche`);
      changed();
    } catch (e) { toast.error(e.message); load(); }
  }, [load]);

  const cancel = useCallback(async () => {
    if (!window.confirm('Annuler le chronomètre sans enregistrer le temps ?')) return;
    try { await api.timer.cancel(); setTimer(null); changed(); } catch (e) { toast.error(e.message); }
  }, []);

  const isRunning = (target) => !!timer && (
    (target.interventionId && timer.interventionId === target.interventionId) ||
    (target.planningId && timer.planningId === target.planningId));

  return (
    <TimerContext.Provider value={{ timer, elapsed, start, stop, cancel, isRunning }}>
      {children}
    </TimerContext.Provider>
  );
}

export const useTimer = () => useContext(TimerContext);

/** Écoute les changements du chronomètre (pour recharger une liste) */
export function useOnTimerChange(cb) {
  useEffect(() => {
    window.addEventListener('sb:timer', cb);
    return () => window.removeEventListener('sb:timer', cb);
  }, [cb]);
}
