import { Client, Databases, ID, Query } from 'node-appwrite';

const DEFAULT_BATCH_SIZE = 100;

const validateTarget = (target) => {
  const required = ['endpoint', 'projectId', 'apiKey', 'databaseId', 'collectionId'];
  const missing = required.filter((field) => !target?.[field]);

  if (missing.length) {
    throw new Error(`Appwrite target is missing required fields: ${missing.join(', ')}`);
  }
};

const createClient = ({ endpoint, projectId, apiKey }) =>
  new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);

const pruneCollection = async (databases, databaseId, collectionId, batchSize = DEFAULT_BATCH_SIZE) => {
  let deletedCount = 0;

  for (;;) {
    const { documents } = await databases.listDocuments(databaseId, collectionId, [Query.limit(batchSize)]);
    if (!documents.length) {
      break;
    }

    for (const doc of documents) {
      await databases.deleteDocument(databaseId, collectionId, doc.$id);
      deletedCount += 1;
    }
  }

  return deletedCount;
};

export const pruneAndRecordAppwriteTarget = async (target, value) => {
  validateTarget(target);

  const client = createClient(target);
  const databases = new Databases(client);
  const deletedCount = await pruneCollection(databases, target.databaseId, target.collectionId, target.batchSize);

  const recordKey = target.recordKey ?? 'number';
  const data = recordKey ? { [recordKey]: value ?? Math.floor(Math.random() * 10) } : {};
  const created = await databases.createDocument(target.databaseId, target.collectionId, ID.unique(), data);

  return {
    platform: 'appwrite',
    projectId: target.projectId,
    databaseId: target.databaseId,
    collectionId: target.collectionId,
    deletedCount,
    createdId: created.$id,
  };
};

export const pruneAndRecordAppwriteTargets = async (targets, value) =>
  Promise.all((targets ?? []).map((target) => pruneAndRecordAppwriteTarget(target, value)));
