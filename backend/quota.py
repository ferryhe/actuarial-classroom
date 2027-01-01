"""Reserve one student request against the shared SQLite limits."""

from contextlib import closing
import hmac
import sqlite3

from . import Problem


PER_MINUTE, PER_DAY, TOTAL_DAY = 5, 30, 300


def reserve(path, key, ip, now):
    """Count attempts before contacting the provider, including failed calls."""
    client = hmac.digest(key.encode(), b"classroom quota\0" + ip.packed, "sha256")
    midnight = now - (now + 8 * 3600) % 86400
    with closing(sqlite3.connect(path, timeout=2)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS quota (ts INTEGER, client BLOB)")
        db.execute("DELETE FROM quota WHERE ts <= ? AND ts < ?", (now - 60, midnight))
        total, day, minute = db.execute(
            "SELECT SUM(ts >= ?), SUM(ts >= ? AND client = ?), SUM(ts > ? AND client = ?) FROM quota",
            (midnight, midnight, client, now - 60, client),
        ).fetchone()
        if (total or 0) >= TOTAL_DAY or (day or 0) >= PER_DAY:
            raise Problem(429, "今天的 AI 提问次数已用完，请先使用本地知识卡。")
        if (minute or 0) >= PER_MINUTE:
            raise Problem(429, "提问过于频繁，请稍等一分钟再试。")
        db.execute("INSERT INTO quota VALUES (?, ?)", (now, client))
