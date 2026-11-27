import { createRepository } from './createRepository.js';
import { migrateData } from './migrations.js';
import { createLocalStorageAdapter } from './storage/localStorageAdapter.js';

export function createVionDataStore(storage = globalThis.localStorage, options = {}) {
  const adapter = createLocalStorageAdapter(storage);
  migrateData(adapter);

  const repositories = Object.fromEntries(
    [
      'tasks',
      'events',
      'notes',
      'goals',
      'workspaces',
      'pages',
      'widgets',
      'exams',
      'subjects',
      'topics',
      'wrongQuestions',
      'mockExams',
      'courseVideos',
      'studySessions',
    ].map(collection => [collection, createRepository(collection, adapter, options)]),
  );

  return Object.freeze(repositories);
}
