# Design decisions

## On the field

Control one player, including off-ball defensive responsibilities. Never switch automatically to whoever is closest. Teammates cover bases, back up throws and relay the ball. Reward anticipation and timing. A dive trades reach for recovery time. Preserve tap-to-run alongside the joystick. Keep the field and actions visible in portrait with menus paused. Red and blue dots stay until the mechanics feel good. Later, use stylised low-poly stadiums and an elevated player camera.

## Career

Start at age ten. Little League → Travel Ball → High School → College → Rookie Ball → Single-A → High-A → Double-A → Triple-A → MLB is a possible route. Performance, choices and opportunities can change it. A career can end below MLB. Keep four-game auto-promotions as a testing shortcut only.

## Numbers and stories

Show current game and live season splits, separate season and level archives, and career totals. Keep practice isolated. Derive leaderboards and records from the same scoring events used for player stats. Define qualification rules per league before ranking rate stats. Preserve ties and prior record holders.

Store pitch and play events with stable player, opponent, league, season, game and event IDs. Track game state, outcome and simulation version. For future replays also record inputs, seed and tuning values. Recalculate derived stats after scoring corrections.

A storyline needs evidence, a trigger, a resolution and a duplicate guard. Example: one game short of a league hitting record, show a pre-game note. After the first hit announce a tie once. If the streak ends, close the chase. Never infer a broken streak during an unfinished game. Rivalries use real shared encounters. Save milestones with the game, opponent, score and play for a retirement scrapbook.
