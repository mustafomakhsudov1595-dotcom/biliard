#!/usr/bin/env python3
"""Eski Laravel botning MySQL dumpini va storage/ fayllarini D1 (SQLite) import faylga aylantiradi.

Ishlatish:
  python3 scripts/convert_dump.py DUMP.sql STORAGE_DIR OUT.sql

DIQQAT: OUT.sql shaxsiy ma'lumotlarni (foydalanuvchilar, hamyonlar) o'z ichiga oladi — git'ga qo'shmang!
"""
import glob, json, os, re, sys
from datetime import datetime, timedelta

if len(sys.argv) != 4:
    sys.exit(__doc__)
dump_path, storage_dir, out_path = sys.argv[1:]


def parse_values(s, pos):
    """'(a,b,'x'),(...)' ni qatorlar ro'yxatiga aylantiradi (MySQL ekranlash qoidalari bilan)."""
    rows, n = [], len(s)
    ESC = {'0': '\0', 'n': '\n', 'r': '\r', 't': '\t', 'Z': '\x1a', 'b': '\b'}
    while pos < n:
        while pos < n and s[pos] in ', \n':
            pos += 1
        if pos >= n or s[pos] == ';':
            break
        assert s[pos] == '(', f'kutilmagan belgi: {s[pos:pos+20]!r}'
        pos += 1
        row = []
        while True:
            c = s[pos]
            if c == "'":
                pos += 1
                buf = []
                while True:
                    c = s[pos]
                    if c == '\\':
                        buf.append(ESC.get(s[pos + 1], s[pos + 1]))
                        pos += 2
                    elif c == "'":
                        if s[pos + 1:pos + 2] == "'":
                            buf.append("'")
                            pos += 2
                        else:
                            pos += 1
                            break
                    else:
                        buf.append(c)
                        pos += 1
                row.append(''.join(buf))
            else:
                m = re.compile(r"[^,)]+").match(s, pos)
                tok = m.group(0)
                pos = m.end()
                row.append(None if tok == 'NULL' else (int(tok) if re.fullmatch(r'-?\d+', tok) else float(tok)))
            if s[pos] == ',':
                pos += 1
                continue
            assert s[pos] == ')'
            pos += 1
            break
        rows.append(row)
    return rows


def read_table(name):
    rows = []
    prefix = f'INSERT INTO `{name}` VALUES '
    with open(dump_path, encoding='utf8') as f:
        for line in f:
            if line.startswith(prefix):
                rows += parse_values(line, len(prefix))
    return rows


def lit(v):
    if v is None:
        return 'NULL'
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


out = open(out_path, 'w', encoding='utf8')


def emit(table, cols, rows, per=100):
    for i in range(0, len(rows), per):
        chunk = rows[i:i + per]
        out.write(f'INSERT INTO {table} ({", ".join(cols)}) VALUES ' + ','.join('(' + ','.join(lit(v) for v in r) + ')' for r in chunk) + ';\n')


def to_unix(ts):  # 'YYYY-MM-DD HH:MM:SS' (Asia/Tashkent, UTC+5) -> unix
    if not ts:
        return None
    return int((datetime.strptime(ts, '%Y-%m-%d %H:%M:%S') - timedelta(hours=5) - datetime(1970, 1, 1)).total_seconds())


# ---- users ----
users = read_table('users')  # id, telegram_id, name, balance, wallet, ref_count, is_active, is_withdrawal, created_at, updated_at
seen, urows = set(), []
for u in users:
    tid = u[1]
    if tid in seen:
        continue
    seen.add(tid)
    urows.append([tid, u[2], u[3], u[4], u[5], u[6], u[7], u[8], u[9]])
emit('users', ['id', 'name', 'balance', 'wallet', 'ref_count', 'is_active', 'is_withdrawal', 'created_at', 'updated_at'], urows)

# ---- questions ----
questions = read_table('questions')
qids = {q[0] for q in questions}
emit('questions', ['id', 'category', 'question', 'audio_file_id', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'created_at'],
     [q[:10] for q in questions])

# ---- user_answers (faqat mavjud savollar uchun; qolganlari umumiy hisobga o'tadi) ----
answers = read_table('user_answers')  # id, user_id, category, question_id, is_correct, created_at, updated_at
kept, keys = [], set()
for a in answers:
    k = (a[1], a[3])
    if a[3] in qids and a[1] in seen and k not in keys:
        keys.add(k)
        kept.append([a[1], a[3], a[4], a[5]])
emit('user_answers', ['user_id', 'question_id', 'is_correct', 'created_at'], kept, per=200)
tot_ok, kept_ok = sum(1 for a in answers if a[4]), sum(1 for r in kept if r[2])
out.write(f"INSERT INTO meta (key, value) VALUES ('answers_baseline', {len(answers) - len(kept)}), ('correct_baseline', {tot_ok - kept_ok});\n")

# ---- majburiy obuna kanallari ----
subs = read_table('mandatory_subcriptions')  # id, type, channelId, link, ...
emit('mandatory_subscriptions', ['id', 'type', 'channel_id', 'link'], [[s[0], s[1], s[2], s[3]] for s in subs])

# ---- obuna so'rovlari (storage/app/private/requests_<channelId>.json) — faqat hozirgi private kanallar ----
jr = 0
for s in subs:
    if s[1] != 'private' or not s[2]:
        continue
    p = os.path.join(storage_dir, f'requests_{s[2]}.json')
    if os.path.exists(p):
        ids = sorted(set(json.load(open(p))))
        emit('join_requests', ['channel_id', 'user_id'], [[s[2], i] for i in ids], per=400)
        jr += len(ids)

# ---- broadcast tarixi ----
bc = read_table('broadcasts')
emit('broadcasts', ['id', 'admin_id', 'from_chat_id', 'message_id', 'total', 'sent', 'failed', 'blocked', 'cursor', 'stop_at', 'status', 'progress_message_id', 'started_at', 'finished_at', 'created_at'],
     [[b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], to_unix(b[12]), to_unix(b[13]), b[14]] for b in bc])

# ---- sozlamalar (storage/app/private/settings.json) ----
sp = os.path.join(storage_dir, 'settings.json')
if os.path.exists(sp):
    st = json.load(open(sp))
    emit('settings', ['key', 'value'], [[k, str(v)] for k, v in st.items()])
out.close()
print(f'users={len(urows)} questions={len(questions)} answers_kept={len(kept)} answers_total={len(answers)} subs={len(subs)} join_requests={jr} broadcasts={len(bc)}')
