function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function matchesFilters(record, filters) {
  return Object.entries(filters).every(([key, expected]) => {
    if (expected === undefined || expected === null || expected === '') return true;
    const actual = record[key];

    if (key.endsWith('From')) {
      const field = key.slice(0, -4);
      return record[field] >= expected;
    }
    if (key.endsWith('To')) {
      const field = key.slice(0, -2);
      return record[field] <= expected;
    }
    if (Array.isArray(actual) && Array.isArray(expected)) {
      return expected.every(value => actual.includes(value));
    }
    if (Array.isArray(actual)) return actual.includes(expected);
    return actual === expected;
  });
}

export function createRepository(collection, adapter, options = {}) {
  const now = options.now || (() => new Date().toISOString());
  const idFactory = options.idFactory || createId;

  function readAll() {
    return adapter.readCollection(collection);
  }

  function writeAll(records) {
    adapter.writeCollection(collection, records);
  }

  return {
    list({ filters = {}, includeArchived = false, sortBy, sortDirection = 'asc' } = {}) {
      const records = readAll().filter(record =>
        (includeArchived || !record.archivedAt) && matchesFilters(record, filters),
      );
      if (!sortBy) return records;
      const multiplier = sortDirection === 'desc' ? -1 : 1;
      return records.sort((a, b) => String(a[sortBy] ?? '').localeCompare(String(b[sortBy] ?? '')) * multiplier);
    },

    getById(id) {
      return readAll().find(record => record.id === id) || null;
    },

    create(data) {
      const timestamp = now();
      const record = {
        ...data,
        id: idFactory(),
        createdAt: timestamp,
        updatedAt: timestamp,
        archivedAt: null,
      };
      writeAll([...readAll(), record]);
      return record;
    },

    update(id, changes) {
      const records = readAll();
      const index = records.findIndex(record => record.id === id);
      if (index === -1) return null;

      const updated = {
        ...records[index],
        ...changes,
        id,
        createdAt: records[index].createdAt,
        archivedAt: records[index].archivedAt,
        updatedAt: now(),
      };
      records[index] = updated;
      writeAll(records);
      return updated;
    },

    archive(id) {
      const records = readAll();
      const index = records.findIndex(record => record.id === id);
      if (index === -1) return null;

      const timestamp = now();
      const archived = { ...records[index], archivedAt: timestamp, updatedAt: timestamp };
      records[index] = archived;
      writeAll(records);
      return archived;
    },

    restore(id) {
      const records = readAll();
      const index = records.findIndex(record => record.id === id);
      if (index === -1 || !records[index].archivedAt) return null;

      const restored = { ...records[index], archivedAt: null, updatedAt: now() };
      records[index] = restored;
      writeAll(records);
      return restored;
    },

    permanentlyDelete(id) {
      const records = readAll();
      const remaining = records.filter(record => record.id !== id);
      if (remaining.length === records.length) return false;
      writeAll(remaining);
      return true;
    },
  };
}
