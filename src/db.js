
const DB_NAME = 'PhotoVaultDB';
const STORE_NAME = 'photos';
const SETTINGS_STORE = 'settings';
const DB_VERSION = 3;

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

      // Create photos store if it does not exist.
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }

      // Create settings store if it does not exist.
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
      };

      resolve(db);
    };

    request.onerror = () => {
      reject(request.error || new Error('Unable to open database.'));
    };

    request.onblocked = () => {
      reject(new Error('Database upgrade is blocked. Close other app tabs and try again.'));
    };
  });
};

// Save photo
export const savePhotoToDB = async (photo) => {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');

    tx.objectStore(STORE_NAME).put(photo);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };

    tx.onerror = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Unable to save photo.'));
    };

    tx.onabort = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Photo save was cancelled.'));
    };
  });
};

// Get all photos
export const getAllPhotosFromDB = async () => {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();

    let photos = [];

    request.onsuccess = () => {
      photos = request.result.sort((a, b) => b.id - a.id);
    };

    tx.oncomplete = () => {
      db.close();
      resolve(photos);
    };

    tx.onerror = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Unable to load photos.'));
    };

    tx.onabort = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Photo loading was cancelled.'));
    };
  });
};

// Delete photo
export const deletePhotoFromDB = async (id) => {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');

    tx.objectStore(STORE_NAME).delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };

    tx.onerror = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Unable to delete photo.'));
    };

    tx.onabort = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Photo deletion was cancelled.'));
    };
  });
};

// Save application setting
export const saveSettingToDB = async (key, value) => {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(SETTINGS_STORE, 'readwrite');

    tx.objectStore(SETTINGS_STORE).put({
      key,
      value
    });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };

    tx.onerror = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Unable to save settings.'));
    };

    tx.onabort = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Settings save was cancelled.'));
    };
  });
};

// Get application setting
export const getSettingFromDB = async (key) => {
  const db = await initDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(SETTINGS_STORE, 'readonly');
    const request = tx.objectStore(SETTINGS_STORE).get(key);

    let setting = null;

    request.onsuccess = () => {
      setting = request.result?.value ?? null;
    };

    tx.oncomplete = () => {
      db.close();
      resolve(setting);
    };

    tx.onerror = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Unable to load settings.'));
    };

    tx.onabort = () => {
      const error = tx.error;
      db.close();
      reject(error || new Error('Settings loading was cancelled.'));
    };
  });
};
