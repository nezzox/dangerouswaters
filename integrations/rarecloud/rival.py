"""Shared rival time, geometry and authoritative gear decisions for one room."""
import hashlib
import json
import math
from pathlib import Path

here = Path(__file__).resolve().with_name("rival-route.json")
ROUTE = json.loads((here if here.exists() else here.parents[2] / here.name).read_text())
TRIPS = ROUTE["trips"]
PERIOD = sum(t["legs"][-1][0] for t in TRIPS)
KEY = r"-?\d+(?:\.\d+)?(?:e[+-]?\d+)?"
COOLDOWN = 30


def locate(hours):
    cycles, time = divmod(hours, PERIOD)
    for i, trip in enumerate(TRIPS):
        if time < trip["legs"][-1][0]:
            return trip, time, int(cycles) * len(TRIPS) + i
        time -= trip["legs"][-1][0]
    return TRIPS[0], 0, (int(cycles) + 1) * len(TRIPS)


def parallel_line(trip, gear):
    _, ax, ay, _ = trip["pots"][0]
    _, bx, by, _ = trip["pots"][-1]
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
                return [-fy*offset, fx*offset]
    return None


class Rival:
    def __init__(self, saved=None):
        self.hours, self.last_theft, self.line_trip, self.ox, self.oy = saved or (0, -48, -1, 0, 0)

    def wire(self):
        return [self.hours, self.ox, self.oy]

    def save(self):
        return self.hours, self.last_theft, self.line_trip, self.ox, self.oy

    def advance(self, delta, gear_by_owner, room_seed):
        if delta <= 0:
            return None
        before, _, previous_trip = locate(self.hours)
        old = self.hours
        self.hours += min(.65, delta)
        trip, time, ordinal = locate(self.hours)
        legs = trip["legs"]
        entry = next(i for i, leg in enumerate(legs) if leg[3] == "entry")
        if self.line_trip != ordinal:
            self.ox = self.oy = 0
            if time >= legs[entry-1][0]:
                self.line_trip = ordinal
                for uid, gear in sorted(gear_by_owner.items()):
                    offset = parallel_line(trip, gear)
                    if offset:
                        self.ox, self.oy = offset
                        break
        if self.hours-self.last_theft < COOLDOWN or previous_trip != ordinal:
            return None
        previous = time - (self.hours-old)
        for i, (end, bx, by, mode) in enumerate(legs):
            if mode != "haul":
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
