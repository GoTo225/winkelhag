# Changelog

What is new for the player. Versions follow `MAJOR.MINOR.PATCH`: PATCH repairs or speeds up, MINOR brings something new to build or do, MAJOR marks a new chapter of the game. Maps from every older version keep opening.

## Unreleased

## 1.5.0 (2027-01-01)

- **What is new:** after an update a small card shows what there is to try out. The help keeps the news of earlier versions
- **Shape a barn:** pull a wall out and the barn grows a wing with a gate of its own, as wide and long as you like
- **Shape a castle:** add and remove corners, push a stretch of the outer wall or raise it on its own, move the upper castle around the yard, make it bigger or smaller, and pull the keep up
- **Smoother castles:** pulling a castle in a large village computes about half as much per frame

## 1.4.0 (2027-01-01)

- **Shape a church:** pull its side wall out and it grows a transept, pull its end and the choir gets longer. The transept can be shifted along the nave
- **Shape a town wall:** click a stretch of wall. Its arrow pushes it outwards or inwards, the other one makes only this stretch higher or lower
- **Smoother walls:** pulling a town wall through a large village computes much less per frame
- **Fixed:** the picture on the loading screen no longer freezes for seconds while the graphics card gets ready
- **Fixed:** on a very busy computer the game could stumble over the views of distant buildings while it was starting

## 1.3.1 (2026-12-31)

- **Pulling and moving houses is smoother:** a house in your hand is rebuilt in the background instead of holding up the picture. This helps with wings most of all
- **Fixed:** the roof of a house no longer flickers dark while you pull its handles. Its shadow now moves along in every frame

## 1.3.0 (2026-12-31)

- **Houses with wings:** a selected house has a small arrow on each wall. Pull it out and the house grows a wing, push it back in and the wing is gone. Wings can be shifted, widened and lower than the house, one on each side. Roofs, neighbors and town walls adapt
- **Only what suits it:** the decorating mode now offers each building only what makes sense there. A maypole no longer gets front doors, a stone circle no dormers, and conversions such as a second roof over a roofed well are gone from the choice. What you have already built stays
- A conversion that finds no room on this building is shown pale
- Plaster color and roof can only be chosen where there is plaster or a roof
- **Town walls from the inside:** the side facing the town now looks as good as the outside, with piers, arches, wooden supports and small windows. Towers have doors to the town, and open towers are furnished on the ground floor
- People use the space along the wall: firewood, spears, sheds, benches, fountains and fruit trees, depending on whether a gate, a street or houses are near
- The stones around arched doors no longer look like wood
- **Corner turrets** on houses rest on stone corbels or curved timbers, are built from the same material as the house and no longer cut through its windows, dormers and gutters. Those from the decorating mode sit at the eaves instead of halfway up the wall, also on houses you already have
- **93 new decorations:** craftspeople, knights, animals, harbor, garden, feasts and seasons. The new tab "Made for it" shows the ones that suit the building you are decorating. Castles get armor, guards, tents, thrones and banners in their own color
- **Draw a staircase:** in the decorating mode, press at the foot of a wall and drag. The staircase follows around corners and winds up round towers, in five kinds. Another one can go on from its door, and villagers use them
- **Smoother pulling:** while you pull a quay or a path on a large map, the game computes much less per frame. With a 70 m quay and 780 things on the map, following the mouse now takes about a tenth of the time, and roofs and connections nearby are matched in small steps. Nothing looks different, all details stay

## 1.2.6 (2026-12-29)

- **Shorter stalls at the harbor:** the longest stalls while you pull a quay are shorter, the ground is no longer computed twice when you let go, and warehouses with a winch are built in the background as well
- **Fixed:** gulls in the harbor fold their wings when they sit on a post. They stand on their feet, open the wings before they take off, and only land where a post really stands

## 1.2.5 (2026-12-29)

- **Even smoother quays:** a long quay follows the mouse far better when you move one of its points, and crates, nets and boats stay in place while you pull. After changes at the shore the ships look for their berths one after another, so the picture no longer stops when you let go

## 1.2.4 (2026-12-28)

- **Quays follow the mouse:** drawing a quay or moving one of its points no longer stutters next to other quays. Crates, nets and rowing boats step aside while you pull and come back when you let go

## 1.2.3 (2026-12-28)

- **Smoother building:** the picture hardly stutters any more after you put a house down, above all in harbors and on large maps. Quays and warehouses stay as they are when the new house changes nothing about them, and the models for the distant view are prepared in small steps
- **Fixed:** market stalls between a market hall and its neighbour were missing in the left part of the map

## 1.2.2 (2026-12-28)

- **Fixed:** building next to a harbor no longer stutters. Quays and warehouses were rebuilt with every movement of the mouse, now they adapt as soon as your hand rests

## 1.2.1 (2026-12-28)

- **Fixed:** memory no longer climbs while you build. Everything you had moved, rebuilt, tried out or removed stayed in memory until the game was closed, and so did the models behind the pictures in the menus
- **Fixed:** nobody walks on air any more. When a bridge was removed or moved and you went on building, people, animals and carts stayed up where it had been. Now they jump to the bank at once

## 1.2.0 (2026-12-28)

- The name of the game is now an illuminated lettering: while the game loads, vines grow around the letters, roses open and a robin and a blue tit fly in
- The game has its own typeface. three.js is now the only thing in it made by others
- **Sounds of nature instead of music:** brooks gurgle and trickle, different at every bend and never the same twice. Lakes lap at the shore, wind comes in gusts through the leaves, blackbirds, tits, finches and doves sing from the trees, at night an owl calls
- **Sound has a place:** voices, animals, hammering, bells and water come from where they are on the screen, and get duller with distance
- **Sound follows the zoom:** down in the village it is lively, from high up you hear mostly wind. Birds sing where trees stand, crickets chirp in meadows, rain patters when you are close
- Building sounds like wood instead of glass
- **An eraser instead of a demolition tool:** a soft disc under the mouse, and everything that would go is hatched and named before you click. Press and drag to rub things out: trees and ornaments go at once, a house gives way after a short rub, so a slip of the hand no longer costs you one. A simple click is as quick as before
- **Rub out a piece** of a path or a wall instead of all of it. Hold Shift for the whole thing. A slider changes the size of the eraser, as does the wheel while you press
- One drag with the eraser is one step to undo, and Esc during the drag brings everything back
- Pointing at things in a full village takes far less computing time
- **Share a map as a link:** the share button under *Maps* and *Saved games* copies a link that holds the whole map. Whoever opens it gets their own copy, nothing is uploaded. By @krdmllr
- **Maps from strangers are safe to open:** links and files are only read as data, and the browser refuses to run any script that is not part of the game

## 1.1.2 (2026-12-28)

- **Fixed:** the last part on a building can be removed again. Until now only dust flew and the part stayed
- **Fixed:** a double click no longer places a door, window or opening twice in the same spot. Doubled parts in older villages are removed together
- **Fixed:** houses with a gable above the facade: brick and stone between the beams as on the rest of the house, no gap below the gable, no shingles in front of its windows. The gable keeps clear of the front door

## 1.1.1 (2026-12-28)

- **Fixed:** in clear weather the haze no longer grows when you zoom out on a map of normal size. Rain stays misty, but you can make out the village again

## 1.1.0 (2026-12-28)

- **Openings:** cut passages, arcades, alcoves, loggias, wall fountains, large windows and new doors into a building. People walk through a passage, and a path leads to it
- **Own conversions for every type:** 106 types of buildings have a card of their own with 349 conversions in all, such as flying buttresses for the church, a drawbridge for the keep, six sails for the mill or a giant pretzel for the baker
- **Surfaces:** 30 materials and 23 colors for walls, roofs and wood, for one side or the whole building, with a dice for combinations that suit each other
- **Neighbors work together:** flour slides from the mill to the baker, barrels roll from the brewery to the inn, and 19 more trades deliver to each other
- **Castles and towers** reach out to neighbors with battlements, gates and bridges, and three houses around a free spot share a yard with a well, a fountain or a linden tree
- **More links** for fields, markets, monasteries, ruins, chapels and houses on a slope
- **The preview shows links** as fine golden lines before you let go
- A copy of a building you have decorated now looks exactly like the original

## 1.0.1 (2026-12-28)

- **Fixed:** fields, farm yards and fairgrounds can be clicked anywhere on their ground, not only on a plant or a post

## 1.0.0 (2026-12-28)

The first numbered version. The game so far, and what came in last:

- **Play in the browser:** the game now runs at https://goto225.github.io/winkelhag/ without a download
- **Detail mode:** double-click a building and decorate it with doors, dormers, balconies, barrels, animals and more
- **Tree houses** hang rope bridges, stairs and slides to houses, towers, mills and the town wall
- **Town walls** join houses, castles and each other, and a low yard wall closes the gap to buildings with a yard
- **Quays** follow the shore, stand exactly on the drawn line and join their neighbors without a gap
- **Fixed:** flickering in the lower half of the picture, bridges between warehouses that disappeared
