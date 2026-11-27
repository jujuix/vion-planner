const COLLECTION_PREFIX = 'vion:data:collection:';

export function createLocalStorageAdapter(storage = globalThis.localStorage) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this environment.');
  }

  return {
    readCollection(collection) {
      const key = `${COLLECTION_PREFIX}${collection}`;
      const value = storage.getItem(key);
      if (value === null) return [];

      try {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) {
          throw new Error(`Stored value for "${collection}" is not a collection.`);
        }
        return parsed;
      } catch (error) {
        throw new Error(`Could not read "${collection}" collection: ${error.message}`, { cause: error });
      }
    },

    writeCollection(collection, records) {
      storage.setItem(`${COLLECTION_PREFIX}${collection}`, JSON.stringify(records));
    },

    readSchemaVersion() {
      return Number(storage.getItem('vion:data:schema-version') || 0);
    },

    writeSchemaVersion(version) {
      storage.setItem('vion:data:schema-version', String(version));
    },
  };
}
