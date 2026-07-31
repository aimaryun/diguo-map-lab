const STORAGE_KEY = 'aoe4-map-lab-user';

export function getOrCreateUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id) return parsed;
    }
  } catch {
    /* ignore */
  }
  const user = {
    id: crypto.randomUUID(),
    displayName: `指挥官${Math.floor(1000 + Math.random() * 9000)}`,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  return user;
}

export function saveUser(user) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}
