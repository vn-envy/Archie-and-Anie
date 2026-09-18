"""Existing perpetual packs keep their remaining balance across the launch migration."""
import sqlite3
from pathlib import Path

db = sqlite3.connect(':memory:')
db.executescript(Path('drizzle/0000_lush_mentor.sql').read_text())
db.execute("INSERT INTO wallets(id,session_hash,recovery_hash,session_expires,created_at) VALUES('w','s','r',9999999999999,1)")
for i, credits in enumerate([2, 5]):
    db.execute('INSERT INTO orders(id,wallet_id,product_id,cents,credits,created_at) VALUES(?,?,?,?,?,?)', (f'o{i}', 'w', 'p', 999, credits, i+1))
    db.execute('INSERT INTO grants VALUES(?,?,?,?,?)', (f'p{i}', f'o{i}', 'w', credits, i+1))
for i in range(4):
    db.execute('INSERT INTO jobs(id,wallet_id,request_id,status,created_at) VALUES(?,?,?,?,?)', (f'j{i}', 'w', f'r{i}', 'complete', i+10))
db.executescript(Path('drizzle/0002_credit_expiry.sql').read_text())
assert db.execute('SELECT DISTINCT expiry_days FROM orders').fetchall() == [(-1,)]
assert db.execute('SELECT DISTINCT expires FROM grants').fetchall() == [(253402300799000,)]
assert db.execute('SELECT grant_id,COUNT(*) FROM jobs GROUP BY grant_id ORDER BY grant_id').fetchall() == [('p0',2),('p1',2)]
remaining = db.execute("SELECT SUM(MAX(0,g.credits-(SELECT COUNT(*) FROM jobs j WHERE j.grant_id=g.payment_id AND j.status IN ('reserved','complete')))) FROM grants g").fetchone()[0]
assert remaining == 3, remaining
print('PASS: legacy packs retain perpetual expiry, historical spend and remaining balance.')
