const SYNC_KEYS = {
  PIN: 'det_sync_pin_v1',
  VERSION: 'det_sync_version_v1',
  PENDING: 'det_sync_pending_v1',
  LAST_SYNCED: 'det_sync_last_at_v1',
  BANNER_DISMISSED: 'det_sync_banner_dismissed_v1',
};

function readKey(key, fallback = '') {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeKey(key, value) {
  try {
    if (value === null || value === undefined || value === '') {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, String(value));
    }
    return true;
  } catch {
    return false;
  }
}

function mergeListById(cloudList = [], localList = [], samplePrefix = '') {
  const map = new Map();
  for (const item of cloudList) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of localList) {
    if (!item || !item.id) continue;
    if (samplePrefix && String(item.id).startsWith(samplePrefix)) continue;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const localTs = String(item.updatedAt || item.createdAt || '');
      const cloudTs = String(existing.updatedAt || existing.createdAt || '');
      if (localTs > cloudTs) map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function mergeCloudAndLocal(cloud = {}, local = {}) {
  return {
    transactions: mergeListById(cloud.transactions, local.transactions, 'sample_'),
    receivables: mergeListById(cloud.receivables, local.receivables, 'sample_due_'),
    budgets:
      cloud.budgets && Object.keys(cloud.budgets).length > 0
        ? cloud.budgets
        : local.budgets || {},
    settings: { ...(local.settings || {}), ...(cloud.settings || {}) },
  };
}

async function postSync(body) {
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  return { ok: res.ok, status: res.status, data };
}

export const cloudSyncService = {
  getSavedPin() {
    return readKey(SYNC_KEYS.PIN, '').trim();
  },

  savePin(pin) {
    const clean = String(pin || '').trim();
    writeKey(SYNC_KEYS.PIN, clean);
    return clean;
  },

  clearSyncSession() {
    writeKey(SYNC_KEYS.PIN, '');
    writeKey(SYNC_KEYS.VERSION, '');
    writeKey(SYNC_KEYS.PENDING, '');
    writeKey(SYNC_KEYS.LAST_SYNCED, '');
  },

  getVersion() {
    const num = Number(readKey(SYNC_KEYS.VERSION, '0'));
    return Number.isFinite(num) ? num : 0;
  },

  setVersion(version) {
    writeKey(SYNC_KEYS.VERSION, version ? String(version) : '');
  },

  hasPendingChanges() {
    return readKey(SYNC_KEYS.PENDING, '') === '1';
  },

  setPendingChanges(pending) {
    writeKey(SYNC_KEYS.PENDING, pending ? '1' : '');
  },

  getLastSyncedAt() {
    return readKey(SYNC_KEYS.LAST_SYNCED, '');
  },

  setLastSyncedAt(iso) {
    writeKey(SYNC_KEYS.LAST_SYNCED, iso || new Date().toISOString());
  },

  isBannerDismissed() {
    return readKey(SYNC_KEYS.BANNER_DISMISSED, '') === '1';
  },

  dismissBanner() {
    writeKey(SYNC_KEYS.BANNER_DISMISSED, '1');
  },

  async connect(pin, localPayload, { mergeLocal = true } = {}) {
    const cleanPin = String(pin || '').trim();
    const { ok, status, data } = await postSync({
      action: 'connect',
      pin: cleanPin,
      payload: localPayload,
      mergeLocal,
    });

    if (!ok || !data?.ok) {
      throw new Error(data?.error || `Sync failed (HTTP ${status})`);
    }

    this.savePin(cleanPin);
    this.setVersion(data.version);
    this.setPendingChanges(false);
    this.setLastSyncedAt(data.updatedAt || new Date().toISOString());

    return {
      status: data.status,
      data: data.data,
      version: data.version,
      updatedAt: data.updatedAt,
    };
  },

  async pull(pin) {
    const cleanPin = String(pin || this.getSavedPin()).trim();
    if (!cleanPin) return null;

    const { ok, status, data } = await postSync({
      action: 'pull',
      pin: cleanPin,
    });

    if (!ok || !data?.ok) {
      throw new Error(data?.error || `Pull failed (HTTP ${status})`);
    }

    if (data.exists && data.data) {
      this.setVersion(data.version);
      this.setLastSyncedAt(data.updatedAt || new Date().toISOString());
    }

    return data;
  },

  async push(pin, payload, baseVersion = this.getVersion()) {
    const cleanPin = String(pin || this.getSavedPin()).trim();
    if (!cleanPin) return null;

    const { ok, status, data } = await postSync({
      action: 'push',
      pin: cleanPin,
      payload,
      baseVersion,
    });

    if (status === 409 && data?.latest) {
      const merged = mergeCloudAndLocal(data.latest, payload);
      const retry = await postSync({
        action: 'push',
        pin: cleanPin,
        payload: merged,
        baseVersion: data.version,
      });

      if (!retry.ok || !retry.data?.ok) {
        throw new Error(retry.data?.error || `Conflict merge failed (HTTP ${retry.status})`);
      }

      this.setVersion(retry.data.version);
      this.setPendingChanges(false);
      this.setLastSyncedAt(retry.data.updatedAt || new Date().toISOString());
      return {
        mergedData: merged,
        version: retry.data.version,
        updatedAt: retry.data.updatedAt,
      };
    }

    if (!ok || !data?.ok) {
      throw new Error(data?.error || `Push failed (HTTP ${status})`);
    }

    this.setVersion(data.version);
    this.setPendingChanges(false);
    this.setLastSyncedAt(data.updatedAt || new Date().toISOString());
    return {
      mergedData: null,
      version: data.version,
      updatedAt: data.updatedAt,
    };
  },
};
