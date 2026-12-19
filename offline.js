/* Local persistence for Gym Livre. */
(function (root) {
  "use strict";
  let connection;
  function open() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open("gym-livre", 2);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains("cache")) db.createObjectStore("cache");
          if (!db.objectStoreNames.contains("pending")) db.createObjectStore("pending", { keyPath: "localId" });
          if (!db.objectStoreNames.contains("drafts")) db.createObjectStore("drafts", { keyPath: "localId" });
        };
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => { db.close(); connection = undefined; };
          resolve(db);
        };
        request.onerror = () => { connection = undefined; reject(request.error); };
      });
    }
    return connection;
  }
  async function run(store, mode, operation) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode);
      const request = operation(transaction.objectStore(store));
      let result;
      request.onsuccess = () => { result = request.result; };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error || request.error);
      transaction.onabort = () => reject(transaction.error || new Error("Operação local cancelada"));
    });
  }
  root.GymOffline = {
    getCache: key => run("cache", "readonly", store => store.get(key)),
    putCache: (key, value) => run("cache", "readwrite", store => store.put(value, key)),
    removeCache: key => run("cache", "readwrite", store => store.delete(key)),
    enqueue: entry => run("pending", "readwrite", store => store.put(entry)),
    pending: async userId => (await run("pending", "readonly", store => store.getAll())).filter(item => item.userId === userId),
    removePending: localId => run("pending", "readwrite", store => store.delete(localId)),
    enqueueDraft: entry => run("drafts", "readwrite", store => store.put(entry)),
    drafts: async () => await run("drafts", "readonly", store => store.getAll()),
    removeDraft: localId => run("drafts", "readwrite", store => store.delete(localId))
  };
})(window);
