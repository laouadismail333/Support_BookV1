import { useCallback, useEffect, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import frLocale from '@fullcalendar/core/locales/fr';
import toast from 'react-hot-toast';
import { CalendarDays, Plus } from 'lucide-react';
import { api } from '../api/client';
import useAsync from '../hooks/useAsync';
import { CATEGORIES_PLANNING, categorie, toLocal, addDays, dureeH } from '../constants';
import PageHeader from '../components/PageHeader';
import PlanningForm from '../components/PlanningForm';
import TimerButton from '../components/TimerButton';
import { useOnTimerChange } from '../timer';
import './Planning.css';

const todayIso = () => toLocal(new Date()).slice(0, 10);

/** Tâche API → événement FullCalendar */
const toEvent = (t) => ({
  id: String(t.id),
  title: t.titre,
  start: t.debut,
  end: t.fin,
  allDay: t.journeeEntiere,
  backgroundColor: t.statut === 'Annulé' ? '#cbd5e1' : categorie(t.categorie).color,
  borderColor: t.statut === 'Annulé' ? '#cbd5e1' : categorie(t.categorie).color,
  classNames: [`st-${t.statut === 'Fait' ? 'fait' : t.statut === 'Annulé' ? 'annule' : 'planifie'}`],
  extendedProps: t,
});

/** Nouvelle fin si FullCalendar n'en fournit pas (passage journée entière ↔ horaire) */
const endOrDefault = (start, end, allDay) => {
  if (end) return end;
  const d = new Date(start);
  allDay ? d.setDate(d.getDate() + 1) : d.setHours(d.getHours() + 1);
  return d;
};

export default function Planning() {
  const calRef = useRef(null);
  const [editing, setEditing] = useState(null);
  const [visible, setVisible] = useState([]);          // tâches de la période affichée
  const { data: clients } = useAsync(() => api.clients.list(), []);
  const today = useAsync(() => api.planning.list({ from: `${todayIso()}T00:00`, to: `${addDays(todayIso(), 1)}T00:00` }), []);

  const refresh = useCallback(() => {
    calRef.current?.getApi().refetchEvents();
    today.reload();
  }, [today]);

  // Le chronomètre met à jour le temps passé : on rafraîchit
  useOnTimerChange(refresh);

  // Source d'événements : appelée par FullCalendar à chaque changement de période
  const fetchEvents = useCallback((info, success, failure) => {
    api.planning.list({ from: toLocal(info.start), to: toLocal(info.end) })
      .then((rows) => { setVisible(rows); success(rows.map(toEvent)); })
      .catch((e) => { toast.error(e.message); failure(e); });
  }, []);

  const onMove = async (info) => {
    const { event } = info;
    try {
      await api.planning.move(event.id, {
        debut: toLocal(event.start),
        fin: toLocal(endOrDefault(event.start, event.end, event.allDay)),
        journeeEntiere: event.allDay,
      });
      refresh();
    } catch (e) {
      toast.error(e.message);
      info.revert();
    }
  };

  const onSelect = (sel) => {
    calRef.current?.getApi().unselect();
    setEditing({ debut: toLocal(sel.start), fin: toLocal(sel.end), journeeEntiere: sel.allDay });
  };

  const newTask = () => {
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    const end = new Date(now); end.setHours(end.getHours() + 1);
    setEditing({ debut: toLocal(now), fin: toLocal(end), journeeEntiere: false });
  };

  const toggleFait = async (t) => {
    try { await api.planning.setStatut(t.id, t.statut === 'Fait' ? 'Planifié' : 'Fait'); refresh(); }
    catch (e) { toast.error(e.message); }
  };

  // Raccourci clavier : N = nouvelle tâche
  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() === 'n' && !editing && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) newTask();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing]);

  // Résumé de la période affichée
  const actives = visible.filter((t) => t.statut !== 'Annulé');
  const heuresParCat = CATEGORIES_PLANNING
    .map((c) => ({ ...c, h: actives.filter((t) => t.categorie === c.value && !t.journeeEntiere).reduce((a, t) => a + dureeH(t.debut, t.fin), 0) }))
    .filter((c) => c.h > 0);
  const totalH = heuresParCat.reduce((a, c) => a + c.h, 0);

  const todayRows = [...(today.data || [])].sort((a, b) => a.debut.localeCompare(b.debut));
  const faitesAuj = todayRows.filter((t) => t.statut === 'Fait').length;

  return (
    <div className="page">
      <PageHeader title="Planning" subtitle="Programmez vos journées — glissez une tâche pour la déplacer" icon={CalendarDays}>
        <button className="btn btn-primary" onClick={newTask}><Plus size={16} /> Tâche</button>
      </PageHeader>

      <div className="planning-grid">
        <section className="card calendar-card">
          <FullCalendar
            ref={calRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
            locale={frLocale}
            initialView="timeGridWeek"
            eventDisplay="block"
            headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek' }}
            firstDay={1}
            slotMinTime="07:00:00"
            slotMaxTime="21:00:00"
            scrollTime="08:00:00"
            slotDuration="00:30:00"
            businessHours={{ daysOfWeek: [1, 2, 3, 4, 5], startTime: '08:30', endTime: '17:30' }}
            eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
            nowIndicator
            selectable
            selectMirror
            editable
            dayMaxEvents={3}
            height={760}
            events={fetchEvents}
            select={onSelect}
            eventClick={(info) => setEditing(info.event.extendedProps)}
            eventDrop={onMove}
            eventResize={onMove}
            eventContent={(arg) => {
              const t = arg.event.extendedProps;
              return (
                <div className="ev">
                  {arg.timeText && <span className="ev-time">{arg.timeText}</span>}
                  <span className="ev-title">{t.statut === 'Fait' && '✓ '}{arg.event.title}</span>
                  {t.client && <span className="ev-client">{t.client}</span>}
                </div>
              );
            }}
          />
        </section>

        <aside className="planning-side">
          <section className="card">
            <div className="side-head">
              <h3>Aujourd'hui</h3>
              <span className="muted small">{faitesAuj} / {todayRows.length} faites</span>
            </div>
            {todayRows.length > 0 && (
              <div className="progress"><div style={{ width: `${(faitesAuj * 100) / todayRows.length}%` }} /></div>
            )}
            {today.loading ? <p className="muted small">Chargement…</p>
              : todayRows.length === 0 ? <p className="muted small">Rien de prévu. Sélectionnez un créneau dans le calendrier ou appuyez sur <b>N</b>.</p>
              : (
                <ul className="today-list">
                  {todayRows.map((t) => (
                    <li key={t.id} className={t.statut === 'Fait' ? 'done' : t.statut === 'Annulé' ? 'cancelled' : ''}>
                      <input type="checkbox" checked={t.statut === 'Fait'} disabled={t.statut === 'Annulé'}
                             onChange={() => toggleFait(t)} title="Marquer comme fait" />
                      {t.statut === 'Planifié' && <TimerButton planningId={t.id} />}
                      <button className="today-item" onClick={() => setEditing(t)}>
                        <span className="dot" style={{ background: categorie(t.categorie).color }} />
                        <span>
                          <b>{t.titre}</b>
                          <small>{t.journeeEntiere ? 'Journée entière' : `${t.debut.slice(11, 16)} – ${t.fin.slice(11, 16)}`}{t.client && ` · ${t.client}`}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
          </section>

          <section className="card">
            <div className="side-head">
              <h3>Période affichée</h3>
              <span className="muted small">{totalH} h planifiées</span>
            </div>
            {heuresParCat.length === 0 ? <p className="muted small">Aucune tâche horaire sur cette période.</p> : (
              <ul className="cat-list">
                {heuresParCat.map((c) => (
                  <li key={c.value}>
                    <div className="cat-label"><span><i style={{ background: c.color }} />{c.label}</span><b>{c.h} h</b></div>
                    <div className="bar-track"><div style={{ width: `${(c.h * 100) / totalH}%`, background: c.color }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card legend-card">
            {CATEGORIES_PLANNING.map((c) => <span key={c.value}><i style={{ background: c.color }} />{c.label}</span>)}
          </section>
        </aside>
      </div>

      {editing && (
        <PlanningForm task={editing} clients={clients || []} onClose={() => setEditing(null)}
                      onSaved={() => { setEditing(null); refresh(); }} />
      )}
    </div>
  );
}
