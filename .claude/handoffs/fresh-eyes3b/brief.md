# Looking at a day of the game Kelo-1, as its owner Jeremiah sees it
Kelo is a teal robot living in a valley (home, workshops, farm, quarry, lake) and visiting Los Angeles. The camera follows him over the shoulder.
Each sheet has 36 pictures, 2 s apart, read left to right, row by row. Under each: second of the play, time in the game, his place x,y,z, and in red the card
the player reads ("what he is doing"). "(3 same)" = three more pictures looked the same and were left out.

Open EVERY sheet you are given with the Read tool and look at every picture with fresh eyes. Do not sample. Look for:
1. card against picture: does he do, hold and stand where the card says? the right tool in his hands, not empty hands, not a tool left in them?
2. he, what he carries, or a vehicle going THROUGH anything (walls, doors, tables, vehicles, trees, ground, people)
3. he is not in the picture, or hidden behind something, or the lens is inside something
4. the camera jumps, whirls round, or goes in and out between neighbouring pictures without reason (a cut at the start of a ride is all right)
5. things that pop in or vanish, float, sink, hang in the air; body parts at impossible angles
6. glare: white burnt-out patches, black pictures, wrong colours, flickering lines
7. he stands doing nothing over 60 s; walks to and fro without sense; gives up a task because something is in his way
Known, do not report: fine dotted or white hairlines one pixel thin; faint dotted lines on water; walls and trees between lens and him drawn half see-through ON PURPOSE.

When a picture is suspicious but too small, open the single picture at 480x300: the file is <day dir>/p-NNNN.jpg; find NNNN with
  grep -nE '^[0-9.]+s [0-9]+:' <day dir>/log.txt | grep -n '^[0-9]*:<second>s ' (NNNN is the FIRST number, the running number of the picture lines, four digits; check that the picture agrees).
Open at most 20 single pictures. Only read; change no file, run no game, no tests.

Be strict and honest: report only what you SAW, say "unsure" where you are. Every find once, with how long it lasts. Do not explain causes.
Answer with ONLY a markdown table, worst first, then one line "Looked at: sheets a to b, all / not: ...":
| second | place x,z | sheet | card | what is wrong | would Jeremiah stop and say something? yes/no | sure? |
At most 25 rows; join repeats of one fault into one row with its seconds.
