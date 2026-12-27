// Ordered batting events for one player. Apply filters before deriving streaks.
// Supported results are deliberately limited until the gameplay importer exists.
export function batting(events, filter = {}) {
  const seen = new Set(), games = new Map()
  let ab = 0, hits = 0, walks = 0, hr = 0, bases = 0
  let hitless = 0, longestHitless = 0
  for (const e of events) {
    if (e.practice || Object.entries(filter).some(([k,v]) => e[k] !== v)) continue
    if (!e.id || !e.game) throw Error('Missing event or game ID')
    if (seen.has(e.id)) continue
    seen.add(e.id)
    if (!games.has(e.game)) games.set(e.game, {ab:0,h:0,final:false})
    const g = games.get(e.game)
    if (g.final) throw Error('Event after game ended')
    if (e.result === 'FINAL') { g.final = true; continue }
    if (e.result === 'BB') { walks++; continue }
    const n = ['OUT','1B','2B','3B','HR'].indexOf(e.result)
    if (n < 0) throw Error('Unsupported result ' + e.result)
    ab++; g.ab++
    if (n) {
      hits++; g.h++; bases += n; hitless = 0
      if (n === 4) hr++
    } else longestHitless = Math.max(longestHitless, ++hitless)
  }
  let streak = 0, best = 0
  for (const g of games.values()) {
    if (g.h) best = Math.max(best, ++streak)
    else if (g.final && g.ab) streak = 0
  }
  return {ab,hits,walks,hr,bases,avg:ab ? hits/ab : null,streak,best,hitless,longestHitless}
}
