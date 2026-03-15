import { loadPruneConfig } from './config/env.js';
import { pruneAndRecordAppwriteTargets } from './services/appwritePrune.js';
import { pruneAndRecordSupabaseTargets } from './services/supabasePrune.js';

const extractRequestValue = (req, fallbackValue) => {
  if (!req) {
    return fallbackValue;
  }

  if (typeof req.query?.value !== 'undefined') {
    return req.query.value;
  }

  if (!req.body) {
    return fallbackValue;
  }

  if (typeof req.body === 'object' && req.body !== null && typeof req.body.value !== 'undefined') {
    return req.body.value;
  }

  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      if (parsed && typeof parsed.value !== 'undefined') {
        return parsed.value;
      }
    } catch {
      // Ignore invalid JSON and continue with fallback value.
    }
  }

  return fallbackValue;
};

export default async ({ req, res, log, error }) => {
  try {
    if (req.path === '/ping') {
      return res.text('Pong');
    }

    const { appwriteTargets, supabaseTargets, fallbackValue } = loadPruneConfig();
    const value = extractRequestValue(req, fallbackValue ?? '0');

    const [appwriteResult, supabaseResult] = await Promise.allSettled([
      pruneAndRecordAppwriteTargets(appwriteTargets, value),
      pruneAndRecordSupabaseTargets(supabaseTargets, value),
    ]);

    const response = {
      value,
      appwriteTargets: appwriteTargets.length,
      supabaseTargets: supabaseTargets.length,
      appwrite:
        appwriteResult.status === 'fulfilled'
          ? { ok: true, results: appwriteResult.value }
          : { ok: false, error: appwriteResult.reason.message },
      supabase:
        supabaseResult.status === 'fulfilled'
          ? { ok: true, results: supabaseResult.value }
          : { ok: false, error: supabaseResult.reason.message },
    };

    if (!appwriteTargets.length && !supabaseTargets.length) {
      log('No prune targets configured. Set APPWRITE_PRUNE_TARGETS or SUPABASE_PRUNE_TARGETS.');
    }

    if (!response.appwrite.ok) {
      error(`Appwrite prune failed: ${response.appwrite.error}`);
    }
    if (!response.supabase.ok) {
      error(`Supabase prune failed: ${response.supabase.error}`);
    }
    log('Prune worker completed with response:', response);
    const statusCode = response.appwrite.ok && response.supabase.ok ? 200 : 207;
    return res.json(response, statusCode);
  } catch (err) {
    error(`Prune worker failed: ${err.message}`);
    return res.json(
      {
        ok: false,
        error: err.message,
      },
      500,
    );
  }
};
