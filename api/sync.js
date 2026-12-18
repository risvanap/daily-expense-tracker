import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

let schemaReadyPromise = null;

function getConnectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

function getSql() {
  const connStr = getConnectionString();
  if (!connStr) {
    throw new Error('DATABASE_URL is not configured on this deployment.');
  }
  return neon(connStr);
}

async function ensureSchema(sql) {
  if (!schemaReadyPromise) {
    schemaReadyPromise = sql`
      CREATE TABLE IF NOT EXISTS ledgr_workspaces (
        workspace_key TEXT PRIMARY KEY,
        transactions JSONB NOT NULL DEFAULT '[]'::jsonb,
        receivables JSONB NOT NULL DEFAULT '[]'::jsonb,
        budgets JSONB NOT NULL DEFAULT '{}'::jsonb,
        settings JSONB NOT NULL DEFAULT '{}'::jsonb,
        version INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `.catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

export function normalizeAndValidatePin(rawPin) {
  const pin = typeof rawPin === 'string' ? rawPin.trim() : '';
  if (pin.length < 4 || pin.length > 64) {
    return null;
  }
  return pin;
}

export function hashSyncPin(pin) {
  return crypto.createHash('sha256').update(`ledgr_sync_v1:${pin}`).digest('hex');
}

function parseArray(val) {
  return Array.isArray(val) ? val : [];
}

function parseObject(val) {
  return val && typeof val === 'object' && !Array.isArray(val) ? val : {};
}

function mergeById(cloudList, localList, samplePrefix) {
  const map = new Map();
  for (const item of parseArray(cloudList)) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of parseArray(localList)) {
    if (!item || !item.id) continue;
    if (samplePrefix && String(item.id).startsWith(samplePrefix)) continue;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const localTs = String(item.updatedAt || item.createdAt || '');
      const cloudTs = String(existing.updatedAt || existing.createdAt || '');
      if (localTs > cloudTs) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values());
}

export function mergeWorkspacePayloads(cloud, local) {
  const mergedTransactions = mergeById(cloud.transactions, local.transactions, 'sample_');
  const mergedReceivables = mergeById(cloud.receivables, local.receivables, 'sample_due_');

  const cloudBudgets = parseObject(cloud.budgets);
  const localBudgets = parseObject(local.budgets);
  const budgets =
    Object.keys(cloudBudgets).length > 0 ? cloudBudgets : localBudgets;

  const cloudSettings = parseObject(cloud.settings);
  const localSettings = parseObject(local.settings);
  const settings = { ...localSettings, ...cloudSettings };

  return {
    transactions: mergedTransactions,
    receivables: mergedReceivables,
    budgets,
    settings,
  };
}

function formatWorkspaceRow(row) {
  return {
    transactions: parseArray(row.transactions),
    receivables: parseArray(row.receivables),
    budgets: parseObject(row.budgets),
    settings: parseObject(row.settings),
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export async function handleSyncRequest(request, deps = {}) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (request.method === 'GET') {
    const connStr = deps.getConnectionString ? deps.getConnectionString() : getConnectionString();
    if (!connStr) {
      return jsonResponse({ ok: false, configured: false, error: 'DATABASE_URL not configured' }, 503);
    }
    try {
      const sql = deps.getSql ? deps.getSql() : getSql();
      await (deps.ensureSchema ? deps.ensureSchema(sql) : ensureSchema(sql));
      await sql`SELECT 1 AS ok`;
      return jsonResponse({ ok: true, configured: true, dbConnected: true });
    } catch (err) {
      return jsonResponse(
        { ok: false, configured: true, dbConnected: false, error: err?.message || 'DB check failed' },
        500
      );
    }
  }

  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body' }, 400);
  }

  const pin = normalizeAndValidatePin(body?.pin ?? request.headers.get('x-sync-pin'));
  if (!pin) {
    return jsonResponse(
      { ok: false, error: 'Sync PIN / Code must be 4 to 64 characters.' },
      400
    );
  }

  const action = body?.action || 'pull';
  const lowerPin = pin.toLowerCase();
  const firstCapPin = lowerPin.charAt(0).toUpperCase() + lowerPin.slice(1);
  const primaryKey = hashSyncPin(lowerPin);
  const candidateKeys = Array.from(
    new Set([
      primaryKey,
      hashSyncPin(pin),
      hashSyncPin(firstCapPin),
    ])
  );

  try {
    const sql = deps.getSql ? deps.getSql() : getSql();
    await (deps.ensureSchema ? deps.ensureSchema(sql) : ensureSchema(sql));

    const rows =
      candidateKeys.length > 1
        ? await sql`
            SELECT workspace_key, transactions, receivables, budgets, settings, version, updated_at
            FROM ledgr_workspaces
            WHERE workspace_key = ANY(${candidateKeys})
          `
        : await sql`
            SELECT workspace_key, transactions, receivables, budgets, settings, version, updated_at
            FROM ledgr_workspaces
            WHERE workspace_key = ${primaryKey}
            LIMIT 1
          `;

    // Prefer a workspace that actually has user data if both case variants exist
    const scoreRow = (r) =>
      parseArray(r?.transactions).length + parseArray(r?.receivables).length;
    const sortedRows = [...rows].sort((a, b) => {
      const diff = scoreRow(b) - scoreRow(a);
      if (diff !== 0) return diff;
      return a.workspace_key === primaryKey ? -1 : 1;
    });
    const existing = sortedRows[0] || null;
    const activeKey = existing?.workspace_key || primaryKey;

    if (action === 'pull') {
      if (!existing) {
        return jsonResponse({ ok: true, exists: false, data: null, version: 0 });
      }
      return jsonResponse({
        ok: true,
        exists: true,
        data: formatWorkspaceRow(existing),
        version: Number(existing.version || 1),
        updatedAt: existing.updated_at,
      });
    }

    const incomingPayload = {
      transactions: parseArray(body?.payload?.transactions),
      receivables: parseArray(body?.payload?.receivables),
      budgets: parseObject(body?.payload?.budgets),
      settings: parseObject(body?.payload?.settings),
    };

    if (action === 'connect') {
      if (!existing) {
        const inserted = await sql`
          INSERT INTO ledgr_workspaces (workspace_key, transactions, receivables, budgets, settings, version)
          VALUES (
            ${activeKey},
            ${JSON.stringify(incomingPayload.transactions)}::jsonb,
            ${JSON.stringify(incomingPayload.receivables)}::jsonb,
            ${JSON.stringify(incomingPayload.budgets)}::jsonb,
            ${JSON.stringify(incomingPayload.settings)}::jsonb,
            1
          )
          RETURNING transactions, receivables, budgets, settings, version, updated_at
        `;
        const created = inserted[0];
        return jsonResponse({
          ok: true,
          status: 'created',
          data: formatWorkspaceRow(created),
          version: Number(created.version || 1),
          updatedAt: created.updated_at,
        });
      }

      const cloudData = formatWorkspaceRow(existing);
      const hasLocalUserData =
        incomingPayload.transactions.some((t) => !String(t?.id || '').startsWith('sample_')) ||
        incomingPayload.receivables.some((r) => !String(r?.id || '').startsWith('sample_due_'));

      if (body?.mergeLocal && hasLocalUserData) {
        const merged = mergeWorkspacePayloads(cloudData, incomingPayload);
        const updated = await sql`
          UPDATE ledgr_workspaces
          SET
            transactions = ${JSON.stringify(merged.transactions)}::jsonb,
            receivables = ${JSON.stringify(merged.receivables)}::jsonb,
            budgets = ${JSON.stringify(merged.budgets)}::jsonb,
            settings = ${JSON.stringify(merged.settings)}::jsonb,
            version = version + 1,
            updated_at = NOW()
          WHERE workspace_key = ${activeKey}
          RETURNING transactions, receivables, budgets, settings, version, updated_at
        `;
        const row = updated[0];
        return jsonResponse({
          ok: true,
          status: 'merged',
          data: formatWorkspaceRow(row),
          version: Number(row.version),
          updatedAt: row.updated_at,
        });
      }

      return jsonResponse({
        ok: true,
        status: 'pulled',
        data: cloudData,
        version: Number(existing.version || 1),
        updatedAt: existing.updated_at,
      });
    }

    if (action === 'push') {
      if (!existing) {
        const inserted = await sql`
          INSERT INTO ledgr_workspaces (workspace_key, transactions, receivables, budgets, settings, version)
          VALUES (
            ${activeKey},
            ${JSON.stringify(incomingPayload.transactions)}::jsonb,
            ${JSON.stringify(incomingPayload.receivables)}::jsonb,
            ${JSON.stringify(incomingPayload.budgets)}::jsonb,
            ${JSON.stringify(incomingPayload.settings)}::jsonb,
            1
          )
          RETURNING version, updated_at
        `;
        return jsonResponse({
          ok: true,
          status: 'created',
          version: Number(inserted[0].version || 1),
          updatedAt: inserted[0].updated_at,
        });
      }

      const baseVersion = Number(body?.baseVersion);
      const currentVersion = Number(existing.version || 1);

      if (Number.isFinite(baseVersion) && baseVersion > 0 && currentVersion > baseVersion) {
        return jsonResponse(
          {
            ok: false,
            error: 'version_conflict',
            version: currentVersion,
            latest: formatWorkspaceRow(existing),
            updatedAt: existing.updated_at,
          },
          409
        );
      }

      const updated = await sql`
        UPDATE ledgr_workspaces
        SET
          transactions = ${JSON.stringify(incomingPayload.transactions)}::jsonb,
          receivables = ${JSON.stringify(incomingPayload.receivables)}::jsonb,
          budgets = ${JSON.stringify(incomingPayload.budgets)}::jsonb,
          settings = ${JSON.stringify(incomingPayload.settings)}::jsonb,
          version = version + 1,
          updated_at = NOW()
        WHERE workspace_key = ${activeKey}
        RETURNING version, updated_at
      `;
      return jsonResponse({
        ok: true,
        status: 'pushed',
        version: Number(updated[0].version),
        updatedAt: updated[0].updated_at,
      });
    }

    return jsonResponse({ ok: false, error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    console.error('[api/sync] Database error:', err);
    return jsonResponse(
      { ok: false, error: err?.message || 'Database sync failed' },
      500
    );
  }
}

export default {
  fetch: handleSyncRequest,
};
