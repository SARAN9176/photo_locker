
const DB_NAME = 'PhotoVaultDB';
const STORE_NAME = 'photos';
const SETTINGS_STORE = 'settings';
const DB_VERSION = 4;

// Initialize IndexedDB
export const initDB = () => {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Create Photos store
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: 'id'
        });
      }

      // Create Settings store
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, {
          keyPath: 'key'
        });
      }
    };

    request.onsuccess = () => {
      const db = request.result;

      // Verify required stores
      if (
        !db.objectStoreNames.contains(STORE_NAME) ||
        !db.objectStoreNames.contains(SETTINGS_STORE)
      ) {
        db.close();
        reject(new Error('Required database stores are missing. Please upgrade the database.'));
        return;
      }

      db.onversionchange = () => {
        db.close();
      };

      resolve(db);
    };

    request.onerror = () => {
      reject(
        request.error ||
        new Error('Unable to open database.')
      );
    };

    request.onblocked = () => {
      console.error(
        'Database upgrade blocked. Close other application tabs.'
      );
    };
  });
};

// Common transaction handler
const runTransaction = async (
  storeName,
  mode,
  operation
) => {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    let result;

    try {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);

      operation(store, value => {
        result = value;
      });

      tx.oncomplete = () => {
        db.close();
        resolve(result);
      };

      tx.onerror = () => {
        const error = tx.error;
        db.close();
        reject(error || new Error('Database transaction failed.'));
      };

      tx.onabort = () => {
        const error = tx.error;
        db.close();
        reject(error || new Error('Database transaction aborted.'));
      };
    } catch (error) {
      db.close();
      reject(error);
    }
  });
};

// Save Photo
export const savePhotoToDB = (photo) => {
  return runTransaction(
    STORE_NAME,
    'readwrite',
    (store) => {
      store.put(photo);
    }
  );
};

// Get All Photos
export const getAllPhotosFromDB = () => {
  return runTransaction(
    STORE_NAME,
    'readonly',
    (store, setResult) => {
      const request = store.getAll();

      request.onsuccess = () => {
        const photos = request.result.sort(
          (a, b) => b.id - a.id
        );

        setResult(photos);
      };

      request.onerror = () => {
        console.error('Unable to retrieve photos.');
      };
    }
  );
};

// Delete Photo
export const deletePhotoFromDB = (id) => {
  return runTransaction(
    STORE_NAME,
    'readwrite',
    (store) => {
      store.delete(id);
    }
  );
};

// Save Application Setting
export const saveSettingToDB = (key, value) => {
  return runTransaction(
    SETTINGS_STORE,
    'readwrite',
    (store) => {
      store.put({
        key,
        value
      });
    }
  );
};

// Get Application Setting
export const getSettingFromDB = (key) => {
  return runTransaction(
    SETTINGS_STORE,
    'readonly',
    (store, setResult) => {
      const request = store.get(key);

      request.onsuccess = () => {
        setResult(request.result?.value ?? null);
      };

      request.onerror = () => {
        console.error('Unable to retrieve setting.');
      };
    }
  );
};
