export const CURRENT_SCHEMA_VERSION = 1;

const migrations = {
  1: adapter => {
    for (const collection of [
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
    ]) {
      if (adapter.readCollection(collection).length === 0) {
        adapter.writeCollection(collection, []);
      }
    }
  },
};

export function migrateData(adapter) {
  const storedVersion = adapter.readSchemaVersion();
  if (!Number.isInteger(storedVersion) || storedVersion < 0) {
    throw new Error(`Invalid stored data schema version: ${storedVersion}`);
  }
  if (storedVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(`Vion data schema ${storedVersion} is newer than supported schema ${CURRENT_SCHEMA_VERSION}.`);
  }

  for (let version = storedVersion + 1; version <= CURRENT_SCHEMA_VERSION; version += 1) {
    const migration = migrations[version];
    if (!migration) {
      throw new Error(`Missing Vion data migration for schema version ${version}.`);
    }
    migration(adapter);
    adapter.writeSchemaVersion(version);
  }
}
