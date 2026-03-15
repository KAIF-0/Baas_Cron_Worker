# Prune Worker (Appwrite + Supabase)

This function prunes configured targets and inserts one new row/document for each target.

## What It Does

- Loads Appwrite targets from APPWRITE_PRUNE_TARGETS
- Loads Supabase targets from SUPABASE_PRUNE_TARGETS
- Deletes all existing records from each configured collection/table
- Inserts a new record using a configured key (default: number)

## Endpoints

### GET /ping

Returns Pong.

### GET/POST /

Runs prune + insert for all configured targets.

You can optionally pass value in:

- query string: value=5
- JSON body: { "value": 5 }
- fallback env: PRUNE_VALUE

## Environment Variables

### Appwrite

Set APPWRITE_PRUNE_TARGETS as a JSON array:

```json
[
  {
    "endpoint": "https://fra.cloud.appwrite.io/v1",
    "projectId": "your-project-id",
    "apiKey": "your-appwrite-api-key",
    "databaseId": "your-database-id",
    "collectionId": "cron_table",
    "recordKey": "number"
  }
]
```

### Supabase

Set SUPABASE_PRUNE_TARGETS as a JSON array:

```json
[
  {
    "url": "https://your-project-ref.supabase.co",
    "serviceRoleKey": "your-service-role-key",
    "schema": "public",
    "table": "cron_table",
    "recordKey": "number"
  }
]
```

### Shared Optional Value

Use PRUNE_VALUE to define the inserted value when request input is missing.

## Project Structure

- src/main.js: function entrypoint and orchestration
- src/config/env.js: environment parsing
- src/services/appwritePrune.js: Appwrite prune/insert logic
- src/services/supabasePrune.js: Supabase prune/insert logic
