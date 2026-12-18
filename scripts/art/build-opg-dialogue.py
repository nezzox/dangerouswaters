"""Generate an original, standalone draft radio bank for a fictional game."""
import json
from itertools import product
from pathlib import Path
openers = [
    "Fishing vessel, this is OPG Watchkeeper.",
    "Attention on deck!", "A brief message from the Ocean Preservation Group:",
    "To whoever can hear us over the winch:",
    "An important announcement for everyone above the waterline:",
    "OPG Watchkeeper broadcasting, with feeling.",
    "Permit us a completely reasonable interruption:",
    "Greetings, surface dwellers.",
]
statements = [
    "Crabs have personalities. Gerald has three.",
    "A crab can have a midlife crisis. Yours started when you bought that winch.",
    "We have certified twelve crabs as emotionally unavailable. Please respect their boundaries.",
    "Your bait bucket is distributing misleading information about free lunches.",
    "That pot is not a studio apartment, no matter what the listing says.",
    "Consider the crab's five-year plan. None of it involves a measuring stick.",
    "The seabed called. It wants its weird little people back.",
    "Not every sideways step is an attempt to avoid responsibility.",
    "There's a crab down there who has been rehearsing his wedding speech all week.",
    "We've seen the crab's diary. The tide already gives him enough to worry about.",
    "A claw is not an invitation to shake hands.",
    "The local crab choir is down to one tenor and he's losing confidence.",
    "You say catch of the day. We say an unexpected career change.",
    "This season's undersea talent show cannot afford to lose its accordionist.",
    "We've obtained absolutely no expert testimony, but we have brought a megaphone.",
    "The crab was standing there first. Granted, standing sideways.",
    "Every crab deserves at least one weekend where the phone doesn't ring.",
    "Please stop describing their entire neighbourhood as a productive bottom.",
    "The crustacean complaints department is open, but they refuse to take calls.",
    "One crab wrote a novel. Give him time to find an agent.",
    "We've measured the emotional depth of the ocean. It exceeds your sounder's range.",
    "Don't mistake silence for agreement. They don't have a radio.",
    "A concerned crab has drawn a very unflattering cartoon of your boat.",
    "Your pot has been referred to the undersea planning committee.",
    "The octopus is taking minutes. He has enough arms to do it properly.",
    "That crab might be the only one in his family who can reach the top shelf.",
    "A very small delegation is about to be extremely disappointed in you.",
    "We are awaiting a response from the nearest scallop. It takes these things slowly.",
    "The tide brought complaints in triplicate. We counted them twice.",
    "The youngest crab asked if 'career in fishing' was something he could opt out of.",
]
closers = [
    "We will be quoting ourselves in the minutes.",
    "Please take a moment to reflect on that.",
    "The committee considers this a reasonable position.",
    "We invite you to sit with that information.",
    "This announcement has been approved by absolutely no one.",
    "We would draw a diagram, but the clipboard got wet.",
    "Further details will follow after the tea break.",
    "That's all from our public address system for now.",
    "Please disregard the feedback from our loudspeaker, not the message.",
    "The minutes of this meeting will be filed under 'urgent, probably'.",
]
lines = [" ".join(parts) for parts in product(openers,statements,closers)]
assert len(lines) == len(set(lines)) == 2400
assert all(75 <= len(x) <= 235 for x in lines)
Path("opg-radio.mjs").write_text("// Original OPG radio phrase bank. Generated from scripts/art/build-opg-dialogue.py.\n"+ "\n".join(f"const {n}="+json.dumps(v,ensure_ascii=False,separators=(",",":"))+";" for n,v in (("openers",openers),("statements",statements),("closers",closers))) + "\nexport const OPG_RADIO_COUNT=openers.length*statements.length*closers.length;\nexport function opgRadio(seed,index){return [openers[(Math.floor(seed/(statements.length*closers.length))+index*3)%openers.length],statements[(Math.floor(seed/closers.length)+index*7)%statements.length],closers[(seed+index*3)%closers.length]].join(' ');}\nexport function opgRadioVariant(index){return [openers[Math.floor(index/(statements.length*closers.length))],statements[Math.floor(index/closers.length)%statements.length],closers[index%closers.length]].join(' ');}\n")
print(len(lines),max(map(len,lines)))
