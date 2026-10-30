# How a robot umpire calls a *strike*: script and sources

Why now: the 2026 World Series (23-28 October; won 4-1 on 28 October) was the first played with Major League Baseball's
automated ball-strike (ABS) challenge system, the "robot umpire" that settles challenged ball and strike calls with
tracking cameras. Coverage from 23 to 29 October followed it game by game: the first ABS challenge in World Series history
(Game 1, overturned) [T1], a catcher's run of successful challenges [T3], a hitter's successful challenge in Game 4's 8th
inning [T2], and AP's story on the series MVP whose ABS overturns were part of the story [T4]. The video explains the generic
mechanism. It names no team, player, broadcaster or camera maker on screen and claims no specific challenge. The
platforms' own trend lists were not checked. Searched 30 October 2026; post date 30 October 2026. (This topic was started
for 28 October; that run stopped when the session hit its usage limit, and it is finished here.)

The world (SCHEMATIC, SLOWED; the cameras' places are schematic): a ballpark's slice from the mound to home plate, a
generic batter (no team, number or face), twelve tracking cameras on poles around the field (five of them for the ball),
and a pitch on a gravity-curved path, slowed (the real flight takes about 0.4 s).

## Long cut, chapter by chapter

| Chapter | Beat | Caption | On screen | Sources |
|---|---|---|---|---|
| 1 · A robot umpire | `hook` | The World Series that just ended was the first with a robot umpire: when a player challenged the umpire's call, cameras settled it. | The field, a pitch flying: TRACKING CAMERAS, HOME PLATE | [T1] [T4] [S1] |
| | `flight` | A 95 mph fastball reaches the plate, 18.4 metres from the mound, in about four tenths of a second. | The pitch's path closer; the distance: 18.4 m | [S8] |
| 2 · Many cameras | `cams` | Twelve cameras ring the field and track every pitch. Five of them are dedicated to the ball, filming it at least 100 times a second. | All cameras; the five ball cameras lit, their sight lines on the ball: BALL CAMERAS | [S1] [S7] [S10] |
| | `sensor` | Each camera records only a flat picture: the ball is a dot that shows which way it lies, but not exactly how far away. | MAGNIFIED (ONE CAMERA'S VIEW): a pixel grid, the ball a moving dot: THE BALL | [S10] [S7] |
| 3 · Where the ball is | `triangulate` | But two cameras' sight lines cross at just one point: that is where the ball is, in three dimensions. | The ball held mid-flight, sight lines from the ball cameras meeting at it: SIGHT LINES | [S10] |
| | `track` | Frame after frame, those points trace the pitch, pinning its path down to a fraction of an inch. | Each frame's point, the fitted curve through them: TRACKED PATH | [S5] [S6] [S7] |
| 4 · The strike zone | `zone` | The zone is set for each batter: from 27 percent of their height up to 53.5 percent, and 17 inches wide, like the plate. | The batter, the zone over the plate: 53.5 % OF HEIGHT, 27 % OF HEIGHT | [S2] [S3] [S9] |
| | `slice` | It is a flat rectangle, judged as the ball passes the middle of the plate, not its front edge. | The space over the plate (dashed), the flat rectangle at its middle: MIDDLE OF THE PLATE | [S1] [S2] [S3] |
| | `call` | If any part of the ball touches any part of that rectangle, the pitch is a strike. | MAGNIFIED (FROM BEHIND THE PLATE): the ball arriving and touching the corner: STRIKE | [S4] |
| 5 · The challenge | `challenge` | Only the batter, pitcher or catcher can challenge, by tapping their cap or helmet right after the call. Each team starts with two. | The batter taps the helmet: CHALLENGE | [S1] [S2] |
| | `verdict` | In about 15 seconds, a graphic of the tracked pitch against the zone goes up on the scoreboard, and the call stands or is overturned. | MAGNIFIED (THE GRAPHIC): the pitch against the zone | [S1] |
| Recap | `r-see` | Each camera sees a flat dot; crossing their sight lines fixes the ball in three dimensions. | The sight lines meeting at the ball | [S10] |
| | `r-zone` | The zone is the batter's own: a rectangle set from their height, in the middle of the plate. | The batter and the zone | [S2] |
| | `r-call` | And a pitch that so much as touches it is a strike; a challenge settles it in seconds. | The field, the pitch and its path | [S4] [S1] |

## Short cut

The beats `hook`, `cams`, `triangulate`, `track`, `zone`, `slice`, `call`, `challenge` (2:01, under X's 2:20, so no X
trim), each with its `short` caption: the same words, shortened (`flight` and `sensor` left out; `cams`: "Twelve cameras
ring the field. Five are dedicated to the ball ..."; `triangulate` without "But"; `challenge` without "Each team starts with two"). No claim in the
short is not in the long.

## Numbers and how they were rounded

- 18.4 metres: 60 feet 6 inches from the pitching rubber to the plate's back point is 18.44 m [S8]; the flight from the
  pitcher's hand is shorter, which the caption's "about four tenths of a second" for a 95 mph pitch already allows [S8].
- Twelve cameras, five for the ball: "Twelve (12) ... cameras set up around the perimeter of the field" [S1]; five on the
  mound-to-plate area at 100 frames a second (2020), upgraded to 300 frames a second in 2023 [S7] [S10]: hence "at least
  100 times a second".
- A fraction of an inch: tracking precision about 0.3 inch (an earlier camera system) [S6], plus or minus a quarter of an
  inch horizontally for the current one (early measurements) [S7]; the maker's own claim of 0.1 inch is not used.
- 27 and 53.5 percent, 17 inches: "The top of the zone is set at 53.5% of a player's measured height without cleats ...
  The bottom is set at 27%" and "The width is 17 inches, identical to home plate" [S2] [S3]. Heights are measured standing,
  without shoes [S9].
- About 15 seconds: "The entire process takes approximately 15 seconds" [S1].

## What it corrects

- The robot umpire does not call every pitch: the human umpire still does, and the system only settles challenged calls,
  two per team to start (successful challenges are kept) [S1] [S2].
- The zone is not one size for everyone, and not a box: it is a flat rectangle set from each batter's height, at the middle
  of the plate [S2] [S3].
- One camera cannot place the ball; two lines of sight crossing can (triangulation) [S10].

## Left out on purpose

- Teams, players, broadcasters, the camera maker and the tracking products' names; the series score; any odds or betting.
- Check swings (the system does not review them), the minor-league tests, challenge statistics, and the camera system's
  exact fitting method (the video claims only that the points trace the pitch to a fraction of an inch).

## Sources

- **[S1]** Major League Baseball, press release (2025): "Twelve (12) ... cameras set up around the perimeter of the field
  track the location of each pitch"; "The strike zone will be a two-dimensional rectangle that is set in the middle of
  home plate"; "Only the pitcher, catcher or batter may challenge ... by immediately tapping on his hat or helmet";
  "Each club will start the game with two challenges, and all successful challenges are retained"; "The entire process
  takes approximately 15 seconds"; a graphic "displayed on the scoreboard and broadcast".
- **[S2]** Baseball Savant (MLB), ABS Dashboard: 17 inches wide; 53.5 % and 27 % of measured height without cleats;
  "captured as the ball passes through the middle of the plate, not the front".
- **[S3]** MLB.com, 5 things fans need to know about ABS (2026): "two-dimensional and strictly rectangular ... set in
  middle of home plate -- 17 inches across".
- **[S4]** Sports Illustrated, How the ABS challenge system works (2026): "If any part of the ball touches any part of the
  strike zone, the pitch is considered a strike."
- **[S5]** The Physics Teacher (2009), Kagan: the tracking system fits each pitch's measured positions (least squares).
- **[S6]** University of Illinois (2012), Nathan: "the trajectory follows a smoothly curving line"; "the precision of the
  tracking data is approximately 0.3 inch".
- **[S7]** The Hardball Times (2020), Kagan: twelve cameras, five at 100 frames a second on the mound-to-plate area; the
  pitch located to "plus or minus, a fourth of an inch horizontally".
- **[S8]** Exploratorium, Biological Baseball: at 95 mph "it takes about four tenths of a second for the ball to travel
  the 60 feet, 6 inches from the pitcher's mound to home plate".
- **[S9]** MLB.com (2026), Brewers get measured for ABS: "No shoes", heels together, measured at least twice.
- **[S10]** Mondaq (2026): five cameras "dedicated specifically to tracking the baseball", upgraded "from 100 frames per
  second to 300"; the system works "based on the principle of triangulation".
- **[T1]** Major League Baseball, video (23 Oct 2026): the first ABS challenge in World Series history, overturned (trend).
- **[T2]** CNN, Game 4 live coverage (28 Oct 2026, UTC): a hitter's successful ABS challenge (trend).
- **[T3]** Heavy (27 Oct 2026): a catcher's four successful challenges in Game 3 (trend).
- **[T4]** AP via WSLS (28-29 Oct 2026): "10 of 13 appeals in the first Series with the Automated Ball-Strike challenge
  system" (trend; the player is not named on screen).
