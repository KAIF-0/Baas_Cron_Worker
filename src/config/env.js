import { config } from "dotenv";
config();

const parseJsonArrayEnv = (envName) => {
  const rawValue = process.env[envName];
//   console.log(`Loading ${envName}:`, rawValue);

  if (!rawValue || !rawValue.trim()) {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(rawValue);
  } catch (err) {
    throw new Error(`Invalid JSON in ${envName}: ${err.message}`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`${envName} must be a JSON array`);
  }

  return parsed;
};

export const loadPruneConfig = () => {
  const appwriteTargets = parseJsonArrayEnv('APPWRITE_PRUNE_TARGETS');
  const supabaseTargets = parseJsonArrayEnv('SUPABASE_PRUNE_TARGETS');
  const fallbackValue = process.env.PRUNE_VALUE;

  return {
    appwriteTargets,
    supabaseTargets,
    fallbackValue,
  };
};
