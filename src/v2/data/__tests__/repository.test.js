import assert from 'node:assert/strict';
import test from 'node:test';
import { createVionDataStore } from '../index.js';

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }
}

test('initializes versioned collections without merging different entity types', () => {
  const storage = new MemoryStorage();
  const store = createVionDataStore(storage);

  store.tasks.create({ title: 'Study', workspaceId: 'education' });
  store.notes.create({ title: 'Study notes', workspaceId: 'education' });

  assert.equal(storage.getItem('vion:data:schema-version'), '1');
  assert.equal(store.tasks.list().length, 1);
  assert.equal(store.notes.list().length, 1);
  assert.notEqual(storage.getItem('vion:data:collection:tasks'), storage.getItem('vion:data:collection:notes'));
});

test('creates and updates records while keeping identity and creation time immutable', () => {
  const store = createVionDataStore(new MemoryStorage(), {
    idFactory: () => 'task-1',
    now: (() => {
      let tick = 0;
      return () => `2026-01-0${++tick}T00:00:00.000Z`;
    })(),
  });

  const task = store.tasks.create({ title: 'Plan', status: 'open' });
  const updated = store.tasks.update(task.id, {
    title: 'Plan week',
    id: 'changed-id',
    createdAt: 'changed-date',
  });

  assert.equal(updated.id, 'task-1');
  assert.equal(updated.title, 'Plan week');
  assert.equal(updated.createdAt, '2026-01-01T00:00:00.000Z');
  assert.equal(updated.updatedAt, '2026-01-02T00:00:00.000Z');
});

test('filters, archives, restores visibility, and permanently deletes records', () => {
  const store = createVionDataStore(new MemoryStorage(), {
    idFactory: (() => {
      let id = 0;
      return () => `task-${++id}`;
    })(),
    now: () => '2026-04-15T10:00:00.000Z',
  });

  const first = store.tasks.create({ title: 'Math', status: 'open', dueDate: '2026-04-15', labels: ['study'] });
  store.tasks.create({ title: 'Read', status: 'done', dueDate: '2026-04-20', labels: ['personal'] });
  store.tasks.archive(first.id);

  assert.equal(store.tasks.list().length, 1);
  assert.equal(store.tasks.list({ filters: { status: 'done', dueDateFrom: '2026-04-19' } }).length, 1);
  assert.equal(store.tasks.list({ includeArchived: true }).length, 2);
  assert.equal(store.tasks.restore(first.id).archivedAt, null);
  assert.equal(store.tasks.list().length, 2);
  store.tasks.archive(first.id);
  assert.equal(store.tasks.permanentlyDelete(first.id), true);
  assert.equal(store.tasks.getById(first.id), null);
  assert.equal(store.tasks.permanentlyDelete(first.id), false);
});

test('runs migrations only once and preserves existing collection data', () => {
  const storage = new MemoryStorage();
  const firstStore = createVionDataStore(storage, { idFactory: () => 'task-1' });
  firstStore.tasks.create({ title: 'Keep me' });

  const secondStore = createVionDataStore(storage);

  assert.equal(secondStore.tasks.list()[0].title, 'Keep me');
  assert.equal(storage.getItem('vion:data:schema-version'), '1');
});
