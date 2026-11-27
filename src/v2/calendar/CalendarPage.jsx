import { useEffect, useMemo, useState } from 'react';
import { createVionDataStore } from '../data';
import Button from '../components/ui/Button';
import Dialog, { ConfirmDialog } from '../components/ui/Dialog';
import FormField from '../components/ui/FormField';
import {
  formatCalendarDay,
  formatCalendarRange,
  getCalendarDays,
  getCalendarRange,
  getEventOccurrences,
  getLocalDateString,
  shiftCalendarDate,
} from './calendarHelpers';

const VIEWS = [
  { id: 'day', label: 'Gün' },
  { id: 'week', label: 'Hafta' },
  { id: 'month', label: 'Ay' },
];

const RECURRENCES = [
  { id: 'none', label: 'Tekrar yok' },
  { id: 'daily', label: 'Her gün' },
  { id: 'weekdays', label: 'Hafta içi' },
  { id: 'weekly', label: 'Her hafta' },
  { id: 'monthly', label: 'Her ay' },
  { id: 'custom', label: 'Belirli gün aralığı' },
];

const WORKSPACES = [
  { id: 'personal', label: 'Kişisel' },
  { id: 'education', label: 'Eğitim' },
  { id: 'work', label: 'İş' },
  { id: 'sport', label: 'Spor' },
  { id: 'hobby', label: 'Hobi' },
];

const EVENT_COLORS = [
  { id: 'blue', label: 'Mavi', color: '#4f6bff' },
  { id: 'violet', label: 'Mor', color: '#8b5cf6' },
  { id: 'mint', label: 'Yeşil', color: '#159570' },
  { id: 'orange', label: 'Turuncu', color: '#d28a25' },
  { id: 'rose', label: 'Pembe', color: '#d85d82' },
];

const EMPTY_DRAFT = {
  title: '',
  description: '',
  startDate: '',
  startTime: '09:00',
  endDate: '',
  endTime: '10:00',
  workspaceId: 'personal',
  recurrence: 'none',
  recurrenceInterval: '2',
  color: 'blue',
  meetingNotes: '',
};

const WEEKDAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function toDraft(event, defaultDate) {
  if (!event) {
    return {
      ...EMPTY_DRAFT,
      startDate: defaultDate,
      endDate: defaultDate,
    };
  }
  return {
    title: event.title || '',
    description: event.description || '',
    startDate: event.startDate || event.date || defaultDate,
    startTime: event.startTime || '09:00',
    endDate: event.endDate || event.startDate || event.date || defaultDate,
    endTime: event.endTime || '10:00',
    workspaceId: event.workspaceId || 'personal',
    recurrence: event.recurrence || 'none',
    recurrenceInterval: String(event.recurrenceInterval || 2),
    color: event.color || 'blue',
    meetingNotes: event.meetingNotes || '',
  };
}

function getColor(colorId) {
  return EVENT_COLORS.find(color => color.id === colorId)?.color || EVENT_COLORS[0].color;
}

function getRecurrenceLabel(recurrenceId, interval) {
  const recurrence = RECURRENCES.find(item => item.id === recurrenceId);
  if (!recurrence || recurrenceId === 'none') return '';
  return recurrenceId === 'custom' ? `Her ${interval} günde` : recurrence.label;
}

function getWorkspaceLabel(workspaceId) {
  return WORKSPACES.find(item => item.id === workspaceId)?.label || 'Kişisel';
}

function EventForm({ event, defaultDate, onCancel, onSave, isSaving }) {
  const [draft, setDraft] = useState(() => toDraft(event, defaultDate));
  const [error, setError] = useState('');
  const setField = (field, value) => setDraft(current => ({ ...current, [field]: value }));

  const submit = formEvent => {
    formEvent.preventDefault();
    const title = draft.title.trim();
    const recurrenceInterval = Number(draft.recurrenceInterval);
    if (!title) {
      setError('Etkinlik adı boş bırakılamaz.');
      return;
    }
    if (!draft.startDate || !draft.endDate || draft.endDate < draft.startDate) {
      setError('Bitiş tarihi, başlangıç tarihiyle aynı veya daha ileri olmalı.');
      return;
    }
    if (draft.endDate === draft.startDate && draft.endTime <= draft.startTime) {
      setError('Etkinlik bitiş saati başlangıç saatinden sonra olmalı.');
      return;
    }
    if (draft.recurrence === 'custom' && (!Number.isInteger(recurrenceInterval) || recurrenceInterval < 1 || recurrenceInterval > 365)) {
      setError('Tekrar aralığı 1 ile 365 gün arasında olmalı.');
      return;
    }

    onSave({
      title,
      description: draft.description.trim(),
      startDate: draft.startDate,
      startTime: draft.startTime,
      endDate: draft.endDate,
      endTime: draft.endTime,
      workspaceId: draft.workspaceId,
      recurrence: draft.recurrence,
      recurrenceInterval: draft.recurrence === 'custom' ? recurrenceInterval : null,
      color: draft.color,
      meetingNotes: draft.meetingNotes.trim(),
    }, setError);
  };

  return (
    <form className="v2-event-form" onSubmit={submit}>
      <FormField id="event-title" label="Etkinlik adı" value={draft.title} onChange={eventChange => setField('title', eventChange.target.value)} placeholder="Örn. Matematik dersi" maxLength={120} required autoFocus />
      <label className="v2-event-field" htmlFor="event-description">
        <span>Açıklama</span>
        <textarea id="event-description" value={draft.description} onChange={eventChange => setField('description', eventChange.target.value)} rows="2" maxLength={1000} placeholder="Etkinlik hakkında kısa bilgi." />
      </label>
      <div className="v2-event-form-grid">
        <FormField id="event-start-date" label="Başlangıç tarihi" type="date" value={draft.startDate} onChange={eventChange => setField('startDate', eventChange.target.value)} required />
        <FormField id="event-start-time" label="Başlangıç saati" type="time" value={draft.startTime} onChange={eventChange => setField('startTime', eventChange.target.value)} required />
        <FormField id="event-end-date" label="Bitiş tarihi" type="date" value={draft.endDate} onChange={eventChange => setField('endDate', eventChange.target.value)} required />
        <FormField id="event-end-time" label="Bitiş saati" type="time" value={draft.endTime} onChange={eventChange => setField('endTime', eventChange.target.value)} required />
        <label className="v2-event-field" htmlFor="event-workspace">
          <span>Çalışma alanı</span>
          <select id="event-workspace" value={draft.workspaceId} onChange={eventChange => setField('workspaceId', eventChange.target.value)}>
            {WORKSPACES.map(workspace => <option value={workspace.id} key={workspace.id}>{workspace.label}</option>)}
          </select>
        </label>
        <label className="v2-event-field" htmlFor="event-recurrence">
          <span>Tekrar</span>
          <select id="event-recurrence" value={draft.recurrence} onChange={eventChange => setField('recurrence', eventChange.target.value)}>
            {RECURRENCES.map(recurrence => <option value={recurrence.id} key={recurrence.id}>{recurrence.label}</option>)}
          </select>
        </label>
        {draft.recurrence === 'custom' && (
          <FormField id="event-recurrence-interval" label="Kaç günde bir?" type="number" min="1" max="365" value={draft.recurrenceInterval} onChange={eventChange => setField('recurrenceInterval', eventChange.target.value)} />
        )}
      </div>
      <fieldset className="v2-event-color-field">
        <legend>Etkinlik rengi</legend>
        <div>
          {EVENT_COLORS.map(color => (
            <button type="button" key={color.id} aria-label={color.label} aria-pressed={draft.color === color.id} className={draft.color === color.id ? 'selected' : ''} style={{ '--event-color': color.color }} onClick={() => setField('color', color.id)} />
          ))}
        </div>
      </fieldset>
      <label className="v2-event-field" htmlFor="event-meeting-notes">
        <span>Toplantı notları</span>
        <textarea id="event-meeting-notes" value={draft.meetingNotes} onChange={eventChange => setField('meetingNotes', eventChange.target.value)} rows="3" maxLength={4000} placeholder="Gündem, önemli kararlar veya toplantı sonrası notlar." />
      </label>
      {error && <p className="v2-event-form-error" role="alert">{error}</p>}
      <div className="v2-dialog-actions">
        <Button type="button" onClick={onCancel}>Vazgeç</Button>
        <Button type="submit" variant="primary" loading={isSaving}>{event ? 'Değişiklikleri kaydet' : 'Etkinlik oluştur'}</Button>
      </div>
    </form>
  );
}

function EventCard({ occurrence, archived, onEdit, onArchive, onRestore, onDelete }) {
  const { event } = occurrence;
  const startTime = occurrence.isStart ? event.startTime || '09:00' : '';
  const endTime = occurrence.isEnd ? event.endTime || '10:00' : '';
  const timeLabel = startTime
    ? `${startTime}${endTime ? `–${endTime}` : ''}`
    : 'Devam ediyor';

  return (
    <article className={`v2-calendar-event${occurrence.isStart ? '' : ' is-continuation'}`} style={{ '--event-color': getColor(event.color) }}>
      <button type="button" className="v2-calendar-event-main" onClick={() => onEdit(event)} title="Etkinliği düzenle">
        <strong>{event.title}</strong>
        <span>{timeLabel}</span>
        <small>{getWorkspaceLabel(event.workspaceId)}</small>
        {event.recurrence && event.recurrence !== 'none' && <small>↻ {getRecurrenceLabel(event.recurrence, event.recurrenceInterval)}</small>}
      </button>
      <div className="v2-calendar-event-actions">
        {archived ? (
          <>
            <button type="button" onClick={() => onRestore(event)}>Geri al</button>
            <button type="button" onClick={() => onDelete(event)}>Sil</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => onEdit(event)}>Düzenle</button>
            <button type="button" onClick={() => onArchive(event)}>Arşivle</button>
          </>
        )}
      </div>
    </article>
  );
}

function CalendarDayColumn({ date, occurrences, today, selectedDate, compact, onSelectDate, onAddEvent, onEdit, onArchive, onRestore, onDelete, archived }) {
  const dayOccurrences = occurrences.filter(occurrence => occurrence.date === date);
  const isToday = date === today;
  const isSelected = date === selectedDate;
  return (
    <section className={`v2-calendar-day-column${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}${compact ? ' is-compact' : ''}`}>
      <header>
        <button type="button" className="v2-calendar-date-button" onClick={() => onSelectDate(date)} aria-label={`${formatCalendarDay(date, { weekday: 'long', day: 'numeric', month: 'long' })} gün görünümünü aç`}>
          <span>{formatCalendarDay(date, { weekday: compact ? 'narrow' : 'short' })}</span>
          <strong>{formatCalendarDay(date, { day: 'numeric' })}</strong>
        </button>
        {!archived && <button type="button" className="v2-calendar-add-day" onClick={() => onAddEvent(date)} aria-label={`${formatCalendarDay(date, { day: 'numeric', month: 'long' })} tarihine etkinlik ekle`}>＋</button>}
      </header>
      <div className="v2-calendar-day-events">
        {dayOccurrences.map(occurrence => (
          <EventCard
            occurrence={occurrence}
            archived={archived}
            key={`${occurrence.event.id}-${occurrence.occurrenceStart}-${date}`}
            onEdit={onEdit}
            onArchive={onArchive}
            onRestore={onRestore}
            onDelete={onDelete}
          />
        ))}
        {dayOccurrences.length === 0 && !compact && <p className="v2-calendar-no-events">Plan yok</p>}
      </div>
    </section>
  );
}

export default function CalendarPage() {
  const [repository, setRepository] = useState(null);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(getLocalDateString);
  const [view, setView] = useState('week');
  const [showArchived, setShowArchived] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [defaultEventDate, setDefaultEventDate] = useState(getLocalDateString);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [occurrences, setOccurrences] = useState([]);
  const [occurrenceError, setOccurrenceError] = useState('');
  const today = getLocalDateString();
  const range = useMemo(() => getCalendarRange(view, selectedDate), [view, selectedDate]);

  useEffect(() => {
    try {
      const eventRepository = createVionDataStore().events;
      setRepository(eventRepository);
      setEvents(eventRepository.list({ includeArchived: true }));
    } catch (loadError) {
      setError(`Takvim yüklenemedi: ${loadError.message}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const activeEvents = useMemo(() => events.filter(event => !event.archivedAt), [events]);
  const archivedEvents = useMemo(() => events.filter(event => event.archivedAt), [events]);
  useEffect(() => {
    try {
      setOccurrences(getEventOccurrences(activeEvents, range.startDate, range.endDate));
      setOccurrenceError('');
    } catch (occurrenceError) {
      setOccurrences([]);
      setOccurrenceError(`Etkinlikler gösterilemedi: ${occurrenceError.message}`);
    }
  }, [activeEvents, range.startDate, range.endDate]);
  const monthDays = useMemo(
    () => view === 'month' ? getCalendarDays(range.startDate, range.endDate) : [],
    [view, range.startDate, range.endDate],
  );
  const isCurrentMonth = today.slice(0, 7) === selectedDate.slice(0, 7);
  const visibleOccurrenceCount = view === 'month'
    ? occurrences.filter(occurrence => occurrence.date.slice(0, 7) === selectedDate.slice(0, 7)).length
    : occurrences.length;
  const title = formatCalendarRange(view, selectedDate);

  const refreshEvents = () => {
    if (!repository) return;
    setEvents(repository.list({ includeArchived: true }));
    setError('');
  };

  const openNewEvent = (date = selectedDate) => {
    setEditingEvent(null);
    setDefaultEventDate(date);
    setShowEventForm(true);
    setError('');
  };

  const saveEvent = (values, setFormError) => {
    if (!repository) return;
    setIsSaving(true);
    try {
      if (editingEvent) repository.update(editingEvent.id, values);
      else repository.create(values);
      refreshEvents();
      setShowEventForm(false);
      setEditingEvent(null);
    } catch (saveError) {
      setFormError(`Etkinlik kaydedilemedi: ${saveError.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const archiveEvent = event => {
    try {
      repository.archive(event.id);
      refreshEvents();
    } catch (archiveError) {
      setError(`Etkinlik arşivlenemedi: ${archiveError.message}`);
    }
  };

  const restoreEvent = event => {
    try {
      repository.restore(event.id);
      refreshEvents();
    } catch (restoreError) {
      setError(`Etkinlik geri alınamadı: ${restoreError.message}`);
    }
  };

  const permanentlyDeleteEvent = () => {
    try {
      repository.permanentlyDelete(pendingDelete.id);
      setPendingDelete(null);
      refreshEvents();
    } catch (deleteError) {
      setError(`Etkinlik silinemedi: ${deleteError.message}`);
      setPendingDelete(null);
    }
  };

  const openEditEvent = event => {
    setEditingEvent(event);
    setDefaultEventDate(event.startDate || event.date || selectedDate);
    setShowEventForm(true);
    setError('');
  };

  const changeView = nextView => setView(nextView);
  const goToday = () => {
    setSelectedDate(today);
    setShowArchived(false);
  };

  const renderCalendar = () => {
    if (view === 'month') {
      return (
        <div className="v2-calendar-month">
          <div className="v2-calendar-weekdays">{WEEKDAY_LABELS.map(day => <span key={day}>{day}</span>)}</div>
          <div className="v2-calendar-month-grid">
            {monthDays.map(date => {
              const isOutsideMonth = date.slice(0, 7) !== selectedDate.slice(0, 7);
              const dayOccurrences = occurrences.filter(occurrence => occurrence.date === date);
              return (
                <section className={`v2-calendar-month-day${isOutsideMonth ? ' is-outside' : ''}${date === today ? ' is-today' : ''}${date === selectedDate ? ' is-selected' : ''}`} key={date}>
                  <header>
                    <button type="button" onClick={() => { setSelectedDate(date); setView('day'); }} aria-label={`${formatCalendarDay(date, { day: 'numeric', month: 'long' })} gününü aç`}>
                      <span>{formatCalendarDay(date, { day: 'numeric' })}</span>
                    </button>
                    <button type="button" className="v2-calendar-add-day" onClick={() => openNewEvent(date)} aria-label={`${formatCalendarDay(date, { day: 'numeric', month: 'long' })} tarihine etkinlik ekle`}>＋</button>
                  </header>
                  <div className="v2-calendar-month-events">
                    {dayOccurrences.slice(0, 3).map(occurrence => (
                      <button
                        type="button"
                        className="v2-calendar-month-event"
                        key={`${occurrence.event.id}-${occurrence.occurrenceStart}-${date}`}
                        style={{ '--event-color': getColor(occurrence.event.color) }}
                        title={`${occurrence.event.title} · ${occurrence.event.startTime || ''}`}
                        onClick={() => openEditEvent(occurrence.event)}
                      >
                        {occurrence.isStart && <small>{occurrence.event.startTime || '09:00'}</small>}
                        <span>{occurrence.event.title}</span>
                      </button>
                    ))}
                    {dayOccurrences.length > 3 && <span className="v2-calendar-more">+{dayOccurrences.length - 3} etkinlik</span>}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      );
    }

    const days = getCalendarDays(range.startDate, range.endDate);
    return (
      <div className={`v2-calendar-columns view-${view}`}>
        {days.map(date => (
          <CalendarDayColumn
            date={date}
            occurrences={occurrences}
            today={today}
            selectedDate={selectedDate}
            compact={view === 'week'}
            key={date}
            onSelectDate={nextDate => { setSelectedDate(nextDate); setView('day'); }}
            onAddEvent={openNewEvent}
            onEdit={openEditEvent}
            onArchive={archiveEvent}
            onRestore={restoreEvent}
            onDelete={setPendingDelete}
            archived={false}
          />
        ))}
      </div>
    );
  };

  return (
    <section className="v2-calendar-page" aria-label="Takvim yönetimi">
      <div className="v2-calendar-toolbar">
        <div className="v2-calendar-navigation">
          <Button type="button" aria-label="Önceki dönem" onClick={() => setSelectedDate(current => shiftCalendarDate(view, current, -1))}>‹</Button>
          <Button type="button" onClick={goToday}>Bugün</Button>
          <Button type="button" aria-label="Sonraki dönem" onClick={() => setSelectedDate(current => shiftCalendarDate(view, current, 1))}>›</Button>
          <h2>{title}</h2>
        </div>
        <div className="v2-calendar-toolbar-actions">
          <div className="v2-calendar-view-switch" role="tablist" aria-label="Takvim görünümü">
            {VIEWS.map(item => <button type="button" role="tab" aria-selected={view === item.id} className={view === item.id ? 'active' : ''} key={item.id} onClick={() => changeView(item.id)}>{item.label}</button>)}
          </div>
          <Button type="button" onClick={() => setShowArchived(value => !value)}>{showArchived ? 'Takvime dön' : `Arşiv (${archivedEvents.length})`}</Button>
          {!showArchived && <Button type="button" variant="primary" onClick={() => openNewEvent()}>＋ Etkinlik ekle</Button>}
        </div>
      </div>

      {(error || occurrenceError) && <p className="v2-calendar-error" role="alert">{error || occurrenceError}</p>}
      {isLoading ? (
        <div className="v2-calendar-empty"><span className="v2-button-spinner" aria-hidden="true" /><p>Takvim yükleniyor...</p></div>
      ) : showArchived ? (
        <div className="v2-calendar-archive">
          <div className="v2-calendar-archive-heading"><h3>Arşivlenen etkinlikler</h3><span>{archivedEvents.length} etkinlik</span></div>
          {archivedEvents.length === 0 ? (
            <div className="v2-calendar-empty"><strong>Arşiv boş</strong><p>Arşivlediğin etkinlikler burada görünür.</p></div>
          ) : archivedEvents.map(event => (
            <EventCard
              occurrence={{ event, date: event.startDate || event.date, occurrenceStart: event.startDate || event.date, occurrenceEnd: event.endDate || event.startDate || event.date, isStart: true, isEnd: true }}
              archived
              key={event.id}
              onEdit={openEditEvent}
              onArchive={archiveEvent}
              onRestore={restoreEvent}
              onDelete={setPendingDelete}
            />
          ))}
        </div>
      ) : (
        <>
          <div className="v2-calendar-summary">
            <span>{visibleOccurrenceCount} etkinlik · {view === 'month' && isCurrentMonth ? 'Bu ay' : title}</span>
            {selectedDate !== today && <button type="button" onClick={goToday}>Bugüne dön</button>}
          </div>
          {renderCalendar()}
        </>
      )}

      {showEventForm && (
        <Dialog
          title={editingEvent ? 'Etkinliği düzenle' : 'Yeni etkinlik'}
          description="Tarih, saat, tekrar düzeni ve toplantı notlarını belirle."
          onClose={() => { setShowEventForm(false); setEditingEvent(null); }}
          size="large"
        >
          <EventForm
            event={editingEvent}
            defaultDate={defaultEventDate}
            onCancel={() => { setShowEventForm(false); setEditingEvent(null); }}
            onSave={saveEvent}
            isSaving={isSaving}
          />
        </Dialog>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Etkinlik kalıcı olarak silinsin mi?"
          description={`“${pendingDelete.title}” etkinliği geri alınamayacak şekilde silinecek.`}
          confirmLabel="Kalıcı sil"
          variant="danger"
          onCancel={() => setPendingDelete(null)}
          onConfirm={permanentlyDeleteEvent}
        />
      )}
    </section>
  );
}
