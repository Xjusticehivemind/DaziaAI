import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

// ─── Database setup ─────────────────────────────────────
const DATA_DIR = path.join(process.cwd(), "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, "memory.db");
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent performance
db.pragma("journal_mode = WAL");

// ─── Schema ─────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS memories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    content     TEXT    NOT NULL,
    category    TEXT    NOT NULL DEFAULT 'note',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
    content,
    content='memories',
    content_rowid='id'
  );

  CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
    INSERT INTO memories_fts(rowid, content) VALUES (new.id, new.content);
  END;

  CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN
    INSERT INTO memories_fts(memories_fts, rowid, content) VALUES ('delete', old.id, old.content);
  END;

  CREATE TRIGGER IF NOT EXISTS memories_au AFTER UPDATE ON memories BEGIN
    INSERT INTO memories_fts(memories_fts, rowid, content) VALUES ('delete', old.id, old.content);
    INSERT INTO memories_fts(rowid, content) VALUES (new.id, new.content);
  END;

  CREATE TABLE IF NOT EXISTS conversations (
    session_id  TEXT    NOT NULL,
    role        TEXT    NOT NULL,
    content     TEXT    NOT NULL,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_conversations_session
    ON conversations(session_id, created_at);
`);

console.log(`  💾 Memory DB: ${DB_PATH}`);

// ─── Types ──────────────────────────────────────────────
export interface Memory {
  id: number;
  content: string;
  category: string;
  created_at: string;
  updated_at: string;
}

// ─── Prepared statements ────────────────────────────────
const insertStmt = db.prepare(`
  INSERT INTO memories (content, category) VALUES (?, ?)
`);

const searchStmt = db.prepare(`
  SELECT m.id, m.content, m.category, m.created_at, m.updated_at
  FROM memories_fts fts
  JOIN memories m ON m.id = fts.rowid
  WHERE memories_fts MATCH ?
  ORDER BY rank
  LIMIT ?
`);

const listStmt = db.prepare(`
  SELECT id, content, category, created_at, updated_at
  FROM memories
  ORDER BY created_at DESC
  LIMIT ?
`);

const listByCategoryStmt = db.prepare(`
  SELECT id, content, category, created_at, updated_at
  FROM memories
  WHERE category = ?
  ORDER BY created_at DESC
  LIMIT ?
`);

const deleteStmt = db.prepare(`
  DELETE FROM memories WHERE id = ?
`);

const recentStmt = db.prepare(`
  SELECT id, content, category, created_at, updated_at
  FROM memories
  ORDER BY created_at DESC
  LIMIT ?
`);

// ─── Conversation history (SQLite-backed persistence) ──────────

const insertConversationStmt = db.prepare(`
  INSERT INTO conversations (session_id, role, content) VALUES (?, ?, ?)
`);

const loadConversationStmt = db.prepare(`
  SELECT role, content FROM conversations
  WHERE session_id = ?
  ORDER BY created_at ASC
  LIMIT ?
`);

const clearConversationStmt = db.prepare(`
  DELETE FROM conversations WHERE session_id = ?
`);

const trimConversationStmt = db.prepare(`
  DELETE FROM conversations
  WHERE session_id = ? AND created_at < (
    SELECT created_at FROM conversations
    WHERE session_id = ?
    ORDER BY created_at DESC LIMIT 1 OFFSET ?
  )
`);

export interface ConversationTurn {
    role: string;
    content: string;
}

export function saveConversationTurn(sessionId: string, role: string, content: string): void {
    insertConversationStmt.run(sessionId, role, content);
}

export function loadConversationHistory(sessionId: string, limit: number = 20): ConversationTurn[] {
    return loadConversationStmt.all(sessionId, limit) as ConversationTurn[];
}

export function clearConversationHistory(sessionId: string): void {
    clearConversationStmt.run(sessionId);
}

export function trimConversationHistory(sessionId: string, keep: number): void {
    trimConversationStmt.run(sessionId, sessionId, keep);
}

// ─── Public API ─────────────────────────────────────────

export function saveMemory(content: string, category: string = "note"): Memory {
  const result = insertStmt.run(content, category);
  return {
    id: Number(result.lastInsertRowid),
    content,
    category,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function searchMemories(query: string, limit: number = 5): Memory[] {
  // Strip special chars and split into individual words for robust FTS matching
  const words = query.replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  // Use prefix matching (word*) joined with OR for forgiving search
  const ftsQuery = words.map(w => `${w}*`).join(" OR ");

  try {
    return searchStmt.all(ftsQuery, limit) as Memory[];
  } catch {
    // Fallback: try phrase match
    try {
      return searchStmt.all(`"${words.join(" ")}"`, limit) as Memory[];
    } catch {
      return [];
    }
  }
}

export function listMemories(category?: string, limit: number = 10): Memory[] {
  if (category) {
    return listByCategoryStmt.all(category, limit) as Memory[];
  }
  return listStmt.all(limit) as Memory[];
}

export function deleteMemory(id: number): boolean {
  const result = deleteStmt.run(id);
  return result.changes > 0;
}

export function getRecentMemories(limit: number = 5): Memory[] {
  return recentStmt.all(limit) as Memory[];
}
