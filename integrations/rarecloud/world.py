"""Isolated RareCloud multiplayer state. No browser saves are stored here."""
import hashlib
import math
import re
import sqlite3
import time
from pathlib import Path
from rival import KEY, Rival

CODE = re.compile(r"[A-Z0-9]{6}\Z")
TOKEN = re.compile(r"[a-f0-9]{32}\Z")
DIGEST = re.compile(r"[a-f0-9]{64}\Z")
LEGACY_UID = re.compile(r"[A-Za-z0-9_-]{1,128}\Z")
BERTH = re.compile(r"-?\d{1,8}_-?\d{1,8}\Z")
BOAT = re.compile(r"(nordvind|boat-\d{1,2}-\d{1,2})\Z")
ID = re.compile(r"[A-Za-z0-9_-]{1,64}\Z")
UUID = re.compile(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\Z")
RADIO_MS = 600_000
MARKET_PERIOD = 240
OPG_LEASE_MAX = 420
OPG_HEARTBEAT = 8
OPG_REST = 360
VOYAGE_ID = re.compile(r"voyage-(0|[1-9][0-9]{0,10})\Z")
VOYAGE_REQUEST = re.compile(r"[a-z0-9-]{8,50}\Z")
VOYAGE_PERIOD = 96
VOYAGE_LEASE = 720
VOYAGE_KINDS_V1 = ("influencer", "dive", "radio", "post", "ghost", "tag", "lift", "sound")
VOYAGE_KINDS = ("influencer", "auction", "dive", "radio", "post", "ghost", "tag", "lift", "sound",
                "last-voyage", "quiet-tow", "cold-cargo", "black-box", "handoff", "documentary")
GEAR_KEY = re.compile(f"{KEY}/{KEY}/{KEY}\\Z")


def valid(pattern, value):
    return isinstance(value, str) and bool(pattern.fullmatch(value))


def number(value, limit=10**12):
    return type(value) in (int, float) and -limit <= value <= limit and math.isfinite(value)


def point(value, length):
    return isinstance(value, list) and len(value) == length and all(number(v) for v in value)


def clean_text(value, limit):
    if not isinstance(value, str) or len(value) > limit or any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError("invalid text")
    return value.strip()


def bounded_map(value, limit):
    if type(value) is not dict or len(value) > limit or any((not valid(ID,k) or k in {"__proto__","constructor","prototype"}) for k in value):
        raise ValueError("invalid map")
    return value


def pots(value):
    if any(not key.isascii() or not key.isdecimal() or len(key) > 7 or not point(p, 2)
           for key, p in bounded_map(value, 500).items()):
        raise ValueError("invalid pots")
    return value


def position(value):
    if not isinstance(value, dict) or set(value) != {"boat","fleet"} or not point(value["boat"],3):
        raise ValueError("invalid position")
    if any(not point(p,3) for p in bounded_map(value["fleet"],100).values()):
        raise ValueError("invalid fleet position")
    return value


def member(value, host):
    if not isinstance(value, dict):
        raise ValueError("invalid member")
    result = {}
    for key in ("x","y","heading","hour","landed","earned"):
        v = value.get(key)
        if not number(v) or (key == "hour" and v < 0):
            raise ValueError("invalid member number")
        result[key] = v
    result["name"] = clean_text(value.get("name"),24)
    result["boat"] = value.get("boat")
    if not result["name"] or not valid(BOAT,result["boat"]) or type(value.get("lights")) is not bool:
        raise ValueError("invalid member identity")
    result.update(lights=value["lights"], isHost=host, pots=pots(value.get("pots",{})), fleet={})
    for key, boat in bounded_map(value.get("fleet",{}),100).items():
        if not isinstance(boat, dict) or not valid(BOAT,boat.get("boat")) or not all(number(boat.get(k)) for k in ("x","y","heading")):
            raise ValueError("invalid fleet boat")
        result["fleet"][key] = {**{k:boat[k] for k in ("boat","x","y","heading")},
                               "id":key,"name":clean_text(boat.get("name"),64),"pots":pots(boat.get("pots",{}))}
    return result


def landing(value, name, now):
    if type(value) is not dict or not valid(UUID,value.get("id")) or not valid(BOAT,value.get("boat")) or value.get("port") not in ("dutch","matthew"):
        raise ValueError("invalid landing")
    limits = dict(crab=1_000_000,salmon=1_000_000,crabRate=2000,gross=10**10,net=10**10,bonus=10**10)
    result = {}
    for key, limit in limits.items():
        v = value.get(key)
        if not number(v,limit) or v < 0:
            raise ValueError("invalid landing value")
        result[key] = v
    if not (result["crab"] or result["salmon"] or result["bonus"]) or max(result["net"],result["bonus"]) > result["gross"]:
        raise ValueError("invalid landing totals")
    if "contractBonus" in value:
        v = value["contractBonus"]
        if not number(v, 10**10) or v < 0 or v + result["bonus"] > result["gross"] + 1e-6 or (v > 0 and not result["crab"]):
            raise ValueError("invalid harbor contract bonus")
        result["contractBonus"] = v
    if "capacity" in value:
        v = value["capacity"]
        if not number(v,1_000_000) or v < max(900,result["crab"]+result["salmon"]):
            raise ValueError("invalid capacity")
        result["capacity"] = v
    if value.get("fleet") is True:
        result["fleet"] = True
        if "crew" in value:
            v = value["crew"]
            if not number(v) or not 0 <= v <= result["gross"]-result["net"]+0.000001:
                raise ValueError("invalid crew share")
            result["crew"] = v
    return {**result,"id":value["id"],"boat":value["boat"],"port":value["port"],"name":name,"sentAt":now}


def voyage_for_cycle(cycle):
    # Rotate through actual listings, not through the cycles with no offer.
    ordinal = (cycle // 3) * 2 + int(cycle % 3 == 2)
    return {"id": f"voyage-{cycle}", "cycle": cycle, "kind": VOYAGE_KINDS[ordinal % len(VOYAGE_KINDS)]}


def offered_voyage(hour):
    if hour is None:
        return None
    cycle = int(hour // VOYAGE_PERIOD)
    phase = hour - cycle * VOYAGE_PERIOD
    if cycle % 3 == 1 or not 18 <= phase < 78:
        return None
    return {**voyage_for_cycle(cycle), "closesAt": cycle * VOYAGE_PERIOD + 78}


def voyage_receipt(cycle, kind, claimed_at, expires_at):
    return {"id": f"voyage-{cycle}", "cycle": cycle, "kind": kind, "claimedAt": claimed_at, "expiresAt": expires_at}


class Registry:
    def __init__(self, path, allow_create, quota=10_000):
        self.allow_create = allow_create
        self.quota = quota
        self.db = sqlite3.connect(Path(path))
        self.db.execute("CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, owner TEXT NOT NULL)")
        self.db.execute("CREATE TABLE IF NOT EXISTS legacy_rooms(code TEXT PRIMARY KEY, owner_digest TEXT NOT NULL)")
        self.db.execute("CREATE TABLE IF NOT EXISTS market_clock(code TEXT PRIMARY KEY, hour REAL NOT NULL)")
        self.db.execute("CREATE TABLE IF NOT EXISTS rival_clock(code TEXT PRIMARY KEY, hours REAL, theft REAL, trip INTEGER, ox REAL, oy REAL)")
        self.db.execute("CREATE TABLE IF NOT EXISTS rival_thefts(code TEXT, uid TEXT, pot TEXT, PRIMARY KEY(code,uid,pot))")
        self.db.execute("""CREATE TABLE IF NOT EXISTS voyage_claims (
            code TEXT NOT NULL, cycle INTEGER NOT NULL, uid TEXT NOT NULL, claimed_at REAL NOT NULL,
            expires_at REAL NOT NULL, closed INTEGER NOT NULL DEFAULT 0, kind TEXT NOT NULL, PRIMARY KEY (code,cycle)
        )""")
        # Development relays before the catalogue expansion derived kind on read.
        # Backfill their receipts once; subsequent claims keep the accepted kind.
        if not any(row[1] == "kind" for row in self.db.execute("PRAGMA table_info(voyage_claims)")):
            with self.db:
                self.db.execute("BEGIN IMMEDIATE")
                self.db.execute("ALTER TABLE voyage_claims ADD COLUMN kind TEXT")
                cycles = [row[0] for row in self.db.execute("SELECT DISTINCT cycle FROM voyage_claims")]
                self.db.executemany("UPDATE voyage_claims SET kind=? WHERE cycle=?",
                                    [(VOYAGE_KINDS_V1[(cycle * 7 + cycle // 5) % len(VOYAGE_KINDS_V1)], cycle) for cycle in cycles])
        self.db.execute("""CREATE INDEX IF NOT EXISTS voyage_active_captain
                           ON voyage_claims(code,uid,closed,expires_at)""")
        self.rooms = {}
    def close(self):
        self.db.close()
    def import_legacy(self, records):
        if not isinstance(records,dict) or len(records)>self.quota:
            raise ValueError("invalid migration data")
        if any(not valid(CODE,k) or not valid(DIGEST,v) for k,v in records.items()):
            raise ValueError("invalid legacy owner")
        with self.db:
            self.db.executemany("INSERT OR IGNORE INTO legacy_rooms VALUES(?,?)", records.items())
    def pending(self, code):
        if not valid(CODE,code):
            return False
        return self.db.execute("SELECT 1 FROM legacy_rooms WHERE code=? AND NOT EXISTS (SELECT 1 FROM rooms WHERE code=?)",(code,code)).fetchone() is not None
    def join(self, code, token, create, verified_legacy_uid=None):
        if not valid(CODE,code) or not valid(TOKEN,token) or type(create) is not bool:
            raise ValueError("invalid room or credential")
        # Only the digest-derived public ID is stored. Knowing the ID never authenticates a player.
        uid = hashlib.sha256(bytes.fromhex(token)).hexdigest()
        row = self.db.execute("SELECT owner FROM rooms WHERE code=?",(code,)).fetchone()
        legacy = self.db.execute("SELECT owner_digest FROM legacy_rooms WHERE code=?",(code,)).fetchone() if row is None else None
        if legacy and valid(LEGACY_UID,verified_legacy_uid) and hashlib.sha256(verified_legacy_uid.encode()).hexdigest()==legacy[0]:
            with self.db:
                self.db.execute("INSERT INTO rooms VALUES(?,?)",(code,uid))
            row=(uid,)
        if row is None and legacy:
            # Visitors can continue to join before the legacy owner links their browser.
            # Room codes are invitations, never an ownership credential.
            row=("",)
        if row is None:
            if not create or not self.allow_create:
                raise LookupError("room not found")
            with self.db:
                if self.db.execute("SELECT count(*) FROM rooms").fetchone()[0] >= self.quota:
                    raise LookupError("room limit")
                self.db.execute("INSERT INTO rooms VALUES(?,?)",(code,uid))
            row = (uid,)
        if len(self.rooms) >= 100 and code not in self.rooms:
            raise LookupError("room limit")
        room = self.rooms.get(code)
        if room is None:
            market = self.db.execute("SELECT hour FROM market_clock WHERE code=?",(code,)).fetchone()
            saved_rival = self.db.execute("SELECT hours,theft,trip,ox,oy FROM rival_clock WHERE code=?",(code,)).fetchone()
            room = self.rooms[code] = Room(row[0], market[0] if market else None, saved_rival)
        room.host = row[0]
        room.join(uid)
        return uid, room
    def _active_voyage(self, code, uid, hour):
        if hour is None:
            return None
        row = self.db.execute("""SELECT cycle,kind,claimed_at,expires_at FROM voyage_claims
                                 WHERE code=? AND uid=? AND closed=0 AND expires_at>? LIMIT 1""",
                              (code, uid, hour)).fetchone()
        return voyage_receipt(*row) if row else None

    def voyage_board(self, code, room, uid):
        hour = room.market_hour
        offer = offered_voyage(hour)
        if offer is not None:
            owner = self.db.execute("SELECT uid,kind FROM voyage_claims WHERE code=? AND cycle=?",
                                    (code, offer["cycle"])).fetchone()
            if owner:
                offer.update(kind=owner[1])
            offer.update(claimed=owner is not None, claimedBySelf=bool(owner and owner[0] == uid))
        return {"hour": hour, "offer": offer, "active": self._active_voyage(code, uid, hour)}

    def claim_voyage(self, code, room, uid, contract_id):
        room.ready(uid)
        if not valid(VOYAGE_ID, contract_id) or room.market_hour is None:
            return {"ok": False, "reason": "unavailable"}
        cycle = int(contract_id[7:])
        hour = room.market_hour
        offer = offered_voyage(hour)
        # No await in a claim. BEGIN IMMEDIATE also serializes the read/check/write
        # with other SQLite writers; the per-offer PK is a second exclusivity gate.
        with self.db:
            self.db.execute("BEGIN IMMEDIATE")
            prior = self.db.execute("""SELECT uid,kind,claimed_at,expires_at,closed FROM voyage_claims
                                       WHERE code=? AND cycle=?""", (code, cycle)).fetchone()
            if prior:
                owner, kind, claimed_at, expires_at, closed = prior
                if owner != uid:
                    return {"ok": False, "reason": "taken"}
                if not closed and hour < expires_at:
                    return {"ok": True, "active": voyage_receipt(cycle, kind, claimed_at, expires_at)}
                return {"ok": False, "reason": "unavailable"}
            if offer is None or offer["id"] != contract_id:
                return {"ok": False, "reason": "unavailable"}
            if self._active_voyage(code, uid, hour):
                return {"ok": False, "reason": "active"}
            expires_at = hour + VOYAGE_LEASE
            self.db.execute("""INSERT INTO voyage_claims (code,cycle,uid,claimed_at,expires_at,kind)
                               VALUES (?,?,?,?,?,?)""", (code, cycle, uid, hour, expires_at, offer["kind"]))
            self.db.execute("DELETE FROM voyage_claims WHERE code=? AND cycle<?",
                            (code, cycle - math.ceil(VOYAGE_LEASE / VOYAGE_PERIOD) - 1))
            self.db.execute("""INSERT INTO market_clock VALUES(?,?) ON CONFLICT(code)
                               DO UPDATE SET hour=max(excluded.hour,market_clock.hour)""", (code, hour))
        room.last_market_save = hour
        return {"ok": True, "active": voyage_receipt(cycle, offer["kind"], hour, expires_at)}

    def complete_voyage(self, code, room, uid, contract_id):
        room.ready(uid)
        if not valid(VOYAGE_ID, contract_id):
            return {"ok": False, "reason": "unavailable"}
        cycle = int(contract_id[7:])
        with self.db:
            matched = self.db.execute("UPDATE voyage_claims SET closed=1 WHERE code=? AND cycle=? AND uid=?",
                                      (code, cycle, uid)).rowcount
        # The offer remains taken, including after a completion/cancellation.
        return {"ok": True} if matched else {"ok": False, "reason": "taken"}

    def persist_market(self,code,room):
        if room.market_hour is None:
            return
        with self.db:
            self.db.execute("INSERT INTO market_clock VALUES(?,?) ON CONFLICT(code) DO UPDATE SET hour=excluded.hour",
                            (code,room.market_hour))
        room.last_market_save = room.market_hour
    def update_market(self,code,room,uid):
        changed = room.advance_market(uid)
        if changed:
            last = room.last_market_save
            if last is None or room.market_hour-last >= 1 or int(last // MARKET_PERIOD)!=int(room.market_hour // MARKET_PERIOD):
                self.persist_market(code,room)
        return changed
    def persist_rival(self,code,room):
        self.db.execute("INSERT OR REPLACE INTO rival_clock VALUES(?,?,?,?,?,?)",(code,*room.rival.save()))
        room.last_rival_save = room.rival.hours
    def stolen(self,code,uid):
        return [row[0] for row in self.db.execute("SELECT pot FROM rival_thefts WHERE code=? AND uid=? ORDER BY rowid DESC LIMIT 128",(code,uid))]
    def advance_rival(self,code,room,delta):
        if not room.rival_enabled:
            return None
        theft = room.rival.advance(delta,room.rival_gear,code,room.market_hour)
        with self.db:
            if theft:
                uid, key = theft
                new = self.db.execute("INSERT OR IGNORE INTO rival_thefts VALUES(?,?,?)",(code,uid,key)).rowcount
                self.db.execute("""DELETE FROM rival_thefts WHERE code=? AND uid=? AND rowid NOT IN
                    (SELECT rowid FROM rival_thefts WHERE code=? AND uid=? ORDER BY rowid DESC LIMIT 128)""",(code,uid,code,uid))
                room.rival_gear[uid] = [row for row in room.rival_gear[uid] if row[0] != key]
                if not new:
                    theft = None
            if theft or room.last_rival_save is None or room.rival.hours-room.last_rival_save >= 1:
                self.persist_rival(code,room)
        return theft
    def leave(self,code,uid):
        room = self.rooms[code]
        room.leave(uid)
        if not room.members:
            self.persist_market(code,room)
            if room.rival.hours > 0:
                with self.db:
                    self.persist_rival(code,room)
            del self.rooms[code]


class Room:
    def __init__(self,host,market_hour=None,saved_rival=None):
        self.host = host
        self.market_hour = self.last_market_save = market_hour
        self.market_leader = None
        self.last_leader_hour = None
        self.members = {}
        self.positions = {}
        self.berths = {}
        self.radio = {}
        self.issues = {}
        self.rival = Rival(saved_rival)
        self.last_rival_save = self.rival.hours if saved_rival else None
        self.rival_enabled = set()
        self.rival_gear = {}
        self.opg_enabled=set()
        self.opg=None
        self.opg_rest=0
    def opg_wire(self):
        return None if self.opg is None else {k:self.opg[k] for k in ("id","pose")}
    def end_opg(self,uid,now):
        if self.opg is None or self.opg["id"] != uid:
            return False
        self.opg=None
        self.opg_rest=now+OPG_REST
        return True
    def expire_opg(self,now):
        e=self.opg
        if e and (now>=e["expires"] or now>=e["heartbeat"]):
            return self.end_opg(e["id"],now)
        return False
    def claim_opg(self,uid,now):
        self.ready(uid)
        self.expire_opg(now)
        if (self.opg is not None or now<self.opg_rest or uid not in self.opg_enabled
                or len(self.opg_enabled & self.snapshot().keys())<2):
            return False
        self.opg={"id":uid,"pose":None,"expires":now+OPG_LEASE_MAX,"heartbeat":now+OPG_HEARTBEAT,"last":-1e9}
        return True
    def update_opg(self,uid,data,now):
        e=self.opg
        if self.expire_opg(now) or not e or e["id"]!=uid or now-e["last"]<.20:
            return False
        if (not point(data,3) or abs(data[0])>4_000_000 or abs(data[1])>4_000_000
                or abs(data[2])>2*math.pi):
            return False
        m=self.ready(uid)
        if math.hypot(m["x"]-data[0],m["y"]-data[1])>3600:
            return False
        e.update(pose=data,last=now,heartbeat=now+OPG_HEARTBEAT)
        return True
    def join(self,uid):
        if len(self.members) >= 31 or uid in self.members:
            raise LookupError("room full or credential already connected")
        self.members[uid] = None
    def leave(self,uid):
        del self.members[uid]
        self.rival_gear.pop(uid,None)
        self.rival_enabled.discard(uid)
        self.opg_enabled.discard(uid)
        self.end_opg(uid,time.monotonic())
        if self.market_leader == uid:
            self.market_leader = self.last_leader_hour = None
        self.positions.pop(uid,None)
        self.issues.pop(uid,None)
        self.radio.pop(uid,None)
        for calls in self.radio.values():
            calls.pop(uid,None)
        self.release_berth(uid)
    def snapshot(self):
        return {uid:m for uid,m in self.members.items() if m is not None}
    def ready(self,uid):
        m = self.members.get(uid)
        if m is None:
            raise LookupError("player has no presence")
        return m
    def set_member(self,uid,value):
        if uid not in self.members:
            raise LookupError("player not joined")
        m = member(value,uid==self.host)
        if uid in self.rival_enabled:
            gear = value.get("rivalPots",[])
            if type(gear) is not list or len(gear) > 500 or any(type(row) is not list or len(row)!=4 or
                    not isinstance(row[0],str) or len(row[0])>100 or not valid(GEAR_KEY,row[0]) or
                    not all(number(v,10**8) for v in row[1:]) for row in gear):
                raise ValueError("invalid rival gear")
            self.rival_gear[uid] = gear
        self.members[uid] = m
        return m
    def advance_market(self,uid):
        # One room-wide price clock, never independently extrapolated by clients.
        # Follow the host's simulated passage of time, with an active fallback
        # leader. A different saved hour on handover is a new baseline, not a jump.
        ready = self.snapshot()
        leader = self.host if self.host in ready else min(ready, default=None)
        if leader != uid:
            return False
        hour = ready[uid]["hour"]
        if self.market_hour is None:
            self.market_hour = hour
            changed = True
        elif self.market_leader == leader and self.last_leader_hour is not None and hour > self.last_leader_hour:
            self.market_hour += min(hour-self.last_leader_hour, MARKET_PERIOD)
            changed = True
        else:
            changed = False
        self.market_leader = leader
        self.last_leader_hour = hour
        return changed

    def set_position(self,uid,value):
        self.ready(uid)
        self.positions[uid]=position(value)
        return self.positions[uid]
    def reserve_berth(self,uid,berth):
        self.ready(uid)
        if berth is not None and not valid(BERTH,berth):
            raise ValueError("invalid berth")
        if berth is not None and self.berths.get(berth,uid)!=uid:
            return False
        self.release_berth(uid)
        if berth is not None:
            self.berths[berth]=uid
        return True
    def release_berth(self,uid):
        for berth in tuple(self.berths):
            if self.berths[berth]==uid:
                del self.berths[berth]
    def call(self,uid,target,id,text,now):
        sender=self.ready(uid)
        self.ready(target)
        text=clean_text(text,280)
        if target==uid or not text or not valid(UUID,id):
            raise ValueError("invalid radio call")
        inbox=self.radio.setdefault(target,{})
        if uid in inbox and now-inbox[uid]["sentAt"]<RADIO_MS:
            raise LookupError("radio busy")
        inbox[uid]={"id":id,"sender":uid,"name":sender["name"],"text":text,"sentAt":now}
        return inbox[uid]
    def dismiss(self,uid,sender,id):
        self.ready(uid)
        calls=self.radio.get(uid,{})
        if calls.get(sender,{}).get("id")!=id:
            return False
        del calls[sender]
        return True
    def herald(self,uid,data,now=None):
        who=self.ready(uid)
        now=time.time_ns()//1_000_000 if now is None else now
        issue=landing(data,who["name"],now)
        previous=self.issues.get(uid)
        if previous and (previous["id"]==issue["id"] or now-previous["sentAt"]<1500):
            raise LookupError("duplicate or too soon")
        self.issues[uid]=issue
        return issue
