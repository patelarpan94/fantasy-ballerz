
/* ============================================================================
   RELEASE NOTES (2026-10-22). Newest release first. Name: FantasyBallerzMMDDYY - Version.
   Every change gets the next ID (BUG - 001, BUG - 002, ...), never reused.
   ============================================================================ */
const RELEASES=[
  {v:"3.16",date:"2027-01-02",title:"Matchup story, scroll motion and new tools",notes:[
    ["457","New","Analytics › Schedule luck: replays every finished matchup against the whole league. It shows each team's record if everyone played everyone, who got a kind or a tough schedule, and a week-by-week list for the team picked at the top."],
    ["458","New","League › Standings has Magic numbers: how far each team is from the playoff line, how many category wins lock a spot no matter what anyone else does, who has clinched or is out, and the matchups left between teams near the line."],
    ["459","New","League › Transactions lists Stat corrections: what the NBA changed in a box score after the game, and any category result that flipped because of it. It fills in as finished days are read again. That second read also never replaces a good box score with a half-loaded one."],
    ["460","New","Find anything: one search for players, teams, every page and your dashboard tiles. Tap the magnifier, More on a phone, or press K."],
    ["461","New","Pages move as you scroll: sections rise into place, rows follow one after another, bars grow and numbers count up. A thin line under the header shows how far down you are. Display › Motion has a Calm setting, and Reduce Motion on your device is respected."],
    ["462","New","Matchup story: a full-screen page on Matchup and the Dashboard that plays your matchup as you scroll, or by itself with Play. Works for live and finished matchups."],
    ["463","Fix","On the Dashboard, the Fix button on the First to the wire and Opponent watch alerts did nothing. It now says See and takes you to that tile, on the right tab."],
    ["464","Fix","The ✕ in the player search box showed even when the box was empty, and did nothing. It only shows when there's something to clear."]]},
  {v:"3.15",date:"2027-01-01",title:"Standings match ESPN",notes:[
    ["452","Fix","The NBA Cup final (Spurs vs Celtics, Dec 11) counted toward matchup 8, but it doesn't count on ESPN. It's left out now (it stays in History), so matchup 8 results and the standings match ESPN."],
    ["453","Fix","The NBA fixes box scores a day or two later (a block or a rebound added), and ESPN counts those stat corrections. The app never read a finished day again, so a few categories (for example a 15-15 BLK tie in matchup 10) came out different. Every finished day is now read once more about a day later, and all past days get re-read once."],
    ["454","Fix","A team renamed on ESPN shows its new name here too (Raaj's Rowdy Team is now Capture the Flagg)."],
    ["455","New","League › Standings says whether every team's record matches ESPN, and lists any team that doesn't, with both records."],
    ["456","Fix","The tabs on a player card (News, Game log, Shots) did nothing since 3.14: the new Projected categories tile's tab buttons used the same tag and caught every tap. They work again."]]},
  {v:"3.14",date:"2026-12-30",title:"Projected categories on the Dashboard",notes:[
    ["450","New","New Era + has a Categories section with the Projected categories tile: for every category, both teams' projected totals, who is projected to win it, by how much (for example REB: Cloud Team by 14), and the chance, with the same numbers and words as the matchup card. The Every matchup tab shows it for each matchup in the league. It follows the team and matchup picked at the top, and past weeks show the final margins. It's also in + Add widget."],
    ["451","Fix","The Projected final score tile counts safe and toss-up categories with the same chances as the matchup card."]]},
  {v:"3.13",date:"2026-12-30",title:"New Era + is the standard dashboard",notes:[
    ["447","Fix","Win plan on the Dashboard follows the team picked at the top, like Chances does, and its words fit when it's another team. A week that almost never ends in a loss shows n/a instead of –%."],
    ["448","Change","The Playoff chances button on the Dashboard is bigger and sits on the left, so it's easy to spot."],
    ["449","Change","New Era + is now everyone's standard dashboard and the basic Home board is gone from the list. Anyone's own extra boards stay. A customized Home layout is kept in their saved settings, just not shown."]]},
  {v:"3.12",date:"2026-12-30",title:"Playoff chances from the Dashboard",notes:[
    ["446","New","Every Dashboard board has a Playoff chances button above the tiles. It shows the picked team's chance and opens Analytics › Playoff chances to see why it moved."]]},
  {v:"3.11",date:"2026-12-30",title:"Playoff chances count more",notes:[
    ["442","Change","Playoff chances use the same play chances as the matchup card: players coming back from injury count from their return date (50% for the first game back, 75% that week) and day-to-day players count part of a game."],
    ["443","New","The app saves each morning's injury report (who's out and when they're due back) from today on. Past weeks in Analytics › Playoff chances then know exactly who was out, and a return date that gets pushed back or moved up shows as its own reason."],
    ["445","Fix","Playoff chances follow the team picked at the top of the page, in Analytics › Playoff chances and on the Playoff chances tile. Picking a team in the tab changes the top picker too."],
    ["444","Change","Playoff chances count the pickups each team usually makes: about as many streamed games a week as that team has made this season (mixed with the league's average), into open starting spots, at a typical free agent's line."]]},
  {v:"3.10",date:"2026-12-30",title:"Truer win chances and the games race",notes:[
    ["439","Change","Win chances are less sure early in the matchup. Replaying every finished matchup showed that the first morning's projection misses by about twice what the app allowed for, mostly because of later pickups, and 90%+ favorites won only 8 of 12. Late in the week, leads still firm up as before."],
    ["440","Change","Player projections now blend ESPN's preseason numbers with how each player is really doing. ESPN's share fades as games are played (half and half at 10 games), so the card, the planner, pickup ideas and trade tools all use truer numbers. Replaying past matchups, this called more categories right (PTS 63% to 76%)."],
    ["441","New","The games race on the matchup card and the Matchup arena: games played plus games left for you and your opponent, pickups each of you has used, and how often starting 4 or more games more than the other team has won this season. Replaying past matchups, starting more games was the biggest single sign of who would win."]]},
  {v:"3.09",date:"2026-12-30",title:"Why playoff chances changed",notes:[
    ["436","New","Analytics › Playoff chances: pick any team and any week to see why its chance to make the playoffs went up or down. Each result that week (or how this week is going so far) and each roster change gets its share in percentage points, and the shares add up to the whole change. Rival results count too: a team you're chasing winning pushes you down. A line shows the team's chance at the start of every week, and a table shows records and chances around the playoff line before and after."],
    ["437","Fix","Playoff chances no longer jump around when no games have been played. The week in progress always uses the matchup card's numbers (before, it did only if your phone was on the current week), and every run uses the same random draws, so the number only moves when something real changes. The Season win plan now shows the same playoff chance as the tile."],
    ["438","Fix","Playoff chances are less sure of themselves. Later weeks are projected from each roster's real week (that week's NBA games, injury return dates), with player lines that blend ESPN's projection with the season so far, and each simulated season gives every team its own luck. Before, three teams with the same record got 86%, 3% and 2%. The tile has a Why button that opens the breakdown."]]},
  {v:"3.08",date:"2026-12-30",title:"Accuracy saving starts today",notes:[
    ["435","Change","Saving each morning's numbers for Analytics › Accuracy starts today, December 30, 2026, instead of January 1, so there's more to grade. The tab says when saving started."]]},
  {v:"3.07",date:"2026-12-30",title:"Sort your roster by a stat",notes:[
    ["434","New","My Team and Matchup › Players: tap a stat header (AST, PTS, FG% ...) to sort players by it, highest on top. Tap it again for lowest on top, and a third time to go back to lineup order. Works on Today, Week, Season and Proj, and players stay in their Starters, Bench and IR groups. Idea from Hersh."]]},
  {v:"3.06",date:"2026-12-30",title:"Accuracy saved each morning",notes:[
    ["430","New","Starting January 1, 2027, the app saves what it really shows each morning before the first tip-off: every matchup's win chance, category chances and projected totals, the chances given to day-to-day players, playoff chances and the power ranking order. Any logged-in app saves them, so nothing extra to do."],
    ["431","New","The Win-the-week planner's plan is saved too (win chance with and without its moves, and the moves) whenever someone logged in opens it, for that team and day."],
    ["432","New","Analytics › Accuracy › Saved each morning grades those saved numbers exactly as they were shown, not a replay: win chance and category chances, did day-to-day players really play (by chance and by injury note), the planner's picks and whether teams that made them won, power rankings, and playoff chances once the regular season ends. It says when saving started (January 1, 2027) for future reference."],
    ["433","Change","The Accuracy tab leads with the saved grades; the replay of every finished matchup stays below it."]]},
  {v:"3.05",date:"2026-12-30",title:"App accuracy",notes:[
    ["426","New","Analytics › Accuracy: how right the app has been. Past projections weren't saved, so every finished matchup is replayed morning by morning with only what was known that morning (box scores so far, that day's rosters and lineups, the same player projections and win-chance math) and checked against the final result. Win chance: how often the favorite won, a sure-and-right score, \"When the app said 70–80%, the favorite won …\", how it sharpens day by day, and every matchup with the app's call, Right, Wrong or Upset, from the first morning, halfway or the last morning, for all teams or yours."],
    ["427","New","Accuracy › Categories: how often each category was called right on the first morning and halfway, how far each team's projected totals were from the real ones (and whether they run too high or too low), and how often Safe, Leaning and Toss-up categories were really won."],
    ["428","New","Accuracy › Player projections: ESPN's projection (what the app uses), season so far and last 14 days graded game by game on the same games, the closest in each category, and who beat or fell short of their projection the most."],
    ["429","New","Accuracy › Pickups and the planner: every pickup in a finished matchup scored by Pickup impact (categories won and cost, results changed), with the planner's own picks against the rest when the move tracker is on."]]},
  {v:"3.04",date:"2026-12-30",title:"Honest trade cards",notes:[
    ["420","Fix","Trade numbers are honest. Each trade is scored by itself first. A free agent pickup is a second number, shown only when the trade really opens an active spot. IR players due back within a week take active spots before any pickup, and when a roster is over the limit, its lowest-value players count as the likely drops, before and after the trade. Players listed OUT count from their return date instead of as zero."],
    ["421","New","Trade cards flag filler players, so you can see when dropping someone gives the same result as trading him. When the other team's roster is full, the card names who they would likely drop."],
    ["422","New","Every trade card has a verdict, Do it, Wait or Don't, with the main reason."],
    ["423","New","Trade cards warn when a deal helps a close rival, with their standing and the categories it fixes for them. Playoff weeks get their own number, from the games each team has scheduled in those weeks."],
    ["424","New","Compare shows each player's season, last 14 days, projection and last season side by side, and marks which one the category math uses. It also shows his draft pick (or Undrafted), health (injury, games missed, last season's games, back-to-backs), buy-low or sell-high, and recent news that may not last, such as a bigger role while a teammate is out, with source and date."],
    ["425","New","The same card is in every trade tool: Trade targets, Trade radar, Trade finder, Trade packages, and the Compare and trade check sheets on offers, counters and the propose sheet."]]},
  {v:"3.03",date:"2026-12-30",title:"Planner sees IR returns and next week",notes:[
    ["416","Fix","Players listed OUT count again from the day ESPN expects them back, on both teams. They used to count as zero for the rest of the matchup, which made win chances wrong when someone was due back in a day or two. The first game back counts as 50%, later ones as 75%."],
    ["417","New","Coming off IR in the Win-the-week planner: who has to leave an IR slot or is due back this matchup, when he plays, and whose spot he should take, with what that is worth."],
    ["418","New","The planner also searches free agents by category. The best four in each category you're targeting join the 18 best overall, so a shooter or shot blocker can come up when that's what you need. Those moves are marked, for example \"for FT%\"."],
    ["419","New","Each planned drop shows what it does to next week: your chances against next week's opponent with the roster the plan leaves, compared with keeping the player, and how many games each one plays."]]},
  {v:"3.02",date:"2026-12-29",title:"Planner knows who might sit",notes:[
    ["414","New","Day-to-day players no longer count as sure things. Projections, win chance and the planner count part of a game for them, on both teams: probable 90%, questionable 50%, doubtful 20%, no word yet 60%, and more for later games. The planner's new Might not play list shows your starters at risk and what to do if each one sits: who starts from your bench, or who to add."],
    ["415","Fix","The planner picks moves with the same category chances as the matchup card. It used an older formula to choose moves and the newer one to show them, so close categories could put the wrong move first. The differences under Other options mixed the two formulas and are fixed too."]]},
  {v:"3.01",date:"2026-12-29",title:"Planner keeps your pickups",notes:[
    ["411","Change","The Win-the-week planner shows every move and its settings (categories, pickups, Willing to drop) open again, without tapping Full plan. Who plays when and How the planner works still fold."],
    ["412","Fix","The planner no longer tells you to drop a player you just picked up (often one it suggested) to stream someone worth a few hundredths of a category. A pickup from this matchup is only dropped for a clear gain (a quarter of a category or more). If the planner suggested him, the days it planned him for are protected the same way."],
    ["413","Fix","The planner no longer suggests getting back a player you dropped this matchup."]]},
  {v:"3.0",date:"2026-12-28",title:"Venn",notes:[
    ["407","New","Analytics › Venn (Real): three overlapping circles of players from this season's per-game stats, with photos and short names. The default, Who wins you games?, takes the top 25 in Efficient scoring (points plus points above average true shooting), Playmaking (assists) and Defense & rebounding (rebounds, steals, blocks); the middle is everyone in all 3. Pick the players (all rostered, my team, one team, two teams, or rostered + free agents) and the minimum games (10). Customize each circle with 1 to 4 stats, a top N (5 to 50) or a minimum or maximum, and rename the circles and title, or start from a preset: Who wins you games, Our 8 categories, Big men, Guards, Start from scratch. Tap a player for his PTS / REB / AST, TS% / STL / BLK and his value and rank in each circle; tap a region for its full list. Your players get a yellow ring. Share makes an image with the title, cutoffs, players and date. Your setup is saved on this device; Reset goes back to the default."],
    ["408","New","Venn › Parody (cherrypicked): Rig it for anyone finds three true cutoffs at a player's own numbers (like \"5.7+ APG\", \"57.1% FT or worse\" or two stats in one circle) that leave only him in the middle, with Rig it again for a different set. Also Is [player] and Thinks he's Kobe (Kobe's real 25.0 career PPG). Every circle uses real numbers at the rounded values shown; edit any of the text."],
    ["409","New","Venn circles can also use turnovers (fewer is better), AST/TO and plus/minus, from the box-score history. On/off numbers aren't in any free feed, so they're still not included."],
    ["410","Change","The Venn chart fills the page: as wide as the screen on phones and as big as the window on computers, with chips sized to fit, so many more players show before \"+N\" (on a computer usually all 25 in a circle). Chips stay inside their circles and off the circle names."]]},
  {v:"2.99",date:"2026-12-19",title:"Projected ladder",notes:[
    ["405","New","Projected ladder widget (+ Add widget on any board): the standings with this matchup's result added. Projected finish uses each matchup's projected category score (the same as the score cards); If it ended now uses the score right now. Each team shows its move up or down, this week's score and win chance, its new record, games back and the playoff line. Past matchups show how that week moved the ladder."],
    ["406","New","New Era + has its own Projected ladder in The season: a now-to-projected chart of every team's spot (your line glows, your opponent's is red), your spot now and projected, and 2,000 runs of this week's categories that show each team's range of spots and your chances to climb, drop or be in the playoff spots after this week. It's added once to New Era + boards already set up."]]},
  {v:"2.98",date:"2026-12-12",title:"Dashboard cleanup from the design review",notes:[
    ["397","Fix","The Season win plan's row for this week now shows the same win chance as the matchup card (it showed 81% while the card said 88%)."],
    ["398","Fix","Category labels match everywhere: the matchup card, Protect your ratios and the close count all use Safe, Leaning yours, Toss-up, Leaning theirs and Gone from the same chances. \"N close\" counts the toss-ups (40–60%)."],
    ["399","Change","The Win-the-week planner opens as a summary: before and after, the categories that move, and your first two moves. The rest of the moves, the plan settings, who plays when and the how-it-works notes are under Full plan. Notes on Pickup alerts fold under ⓘ."],
    ["400","Change","New Era + repeats less: Season win plan and Playoff chances are one Playoff race tile with tabs, Pulse no longer repeats the playoff chances, and the countdown line no longer repeats how many starters play. On computers Pickup alerts and Pickup impact sit side by side and the Trades tiles use the full width, so there are no big empty gaps."],
    ["401","New","Next move: the planner's first move shows right under the score card, with when to make it and a button to the full plan."],
    ["402","Change","One matchup picker: the dashboard's own ‹ Matchup › strip is gone while the picker at the top of the app is on screen. The League scoreboard puts your matchup first, you on the left, with the score from your side and full team names."],
    ["403","Fix","Phones: the projected record no longer breaks onto two lines, Protect your ratios shows each label under its category instead of cutting it off, the jump chips fade at the edge to show they scroll, buttons on the dashboard are at least 44px tall, small text is at least 12px and secondary text is lighter on the dark stage."],
    ["404","Change","Phones: when more than five tabs are showing, the bottom bar shows four tabs and More, which lists the rest. The More button shows the tab you're on when it's one of those."]]},
  {v:"2.97",date:"2026-12-07",title:"Season shooting totals",notes:[
    ["396","New","Players has a new Categories | Shooting | All stats switch. Shooting shows every player's makes and attempts for the season (FGM, FGA, 3PM, 3PA, FTM, FTA), FG%, 3P%, FT% and true shooting %, plus offensive and defensive rebounds, turnovers, fouls and double-doubles. It works with Per game and Totals, every column sorts, and the ⚙ gear can hide or move them. Player cards get a Season shooting table with per game and season totals."]]},
  {v:"2.96",date:"2026-12-04",title:"NBA Cup week games are back",notes:[
    ["395","Fix","The NBA schedule built into the app was made before the NBA filled in its Cup dates, so from Dec 4 to Dec 12 most real games were missing. That made games left show 0 (the Matchup screen showed 0 games remaining for teams with games still to play), and the same gap threw off win chances, projections, the planner, streaming and next-week game counts. The app now has ESPN's real schedule for those days, and every hour it also checks ESPN's scoreboard for the next two weeks, so Cup knockout games show up once the teams are set and moved or postponed games get fixed on their own. The Cup final is left out because it doesn't count for fantasy."]]},
  {v:"2.95",date:"2026-11-23",title:"Future matchups play your best lineup",notes:[
    ["394","Fix","ESPN only lets you set a lineup inside the current matchup, so for later matchups the app was just carrying today's lineup forward (sitting players who had games and starting players who didn't). Every day after this matchup now uses the best lineup from each roster instead: healthy players with a game start, ranked best first and fitted to the position slots; OUT players start again from their expected return date; IR stays on IR. Today, past days and the rest of this matchup still use the lineup actually set. Projections, win chances, games left and lineups for later matchups all follow it."]]},
  {v:"2.94",date:"2026-11-23",title:"Keeps your place",notes:[
    ["392","Fix","On iPhone the page sometimes jumped while you were reading it, because every data refresh redraws the screen and iPhone doesn't hold your spot when something above you grows or shrinks. Refreshes now keep whatever is at the top of your screen exactly where it was."],
    ["393","Fix","Opening the app again after a while could throw you back to the top: a new version or iPhone closing the app in the background makes it reload. The app now remembers where you were on each screen and goes back there (for up to 3 hours), unless you've already started scrolling."]]},
  {v:"2.93",date:"2026-11-19",title:"More for Claude",notes:[
    ["387","New","Claude connector: the full transaction log of the season (every add, drop and trade by every team)."],
    ["388","New","Claude connector: week-by-week results, every matchup's totals in every category and who won each, so Claude can show category standings by week and spot what a team keeps losing."],
    ["389","New","Claude connector: the schedule ahead, who plays whom every remaining week and NBA games per team for the next six fantasy weeks."],
    ["390","New","Claude connector: every free agent who has played this season (a short line each beyond the top 200), up to 30 recent games per player, and last NBA season's averages."],
    ["391","New","Claude connector: this season's draft results, with who has each player now."]]},
  {v:"2.92",date:"2026-11-19",title:"Claude sees the whole league",notes:[
    ["385","New","The Claude connector can now look up any player (who has him, up to 15 recent box scores, news), every pickup of the season with what it really did, this week's scoreboard for every matchup, and league analytics: season category standings with each team's rank, power rankings, category strengths for trade ideas, playoff chances and the playoff schedule."],
    ["386","Change","The connector's instructions now tell Claude how to use all of it: pull data generously, compare options with numbers, and offer trade, streaming and playoff ideas. It also knows it can open any team, not just yours and your opponent."]]},
  {v:"2.91",date:"2026-11-19",title:"Fresher data for Claude",notes:[
    ["384","Fix","Claude kept reading old data after you made a move or changed the planner, because the app only sent new data every 20 minutes. Now an open app sends it within about 2 minutes of anything changing."]]},
  {v:"2.90",date:"2026-11-19",title:"Claude through the connector",notes:[
    ["382","Change","The Ask Claude buttons are gone (✳ on every screen, on player cards and in the planner). Use the league's Claude connector instead: Claude reads the league itself from any chat."],
    ["383","New","Help (?) has a new section, Ask Claude about the league, with the one-time steps to add the connector to your own Claude app and the link to copy."]]},
  {v:"2.89",date:"2026-11-19",title:"Claude sees your moves",notes:[
    ["381","New","Ask Claude and the Claude connector now see every pickup each team made this matchup: who was added and dropped and when, and what each one really did from the box scores (from Pickup impact), so Claude can tell you how your moves are going."]]},
  {v:"2.88",date:"2026-11-19",title:"Fantasy Ballerz in Claude",notes:[
    ["375","New","Ask Claude without pasting: add the league to your own Claude app once as a custom connector (Ask Claude sheet › \"Ask Claude without pasting\" has the steps and the link to copy). Then just ask Claude in any chat, like \"who should Cloud Team pick up today?\", and Claude reads the league's live data itself: every team's matchup by category, rosters, stats, injuries, the standings and every free agent. Read-only, no passcodes. Free on every Claude plan."],
    ["376","New","The app keeps that data fresh: a logged-in phone with the app open uploads the latest matchups, rosters and free agents about every 20 minutes."],
    ["377","Fix","Claude couldn't add the connector because the league server answers with a redirect. The connector link now goes through a small relay that answers Claude directly. The setup steps show once the relay link is set."],
    ["378","New","Ask Claude now opens Claude with a short message and a link to your live league data on our server, so Claude reads everything itself: no pasting and no setup. The full data is still copied, in case Claude can't open the link."],
    ["379","Fix","Claude couldn't open the live data link, because Google sends it to another address first. Ask Claude is back to copying all your data and opening a new Claude chat: paste it there and send."],
    ["380","New","Ask Claude reads your live data itself again, through the league's new relay: Claude opens with a short message and a data link, you just send it. The relay also makes the Claude connector work: Ask Claude sheet › \"Ask Claude without pasting\" has the link and steps."]]},
  {v:"2.87",date:"2026-11-19",title:"Ask Claude",notes:[
    ["372","New","Win-the-week planner: new Ask Claude button. It opens Claude with your matchup already filled in: the score so far and the projected final in every category, your chance in each, your roster with games left and stats, the planner's moves and other options, the best free agents with games left, the opponent's roster and the league's pickup and waiver rules. Type your own question first if you want, like \"who should I pick up for steals?\" It uses your own Claude account. The prompt is copied too, so if the link is too long, paste it into Claude. Copy prompt copies it without opening Claude."],
    ["373","New","Ask Claude everywhere: a ✳ button on every screen (above the chat button) and on every player card. It shows what Claude will see and suggested questions for the screen you're on. Every prompt has the league rules, your matchup by category, your roster and the opponent's with full stat lines, and every free agent with a game left: ESPN projection, season, last 14 and last 7 days, games this week and next, % rostered and injury notes. Plus what's on screen: the planner's moves on the dashboard, the player you're looking at (last 8 games and news), the standings on League, every team's roster on Trades and Trade targets. A long prompt is copied and Claude opens a new chat: just paste."],
    ["374","Fix","Ask Claude suggested dropping a player on IR to open a spot. The prompt now says IR slots are separate from the 13 active spots, how many active and IR spots you use, how many open active spots you have, and marks IR players as not opening a spot when dropped."]]},
  {v:"2.86",date:"2026-11-19",title:"Pickup impact",notes:[
    ["367","New","Analytics › Pickup impact: what every team's free agent and waiver pickups really did, from the box scores, not projections. Each pickup counts only the days he started and played, minus what the player he replaced did those same days, category by category (FG% and FT% as the change to the team's matchup percentage). It also shows the categories the pickup won or cost in the matchup. Numbers update each day as \"so far\", then lock as Final when the matchup ends, with the best and worst add of the week. Tap Day by day for every game. Use ‹ › for earlier matchups."],
    ["368","New","Dashboard: new Pickup impact tile with your pickups in the matchup the dashboard shows. It's added to the Pickups section of the New Era + board, and it's in + Add widget."],
    ["369","New","Pickups the Win-the-week planner suggested and you made get a Planner pick tag in Pickup impact, with a Planner check: what the planner expected vs what really happened."],
    ["370","Fix","The Pickup impact tile only went onto the New Era + board. It's now added once to whichever dashboard board you open, next to your other pickup tiles."],
    ["371","New","Pickup impact: each team (and your dashboard tile) shows the week so far for all its pickups together, +/- per category, and a Day by day table of how that built up, with a running total."]]},
  {v:"2.85",date:"2026-11-17",title:"Better iPhone Duo layout",notes:[
    ["354","Fix","The ‹ › matchup arrows on the dashboard were invisible on the dark New Era + stages. They show now."],
    ["355","Fix","League › Draft results: the draft board piled every pick into the first column. It's a grid again, on every screen."],
    ["356","Change","iPhone Duo held open sideways: the 8 big section tiles on the right are now one slim row of icons, and the section you're on shows its name. The team, matchup and Refresh rows are tighter, so each page's own buttons fit without scrolling."],
    ["357","Change","iPhone Duo held open sideways: chat is an icon with its count next to the team picker, so the chat bar no longer covers the bottom of the right side."],
    ["358","New","iPhone Duo held open sideways: Matchup › Score shows both rosters under the category board, using the day you pick on the board. Players and Tracker are still one tap away."],
    ["359","Change","iPhone Duo held open sideways: the right side turns dark with the New Era + dashboard, and Jump to sits above the alerts."],
    ["360","Change","iPhone Duo held open sideways: Players filters sit at the top of the right side with Waivers under them, and the player table is tighter so names fit."],
    ["361","New","iPhone Duo held open sideways: tap a team in League › Scoreboard to see its matchup on the right, or in Standings to see its roster, without leaving the list. Tapping a news story opens its player's card next to it."],
    ["362","Change","Phones and the folded Duo: My Team's starters line and its Auto-set and history links share one row, so more of your roster shows."],
    ["363","Change","The dashboard tab is called Dashboard everywhere (it said Home on phones, which matched the Home board's name)."],
    ["364","Change","iPhone Duo open upright: News shows two columns of stories."],
    ["365","New","Display › Two-pane split: pick Book to split the Duo half and half on the fold line, for using it half open like a book."],
    ["366","New","Display › Game night: with the Duo open upright, Matchup keeps the score on the top half and both rosters scroll on the bottom half."]]},
  {v:"2.84",date:"2026-11-16",title:"Plus/minus as a player stat",notes:[
    ["353","New","Plus/minus (+/-) is now shown as player data: a +/- column in Players (Season, per game or totals; tap the header to sort, and move or hide it with the ⚙ column picker), a +/- number at the top of each player card and in its game log, and a +/- row in Players › Compare. It is the team's scoring margin while the player was on the court, from this season's box scores. It is data only: it is not a matchup category and doesn't change win chance, the planner or rankings."]]},
  {v:"2.83",date:"2026-11-16",title:"Why projected and expected differ",notes:[
    ["352","Change","The matchup card's projected record (like 8-0-0) and the planner's expected categories (like 6.1) answer different questions, and now both say so. The planner adds a short note: the card counts who's ahead if every player hits his projection, the planner counts each category by your chance of holding it, and it names the close categories. On the card, hover projected or \"N close\" to see the same explanation and which categories are close. Win % is the same on both."]]},
  {v:"2.82",date:"2026-11-16",title:"Planner and matchup card agree",notes:[
    ["351","Fix","Once a night's games tipped off, the matchup card and the planner disagreed (Cloud Team: 89% on the card, 44% in the planner). The card counted a game in progress twice (the stats so far plus the whole game's projection), and the planner left your players already in games out completely. Both now count what's been played plus only the part of the game still to go, read from the live clock, so the card and the planner's \"No moves\" number match. The planner's category chances also use the same model as the card."]]},
  {v:"2.81",date:"2026-11-16",title:"Steadier win chance early in the week",notes:[
    ["350","Fix","Win chance: each category's chance came from a fixed curve on the projected margin, so on the first night of a matchup it was as sure of a 4% lead as it would be on Sunday night (Cloud Team showed 95% and 8-0-0 with three categories close). Each category's chance now weighs the projected margin against how much a week of games still swings (game-to-game ups and downs plus projection misses), so a lead firms up as the week goes on. Cloud Team's Monday number goes from 95% to 88%. The matchup card also says how many projected category wins are close (the leader wins them less than 65% of the time)."]]},
  {v:"2.80",date:"2026-11-16",title:"Planner finds pickups again",notes:[
    ["349","Fix","Win-the-week planner showed no pickups for some teams. It only offered to drop players outside the top 130 of ESPN's preseason ranks, so a team whose weakest players this season were ranked higher (Cloud Team: Brook Lopez, Julian Champagnie) had nobody it could drop, and no free agent beat the ones left. Now only true stars by rank and your 8 best players this season are kept off the drop list; the 3 weakest of the rest are offered, like before."]]},
  {v:"2.79",date:"2026-11-11",title:"New Era + dashboard reorganized",notes:[
    ["347","Change","New Era + goes from 30 tiles to 16, in six sections in the order you act: Tonight, Pickups, Your opponent, Next week, Trades and The season. Tiles that answered the same question are now one tile with tabs: Opponent (Moves, Forecast, Scout), Pickup alerts (Injuries, Role changes, Opportunity) and Protect your ratios (Tonight, Close out). The tip-off countdown is a line in the Matchup arena. A row of chips under the arena jumps to each section and stays at the top as you scroll. Section titles show a count when something needs you, like 1 to fix. On the last three days of a matchup, Next week moves up under Tonight, and once the day's last game has tipped off, Tonight folds itself until tomorrow (tap Show to open it). Every tile that left the default is still in + Add widget. The board resets once to the new layout; your other boards aren't touched."],
    ["348","Fix","Dashboard: looking at a past or next matchup with a stage theme on New Era + showed today-only tiles (lineups, planner, alerts) for that other matchup. They now step aside like they do on the other looks."]]},
  {v:"2.78",date:"2026-11-10",title:"ESPN moves for tomorrow show right away",notes:[
    ["346","Fix","Mirror mode: an add, drop or lineup change made on ESPN after the day's first tip-off counts from tomorrow, and the app only copied today's ESPN rosters, so the move didn't show until after midnight. Each ESPN pull now also copies tomorrow's rosters and lineups: tomorrow on My Team, the matchup and the planner shows the move, and today stays as ESPN had it."]]},
  {v:"2.77",date:"2026-11-10",title:"New pickups count in the win chance; Advanced matchup sides match",notes:[
    ["344","Fix","Win chance and projected score: a player ESPN has no projection for (often a brand-new pickup) used to count as zero for the rest of the matchup, which could drop a team's win chance by 20 points right after a move. He now counts at his season average, or his last 30 days if he has no season line. The planner uses the same line."],
    ["345","Change","Advanced matchup board: the team you're viewing is now on the left and the opponent on the right, the same sides as the score card above it. It used to be the other way round."]]},
  {v:"2.76",date:"2026-11-10",title:"Planner always has recommendations",notes:[
    ["343","Fix","Win-the-week planner: every pickup you made this matchup now joins Willing to drop on its own (until you set your own list), not only the ones the planner suggested. When no move clears the usual bar because you are already far ahead, the planner now shows the small edges it can still find and says so. If nothing helps at all, it lists the best free agents with games left, with waiver times, so there is always something to look at."]]},
  {v:"2.75",date:"2026-11-10",title:"Roster widget shows only your current players",notes:[
    ["342","Fix","Dashboard Roster widget: players you had dropped earlier in the season were still listed, with no slot, a cut-off name and numbers on top of the chart. It now lists only the players on the team today, and the spots-used count is right. The injuries, news, hottest player and season line widgets also stop counting dropped players."]]},
  {v:"2.74",date:"2026-11-10",title:"Matchup card stripe matches the win chance",notes:[
    ["341","Fix","With an NBA team look on, the colored stripe across the top of the Matchup card was always split 72/28, so it looked like a win chance bar that disagreed with the percentages (for example 41% next to a stripe that was mostly that team's color). The stripe now splits at the real win chance."]]},
  {v:"2.73",date:"2026-11-10",title:"One win chance for everyone",notes:[
    ["340","Fix","The win chance on the dashboard is now the same for everyone looking at a matchup. Before, a manager's own login also counted the pickups their opponent usually makes, so the same matchup showed 31% to the manager and 59% to everyone else. That forecast is now off unless you tick it in the Opponent move forecast widget. \"Win chance up/down since yesterday\" on the Matchup arena now shows only what the last day of games did, so it no longer jumps by 60."]]},
  {v:"2.72",date:"2026-11-10",title:"Back on the iPhone app",notes:[
    ["339","Fix","The iPhone app is back with everything since 2.60. Its server now saves ESPN's waiver list (so the planner knows when each waiver claim clears) and copies ESPN's pickup limit (7 per 7-day matchup, any day) like the Refresh in the backup app already did."]]},
  {v:"2.71",date:"2026-11-10",title:"Planner shows the other options",notes:[
    ["338","New","Win-the-week planner: every move has Other options, the best other free agents for the same spot and days, each with games, how it compares to the pick, win chance and the categories it helps or hurts, plus why the pick won. Add any of them with the same drop already picked, so the call is yours."]]},
  {v:"2.70",date:"2026-11-10",title:"Planner shows how early you can make each move",notes:[
    ["337","New","Win-the-week planner: each move now says how early you can make it without losing a game (for example \"Now–Tue: make it now or any time up to Tue night, Shead doesn't start again before Wed\"). Moving early means nobody else grabs the player. The Add button shows as soon as the move can be made."]]},
  {v:"2.69",date:"2026-11-10",title:"Planner knows waiver claim timing",notes:[
    ["336","Fix","Win-the-week planner: a player on waivers only counts from the day his claim clears (ESPN runs claims at 3 AM ET after the 1-day waiver period), not right away. Waiver moves say Claim now, when the claim clears and that a team ahead of you in waiver order could get him first. Refresh now saves ESPN's waiver list, so \"on waivers\" also shows in mirror mode."]]},
  {v:"2.68",date:"2026-11-09",title:"Win-more tools on New Era +",notes:[
    ["329","New","Next-week head start (New Era + › Next week): next matchup's opponent, games per NBA team, and from Friday the pickups to line up so they play Monday and Tuesday and count against next matchup's pickups."],
    ["330","New","Ratio guard (Right now): which starters to sit tonight to protect a close FG% or FT% without losing a counting category."],
    ["331","New","Opponent move forecast (Win this week): how your opponent usually streams (pickups a matchup, which weekdays, which positions) and the moves they're likely to make before the matchup ends. A switch counts those moves in your win chance and the win-the-week planner."],
    ["332","New","Role change radar (Right now): free agents whose minutes or shots jumped in their last 3 games, with the injured teammate behind it."],
    ["333","New","IR stash planner (Build your team): injured free agents worth an open IR slot, and your IR players who are back or coming back, with the player to drop."],
    ["334","New","Sell high, buy low (Build your team): your players running hot and other teams' good players in a slump, with their games in the playoff weeks and a Trade package button."],
    ["335","New","Matchup review: on a past matchup, under the recap, the categories you lost, bench games that could have started (and whether they would have flipped the result), pickups used, and a season tally."]]},
  {v:"2.67",date:"2026-11-09",title:"Pickup limit like ESPN",notes:[
    ["328","Fix","The pickup limit now matches ESPN exactly: \"7 per matchup (for 7-day matchups)\", which is 1 per day of the matchup (6 in a 6-day matchup), usable on any day, several at once. It used to be a flat 6. The win-the-week planner plans up to that many and counts the pickups you have already made. \"Match ESPN rules\" and the ESPN settings sync read it the same way."]]},
  {v:"2.66",date:"2026-11-09",title:"Same-day pickups in the planner",notes:[
    ["327","Change","The win-the-week planner follows ESPN's exact roster lock for this league: moves lock when the day's first game tips off. Before that, a pickup can play the same day, so the planner now counts today's games for adds made before the first tip-off (and says so on the move). After tip-off, pickups play from tomorrow as before. A player you picked up can be dropped from the next day."]]},
  {v:"2.65",date:"2026-11-09",title:"Position limits",notes:[
    ["326","New","Position limits, like ESPN: a team can have at most 4 centers off IR (by each player's main ESPN position). It's a league setting (League › Settings › Max players per position) copied from ESPN. The win-the-week planner never suggests a pickup that would break it (at 4 centers it only suggests a center if one of yours goes out), and adds and waiver claims check it when the app runs the league."]]},
  {v:"2.64",date:"2026-11-09",title:"Finished weeks say who won",notes:[
    ["325","Fix","A finished matchup now says Final with a Won, Lost or Tied badge on the matchup card, instead of \"now\" and \"projected\" with a win %, in every look. The confetti for a won week now also plays on phones (once per won week on each device)."]]},
  {v:"2.63",date:"2026-11-09",title:"Opponent watch sees ESPN moves",notes:[
    ["324","Fix","Opponent watch now finds your opponent's adds, drops and trades while the league mirrors ESPN (it read only the app's own move log, which is empty in mirror mode). It also shows on past matchups, with your category score without their moves next to the real final, and which categories each move cost you."]]},
  {v:"2.62",date:"2026-11-09",title:"Dashboard for any matchup",notes:[
    ["322","New","The dashboard follows the matchup picked at the top, and has its own ‹ Matchup › arrows. Pick a past matchup and the week widgets (matchup, arena, swing categories, win % tracker, tug-of-war, daily production, league scoreboard and more) show that week, while today's tools (lineup, quick add, planner, countdown) step aside until you tap Back to this week."],
    ["323","New","Matchup recap: looking back at a finished matchup, the dashboard leads with the result, every category with who won it and by how much, each side's top three players, the best single game, starts and bench points left."]]},
  {v:"2.61",date:"2026-11-06",title:"No money talk",notes:[
    ["320","Change","Bidding waivers (when the league uses them) now count the budget in points instead of dollars: bids, budgets and what's left all show as points. Nothing in the app uses real money."],
    ["321","Change","\"Odds\" is now \"chance\" everywhere: playoff chances, your win chance, chance change in Opponent watch and Season win plan."]]},
  {v:"2.60",date:"2026-11-05",title:"Win-the-week planner fix for the commissioner",notes:[
    ["314","Fix","Win-the-week planner: logged in as the commissioner, Your pickups was missing and your moves weren't tracked while the league mirrors ESPN. It now shows the pickups for whichever team the dashboard is on."],
    ["315","Fix","Win-the-week planner: if everyone on your Willing to drop list has since left your roster, the planner goes back to suggesting who to drop. Before, it said Nobody and planned no moves."],
    ["316","Fix","Your pickups: when you add two players on the same day, each is paired with the right player you dropped (Jrue Holiday no longer shows John Collins, who went for Ziaire Williams)."]]},
  {v:"2.59",date:"2026-11-05",title:"Themes on your dashboards, and New Era + stages",notes:[
    ["311","New","Every dashboard can wear its own team colors: tap 🎨 Theme next to Share and pick an NBA team. The header becomes a team banner with the logo, tiles get the team stripe, and the charts, rings and bars follow. The rest of the app keeps its own look, and Match my app puts it back. Each board chip shows a small color dot."],
    ["312","New","New Era + gets stages only it has: Night (spotlights), Team colors (your team's logo and glow), Hardwood (a lit court floor), Neon (sunset and grid) and Gold (black and gold with sparkles). Pick one in 🎨 Theme. The stage lights come up when you open the board."],
    ["313","Fix","New Era + with team colors in light mode used the dark light-mode shade on its dark stage, so the colors looked muddy. It now always uses the bright shade."]]},
  {v:"2.58",date:"2026-11-05",title:"Trade radar and a tidier New Era +",notes:[
    ["309","New","Trade radar: scans every team in the league for trades that help you AND the other manager (so they're likely to accept), ranked by how many more categories a week you'd win, with which categories it helps and what it adds up to over the rest of the season. Tap Tweak in Trade packages to adjust it, or Offer trade to send it."],
    ["310","Change","New Era + is regrouped by when you make each call: Right now (injury news, game plan, both lineups), Win this week (planner and your pickups, Sunday closer, opponent watch, scout), Build your team (Trade radar, Team identity, Opportunity radar, Hot and cold) and The season (Season win plan, playoff chances, playoff schedule, league scoreboard). Each section has a one-line summary. Star duel, Roster wall and Trophy case left the default board and are still in + Add widget."]]},
  {v:"2.57",date:"2026-11-05",title:"First to the wire and Season win plan",notes:[
    ["307","New","First to the wire: the league server now checks injury news every 5 minutes from 9 AM to 1 AM ET. When a starter is ruled out for more than a game, the dashboard shows it within minutes with the teammates who really gain (from this season's games without him) and an Add button, plus an alert and a pop-up message so you get there before anyone else."],
    ["308","New","Season win plan: every regular-season matchup you have left, projected from both rosters and that week's NBA schedule, with your playoff chances and how much winning or losing each week moves them. Marks must-win weeks (use every pickup), swing weeks, weeks you're favored (don't drop good players for streamers) and long shots, plus a trade-deadline checklist."]]},
  {v:"2.56",date:"2026-11-05",title:"Pickups this matchup",notes:[
    ["305","New","Your pickups (under the Win-the-week planner) now starts with how many pickups you've made this matchup and how many you have left, for example 3 pickups this matchup · 3 left of 6."],
    ["306","Fix","Win-the-week planner: pickups you already made this matchup now count against your limit while the league mirrors ESPN. Before, the planner could plan up to 6 more no matter how many you'd used."]]},
  {v:"2.55",date:"2026-11-05",title:"Your pickups, for every login",notes:[
    ["303","Fix","Win-the-week planner: the move tracker now works when you're logged in as the commissioner. Before, it only logged and showed moves for a team login, so the commissioner saw nothing."],
    ["304","Change","Win-the-week planner: Your planner moves is now Your pickups. It shows every pickup you made this matchup, not only the planner's, each with his starts and stats for you, what the player you dropped did since and the difference in each category. Pickups the planner suggested are tagged Planner pick, and earlier matchups' planner picks still fold below."]]},
  {v:"2.54",date:"2026-11-05",title:"Planner keeps today's pickups",notes:[
    ["302","Fix","Win-the-week planner: a player you picked up can't be dropped on the same day you picked him up. The earliest the plan will drop him is the next day, after that day's games, and his chip on Willing to drop shows the first day he can go. It works for pickups you made yourself, waiver wins and pickups the planner suggested."]]},
  {v:"2.53",date:"2026-11-05",title:"Planner pickups go on your drop list",notes:[
    ["301","Change","Win-the-week planner: when you add a player it suggested, he goes on your Willing to drop list on his own (marked planner pickup), so the plan can swap him out for a better streamer later. Tap him to keep him; he won't be added back. Reset all keeps your planner pickups on the list."]]},
  {v:"2.52",date:"2026-11-05",title:"Dashboard on the iPhone Duo",notes:[
    ["298","New","Dashboard on an unfolded iPhone Duo held sideways: the right side now holds the dashboard's own buttons (your boards, Share, Edit and alerts), so the widgets start right at the top on the left."],
    ["299","New","Dashboard on the Duo held sideways: a live score card on the right with every category, now and projected, that stays on screen while you scroll (tap it for Matchup). Below it, Jump to: tap a section (Today, Win the week and so on) to go straight there, and the one you're reading is lit up."],
    ["300","Change","Dashboard on any unfolded Duo, upright or sideways: half-width widgets now pair up side by side within their section instead of leaving empty gaps, and one with no partner uses the full width."]]},
  {v:"2.51",date:"2026-11-05",title:"Planner tracks your moves",notes:[
    ["297","New","Win-the-week planner: Your planner moves. When you add a player the planner suggested (and drop the player it paired with him), it tracks how the move is paying off: his starts and stats for you, what the player you dropped did since, and the difference in each category. This matchup's moves show first, earlier ones fold below, and it keeps a season count. Tracking starts with the planner's suggestions from today on."]]},
  {v:"2.50",date:"2026-11-05",title:"Planner counts roster spots right",notes:[
    ["296","Fix","The Win-the-week planner no longer says you have an open roster spot when you don't. It counted the 3 IR slots as open spots, so a full roster with an empty IR slot looked like it had room. Now it only counts a spot as open if you're under both the roster max and the max off IR, and a pending waiver claim with no drop takes up a spot too."]]},
  {v:"2.49",date:"2026-11-05",title:"Their lineup today",notes:[
    ["295","New","Their lineup today: a dashboard widget that shows your opponent's lineup for today, with who starts, who sits, game times, live stat lines as games go on and any open spots they left empty. On a computer it sits side by side with Today's lineup on New Era +, and you can add it to any dashboard with + Add widget."]]},
  {v:"2.48",date:"2026-11-05",title:"No more blinking",notes:[
    ["293","Fix","The dashboard no longer blinks while it's open. Each refresh used to rebuild the whole page, so player photos reloaded, moving backgrounds restarted, open panels closed and the page jumped. Now only the numbers that changed update, and everything else stays still."],
    ["294","Fix","The Win-the-week planner keeps showing its last plan while it works out the new one, instead of going blank for a moment and making the page below it jump."]]},
  {v:"2.47",date:"2026-11-05",title:"New Era + cleaned up",notes:[
    ["291","Change","New Era + board reorganized: hero, then Today, Win the week, Your squad and The race, with 21 widgets instead of 28. Widgets that repeated the same numbers (Live ticker, Matchup heartbeat, Category targets, Projected final, Lineup efficiency, Bench wasted, Power climb) left the default board; you can still add them with + Add widget."],
    ["292","Change","On a computer, smaller widgets now stack beside the wide ones, so the board has no empty gaps and is much shorter. The planner's Who plays when grid starts folded; tap it to open."]]},
  {v:"2.46",date:"2026-11-05",title:"Opponent watch and Team identity",notes:[
    ["289","New","Opponent watch: your opponent's moves this matchup, what each one did to your win chance and which categories it helps them in. One tap targets those categories in the Win-the-week planner. New moves also show as a dashboard alert until you tap Got it."],
    ["290","New","Team identity: the punt build your roster fits, where you rank in each category (strong, swing or punt), players who don't fit your build (sell), and trade targets and pickups who fit it all season. Tap a category to punt it or bring it back."]]},
  {v:"2.45",date:"2026-11-05",title:"Opportunity radar, Sunday closer, Playoff edge, planner best path",notes:[
    ["284","New","Opportunity radar: when a starter is ruled OUT, it shows which teammates really produce more without him, using this season's box scores (or an estimate from his minutes if he hasn't missed a game yet). Free agents who get a bump have an Add button, and the Win-the-week planner uses their bumped numbers while the starter is out."],
    ["285","New","Sunday closer: each category marked safe, open or gone against your opponent, now and projected, plus who to sit on which day to protect a close FG% or FT% lead without giving away a counting category."],
    ["287","Change","Win-the-week planner picks your best path for you: it targets the categories still in reach, punts the ones that are lost and leaves the safe ones alone. You can still tap any category to change it (auto → target → punt → normal)."],
    ["288","Change","Win-the-week planner: Never drop is now Willing to drop. The plan only drops players on that list. It starts with 3 suggestions you can change, and 🔒 on a move takes that player off the list."],
    ["286","New","Playoff schedule edge: games each NBA team plays in our fantasy playoff weeks, your players with light (sell high) or heavy (keep) playoff schedules, and trade and pickup targets who play the most."]]},
  {v:"2.44",date:"2026-11-05",title:"Never drop",notes:[
    ["283","New","Win-the-week planner: lock players you never want dropped. Tap 🔒 on a move to keep the player it would drop, or pick players under Never drop. The plan rebuilds around them and the lock is saved with your login."]]},
  {v:"2.43",date:"2026-11-05",title:"Planner Pro",notes:[
    ["280","New","Win-the-week planner: a smarter search that tries several plans side by side instead of one at a time, and shows what each move is worth on its own and which categories it helps."],
    ["281","New","Win-the-week planner: your own controls. Tap a category to target it or punt it, set how many pickups to use, turn drops on or off, and skip any player you don't want (✕). The plan rebuilds right away."],
    ["282","New","Win-the-week planner: a Who plays when grid for every day left (who starts, who sits, who has no game) and Add buttons that already pick the player to drop for you."]]},
  {v:"2.42",date:"2026-11-04",title:"Right roster everywhere",notes:[
    ["279","Fix","Win-the-week planner, Pulse, Roster wall, Scout, Playoff chances, Moves that win and Hot and cold now use only the players on your roster today. They were also counting players you'd dropped earlier in the season, so the planner could suggest dropping someone who was already gone."]]},
  {v:"2.41",date:"2026-11-04",title:"Planner follows the pickup rules",notes:[
    ["278","Fix","Win-the-week planner: a pickup now plays from the next day (as in our league), so each move shows the day to make it and the day he starts. It plans at most 6 pickups a week, or fewer if you have fewer left. Make each move after that day's games so the player you drop still plays."]]},
  {v:"2.40",date:"2026-11-04",title:"Win-the-week planner",notes:[
    ["276","New","Win-the-week planner: plans every pickup for the rest of your matchup, day by day, inside your pickup limit. It says who to add, who to drop and when to swap one streamer for the next, and only counts games where the player plays and fits an open lineup spot. Each plan is judged by how many categories it wins against this opponent. You see expected categories and win chance with no moves and with the plan, which categories it moves, a day-by-day grid of filled spots, and an Add button for today's moves."],
    ["277","Change","The planner never suggests dropping a player ranked inside the league's starting pool, or anyone a pickup hasn't outplayed this season. It leads the Win the week section on New Era + (added once), and the Game plan's pickup line now points to it."]]},
  {v:"2.39",date:"2026-11-04",title:"New Era + Pro",notes:[
    ["271","New","Pulse: four big numbers under the matchup on New Era +: playoff chances, your standing, the games-left edge and pickups left, each with which way it is heading and a small trend graphic."],
    ["272","New","Game plan: one to-do list for your matchup, most important first: lineup fixes, the pickup that helps most, the games-left gap, and which categories to fight for or let go. Each has a button to act."],
    ["273","New","Playoff chances: plays out the rest of the regular season 2,000 times to show every team's chance to make the playoffs, your likely seed, and the playoff line."],
    ["274","New","Scout your opponent: who's running hot for them, their games left by day next to yours, and the categories where they're soft."],
    ["275","Change","Tap Hide on any section title to fold that section away (on every dashboard); it stays folded for your login. New Era + gets a cleaner order once: the numbers first, then Today, Win the week, Your squad and The race."]]},
  {v:"2.38",date:"2026-11-04",title:"New Era + Max",notes:[
    ["265","New","New Era + now plays on a dark arena stage with a dot-grid floor, a court that draws itself in, and a big animated NEW ERA+ title with your team, week and live game count. Sections are numbered."],
    ["266","New","Motion: tiles slide in as you scroll, catch light and tilt toward your finger or pointer, and the headline tiles get a slow neon border. Everything stays still if your phone is set to reduce motion."],
    ["267","New","Star duel: your best player of the matchup against theirs, big photos, face to face, with stat bars."],
    ["268","New","Matchup heartbeat: your win chance day by day as a glowing pulse line, with a beating dot on today."],
    ["269","New","Roster wall: your whole roster as photo cards with slot, last 7 days line, and a hot or cold glow. New Era + gets its new layout once; Reset also brings it back."],
    ["270","Fix","New Era +: the win-chance ring and heartbeat glow no longer disappear on iPhone after you open Edit (or anything else redraws the dashboard)."]]},
  {v:"2.37",date:"2026-11-04",title:"New Era +",notes:[
    ["260","New","New Era +: a ready-made dashboard everyone gets once (next to your others, so nothing you set up changes). It has its own look: a slow aurora glow behind, glowing glass tiles that lift when you point at them, and color-graded section titles. Reset puts its original layout back."],
    ["261","New","Matchup arena: your matchup as a big scoreboard with a glowing win-chance ring, momentum since yesterday, every category battle marked likely yours, likely theirs or toss-up, and a games-left duel bar."],
    ["262","New","Live ticker: a scrolling ticker of tonight's lines for your players and your opponent's, with game status. It pauses when you point at it."],
    ["263","New","Moves that win: a pickup coach that tests the best free agents in your open lineup spots for the rest of the matchup and shows the adds that win you the most categories (and which ones they flip), with an Add button. Category targets shows what you need per game to win each category, closest battles first."],
    ["264","New","League scoreboard (every matchup with win chances), Lineup efficiency (how many of your players' games counted, ranked, with Auto-set the week), Bench points wasted (and your league rank) and Trophy case (every weekly award you've won, with a shine)."]]},
  {v:"2.36",date:"2026-11-04",title:"Every widget, polished",notes:[
    ["254","Fix","Rivalry no longer shows an all-orange bar before you've played the team. Today's lineup and Tip-off countdown show games as in progress once they tip, even before live scores arrive."],
    ["255","Change","Fewer duplicates: Lineup check is now a one-line status that jumps to Today's lineup. Trades and waivers is now part of My claims and offers (next waiver run and trade deadline included), and Hot free agents is now part of Quick add. Dashboards that already have them keep them. Roster now shows the season view: season average and form over the last 10 games."],
    ["256","New","Buttons where you see the player: + Add on Hot free agents, ESPN rising and falling, Streaming calendar and Waiver wire feed. Move or IR on Injury tracker, with a warning when an OUT player is in today's lineup. A Send box on League chat, and Propose on Trade idea."],
    ["257","Improved","Clearer widgets: Category tug-of-war has its own category column with the leader's number in color. Trade idea says who it favors instead of a fairness %. Hot and cold, Roster sparklines, Streaming calendar and Draft value explain what they show. Power rankings climb uses team names, with each week's rank on hover."],
    ["258","Improved","Tonight's games lists games with your or your opponent's players first, and folds the rest into one line. Strength of schedule is one compact row per matchup with records. Projected final score draws your team and your opponent on separate lines. On phones, Today's lineup folds the bench and IR behind a button, and My matchup uses short team names."],
    ["259","New","Standings adds games back, streak and movement since last week. Team radar outlines your opponent too (turn it off with the gear). My players' news shows photos and each player's status next to the story. Daily production shows projected bars before games are played. Race chart and Playoff race say when they fill in, and Season heatmap only shows the season so far."]]},
  {v:"2.35",date:"2026-11-04",title:"Cleaner lineup and quick add",notes:[
    ["251","Improved","Today's lineup widget is tighter and split into Starters, Bench and IR, with player photos. Each row shows today's projection before tip-off and his line so far once the game starts, and wide tiles add last 7 days."],
    ["252","New","Every lineup row shows the game status: a green pulsing dot and the score while it's live, grey after the final, and the tip time in bold before it starts. The header adds your starters' projected points, rebounds and assists for today (or what they have so far)."],
    ["253","Improved","Quick add shows player photos and each free agent's ESPN ownership with this week's trend. While the league mirrors ESPN, Today's lineup and Quick add say moves are made on ESPN and have an Open ESPN button."]]},
  {v:"2.34",date:"2026-11-04",title:"Team tools for everyone",notes:[
    ["249","New","The default dashboard is now in clean groups with section titles: Today (your matchup, anything waiting on you, today's lineup, tip-off countdown), This matchup (with the injury tracker) and Moves. Add your own Section title widgets from + Add widget and rename them with ⚙."],
    ["250","New","Every dashboard now has the team tools: Today's lineup, My claims and offers, Week ahead, Quick add and Roster. If you had already arranged your dashboard, any of these you were missing were added once, in a Manage your team group right after My matchup. You can still move or remove them in ✎ Edit, and they won't come back on their own."]]},
  {v:"2.33",date:"2026-11-04",title:"Run your team from the dashboard",notes:[
    ["243","New","Today's lineup widget: your starters and bench for today with each player's game. Tap a slot to move a player or put him on IR, or tap Auto-set today. OUT starters and bench players who could fill an empty spot are highlighted. Slots still lock at tip-off."],
    ["244","New","Roster widget: every player with his slot, status, games left this matchup and last 7 days, plus Move, IR and Drop (you confirm drops first)."],
    ["245","New","Quick add widget: search any free agent and add him (pick who to drop), or put in a waiver claim if he's on waivers. Shows the best free agents right now and how many pickups you have left. Pickup and roster limits still apply."],
    ["246","New","My claims and offers widget: your waiver claims with Cancel, and every trade that involves you or needs your vote with Accept, Counter, Reject, Cancel offer and Pass or Veto."],
    ["247","New","Week ahead widget: how many of your starters play on each day left in the matchup, which days the bench could add more, and one tap to auto-set a day or the rest of the week."],
    ["248","New","Alerts now fix things in place: for an OUT starter or an empty spot, Fix now auto-sets today's lineup without leaving the dashboard. The default dashboard now leads with Today's lineup, My claims and offers, Week ahead and Quick add."]]},
  {v:"2.32",date:"2026-11-04",title:"Dashboards that keep up",notes:[
    ["238","New","More than one dashboard: tap + New under the title to make another one (for example Game night or Trade planning), then switch with the chips or swipe left and right on your phone. In ✎ Edit you can rename or delete it. Up to 6."],
    ["239","New","Share a layout: tap ↗ Share to get a link. A friend who opens it gets a copy of your dashboard as a new one, showing their own team. The commissioner can also make any dashboard the league default in ✎ Edit."],
    ["240","New","Live dashboard: it refreshes on its own every 30 seconds while games are on (every minute otherwise), and any number that changes flashes green if it went up or red if it went down."],
    ["241","New","Alerts: a red badge on the Dashboard tab counts things that need you, and the dashboard lists them at the top with a Fix button: an OUT player in today's lineup, a bench player who could fill an empty spot, a trade waiting on you, or an illegal roster."],
    ["242","New","A new default dashboard built for managers: My matchup, Lineup check, Swing categories, Win %, Injury tracker, Games left, Hot free agents, Streaming calendar, Trades and waivers and the tip-off countdown. It only changes dashboards you haven't arranged yourself."]]},
  {v:"2.31",date:"2026-11-04",title:"7 more dashboard widgets",notes:[
    ["236","New","7 more widgets in + Add widget: Swing categories (the closest categories and exactly what flips each one, like \"you need +3 STL\"), Projected final score (where every category is headed, with a range for what's still to play), Power rankings climb (every team's rank week by week), Season heatmap (one square per day, darker for bigger days), Who carries your team (blocks sized by each player's share, ⚙ to pick a category), Draft value (draft pick vs how he ranks now, steals above the line) and Pickup report card (every add graded A to D on what he's done for you)."],
    ["237","New","New chart types for these: diverging bars, range bands with dots that slide from now to the projected finish, a bump chart, a calendar heatmap, a treemap and a scatter chart. They animate in like the others and respect reduce motion."]]},
  {v:"2.30",date:"2026-11-04",title:"20 new dashboard widgets",notes:[
    ["233","New","20 new widgets in + Add widget: Win % tracker, Category tug-of-war, Race chart, Daily production, Games left heat strip, Team radar, Strengths and punts, Roster sparklines, Player of the week, Hot and cold, ESPN rising and falling, Streaming calendar, Trade idea, Playoff race, Strength of schedule, Rivalry, Weekly awards, Injury tracker, Waiver wire feed and Tip-off countdown. Some have ⚙ options, like which stat or which rival."],
    ["234","New","Charts and animation: widgets draw in as you open the dashboard. Lines trace, bars grow, rings fill, numbers count up, the fairness gauge needle swings and new waiver moves slide in. Turns off if your phone or computer is set to reduce motion."],
    ["235","New","New Era look for the dashboard: glass tiles, a dark scoreboard for My matchup, player photos in widgets, and widgets wiggle while you edit. The default dashboard now also has Win %, Tug-of-war, Games left, Team radar, Player of the week and the tip-off countdown."]]},
  {v:"2.29",date:"2026-11-04",title:"Your own dashboard",notes:[
    ["230","New","New Dashboard tab (Home on phones): one page of widgets with what matters to you. My matchup, Lineup check, My players' news, Hot free agents, Trades and waivers, Standings, Watchlist, League chat, Tonight's games and Stat card. Tap a widget to jump to the full page. You can make Dashboard the tab the app opens on in ✎ Customize."],
    ["231","New","Edit your dashboard: tap ✎ Edit, then drag any widget by its ⠿ bar to move it (mouse or finger), or use ↑ ↓. Pick S, W or F to make it small, wide or full width, ✕ to remove it, and + Add widget to bring one back or add another Stat card. Saved to your login, so it follows you to any device. Reset puts the default dashboard back."],
    ["232","New","Watchlist: tap ☆ Watch on any player card (or use ⚙ on the Watchlist widget) to keep an eye on players. The widget shows each player's status, who owns him and his last 5 games."]]},
  {v:"2.28",date:"2026-11-04",title:"Make the app your own",notes:[
    ["227","New","New ✎ Customize button next to ◐ at the top. Reorder or hide the main tabs (drag ⠿ or use ▲ ▼, untick to hide), do the same for each tab's sub-tabs, and pick which tab the app opens on. A hidden tab still works from links and banners, it just leaves the tab bar."],
    ["228","New","Edit this page: in Customize, tap Edit this page and every card on the page gets ↑ ↓ and Hide, so you can put the cards you care about first on League, Analytics, Fun, News and the rest. Hidden cards stay dimmed while you edit so you can bring them back. Reset page puts that page back to the default."],
    ["229","New","Text size: Smaller, Normal, Bigger or Biggest, in Customize. Everything in Customize is saved for your login, so it follows you to any device, and Reset everything puts the default layout back (your theme, colors and columns stay)."]]},
  {v:"2.27",date:"2026-11-04",title:"Why a player is out",notes:[
    ["224","New","OUT now tells you why. A red OUT with a cross means the player is injured and out. A grey OUT means he's out for a reason that isn't an injury, like rest, personal reasons or a suspension. Hover the tag (or open the player card) to see the reason, for example \"Knee\" or \"Rest\". Shows everywhere OUT showed before: My Team, Matchup, Players, player cards and the injury report."],
    ["225","New","New OFS tag for players ESPN lists as out for the season, like a torn ACL or Achilles."],
    ["226","Fix","Players ESPN listed as \"Out\" but tagged questionable or probable for tonight (game-time decision) showed as OUT. They now show as DTD, matching ESPN's fantasy status, so auto-set lineups, projections and the lineup alert stop treating them as out. Needs the server release for this site."]]},
  {v:"2.26",date:"2026-11-04",title:"News tab",notes:[
    ["221","New","RotoWire and CBS Sports NBA headlines now show up with ESPN's stories, from their free news feeds. The league server checks them about once an hour and keeps a week of stories. Each story has a small ESPN, ROTOWIRE or CBS SPORTS tag, and stories that name a player also show on that player's card."],
    ["222","New","News is its own tab in the main menu (it used to be League › News). Latest news has filters: source (All, ESPN, RotoWire, CBS Sports, with a count for each), whose players (All NBA, Rostered, My team, Free agents), one fantasy team, and the search box for any word or player. Your source and player filters are remembered on this phone."],
    ["223","Change","The injury report moved to News › Injury report, and can be narrowed to one fantasy team."]]},
  {v:"2.25",date:"2026-11-04",title:"Pick your columns",notes:[
    ["217","New","Every stat table has a ⚙ in its top-left corner: Players, My Team, Matchup (both rosters), League, Analytics and the rest. Tap it to pick which columns show and in what order. Untick a column to hide it; drag ⠿ or use ▲ ▼ to move it (top of the list = left side of the table). The player or team name, Slot, day columns and the tick/+ − ⇄ buttons stay where they are."],
    ["218","New","Your columns are saved for your login, one setting per table, and follow you to any phone or computer you log in on. Logged out, tables show the default columns."],
    ["219","New","Columns › Reset to default puts a table back the way it came. Columns the app adds later show up at the end of your list."],
    ["220","Change","The ⚙ column button is bigger and sits on a tinted square so it's easy to spot and tap."]]},
  {v:"2.24",date:"2026-11-03",title:"Usage log",notes:[
    ["214","New","League › Usage log (commissioner only): see how often the app is used. Visits today and this week, how many teams were on this week, visits per day, the busiest time of day, and a table for each team with its visits, which of the last 7 days it was on, when it was last seen, its usual device and its usual place. Tap a team to see its own log."],
    ["215","New","The league server keeps the log: every app open (and every return after 30+ minutes away), login, wrong password, lockout and logout, with the time, the team (worked out by the server from the login, not from the phone), the device (like iPhone · Home Screen app) and roughly where. Repeat opens within 10 minutes count once."],
    ["216","New","Place is approximate, from the internet connection (a free lookup, done at most every 6 hours per phone), and never more exact than a city. The commissioner can set it to City, State only or Off in the Usage log. IP addresses are not kept."]]},
  {v:"2.23",date:"2026-11-03",title:"Trade packages: show the math",notes:[
    ["211","New","Trade packages: every dotted number explains itself. Hover on a computer or tap on a phone and a popup shows how it was worked out with the real numbers: a player's value broken down category by category (his number vs the top-150 average and spread), where a per-game number comes from (season total ÷ games), and how package totals add up (makes ÷ attempts for FG% and FT%)."],
    ["212","New","Team impact numbers explain themselves too: Now and After list every player that goes into the team total (new players and free agents marked), Rank shows the whole league's ranking after the trade, and the big +/- shows each category's chance to win before and after."],
    ["213","New","Games left shows each player's remaining games this matchup (day and opponent) and how many he has left this season."]]},
  {v:"2.22",date:"2026-11-03",title:"Trade packages",notes:[
    ["208","New","Analytics › Trade packages: build any trade by hand. Pick a team for each side (or no team), then add any players to either side: tap + on a roster player, or search for anyone in the league, free agents too. See the two packages side by side: each player, the package's per-game totals in every category with the better package in green, how many categories each package wins, overall value and games left this matchup and this season. Switch between ESPN projections and Season so far."],
    ["209","New","Trade packages shows what the trade does to each team: per-game totals before and after, league rank changes and categories won a week before → after, with a call on whether both teams come out ahead. It warns when a team goes over the roster limit and can fill open spots with the best free agents. If it's your trade with players you both have, tap Offer this trade."],
    ["210","New","Save packages to line up different offers: the Saved packages list scores each one again with today's numbers, and Open loads it back. Player cards and every Trade targets idea have a Trade package button that opens the tool with that player or trade filled in."]]},
  {v:"2.21",date:"2026-11-02",title:"Trash talk",notes:[
    ["205","New","Fun › Trash talk: pick a team (this week's opponent by default) and get ammo from real league numbers: the live score and win chance, starts left, their worst category and your best one, the last time you met, standings, losing streaks, the taco, bench points, OUT players still in their lineup and a quiet waiver wire. Strongest facts come first."],
    ["206","New","Every fact comes with ready lines. Tap 🎲 for another line, Copy it, or open league chat or a DM to them with the line filled in, so you can edit it before you send."],
    ["207","New","Trash talk also shows Incoming (what they could say about you, so you have an answer ready) and a short playbook on how to talk trash with stats, marking the rules you have ammo for."]]},
  {v:"2.20",date:"2026-11-02",title:"Player compare upgrade",notes:[
    ["200","New","Players › Compare (Season so far) shows much more: usage %, shots a game (FGA, 3PA, FTA), makes and attempts under FG%, FT% and 3P%, true shooting %, and turnovers (greyed, since they aren't one of our categories). Rows are grouped into Role, Categories, Shooting and Not a category."],
    ["201","New","Compare has time windows: Season, Last 14, Last 7 or Custom dates, plus a Game log switch that lists each player's games side by side with his best game for our categories starred."],
    ["202","New","Compare writes a takeaway line: who wins how many categories, who has the bigger role, and when a player is well above or below his own last season (from the History database). Small samples are flagged."],
    ["203","New","Player cards have a Compare with… button that adds the player to Players › Compare, so you can line up anyone from anywhere in the app."],
    ["204","New","Players list (Season) has a USG% column: each player's usage rate this season, the share of his team's plays he uses while on the court. Tap the header to sort by it. Players need 10+ minutes a game (30+ total) to get a number, so garbage-time players don't top the list."]]},
  {v:"2.19",date:"2026-11-02",title:"Trade targets",notes:[
    ["197","New","Analytics › Trade targets: pick any team and see it lined up against yours, category by category: each team's per-game totals and league rank, who has the edge, your projected record if you played them, and what each side needs that the other has to spare. The team list shows how many categories match up with each team."],
    ["198","New","Trade targets suggests trades aimed at that team: 1 for 1, 2 for 2, 2 for 1 and 1 for 2, scored by how many more categories each team would expect to win in a week. Only trades that help both teams show. Sort by Fair for both or Best for you, switch between ESPN projections and Season so far, and tap Compare or Offer this trade. It also lists their players who fit you best and your players they'd want most."],
    ["199","Change","League › Trades has a Target a team button next to Find trades, and the Trade finder card links to Trade targets."]]},
  {v:"2.18",date:"2026-10-30",title:"New Era look",notes:[
    ["187","New","Display (◐) › Look has a new choice, New Era, next to Classic. It has new fonts, a frosted header, a tab bar that floats above the page on phones, rounder cards without outlines, and one pill style for every switch. Matchup's score card becomes a dark scoreboard with a big record. Works with Light, Dark, team colors and every layout, and it's saved for your login. Classic stays exactly as it was."],
    ["188","New","New Era extras: a soft glow in your color at the top of the page, My Team's score line as a mini scoreboard, bigger section titles, category leaders in a green pill, a glow on the selected day, and buttons that give a little when you tap them."],
    ["189","New","New Era numbers at a glance: a tug-of-war bar under every category on the matchup board, a ring round each team's badge that fills to its chance to win, a big title at the top of each screen, and a win-chance bar on each League › Scoreboard game."],
    ["190","New","New Era player photos: headshots with a small NBA team logo on My Team, Matchup, the Players list and player cards, plus a faint half-court drawing behind the Matchup scoreboard. Photos and logos come from ESPN's and the NBA's free image sites; a player without a photo keeps his initials."],
    ["191","New","New Era motion: the tab-bar pill and every switch slide to what you tap, the scoreboard record counts up, rings and bars fill in, rows rise in when you change screens, and player cards spring up. Turning on Reduce Motion on your phone switches all of it off."],
    ["192","Change","The server now saves each player's ESPN id with ESPN's ownership numbers, so new players and rookies get photos too. Needs the server release for this site."],
    ["193","New","New Era live score pill: once you scroll down on any screen but Matchup, a small pill shows this week's category score against your opponent (LIVE with a red dot while games are on). Tap it to open Matchup. On phones it sits at the top, on desktop bottom right next to chat."],
    ["194","New","New Era hot and cold players: a flame on a player's photo when his last 5 games are at least 25% above his season average (points, boards, assists, steals, blocks and threes), a snowflake when 25% below. Needs 10 games, so it starts showing a few weeks in."],
    ["195","New","New Era W/L stamp: when a matchup week is over, Matchup's scoreboard gets a W, L or T stamp with the final category score. It drops in the first time you open that week."],
    ["196","New","New Era loading shimmer: while the league loads, soft grey blocks in the shape of the screen replace the empty Loading box."]]},
  {v:"2.17",date:"2026-10-29",title:"Tracker picks and simpler Season charts",notes:[
    ["185","Fix","Matchup › Tracker: tapping a category (FG%, REB…) now puts that category's chart right under the buttons, ahead of Win % and Games played. Before, the chart changed further down the page, so the tap looked like it did nothing."],
    ["186","Change","My Team › Season charts: the Categories won each matchup bar chart is gone. Your season category record now sits in the heading, and each matchup's record is still in Matchup history."]]},
  {v:"2.16",date:"2026-10-29",title:"Better team colors",notes:[
    ["181","Change","Team colors look cleaner: the header and phone tab bar stay in the team's main color with a sharp stripe in its second color (Lakers gold, Warriors yellow), instead of blending the two into a muddy mix. The selected tab and chat button show the second color too."],
    ["182","Fix","Team colors in dark mode: each team gets a brighter shade of its own color instead of a faded pastel, and text on it turns dark where that's easier to read. The Nets and Spurs get a charcoal header with silver highlights instead of fading into the page."],
    ["183","Change","Menu bar labels are easier to read on team colors: solid white, a size bigger on phones, with a brighter highlight on the tab you're on. In two-pane on the Duo, the section tiles sit as soft white tiles and the one you're on turns solid white."],
    ["184","New","Display › Team colors shows each team as a small preview of its header with the nickname, and a new Bold / Subtle switch. Bold paints the header and tab bar in team colors; Subtle keeps them plain and shows your team in a stripe, buttons and highlights. Saved for your login like the other display settings."]]},
  {v:"2.15",date:"2026-10-29",title:"Two-pane layout uses the rail better",notes:[
    ["176","Change","Two-pane (unfolded Duo held sideways): the right rail's header is shorter. Display, Release notes and Help sit next to the league name, the update time shares a row with Refresh, the week arrows and Today share a row with the week, and the six sections are a 3 x 2 grid. The team card and mini scoreboard on My Team now show without scrolling."],
    ["177","Change","Two-pane Matchup: the score card, the Score / Players / Tracker switch and Advanced matchup move into the rail, so the whole category board fits on one screen and the Players table starts at the top."],
    ["178","Change","Two-pane Players: Player list / Market, Waivers, the Free agents picker, the position tabs and More filters move into the rail under the search box, so the player list starts at the top."],
    ["179","Change","Two-pane My Team: the starters line (Auto-set today, Rest of matchup, Matchup history) sits above the team card in the rail, and the Starters / Bench label rows are thinner, so two more players show."],
    ["180","Fix","Layout fixes: team logos no longer cover the first letter of team names on League › Scoreboard or get cut off in Matchup › Players; Fun's tabs wrap instead of running off the rail; wide tables (Standings, NBA schedule) fade at the right edge until you scroll them; History keeps each game on one line; a docked player card shows its stats one category per row so nothing is cut off."]]},
  {v:"2.14",date:"2026-10-29",title:"Pickup limits, FAAB options and Match ESPN",notes:[
    ["173","New","League › Settings › Pickup limit counts per matchup, per day or per season. Waiver claims count toward it; commissioner moves don't."],
    ["174","New","League › Settings › Match ESPN: the commissioner pulls the ESPN league's waiver, pickup and trade rules, sees what would change, and fills them in with one tap. Nothing is saved until Save settings, and everything stays editable."],
    ["175","New","Bidding (FAAB) waivers: 0-point bids when the minimum bid is 0, a choice of who wins tied bids (waiver priority like ESPN, or the earliest bid), and commissioner budget adjustments per team. Switching to bidding mid-season warns that every team gets the full budget."]]},
  {v:"2.13",date:"2026-10-29",title:"Trade rules like ESPN",notes:[
    ["171","New","League › Settings › Trades: the commissioner picks how trades are reviewed (veto votes, league vote, commissioner only, or no review), how many hours the review lasts and how many vetoes stop a trade. It starts like our ESPN league: a 24-hour review that 3 veto votes stop. The teams in the trade can't vote, and in veto mode there's only a Veto button."],
    ["172","New","Trade deadline, set in League › Settings › Trades (starts at ESPN's Feb 19, 2027, 12 PM ET). After it, nobody can offer or accept a trade, and open offers expire. Trades already under review still finish. Help › Rules shows the deadline."]]},
  {v:"2.12",date:"2026-10-29",title:"Waivers and trades run on time",notes:[
    ["168","Change","Waiver claims now run on the league server at the set time (League › Settings › Waivers), even when nobody has the app open. A run that a phone started but couldn't finish, for example after losing signal, gets finished too. The app still runs claims as a backup if the server ever can't."],
    ["169","Change","Trades under review settle on the league server the moment the vote or the 48 hours are done, even when nobody has the app open. Players still move the next day."],
    ["170","Fix","A player whose waiver claims haven't run yet stays on waivers, so nobody can add him in the moments after the run time before the claims go through."]]},
  {v:"2.11",date:"2026-10-29",title:"Display settings stick",notes:[
    ["167","Fix","Display settings (theme, team colors, layout) no longer flip back to the old look when you open the app in another tab or on another device right after changing them. Your newest pick now always wins, even while the save is still on its way to the league server."]]},
  {v:"2.10",date:"2026-10-29",title:"Week standings and sortable columns",notes:[
    ["164","New","League › Standings has a Season | Week switch. Week shows the week picked at the top of the app: each team's matchup score that week and its category totals, with the league rank under each number."],
    ["165","New","Tap any Standings column header to sort by it (W-L-T, Pct or a category). Tap again to flip the order, or tap # to go back to the normal standings."],
    ["166","Change","Advanced matchup: the team leading a category for the week now has its WEEK number shaded green, the same as the regular matchup board, so you can see who's winning each category at a glance."]]},
  {v:"2.9",date:"2026-10-29",title:"Compare and final win %",notes:[
    ["162","Fix","Analytics › Compare: picking League average after comparing a team with itself no longer shows the same numbers on both sides. The Against list now falls back to League average whenever the saved pick is the team you're looking at."],
    ["163","Change","Once a matchup week is over, the win chance shows 100% for the winner and 0% for the loser (50% for a tie) instead of 99%."]]},
  {v:"2.8",date:"2026-10-29",title:"Install and refresh help",notes:[
    ["161","New","Help has an Install & refresh section: how to put the app on your iPhone or Android home screen, how pull-to-refresh works, and how the app keeps ESPN data up to date on its own."]]},
  {v:"2.7",date:"2026-10-28",title:"Locked out after 10 tries",notes:[
    ["157","Change","10 wrong passwords in a row lock a team out (it shows 🔒 on the login screen and in League › Settings › Passwords). Phones already logged in stay in. The commissioner unlocks it by unticking Locked out and setting a new 6-digit code; the team logs in with that code and picks a new password. The commissioner login never locks."],
    ["158","Change","No more emails: Forgot password now tells you to ask the commissioner for a new code, and New code in League › Settings › Passwords replaces Reset. Change your own password under Account › Change password."],
    ["159","Fix","A new code from the commissioner works right away on the team's phone: the login screen now checks codes and locks with the league server instead of an older copy saved on the phone."],
    ["160","Fix","Unlock and New code in League › Settings › Passwords now always save: they read the current codes from the league server, and any problem shows inside the window instead of behind it."]]},
  {v:"2.6",date:"2026-10-28",title:"Your own password",notes:[
    ["149","New","Phone app: log in by picking your team and typing your own password. The first time, the 6-digit code from the commissioner lets you pick one; after that the code stops working for your team."],
    ["150","New","Forgot password? The app emails a 6-digit code to the address on file. Change your password or reset email any time under Account › Password and email. The commissioner can set emails and reset a team in League › Settings › Passwords."],
    ["151","Change","The league server now checks every change: a team can only set its own lineup, make its own moves, claims, offers and votes. The commissioner can still change anything."],
    ["153","Fix","Mirror mode: a day whose ESPN lineup never got saved (the app was closed mid-pull) borrowed another day's lineup, so a starter could show on the bench. Missing days are now pulled again, and a day whose save failed is retried."],
    ["154","Change","Anyone with the app open now pulls ESPN stats, rosters and news, logged in or not. Only league moves need a login."],
    ["155","Fix","Mirror mode: the Log in button now goes away once you're logged in, and \"Not now, just look around\" only shows when it should."],
    ["156","Change","Not logged in (like most people while the league mirrors ESPN): the app uses the default look (Match device theme, no team colors, Auto layout, Stats table rows) and Display settings are locked. Log in and your own settings come back."]]},
  {v:"2.5.1",date:"2026-10-28",title:"Mirror rosters show up right away",notes:[
    ["152","Fix","Turning on Mirror ESPN rosters now pulls ESPN's rosters first, in a few seconds, instead of after the full stats pull finishes."]]},
  {v:"2.5",date:"2026-10-28",title:"Mirror ESPN switch",notes:[
    ["146","New","League › Settings › Mirror ESPN rosters: the commissioner can let ESPN run the league for now and switch back any time. Turning it off copies every ESPN add, drop and lineup since mirroring started, so rosters match on day one."],
    ["147","Change","While mirroring, nobody needs a team code to look around. Only the commissioner logs in (for Settings); team codes still work for chat and Pick'em."],
    ["148","New","While mirroring, My Team, Matchup, Players and the League pages say where moves happen and have an Open ESPN button that goes straight to your ESPN team."]]},
  {v:"2.4",date:"2026-10-27",title:"Nothing waits for someone to open the app",notes:[
    ["144","Fix","Waivers: an app left open now notices the claim time within a minute and runs the claims. A claim made on an out-of-date screen after waivers already ran is turned away with a note, instead of sitting stuck."],
    ["145","Fix","Trades that pass on time move players the day after the 48-hour vote ends, even if nobody had the app open right then. Never onto a day where one of the players already played."]]},
  {v:"2.3",date:"2026-10-27",title:"New Help",notes:[
    ["143","Change","Help is rewritten around what you want to do: Start here, set my lineup, add and drop, trades, matchup, plus the Fun tab, Analytics and your app. It has a search box, and the Rules section reads League › Settings, so playoff teams, weeks, roster limits, pickups and waivers are always current."]]},
  {v:"2.2",date:"2026-10-27",title:"iPhone app fills the screen",notes:[
    ["142","Change","Home-screen app: the app now runs under the iPhone status bar, like other apps, instead of leaving a black band around it."]]},
  {v:"2.1",date:"2026-10-27",title:"Table headers fix",notes:[
    ["141","Fix","Column headers (Player, Slot, GP…) no longer slide down over the first rows of a table, like Luka's row on My Team or the top teams in Projected category ranks."]]},
  {v:"2.0",date:"2026-10-26",title:"Go live: the app runs the league",all:true,notes:[
    ["137","New","The app now runs Indian Ballerz. Lineups, adds, drops, waiver claims and trades happen here instead of on ESPN. ESPN only supplies NBA box scores, games, injuries and news."],
    ["138","Change","Every roster and lineup was copied from ESPN on Oct 26: the draft plus all 48 adds and drops since, so each team starts exactly where it was on ESPN."],
    ["139","Change","League rules are on for everyone: waivers (24 hours after a drop, claims Sundays 8 AM ET, rolling order), a 48-hour league vote on trades with commissioner override, legal-roster checks, and 4 playoff teams seeded by record."],
    ["140","Change","Help is rewritten for the app-run league: where to make moves, how waivers and trade votes work, and what Refresh still pulls from ESPN."]]},
  {v:"1.41",date:"2026-10-26",title:"Analytics and Pick'em extras",notes:[
    ["133","New","Analytics › Insights has a row of chips at the top that jump to each card, and every card has a fold button (▾). Folded cards stay folded on this device."],
    ["134","New","Tracker on phones: chips above the category charts (All, FG%, FT%, …) show one category at a time, so you don't scroll through ten small charts."],
    ["135","New","Pick'em: each team in Make your picks shows its rough chance to win, from its healthy players' ESPN projections times their games that week."],
    ["136","Fix","Account › Display settings opens again on phones and in Phone style. The Account menu's slide-down was closing the Display sheet right after it opened, so there was no way to switch the layout back."]]},
  {v:"1.40",date:"2026-10-26",title:"Phone upgrades",notes:[
    ["129","Change","Phones: the header is one row (team, chat, week, your account button). Theme, release notes, help, the stats time, Go to this week and Switch to the opponent are in the account menu; a red dot on it means new release notes. The commissioner still sees Refresh."],
    ["130","Change","Players on phones: the add/drop/trade button sits next to the name and the stat columns are narrower, so three or four categories show without scrolling."],
    ["131","New","League › Scoreboard starts with a card per matchup: each team's category score (like 6-1-1) and its chance to win. Tap a team to open the matchup."],
    ["132","Change","League on phones: all sections show as a grid of icons instead of a row that hid half of them off-screen."]]},
  {v:"1.39",date:"2026-10-26",title:"Audit cleanup",notes:[
    ["120","Change","My Team has one Auto-set row (Auto-set today, Rest of matchup) with Matchup history next to it. The separate Auto-set card that repeated the same buttons is gone; Fix lineup stays in the alert."],
    ["121","Change","The login badge in the header is now an account button with your team's initials. It opens Display settings, Release notes, Help and Log out."],
    ["122","Change","Players: the compare button is a checkbox, so it no longer looks like a second add button. One menu picks Free agents, All players, Rostered or a team (the repeated switch is gone)."],
    ["123","Change","Players on phones: Season/Projected, Per game/Totals and Rank fold into More filters, which shows the current choices."],
    ["124","New","Players has two views: Player list and Market. Market holds Trending, Rising and Falling on ESPN, plus Heating up, Cooling off and Hot free agents (moved from Analytics, which links to them)."],
    ["125","Change","Sub-tabs (Fun, Analytics, My Team and more) stay on one row and scroll sideways on small screens instead of wrapping."],
    ["126","Change","The Advanced matchup switch is a small toggle above the board instead of its own card."],
    ["127","Change","Bigger tap targets on phones: lineup slot buttons, team-name links and the day arrows."],
    ["128","Change","Empty sections share one look: a muted line with a dashed circle that says when the data arrives."]]},
  {v:"1.38",date:"2026-10-26",title:"Audit quick fixes",notes:[
    ["111","Fix","Players: the list no longer cuts off columns. The player name stays pinned while you scroll sideways, a fade at the right edge shows there's more, and on phones the categories come right after the name."],
    ["112","Fix","Analytics › Matchup forecast: the projected record (like 4-3-1) stays on one line."],
    ["113","Change","Phone header: the matchup picker reads \"Wk 1 · Oct 20–25 · now\" and the stats time is shorter, so neither gets cut off."],
    ["114","Fix","League and Fun no longer show an empty band under the tabs on phones."],
    ["115","Fix","My Team phone table: \"start\" (can start from the bench) shows first in the game line, and long names are shortened (A. Nembhard) so they fit."],
    ["116","Fix","Long team names wrap instead of being cut off in the Matchup header, Analytics tables and Fun."],
    ["117","Fix","Duo two-pane: the team card in the right rail no longer has a big empty area."],
    ["118","Change","Empty cards (Matchup awards before a matchup ends, Team records before week 1 ends) move to the bottom of the page until they have something to show."],
    ["119","Change","The data note at the bottom of every page is one short line. The full explanation stays in Help."]]},
  {v:"1.37",date:"2026-10-26",title:"Table header fix",notes:[
    ["110","Fix","Table header rows (like Analytics › Matchup forecast) no longer stick partway down the screen and cover rows when you scroll in the phone or foldable layout. They now stick to the top of the screen."]]},
  {v:"1.36",date:"2026-10-26",title:"Legal rosters",notes:[
    ["106","New","Illegal rosters get a hard lock. A team with more than 13 players off IR, more than 16 in total, or a player on IR who isn't OUT sees a red banner on My Team. Adds, waiver claims, trades and lineup changes are locked until it drops a player or moves the healthy player off IR (one tap from the banner). Stats still count."],
    ["107","New","A ⚠ shows next to an illegal team in Standings and Power rankings. The commissioner can drop players for any team from its banner."],
    ["108","Fix","Adds, waiver claims and trades can no longer take a team past 13 players off IR. Empty IR spots were being used as extra bench spots."],
    ["109","Change","Daily auto-set skips a team while its roster isn't legal. Waiver claims from an illegal team lose with a reason."]]},
  {v:"1.35",date:"2026-10-25",title:"Hersh's feedback",notes:[
    ["097","Fix","Pick'em: if a pick can't be saved (the league is shared with you as view-only), the pick is taken back and a note says why and what to ask for, instead of the page looking frozen."],
    ["098","Fix","Team names no longer get cut off in Analytics › Games left (a style from the Advanced matchup board was squeezing it), Pick'em and Draft results."],
    ["099","Change","The Hershy view is now an Advanced matchup switch on top of the Matchup scoreboard, instead of a choice in Display."],
    ["100","New","Matchup › Tracker has two more charts: win % after each day and starter games played (with the rest of the week projected)."],
    ["101","New","My Team › Season charts (Charts on phones): categories won each matchup, your league rank in every category by matchup, and each category vs the league average."],
    ["102","Change","Pick'em is now the Fun tab: Pick'em, Records, Wrapped, Trivia and Who had more? (Records moved out of League; Trivia and Who had more? moved out of History)."],
    ["103","New","Records › Superlatives: most and fewest moves, biggest category blowout, biggest FG%/FT% gap, closest category win, most points left on the bench, most games started."],
    ["104","New","A 🌮 next to whoever is last in Standings and Power rankings."],
    ["105","Fix","Phones: going from Analytics or League to Matchup could flip the page into the wide desktop layout (table headers in the middle of lists, cut-off names, the chat bar back) until a reload. The phone layout now stays put."]]},
  {v:"1.34",date:"2026-10-25",title:"History fun tools",notes:[
    ["090","New","Analytics › History › Vs team: type a player to see how he does against every team (former teams marked), pick an Opponent for the full story: last time, average vs them compared with everyone else, by season, best and worst game, every game, plus revenge games. Team + Opponent with no player shows the head-to-head record, scores and who plays best in that matchup; just an Opponent shows who scores the most above their usual against them."],
    ["091","New","My Team › Matchup history: every player who plays that day with his history against that day's opponent (games, points vs his usual, last time). Player cards add a line for his next opponent with a link to the full history."],
    ["092","New","History › Duel (every game two players played against each other, who won each stat), Splits (home/away, back-to-backs and rest, wins/losses, close games, blowouts, month, starter/bench, regular season vs playoffs) and Streaks (longest and active runs of 30-point games, double-doubles and more)."],
    ["093","New","History › On this date (the biggest games on any day since 2021, including players on our rosters) and Milestones (round numbers coming up and season paces, for our rostered players or everyone)."],
    ["094","New","History › Fantasy: defense vs position, the best fantasy weeks since 2021 for our 8 categories, draft hindsight (every pick vs where the player ranks) and your roster's history vs this week's opponents."],
    ["095","New","History › Assists + quarters: who sets a player up and who he sets up, how he shoots by quarter including the 4th and overtime, and his hot zones against any team."],
    ["096","New","History › Trivia of the day (one try, same question for the whole league, a leaderboard with streaks, and a button to share your result in league chat) and Who had more? (pick the player with the higher average and build a streak)."]]},
  {v:"1.33",date:"2026-10-25",title:"Stats table on the Duo",notes:[
    ["089","Change","Two-pane layout (unfolded Duo held wide): My Team and Matchup › Players use the same stats table as phones, with room for every category without sliding. The rail keeps the pickers, team card, mini scoreboard and chat; Matchup's team view shows both teams in one table instead of side by side. Display › Roster style › Cards brings back the cards."]]},
  {v:"1.32",date:"2026-10-24",title:"Stats table on phones",notes:[
    ["085","New","Phones: My Team shows your roster as one stats table like ESPN. The player stays on the left and the stats slide sideways, so all your starters and a totals row fit on one screen. One row of buttons picks the day, Week, Season, Proj or Sched."],
    ["086","New","Phones: Matchup has Score · Players · Tracker. Players shows both teams (or one) in the same table for the picked day or the whole week, with a total for each team."],
    ["087","Change","Phones: the header is shorter and scrolls away, the day strip stays pinned at the top, and chat moves to a button next to the team picker so the chat bar no longer covers the screen. My Team's score line links to Matchup."],
    ["088","New","Display (◐) › Roster style: Stats table or Cards (the earlier layout), saved per login."]]},
  {v:"1.31",date:"2026-10-24",title:"Audit fixes",notes:[
    ["082","Fix","Players: the player comparison is back. Tap + next to players to compare them side by side; the team Compare stays in Analytics only."],
    ["083","Fix","Two-pane layout: table column headers stay at the top of the screen when you scroll, instead of sitting at the bottom."],
    ["084","Fix","Phone Matchup card: long team names are cut short with … so they no longer run into the score."]]},
  {v:"1.30",date:"2026-10-24",title:"Using the Duo's right side",notes:[
    ["078","New","Two-pane layout, My Team: a mini scoreboard in the right rail under your team card, with every category now and projected at the end of the matchup. It updates as you change your lineup."],
    ["079","Change","Two-pane layout: player cards open in the right rail instead of a pop-up, so your roster or list stays usable. Tap another player and the card switches to him."],
    ["080","New","Two-pane layout, Matchup: picking your team or theirs shows both rosters side by side, yours on the left, for the same day."],
    ["081","New","Two-pane layout, player cards for players not on your team: what adding him does to your projected categories this matchup, with the projected result before and after."]]},
  {v:"1.29",date:"2026-10-24",title:"Swipe into the next matchup",notes:[
    ["077","New","My Team: swiping past the last day of a matchup (or tapping › on it) goes to the next matchup's first day; swiping back past the first day goes to the previous matchup's last day."]]},
  {v:"1.28",date:"2026-10-24",title:"More room on the Duo",notes:[
    ["076","Change","Two-pane layout: the page buttons (Schedule/Stats and other sub-tabs, player search, Compact) and League's section icons now sit in the right rail too, so the left side starts straight with your content."]]},
  {v:"1.27",date:"2026-10-24",title:"Two-pane layout for the Duo",notes:[
    ["074","New","On an unfolded foldable held wide (like the iPhone Duo), the app splits in two: your roster, matchup or list on the left with the full height, and a rail on the right with the team and matchup pickers, Refresh, the sections, notes, your team card and chat. Auto picks it; you can also choose Two-pane in Display (◐)."],
    ["075","Fix","The phone day picker on My Team no longer leaves a big gap on wide touch screens."]]},
  {v:"1.26",date:"2026-10-23",title:"Hershy matchup view",notes:[
    ["073","New","Display (◐) › Matchup screen › Hershy: ESPN's category board with a day column on each edge. Opponent's day and week on the left, yours on the right, plain numbers with the leader in bold. The day buttons pick which day the outer columns show (Today to start)."]]},
  {v:"1.25",date:"2026-10-23",title:"Simpler Matchup screen",notes:[
    ["068","Change","Matchup is simpler: the middle Matchup view shows just the scoreboard; tap your team or theirs for players, Rosters/Stats, search and the key. One set of day buttons (with each side's starter counts) replaces the big day strip."],
    ["069","Change","One line per category. Tap a category for makes/attempts, the projection and that category's graph for the week; Scoreboard / Tracker buttons under the team switch flip between the board and the full Tracker graphs. Starter games are one line under the board."],
    ["071","Change","Matchup › Tracker shows this week only (day by day running totals), with a link to Compare for anything longer."],
    ["072","New","Analytics › Compare: pick any team against another team, the league average or their opponent each week, over this week, last week, the last 14 days, the season or your own dates. Shows category totals and per-game rates with who leads, plus a chart per category by day or by week, per period or as a running total."],
    ["070","New","Display (◐) has a Matchup screen choice, saved per login: Simple, or Hershy (a placeholder layout that's coming soon and shows Simple for now)."]]},
  {v:"1.24",date:"2026-10-23",title:"Category board by day",notes:[
    ["066","New","Matchup's category board has day buttons (Week, Tue, Wed …). Pick a day to see both teams' categories for just that day, with projections for games still to play; Week shows the whole matchup. The day strip and the board stay in step."],
    ["067","Change","Removed the Matchup 1 · dates heading above the day strip on Matchup, since the matchup is already shown at the top of the app."]]},
  {v:"1.23",date:"2026-10-23",title:"Matchup team switch",notes:[
    ["065","New","Matchup has an ESPN-style switch under the score: your team · Matchup · their team. Pick a team to see only that team's players, with Stats for one day (the day button next to This week; tap a day in the strip to change it). Matchup in the middle shows the category board and both rosters, as before."]]},
  {v:"1.22",date:"2026-10-23",title:"This season in History",notes:[
    ["064","New","Analytics › History now includes 2026-27 (this season). Each day's box scores and shots are saved once every game that day is final, so it fills in as the season goes. Game logs, Season averages, Shots, box scores and the Game filter all work for it, and All seasons includes it."]]},
  {v:"1.21",date:"2026-10-23",title:"Day stats on My Team",notes:[
    ["063","Fix","My Team › Stats now shows the stats for the picked day (the highlighted day) instead of the whole week. A new day button sits next to This week, Season per game and Projected; tap This week for matchup totals."]]},
  {v:"1.20",date:"2026-10-22",title:"Shot selection history",notes:[
    ["060","New","Analytics › History › Shots: every field goal attempt from 2021-22 to 2025-26 (about 1.17 million shots). Pick a player or team to see a hot-zone or every-shot chart, FG% by zone against the NBA average, distance, shot types, assisted makes and quarter splits. Works with all the History filters."],
    ["061","New","History has a Game filter: pick any game (listed newest first, narrowed by the other filters) to see only its stat lines or its shots. A box score also has Shots in this game and Filter to this game buttons."],
    ["062","Fix","Matchup › Tracker: the team key at the top showed two giant circles instead of small color lines."]]},
  {v:"1.19",date:"2026-10-22",title:"History database",notes:[
    ["059","New","Analytics › History: every NBA box score from 2021-22 to 2025-26 (regular season, play-in, playoffs). Search a player, filter by season, team, opponent, game type and minimum points, switch between game logs and season averages, sort any column, and tap a date for the full box score."]]},
  {v:"1.18",date:"2026-10-22",title:"NBA team colors",notes:[
    ["056","New","Display (◐) › Team colors repaints the app in any NBA team's colors, with a team stripe across the top. Saved for your login, in light and dark mode."],
    ["057","Change","Team colors are bolder: the header and phone tab bar take the team color, and the page, card headers, tables, tabs and chat button are tinted to match."],
    ["058","Change","Team colors now blend as smooth gradients from the team's main color into its second color: header, tab bar, page background, card edges and title bars, buttons and the chat button."]]},
  {v:"1.17",date:"2026-10-22",title:"Lock your picks",notes:[
    ["055","New","Pick'em has an optional Lock picks button so a stray tap can't change your picks. Unlock any time before the matchup starts."]]},
  {v:"1.16",date:"2026-10-22",title:"Pick'em gets its own tab",notes:[
    ["054","Change","Pick'em moved from League to its own tab in the main menu (the bottom bar on phones)."]]},
  {v:"1.15",date:"2026-10-22",title:"Trade finder, Pick'em and the record book",notes:[
    ["051","New","Trade finder: Analytics and League › Trades › Find trades suggest fair 1-for-1 swaps that help your weak categories and the other team's, with Compare and Offer this trade."],
    ["052","New","Pick'em: League › Pick'em lets every manager pick the winner of each matchup before it starts, with a season leaderboard."],
    ["053","New","Records: League › Records has your team's Wrapped cards, team records, best single games and a head-to-head grid for the season."]]},
  {v:"1.14",date:"2026-10-22",title:"Access codes save again",notes:[
    ["050","Fix","League › Settings › Access codes: typing a new code now turns on Save codes (it stayed greyed out, so typed codes couldn't be saved)"],
  ]},
  {v:"1.13",date:"2026-10-22",title:"Counter offers, recent chats first",notes:[
    ["048","New","Counter offers: the team that gets a trade offer can tap Counter (in chat or League › Transactions), change the players and send it back. The original offer closes as Countered"],
    ["049","Change","Chat list: the most recent conversation is at the top; teams you haven't messaged yet are listed below"],
  ]},
  {v:"1.12",date:"2026-10-22",title:"Trades in chat, compare trades",notes:[
    ["046","New","Trades in chat: offers, votes and results show as trade cards with live status. Accept, reject, cancel, vote Pass or Veto, and commissioner approve or veto right from chat"],
    ["047","New","Compare players on any trade: each side's players per game (season or ESPN projection), side totals with the better side in green, and the trade check underneath. Also shown while you build a trade offer"],
  ]},
  {v:"1.11",date:"2026-10-22",title:"% rostered",notes:[
    ["044","New","Players: a sortable Rost % column with each player's ESPN % rostered and its daily change"],
    ["045","Change","Player cards show % rostered on ESPN and its daily change at the top, next to the team"],
  ]},
  {v:"1.10",date:"2026-10-22",title:"One bar for Schedule and Stats",notes:[
    ["043","Change","My Team: the roster card starts with one bar that looks the same on Schedule and Stats (team line, day buttons, then Key and the stat view), so switching tabs only changes the table. The picked day's column is highlighted on Schedule"],
  ]},
  {v:"1.9",date:"2026-10-22",title:"Schedule and Stats match",notes:[
    ["041","Change","My Team › Stats: the day buttons now sit inside the roster card, right under the team name, and the card header shows the same played / left / could start line as Schedule"],
    ["042","Fix","My Team › Schedule: the Season column header no longer gets cut off"],
  ]},
  {v:"1.8",date:"2026-10-22",title:"Day buttons on Stats",notes:[
    ["040","Change","My Team › Stats on computers: the Matchup day cards are replaced by the same day buttons as the Schedule table, each showing how many players start"],
  ]},
  {v:"1.7",date:"2026-10-22",title:"Easier daily lineups",notes:[
    ["037","Change","My Team on computers: the day cards above the roster are gone. Each day column in the roster table is now the day picker, showing how many players start that day; click it to see or set that day's lineup"],
    ["038","Change","Moving a player: every choice shows who has a game that day, the best swaps come first, and swaps are tagged +1 game or Loses a game"],
    ["039","Fix","Roster table: the Slot column was too wide and squeezed Sunday's column"],
  ]},
  {v:"1.6",date:"2026-10-22",title:"Waivers and app-owned settings",notes:[
    ["034","New","Waivers: dropped players wait on waivers, teams put in claims (with an optional drop), and claims run on schedule by waiver priority. Your claims, the priority order and who's on waivers are on the Players tab"],
    ["035","New","League › Settings › Waivers: pick rolling, reverse standings or FAAB bidding, how long players wait, and which days and hour claims run. Starts out matching our ESPN league (rolling, 24 hours, Sundays 8 AM ET)"],
    ["036","Change","The app owns its league settings now. Refresh only brings in games, stats, rosters and player news from ESPN, unless the commissioner picks Copy from ESPN under Where settings come from"],
  ]},
  {v:"1.5",date:"2026-10-22",title:"Display settings and foldables",notes:[
    ["032","New","Display settings (the ◐ button): theme and layout, saved to your login so they follow you to any device"],
    ["033","New","iPhone Duo and other foldables: unfolded, the app uses the touch layout with two columns of player cards; folded, the phone layout"],
  ]},
  {v:"1.4",date:"2026-10-22",title:"Draft board",notes:[
    ["030","Change","Draft results open as a draft board: one column per team, one row per round, colored by position, with your picks outlined"],
    ["031","New","Draft results in the live app: the ESPN draft (130 picks) and every move since are copied in, ready for a switch away from ESPN"],
  ]},
  {v:"1.3",date:"2026-10-22",title:"One Refresh at a time",notes:[
    ["029","Fix","Refresh: pressing it on several phones or computers at once no longer starts several ESPN pulls; the whole league shares one 10-minute cooldown"],
  ]},
  {v:"1.2",date:"2026-10-22",title:"Clearer shot charts",notes:[
    ["028","Fix","Shot charts: shots from the same spot no longer stack on top of each other (a make and a miss showed as a green circle with an X)"],
  ]},
  {v:"1.1",date:"2026-10-22",title:"Shot charts from the score, release notes folders",notes:[
    ["026","Change","Tap a player's score for the day (PTS/REB/AST) on My Team to open that game's shot chart"],
    ["027","Change","Release notes have their own button next to ?, with each version as a folder"],
  ]},
  {v:"1.0",date:"2026-10-22",title:"First release",notes:[
    ["001","New","Dial-pad login: each team has its own 6-digit code, plus one commissioner code"],
    ["002","New","Mirrors our ESPN league: rosters, lineups, team names, categories, roster slots and the matchup schedule"],
    ["003","New","Refresh pulls ESPN box scores, injuries and news for everyone, with a 10-minute cooldown"],
    ["004","New","My Team: lineup board with stats and schedule views for every day of the matchup"],
    ["005","New","Phones: compact roster rows with a week strip showing each player's games"],
    ["006","New","Phones: sticky day picker on My Team that counts who plays and who has no game"],
    ["007","New","Lineup alert when a starter has no game and a bench player could start, with Fix lineup"],
    ["008","New","Matchup: live category board and score for any team and week"],
    ["009","New","Players: search and filters, with add, drop and trade buttons"],
    ["010","New","Rising and Falling on ESPN: players being added and dropped the most"],
    ["011","New","Player cards: health, per-game stats, ESPN news and game log"],
    ["012","New","League: scoreboard, standings with playoff bracket, schedule, transactions and NBA schedule"],
    ["013","New","Injury report for rostered players and the latest ESPN stories"],
    ["014","New","Weekly awards on the scoreboard, posted to league chat when a week ends"],
    ["015","New","Power rankings and rivalries on Standings"],
    ["016","New","Analytics: forecast, heat map, strengths and punts, games left, hot and cold players, hot free agents"],
    ["017","New","Streaming planner: free agents who fit your open slots and help your close categories"],
    ["018","New","Trade check: how a trade moves each category for both teams"],
    ["019","New","Trades with a 48-hour league vote, and a pickup limit per matchup"],
    ["020","New","Draft room with queue and autodraft, plus draft results"],
    ["021","New","League chat and direct messages, with a bigger chat bar on phones"],
    ["022","New","Badges for last season's honors next to team and player names"],
    ["023","New","Animations: sliding sheets and chat, swipe between days, gliding lineup moves, ticking numbers, pull to refresh, confetti for a won week"],
    ["024","New","Shot charts: open a played game to see every shot, with splits by zone and how the game moved your shooting categories"],
    ["025","New","Release notes in Help"],
  ]},
];
const relName=r=>{const [y,m,d]=r.date.split("-");return `FantasyBallerz${m}${d}${y.slice(2)} - ${r.v}`;};
const RELTAG={New:"new",Fix:"fix",Change:"chg"};
// its own window from the folder button next to ?: each version is a folder, opened to list its changes
{const dlg=$("#relDlg"),btn=$("#relBtn"),cur=relName(RELEASES[0]),key="dfRelSeen";
 const fico=`<svg class="fico fc" viewBox="0 0 22 18" aria-hidden="true"><path d="M1 3.5V16a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1H10L8 2H2a1 1 0 0 0-1 1.5z"/></svg><svg class="fico fo" viewBox="0 0 22 18" aria-hidden="true"><path d="M1 3.5V16l3-8.5a1 1 0 0 1 1-.7h16l-3.2 9.5a1 1 0 0 1-1 .7H2M18 6.8V5.5a1 1 0 0 0-1-1H10L8 2H2a1 1 0 0 0-1 1.5"/></svg>`;
 const fmtD=d=>new Date(d+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
 $("#relBody").innerHTML=`<p class="relcur muted">Current version: <b>${esc(cur)}</b></p><ul class="reltree">${RELEASES.map((r,i)=>{
   const groups=[["Fix","Bug fixes"],["New","New features"],["Change","Changes"]].map(([t,l])=>[l,r.notes.filter(x=>x[1]===t)]).filter(g=>g[1].length);
   return `<li><details class="relv"${i?"":" open"}><summary>${fico}<span><b>${esc(relName(r))}</b><small>${fmtD(r.date)} · ${esc(r.title)}</small></span><span class="relcnt">${r.notes.length} ${r.notes.length===1?"change":"changes"}</span></summary>
     <div class="relsub">${r.all?`<p class="muted">This first go-live release includes every feature released so far:</p><ul class="rell">${RELEASES.slice(i+1).map(o=>`<li><span class="relid">${esc(o.v)}</span><span>${esc(o.title)}</span></li>`).join("")}</ul>`:""}${groups.map(([l,ns])=>`<h4>${l}</h4><ul class="rell">${ns.map(([id,t,txt])=>`<li><span class="relid">BUG - ${id}</span><span>${esc(txt)}</span></li>`).join("")}</ul>`).join("")}</div></details></li>`;}).join("")}</ul>`;
 let seen="";try{seen=localStorage.getItem(key)||"";}catch(e){}
 if(btn&&seen!==cur)btn.classList.add("hasnew");
 btn.onclick=()=>{dlg.showModal();$("#relBody").scrollTop=0;btn.classList.remove("hasnew");try{localStorage.setItem(key,cur);}catch(e){}};
 $("#relClose").onclick=()=>dlg.close();dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close();});}
