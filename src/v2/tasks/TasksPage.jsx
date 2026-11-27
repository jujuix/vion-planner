import { useEffect, useMemo, useState } from 'react';
import { createVionDataStore } from '../data';
import Button from '../components/ui/Button';
import Dialog, { ConfirmDialog } from '../components/ui/Dialog';
import FormField from '../components/ui/FormField';
import {
  getLocalDateString,
  getNextDueDate,
  getTaskPriorityRank,
  TASK_PRIORITIES,
  TASK_RECURRENCES,
  TASK_WORKSPACES,
} from './taskHelpers';

const EMPTY_DRAFT = {
  title: '',
  description: '',
  dueDate: '',
  priority: 'medium',
  workspaceId: 'personal',
  labels: '',
  recurrence: 'none',
  recurrenceInterval: '2',
  subtasks: '',
};

const QUICK_FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'today', label: 'Bugün' },
  { id: 'upcoming', label: 'Yaklaşan' },
  { id: 'overdue', label: 'Geciken' },
  { id: 'completed', label: 'Tamamlanan' },
];

function createSubtaskId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function toDraft(task) {
  return {
    title: task.title || '',
    description: task.description || '',
    dueDate: task.dueDate || '',
    priority: task.priority || 'medium',
    workspaceId: task.workspaceId || 'personal',
    labels: (task.labels || []).join(', '),
    recurrence: task.recurrence || 'none',
    recurrenceInterval: String(task.recurrenceInterval || 2),
    subtasks: (task.subtasks || []).map(subtask => subtask.title).join('\n'),
  };
}

function formatDueDate(value) {
  if (!value) return 'Tarih yok';
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return 'Geçersiz tarih';
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function workspaceLabel(id) {
  return TASK_WORKSPACES.find(workspace => workspace.id === id)?.label || 'Kişisel';
}

function priorityLabel(id) {
  return TASK_PRIORITIES.find(priority => priority.id === id)?.label || 'Orta';
}

function recurrenceLabel(id) {
  return TASK_RECURRENCES.find(recurrence => recurrence.id === id)?.label || '';
}

function normalizeLabels(value) {
  return [...new Set(value.split(',').map(label => label.trim()).filter(Boolean))];
}

function getTaskSubtasks(value, existingSubtasks = []) {
  return value
    .split('\n')
    .map(title => title.trim())
    .filter(Boolean)
    .map((title, index) => {
      const existing = existingSubtasks[index];
      return {
        id: existing?.title === title ? existing.id || createSubtaskId() : createSubtaskId(),
        title,
        completed: existing?.title === title ? Boolean(existing.completed) : false,
      };
    });
}

function getScopeMatch(task, scope, today) {
  const dueDate = task.dueDate || '';
  if (scope === 'today') return dueDate === today && task.status !== 'done';
  if (scope === 'upcoming') return dueDate > today && task.status !== 'done';
  if (scope === 'overdue') return Boolean(dueDate && dueDate < today && task.status !== 'done');
  if (scope === 'completed') return task.status === 'done';
  return true;
}

function TaskForm({ task, onCancel, onSave, isSaving }) {
  const [draft, setDraft] = useState(() => task ? toDraft(task) : EMPTY_DRAFT);
  const [error, setError] = useState('');
  const setField = (field, value) => setDraft(current => ({ ...current, [field]: value }));

  const submit = event => {
    event.preventDefault();
    const title = draft.title.trim();
    const recurrenceInterval = Number(draft.recurrenceInterval);
    if (!title) {
      setError('Görev adı boş bırakılamaz.');
      return;
    }
    if (draft.recurrence === 'custom' && (!Number.isInteger(recurrenceInterval) || recurrenceInterval < 1 || recurrenceInterval > 365)) {
      setError('Tekrar aralığı 1 ile 365 gün arasında olmalı.');
      return;
    }

    onSave({
      title,
      description: draft.description.trim(),
      dueDate: draft.dueDate || null,
      priority: draft.priority,
      workspaceId: draft.workspaceId,
      labels: normalizeLabels(draft.labels),
      recurrence: draft.recurrence,
      recurrenceInterval: draft.recurrence === 'custom' ? recurrenceInterval : null,
      subtasks: getTaskSubtasks(draft.subtasks, task?.subtasks),
    }, setError);
  };

  return (
    <form className="v2-task-form" onSubmit={submit}>
      <FormField
        id="task-title"
        label="Görev adı"
        value={draft.title}
        onChange={event => setField('title', event.target.value)}
        placeholder="Örn. Matematik tekrarını tamamla"
        autoFocus
        maxLength={120}
        required
      />
      <label className="v2-task-field" htmlFor="task-description">
        <span>Açıklama</span>
        <textarea id="task-description" value={draft.description} onChange={event => setField('description', event.target.value)} rows="3" maxLength={1000} placeholder="İstersen görev için kısa bir açıklama ekle." />
      </label>
      <div className="v2-task-form-grid">
        <FormField id="task-due-date" label="Bitiş tarihi" type="date" value={draft.dueDate} onChange={event => setField('dueDate', event.target.value)} />
        <label className="v2-task-field" htmlFor="task-priority">
          <span>Öncelik</span>
          <select id="task-priority" value={draft.priority} onChange={event => setField('priority', event.target.value)}>
            {TASK_PRIORITIES.map(priority => <option value={priority.id} key={priority.id}>{priority.label}</option>)}
          </select>
        </label>
        <label className="v2-task-field" htmlFor="task-workspace">
          <span>Çalışma alanı</span>
          <select id="task-workspace" value={draft.workspaceId} onChange={event => setField('workspaceId', event.target.value)}>
            {TASK_WORKSPACES.map(workspace => <option value={workspace.id} key={workspace.id}>{workspace.label}</option>)}
          </select>
        </label>
        <label className="v2-task-field" htmlFor="task-recurrence">
          <span>Tekrar</span>
          <select id="task-recurrence" value={draft.recurrence} onChange={event => setField('recurrence', event.target.value)}>
            {TASK_RECURRENCES.map(recurrence => <option value={recurrence.id} key={recurrence.id}>{recurrence.label}</option>)}
          </select>
        </label>
        {draft.recurrence === 'custom' && (
          <FormField
            id="task-recurrence-interval"
            label="Kaç günde bir?"
            type="number"
            min="1"
            max="365"
            value={draft.recurrenceInterval}
            onChange={event => setField('recurrenceInterval', event.target.value)}
          />
        )}
      </div>
      <FormField id="task-labels" label="Etiketler" value={draft.labels} onChange={event => setField('labels', event.target.value)} placeholder="Örn. sınav, matematik" hint="Birden fazla etiketi virgülle ayır." />
      <label className="v2-task-field" htmlFor="task-subtasks">
        <span>Alt görevler</span>
        <textarea id="task-subtasks" value={draft.subtasks} onChange={event => setField('subtasks', event.target.value)} rows="3" placeholder={'Her satıra bir alt görev yaz.\nÖrn. Konu anlatımını oku'} />
      </label>
      {error && <p className="v2-task-form-error" role="alert">{error}</p>}
      <div className="v2-dialog-actions">
        <Button type="button" onClick={onCancel}>Vazgeç</Button>
        <Button type="submit" variant="primary" loading={isSaving}>{task ? 'Değişiklikleri kaydet' : 'Görev oluştur'}</Button>
      </div>
    </form>
  );
}

function TaskRow({ task, today, archived, onToggle, onEdit, onArchive, onRestore, onDelete, onToggleSubtask }) {
  const isOverdue = task.status !== 'done' && task.dueDate && task.dueDate < today;
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter(subtask => subtask.completed).length;

  return (
    <article className={`v2-task-row${task.status === 'done' ? ' is-complete' : ''}`}>
      {!archived && (
        <button
          type="button"
          className={`v2-task-check${task.status === 'done' ? ' checked' : ''}`}
          onClick={() => onToggle(task)}
          aria-label={task.status === 'done' ? `İşaretini kaldır: ${task.title}` : `Tamamlandı olarak işaretle: ${task.title}`}
        >{task.status === 'done' ? '✓' : ''}</button>
      )}
      <div className="v2-task-main">
        <div className="v2-task-title-line">
          <h3>{task.title}</h3>
          <span className={`v2-task-priority priority-${task.priority || 'medium'}`}>{priorityLabel(task.priority)}</span>
        </div>
        {task.description && <p className="v2-task-description">{task.description}</p>}
        <div className="v2-task-meta">
          <span className={isOverdue ? 'is-overdue' : ''}>{task.dueDate ? `◷ ${formatDueDate(task.dueDate)}` : 'Tarih yok'}</span>
          <span>{workspaceLabel(task.workspaceId)}</span>
          {task.recurrence && task.recurrence !== 'none' && <span>↻ {recurrenceLabel(task.recurrence)}</span>}
          {subtasks.length > 0 && <span>{completedSubtasks}/{subtasks.length} alt görev</span>}
          {(task.labels || []).map(label => <span className="v2-task-label" key={label}>{label}</span>)}
        </div>
        {subtasks.length > 0 && (
          <div className="v2-subtask-list">
            {subtasks.map((subtask, index) => (
              <button
                type="button"
                key={subtask.id || `${task.id}-subtask-${index}`}
                className={subtask.completed ? 'is-complete' : ''}
                onClick={() => !archived && onToggleSubtask(task, index)}
                disabled={archived}
              >
                <span>{subtask.completed ? '✓' : ''}</span>{subtask.title}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="v2-task-actions">
        {archived ? (
          <>
            <Button type="button" onClick={() => onRestore(task)}>Geri al</Button>
            <Button type="button" variant="danger" onClick={() => onDelete(task)}>Kalıcı sil</Button>
          </>
        ) : (
          <>
            <Button type="button" onClick={() => onEdit(task)}>Düzenle</Button>
            <Button type="button" onClick={() => onArchive(task)}>Arşivle</Button>
          </>
        )}
      </div>
    </article>
  );
}

export default function TasksPage() {
  const [repository, setRepository] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [workspaceFilter, setWorkspaceFilter] = useState('all');
  const [labelFilter, setLabelFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('dueDate');
  const today = getLocalDateString();

  useEffect(() => {
    try {
      const taskRepository = createVionDataStore().tasks;
      setRepository(taskRepository);
      setTasks(taskRepository.list({ includeArchived: true }));
    } catch (loadError) {
      setError(`Görevler yüklenemedi: ${loadError.message}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshTasks = () => {
    if (!repository) return;
    setTasks(repository.list({ includeArchived: true }));
    setError('');
  };

  const labelOptions = useMemo(
    () => [...new Set(tasks.filter(task => !task.archivedAt).flatMap(task => task.labels || []))].sort((a, b) => a.localeCompare(b, 'tr')),
    [tasks],
  );

  const visibleTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('tr-TR');
    return tasks
      .filter(task => Boolean(task.archivedAt) === showArchived)
      .filter(task => getScopeMatch(task, scope, today))
      .filter(task => priorityFilter === 'all' || task.priority === priorityFilter)
      .filter(task => workspaceFilter === 'all' || task.workspaceId === workspaceFilter)
      .filter(task => labelFilter === 'all' || (task.labels || []).includes(labelFilter))
      .filter(task => !dateFrom || (task.dueDate && task.dueDate >= dateFrom))
      .filter(task => !dateTo || (task.dueDate && task.dueDate <= dateTo))
      .filter(task => !normalizedSearch || [task.title, task.description, ...(task.labels || [])]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(normalizedSearch))
      .sort((a, b) => {
        if (sortBy === 'priority') {
          const rankDifference = getTaskPriorityRank(a.priority) - getTaskPriorityRank(b.priority);
          if (rankDifference !== 0) return rankDifference;
        }
        if (sortBy === 'title') return a.title.localeCompare(b.title, 'tr');
        if (sortBy === 'createdAt') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        const dueDateDifference = String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
        return dueDateDifference || getTaskPriorityRank(a.priority) - getTaskPriorityRank(b.priority);
      });
  }, [tasks, showArchived, scope, today, priorityFilter, workspaceFilter, labelFilter, dateFrom, dateTo, search, sortBy]);

  const openNewTask = () => {
    setEditingTask(null);
    setShowTaskForm(true);
    setError('');
  };

  const saveTask = (values, setFormError) => {
    if (!repository) return;
    setIsSaving(true);
    try {
      if (editingTask) repository.update(editingTask.id, values);
      else repository.create({ ...values, status: 'open', recurrenceParentId: null });
      refreshTasks();
      setShowTaskForm(false);
      setEditingTask(null);
    } catch (saveError) {
      setFormError(`Görev kaydedilemedi: ${saveError.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTask = task => {
    try {
      const nextStatus = task.status === 'done' ? 'open' : 'done';
      repository.update(task.id, { status: nextStatus, completedAt: nextStatus === 'done' ? new Date().toISOString() : null });
      if (nextStatus === 'done' && task.recurrence && task.recurrence !== 'none') {
        const nextDueDate = getNextDueDate(task, today);
        const alreadyCreated = repository.list({ includeArchived: true }).some(candidate =>
          candidate.recurrenceParentId === task.id && candidate.dueDate === nextDueDate,
        );
        if (!alreadyCreated) {
          repository.create({
            title: task.title,
            description: task.description || '',
            dueDate: nextDueDate,
            priority: task.priority || 'medium',
            workspaceId: task.workspaceId || 'personal',
            labels: task.labels || [],
            recurrence: task.recurrence,
            recurrenceInterval: task.recurrenceInterval || null,
            subtasks: (task.subtasks || []).map(subtask => ({ ...subtask, id: createSubtaskId(), completed: false })),
            status: 'open',
            recurrenceParentId: task.id,
          });
        }
      }
      refreshTasks();
    } catch (toggleError) {
      setError(`Görev güncellenemedi: ${toggleError.message}`);
    }
  };

  const toggleSubtask = (task, index) => {
    try {
      const subtasks = [...(task.subtasks || [])];
      subtasks[index] = { ...subtasks[index], completed: !subtasks[index].completed };
      repository.update(task.id, { subtasks });
      refreshTasks();
    } catch (toggleError) {
      setError(`Alt görev güncellenemedi: ${toggleError.message}`);
    }
  };

  const archiveTask = task => {
    try {
      repository.archive(task.id);
      refreshTasks();
    } catch (archiveError) {
      setError(`Görev arşivlenemedi: ${archiveError.message}`);
    }
  };

  const restoreTask = task => {
    try {
      repository.restore(task.id);
      refreshTasks();
    } catch (restoreError) {
      setError(`Görev geri alınamadı: ${restoreError.message}`);
    }
  };

  const permanentlyDeleteTask = () => {
    try {
      repository.permanentlyDelete(pendingDelete.id);
      setPendingDelete(null);
      refreshTasks();
    } catch (deleteError) {
      setError(`Görev silinemedi: ${deleteError.message}`);
      setPendingDelete(null);
    }
  };

  const archivedCount = tasks.filter(task => task.archivedAt).length;

  return (
    <section className="v2-tasks-page" aria-label="Görev yönetimi">
      <div className="v2-tasks-toolbar">
        <div className="v2-task-view-switch" role="tablist" aria-label="Görev görünümleri">
          {QUICK_FILTERS.map(filter => (
            <button type="button" role="tab" aria-selected={scope === filter.id && !showArchived} className={scope === filter.id && !showArchived ? 'active' : ''} key={filter.id} onClick={() => { setShowArchived(false); setScope(filter.id); }}>
              {filter.label}
              {filter.id === 'all' && <span>{tasks.filter(task => !task.archivedAt).length}</span>}
            </button>
          ))}
          <button type="button" role="tab" aria-selected={showArchived} className={showArchived ? 'active' : ''} onClick={() => setShowArchived(true)}>
            Arşiv <span>{archivedCount}</span>
          </button>
        </div>
        <Button type="button" variant="primary" onClick={openNewTask}>＋ Görev ekle</Button>
      </div>

      <div className="v2-task-filters">
        <label className="v2-task-search">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Görevlerde ara..." aria-label="Görevlerde ara" />
        </label>
        <label className="v2-task-filter-field">
          <span>Öncelik</span>
          <select value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}>
            <option value="all">Tümü</option>
            {TASK_PRIORITIES.map(priority => <option key={priority.id} value={priority.id}>{priority.label}</option>)}
          </select>
        </label>
        <label className="v2-task-filter-field">
          <span>Alan</span>
          <select value={workspaceFilter} onChange={event => setWorkspaceFilter(event.target.value)}>
            <option value="all">Tümü</option>
            {TASK_WORKSPACES.map(workspace => <option key={workspace.id} value={workspace.id}>{workspace.label}</option>)}
          </select>
        </label>
        <label className="v2-task-filter-field">
          <span>Etiket</span>
          <select value={labelFilter} onChange={event => setLabelFilter(event.target.value)}>
            <option value="all">Tümü</option>
            {labelOptions.map(label => <option key={label} value={label}>{label}</option>)}
          </select>
        </label>
        <label className="v2-task-filter-field">
          <span>Sıralama</span>
          <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
            <option value="dueDate">Tarihe göre</option>
            <option value="priority">Önceliğe göre</option>
            <option value="title">Ada göre</option>
            <option value="createdAt">En yeni</option>
          </select>
        </label>
        <div className="v2-task-date-filter">
          <label><span>Başlangıç</span><input type="date" value={dateFrom} onChange={event => setDateFrom(event.target.value)} aria-label="Başlangıç tarihi filtresi" /></label>
          <label><span>Bitiş</span><input type="date" value={dateTo} onChange={event => setDateTo(event.target.value)} aria-label="Bitiş tarihi filtresi" /></label>
        </div>
      </div>

      {error && <p className="v2-task-error" role="alert">{error}</p>}
      {isLoading ? (
        <div className="v2-task-empty"><span className="v2-button-spinner" aria-hidden="true" /><p>Görevler yükleniyor...</p></div>
      ) : (
        <div className="v2-task-list">
          {visibleTasks.map(task => (
            <TaskRow
              task={task}
              today={today}
              archived={showArchived}
              key={task.id}
              onToggle={toggleTask}
              onEdit={selectedTask => { setEditingTask(selectedTask); setShowTaskForm(true); setError(''); }}
              onArchive={archiveTask}
              onRestore={restoreTask}
              onDelete={setPendingDelete}
              onToggleSubtask={toggleSubtask}
            />
          ))}
          {visibleTasks.length === 0 && (
            <div className="v2-task-empty">
              <span aria-hidden="true">{showArchived ? '▤' : '✓'}</span>
              <strong>{showArchived ? 'Arşiv boş' : search || scope !== 'all' ? 'Bu filtreye uygun görev yok' : 'Henüz görevin yok'}</strong>
              <p>{showArchived ? 'Arşivlediğin görevler burada görünür.' : 'İlk görevini ekleyerek planını oluşturmaya başlayabilirsin.'}</p>
              {!showArchived && <Button type="button" variant="primary" onClick={openNewTask}>＋ İlk görevi ekle</Button>}
            </div>
          )}
        </div>
      )}

      {showTaskForm && (
        <Dialog
          title={editingTask ? 'Görevi düzenle' : 'Yeni görev'}
          description="Görev bilgilerini ve sana uygun hatırlatma düzenini belirle."
          onClose={() => { setShowTaskForm(false); setEditingTask(null); }}
          size="large"
        >
          <TaskForm
            task={editingTask}
            onCancel={() => { setShowTaskForm(false); setEditingTask(null); }}
            onSave={saveTask}
            isSaving={isSaving}
          />
        </Dialog>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Görev kalıcı olarak silinsin mi?"
          description={`“${pendingDelete.title}” görevi ve alt görevleri geri alınamayacak şekilde silinecek.`}
          confirmLabel="Kalıcı sil"
          variant="danger"
          onCancel={() => setPendingDelete(null)}
          onConfirm={permanentlyDeleteTask}
        />
      )}
    </section>
  );
}
