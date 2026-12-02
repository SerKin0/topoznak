(function () {
  "use strict";

  const DB_NAME = "topoznak.photos";
  const DB_VERSION = 1;
  const STORE = "photos";
  const MAX_FILE_BYTES = 20 * 1024 * 1024;

  let dbPromise = null;

  function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("Браузер не поддерживает локальное хранилище фотографий."));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Не удалось открыть хранилище."));
    });
    return dbPromise;
  }

  async function list() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      request.onsuccess = () => {
        const rows = Array.isArray(request.result) ? request.result : [];
        rows.sort((a, b) => b.createdAt - a.createdAt);
        resolve(rows);
      };
      request.onerror = () => reject(request.error || new Error("Не удалось прочитать фотографии."));
    });
  }

  function add(photo) {
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          const request = tx.objectStore(STORE).put(photo);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error || new Error("Не удалось сохранить фото."));
          tx.onabort = () => reject(tx.error || new Error("Сохранение отменено."));
        }),
    );
  }

  function remove(id) {
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          const request = tx.objectStore(STORE).delete(id);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error || new Error("Не удалось удалить фото."));
          tx.onabort = () => reject(tx.error || new Error("Удаление отменено."));
        }),
    );
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `photo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  async function addFromFile(file, title) {
    const supported = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!file || !supported.includes(file.type)) {
      throw new Error("Поддерживаются JPG, PNG и WebP.");
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new Error("Файл больше 20 МБ.");
    }

    const buffer = await file.arrayBuffer();
    if (!buffer.byteLength) throw new Error("Файл пустой.");

    const baseName = (file.name || "Фото").replace(/\.[^.]+$/, "").trim();
    const name = (title || baseName || "Без названия").slice(0, 80);
    const photo = {
      id: createId(),
      name,
      buffer,
      width: 1200,
      height: 900,
      type: file.type || "image/jpeg",
      createdAt: Date.now(),
    };
    await add(photo);
    return photo;
  }

  function blobFor(photo) {
    if (photo.buffer) return new Blob([photo.buffer], { type: photo.type || "image/jpeg" });
    return photo.blob;
  }

  window.TopoznakPhotos = {
    list,
    addFromFile,
    remove,
    blobFor,
  };
})();
