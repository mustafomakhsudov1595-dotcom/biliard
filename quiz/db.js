// D1 so'rovlari. Har bir yozuv bitta atomar SQL.
const n = v => v ?? null;
const changes = r => r.meta?.changes ?? 0;

export const upsertUser = (db, id, username) =>
  db.prepare('INSERT INTO users (id, username) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET username = excluded.username').bind(id, n(username)).run();
export const getUser = (db, id) => db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();

export const applyAnswer = (db, userId, ok, reward) => ok
  ? db.prepare('UPDATE users SET correct = correct + 1, balance = balance + ? WHERE id = ?').bind(reward, userId).run()
  : db.prepare('UPDATE users SET wrong = wrong + 1 WHERE id = ?').bind(userId).run();

export async function tryClaimBonus(db, userId, amount, nowIso, cutoffIso) {
  const r = await db.prepare('UPDATE users SET balance = balance + ?, last_bonus_at = ? WHERE id = ? AND (last_bonus_at IS NULL OR last_bonus_at <= ?)')
    .bind(amount, nowIso, userId, cutoffIso).run();
  return changes(r) === 1;
}

export async function addSong(db, title, artist, fileId) {
  const r = await db.prepare('INSERT INTO songs (title, artist, file_id) VALUES (?, ?, ?)').bind(title, artist, fileId).run();
  return r.meta.last_row_id;
}
export const listSongs = async db => (await db.prepare('SELECT id, title, artist, file_id FROM songs ORDER BY id').all()).results;
export const getSong = (db, id) => db.prepare('SELECT id, title, artist, file_id FROM songs WHERE id = ?').bind(id).first();
export async function deleteSong(db, id) { return changes(await db.prepare('DELETE FROM songs WHERE id = ?').bind(id).run()) === 1; }

export async function listArtists(db) {
  const seen = new Map();
  for (const { artist } of (await db.prepare('SELECT artist FROM songs ORDER BY id').all()).results) {
    const a = artist.trim(); if (!seen.has(a.toLowerCase())) seen.set(a.toLowerCase(), a);
  }
  return [...seen.values()];
}

export async function pickSong(db, userId) {
  const s = await db.prepare('SELECT id, title, artist, file_id FROM songs WHERE id NOT IN (SELECT song_id FROM questions WHERE user_id = ?) ORDER BY RANDOM() LIMIT 1').bind(userId).first();
  return s ?? db.prepare('SELECT id, title, artist, file_id FROM songs ORDER BY RANDOM() LIMIT 1').first();
}

export const createQuestion = (db, userId, songId, pollId, correct) =>
  db.prepare('INSERT INTO questions (user_id, song_id, poll_id, correct_option) VALUES (?, ?, ?, ?)').bind(userId, songId, pollId, correct).run();
export const getQuestionByPoll = (db, pollId) => db.prepare('SELECT * FROM questions WHERE poll_id = ?').bind(pollId).first();
export async function markAnswered(db, id) { return changes(await db.prepare('UPDATE questions SET answered = 1 WHERE id = ? AND answered = 0').bind(id).run()) === 1; }

// Admin FSM holati
export const getState = (db, userId) => db.prepare('SELECT state, data FROM admin_state WHERE user_id = ?').bind(userId).first();
export const setState = (db, userId, state, data = {}) =>
  db.prepare('INSERT INTO admin_state (user_id, state, data) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, data = excluded.data').bind(userId, state, JSON.stringify(data)).run();
export const clearState = (db, userId) => db.prepare('DELETE FROM admin_state WHERE user_id = ?').bind(userId).run();
