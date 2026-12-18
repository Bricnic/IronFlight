// The game reads the active vehicle and paint synchronously when building a
// truck. Load overflow records once before boot and publish writes on commit.
const overflow = new Map<string, string>();
type GarageItem = { key: string; value: string };

function garageTransaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("iron-flight-garage", 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore("items", { keyPath: "key" });
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction("items", mode);
        const request = run(tx.objectStore("items"));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export async function loadGarageStorage() {
  try {
    const items = await garageTransaction<GarageItem[]>("readonly", (store) => store.getAll());
    for (const { key, value } of items) overflow.set(key, value);
  } catch {
    // IndexedDB may be disabled. Ordinary localStorage saves still work.
  }
}

export const garageStorage = {
  getItem(key: string) {
    return overflow.get(key) ?? localStorage.getItem(key);
  },
  async setItem(key: string, value: string) {
    // Once a key overflows, keep all subsequent edits in the same store,
    // even if a smaller edit would fit back in localStorage.
    if (!overflow.has(key)) {
      try {
        localStorage.setItem(key, value);
        return;
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "QuotaExceededError")) throw error;
      }
    }
    await garageTransaction("readwrite", (store) => store.put({ key, value }));
    overflow.set(key, value);
  },
};
