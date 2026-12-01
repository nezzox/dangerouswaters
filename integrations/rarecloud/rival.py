"""Shared rival time, geometry and authoritative gear decisions for one room."""
import hashlib
import json
import math
from functools import lru_cache
from pathlib import Path

here = Path(__file__).resolve().with_name("rival-route.json")
ROUTE = json.loads((here if here.exists() else here.parents[2] / here.name).read_text())
TRIPS = ROUTE["trips"]
BY_ID = {trip["id"]: trip for trip in TRIPS}
SLOTS = ROUTE["slots"]
SLOT_HOURS = ROUTE["slotHours"]
KEY = r"-?\d+(?:\.\d+)?(?:e[+-]?\d+)?"
COOLDOWN = 30


@lru_cache(maxsize=32)
def materialize(ordinal):
    slot = ordinal if ordinal < 2 else 2+(ordinal-2) % (len(SLOTS)-2)
    base = BY_ID[SLOTS[slot][0]]
    cores = base["cores"]

    def shift(time):
        hour = ordinal*SLOT_HOURS+time
        phase = hour/36
        i = int(phase) % len(cores)
        a,b = cores[i],cores[(i+1)%len(cores)]
        p = phase-math.floor(phase)
        p = p*p*(3-2*p)
        wiggle = hour/175+base["id"]*1.7
        return (a[0]+(b[0]-a[0])*p+42*math.sin(wiggle)-cores[0][0],
                a[1]+(b[1]-a[1])*p+42*math.cos(wiggle)-cores[0][1])

    pots=[]
    for set_at,x,y,haul_at in base["pots"]:
        dx,dy=shift(set_at)
        pots.append([set_at,x+dx,y+dy,haul_at])
    before,after=pots[0][0],pots[-1][0]
    setting=hauling=0
    returning=False
    legs=[]
    for time,x,y,mode in base["legs"]:
        if mode=="set":
            _,x,y,_=pots[setting]
            setting+=1
        elif mode=="haul":
            _,x,y,_=pots[hauling]
            hauling+=1
            returning=True
        elif mode in ("entry","turn","soak","exit"):
            sample=before if mode=="entry" else after if mode=="exit" else pots[min(hauling,99)][0] if returning else max(before,min(after,time))
            dx,dy=shift(sample)
            x,y=x+dx,y+dy
        legs.append([time,x,y,mode])
    return dict(base,legs=legs,pots=pots)


def locate(hours):
    index, time = divmod(max(0, hours), SLOT_HOURS)
    ordinal = int(index)
    return materialize(ordinal), time, ordinal


def parallel_line(trip, gear):
    _, ax, ay, _ = trip["pots"][0]
    _, bx, by, _ = trip["pots"][9]
    d = math.hypot(bx - ax, by - ay)
    fx, fy = (bx - ax) / d, (by - ay) / d
    lanes = sorted(((x-ax)*fx+(y-ay)*fy, (y-ay)*fx-(x-ax)*fy) for _, x, y, _ in gear)
    lanes = [(u, v) for u, v in lanes if -100 <= u <= d+100 and abs(v) <= 185]
    for i, (a, v) in enumerate(lanes):
        for j in range(i+1, len(lanes)):
            b, w = lanes[j]
            if b-a >= 85 and abs(v-w) <= min(50, (b-a)*.35):
                offset = (v+w)/2
                offset += -115 if offset < 0 else 115
                if abs(offset) <= 220:
                    return [-fy*offset, fx*offset]
    return None


class Rival:
    def __init__(self, saved=None):
        self.hours, self.last_theft, self.line_trip, self.ox, self.oy = saved or (0, -48, -1, 0, 0)

    def wire(self, market_hour=None):
        hour = 0 if market_hour is None else market_hour
        _, _, ordinal = locate(hour)
        return [hour, self.ox, self.oy] if self.line_trip == 1_000_000 + ordinal else [hour, 0, 0]

    def save(self):
        return self.hours, self.last_theft, self.line_trip, self.ox, self.oy

    def advance(self, delta, gear_by_owner, room_seed, market_hour=None):
        if delta <= 0:
            return None
        delta = min(.65, delta)
        self.hours += delta
        now = self.hours if market_hour is None else market_hour
        _, _, previous_trip = locate(now-delta)
        trip, time, ordinal = locate(now)
        legs = trip["legs"]
        entry = next(i for i, leg in enumerate(legs) if leg[3] == "entry")
        line_trip = 1_000_000 + ordinal
        if self.line_trip != line_trip:
            self.ox = self.oy = 0
            if time >= legs[entry-1][0]:
                self.line_trip = line_trip
                for uid, gear in sorted(gear_by_owner.items()):
                    offset = parallel_line(trip, gear)
                    if offset:
                        self.ox, self.oy = offset
                        break
        if self.hours-self.last_theft < COOLDOWN or previous_trip != ordinal:
            return None
        previous = time-delta
        # Ten opportunities, as before; the extra pots do not add more rolls.
        eligible = set(row[3] for row in trip["pots"][::10])
        for i, (end, bx, by, mode) in enumerate(legs):
            if mode != "haul" or end not in eligible:
                continue
            start, ax, ay, _ = legs[i-1]
            if not previous < start <= time:
                continue
            if hashlib.sha256(f"{room_seed}:{ordinal}:{i}".encode()).digest()[0] >= 87:
                continue
            progress = min(1, (time-start)/(end-start))
            dx, dy = bx-ax, by-ay
            span = dx*dx+dy*dy
            candidates = []
            for uid, gear in gear_by_owner.items():
                for key, x, y, age in gear:
                    if age < 1:
                        continue
                    u = max(0, min(progress, ((x-ax-self.ox)*dx+(y-ay-self.oy)*dy)/span))
                    distance = math.hypot(x-ax-self.ox-u*dx, y-ay-self.oy-u*dy)
                    if distance < 160:
                        candidates.append((distance, uid, key))
            if candidates:
                _, uid, key = min(candidates)
                self.last_theft = self.hours
                return uid, key
        return None
