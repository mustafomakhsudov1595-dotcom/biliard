import { CFG } from './config.js';
import * as q from './db.js';

export class NotEnoughArtistsError extends Error {
  constructor(have, need) { super(`Artistlar yetarli emas: ${have}/${need}`); this.have = have; this.need = need; }
}

export const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
const clip = s => { s = String(s).trim(); return s.length <= CFG.POLL_OPTION_MAX_LEN ? s : s.slice(0, CFG.POLL_OPTION_MAX_LEN - 1) + '…'; };

function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 1 to'g'ri + (OPTIONS_COUNT-1) boshqa artist; dublikatsiz, aralashtirilgan
export function buildOptions(correctArtist, artists, rng = Math.random) {
  const correct = clip(correctArtist), seen = new Set([correct.toLowerCase()]), others = [];
  for (const a of artists) { const c = clip(a); if (!seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); others.push(c); } }
  const need = CFG.OPTIONS_COUNT - 1;
  if (others.length < need) throw new NotEnoughArtistsError(others.length + 1, CFG.OPTIONS_COUNT);
  const options = shuffle([correct, ...shuffle(others, rng).slice(0, need)], rng);
  return { options, correctIndex: options.indexOf(correct) };
}

export async function generateQuestion(db, userId, rng = Math.random) {
  const artists = await q.listArtists(db);
  if (artists.length < CFG.MIN_ARTISTS) throw new NotEnoughArtistsError(artists.length, CFG.MIN_ARTISTS);
  const song = await q.pickSong(db, userId);
  if (!song) throw new NotEnoughArtistsError(0, CFG.MIN_ARTISTS);
  return { song, ...buildOptions(song.artist, artists, rng) };
}

// Noma'lum / boshqaning / takroriy javob uchun null
export async function processAnswer(db, pollId, userId, optionIds) {
  if (!optionIds?.length) return null;
  const qu = await q.getQuestionByPoll(db, pollId);
  if (!qu || qu.user_id !== userId) return null;
  if (!(await q.markAnswered(db, qu.id))) return null;
  const isCorrect = optionIds[0] === qu.correct_option;
  await q.applyAnswer(db, userId, isCorrect, CFG.REWARD_CORRECT);
  const [song, user] = await Promise.all([q.getSong(db, qu.song_id), q.getUser(db, userId)]);
  return { isCorrect, correctAnswer: song?.artist ?? '?', balance: user?.balance ?? 0 };
}

export async function claimBonus(db, userId, now = new Date()) {
  const cd = CFG.BONUS_COOLDOWN_HOURS * 3600e3;
  const iso = d => d.toISOString().replace(/\.\d+Z$/, 'Z');
  const granted = await q.tryClaimBonus(db, userId, CFG.DAILY_BONUS, iso(now), iso(new Date(now - cd)));
  const user = await q.getUser(db, userId);
  let retryAfterMs = null;
  if (!granted && user?.last_bonus_at) retryAfterMs = new Date(user.last_bonus_at).getTime() + cd - now.getTime();
  return { granted, balance: user?.balance ?? 0, retryAfterMs };
}
