# Design principles

What makes something belong in Winkelhag. Each principle ends with a question to put to the pictures and to the running game. A new building, part, connection or tool is ready when every question that applies gets a yes.

## Where an idea belongs

| The idea | Its home |
|---|---|
| A thing of its own with a place on the map | A building or ornament: skill `add-building` |
| A choice that makes sense for every building of one type (roof, sign, size of the yard) | A row in the side panel of that type: `panel`, same skill |
| Something small the player puts on any wall, roof or spot of ground | A part of the detail mode: skill `add-detail` |
| A change to the building itself (a passage, a new surface, an oven in the baker's yard) | A conversion in the detail mode, saved in `it.um`: `docs/TECHNICAL.md`, "Decorating buildings" and what follows |
| Something that appears because two things stand close together | A connection: step 4 of `add-building` |

Take the first home that fits and offer the idea in that one place only.

## How it plays

- **Child's play.** One gesture does one thing, and the game takes care of the rest: it finds the shore, the wall, the ground, the free spot. Near a good place it snaps there. *Can someone who has read nothing get it right on the first try?*
- **The preview is the truth.** What shows at the mouse is what stands there after the click, in the same place and the same shape, connections included. Lines and handles lie on the thing they move. *Does nothing jump when the button is released?*
- **Free to try.** Everything can be undone, moved, changed and removed, and comes back the same after loading. *Does undo restore exactly the picture before?*
- **Alive at once.** A change answers immediately and only the changed piece pops up; new buildings go up with scaffolding and workers. *Does the rest of the building stay still?*
- **Smooth before rich.** Detail that costs a visible hitch waits, moves to the worker or goes. *Does dragging it through a full village feel the same as before?*

## How it looks

- **Silhouette first.** Shape tells what it is, detail rewards a closer look. *Is it recognizable from far away, in grey?*
- **Never the same twice.** Variants differ in shape and construction; color alone makes no variant. *Do eight of them in a row look like eight builders?*
- **Built by hand, for a reason.** Beams carry something, arches rest on something, stairs lead somewhere, goods belong to the trade. Edges are slightly uneven. *Could a medieval carpenter or mason have made it, and does it stand up?*
- **Patterns belong to the building.** They run on around corners and across parts, and grow calm with distance. A dice throw only gives combinations that suit each other and keeps what is typical, such as timber framing. *Does it still look good in the whole village?*
- **Whole again.** What is removed leaves a closed wall, what is cut open is lined. Reveals stay light or keep the material of the wall, since a dark or bright blue patch looks like a hole. *Is everything around the new thing closed too?*
- **Every side counts.** The camera goes everywhere: back, underside, inside of an opening, night, snow. *Is there something worth seeing from behind, and never a view into an empty shell?*
- **Lived in.** Light in the windows, smoke, laundry, a cat, someone at work. *Does it look as if the owner has just stepped out?*
- **One village.** Shared materials, proportions and colors, muted with a few bright accents. *Does it look at home between the old buildings?*

## How things meet

- **Nothing merely stands beside.** Two things put close together react: they grow together, share a wall, a yard, a bridge or goods. The link tells why they are neighbors (the mill's sacks go to the baker). *Would someone notice that they belong together?*
- **Several answers.** The same pair links in different ways depending on distance, height and ground. *Do three such pairs in one village look different?*
- **Clean joints.** Walls, quays and roofs meet without a gap, and paths, doors and water stay open. *Does it hold when seen from above and from the ground?*
- **Newcomers fill gaps.** On an old map something new only appears where nothing stood before. *Does an old map keep every link it had?*
- **Use what is there.** A drawbridge belongs in the gate that exists, things on the ground follow the real ground in front of them, and under a roof there is neither snow nor grass. *Is nothing there twice, and does nothing hover?*
- **It follows from position.** Pull the neighbor away and the link is gone, put it back and the same one returns. *Is nothing left behind?*
