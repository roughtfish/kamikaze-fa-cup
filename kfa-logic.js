/* Kamikaze Football FA Cup: the scoring rules, shared by the player page (index.html) and the admin console (admin.html).
   Anything that decides points lives here once, so the two pages can never disagree. */
(function () {
  "use strict";
  var VERSION = "2026-11-27b";

  // Chance that a club ranked `a` goes through against one ranked `b` (1 = top of the Premier League, 93 = non-league).
  function chance(a, b, spread) { return 1 / (1 + Math.exp(-(b - a) / spread)); }

  // Cup Winner bonus: steep through the top 13 (+3 for 1st, about +27 for 13th, set from past winners),
  // then rising a little under a point a place to +99 for the bottom of League Two, and +100 for non-league.
  function cupBonus(rank) {
    if (rank >= 93) return 100;
    if (rank <= 13) return Math.round(3 * Math.exp((rank - 1) / 5.5));
    return Math.round(30 + (rank - 14) * 69 / 78);
  }

  // Dark Horse bonus per win, before the round multiplier. Premier League clubs can't be a Dark Horse.
  // Set from past Cups so every choice is worth about the same on average; League Two and non-league get half a point more.
  function darkBonus(rank) {
    if (rank <= 20) return null;
    return Math.round(2 / Math.max(0.95 - 0.0095 * (rank - 21), 0.25)) / 2 + (rank >= 69 ? 0.5 : 0);
  }
  // A Dark Horse win is worth its bonus times this: x1 in Round 3 up to x6 in the Final.
  var DARK_MULT = { r3: 1, r4: 2, r5: 3, qf: 4, sf: 5, f: 6 };

  // The automatic pick for a tie: the higher-ranked team (home if level), or the other if that one is used up.
  // `used` counts how many times each club has been backed; `keyOf` turns a side into its club key.
  function autoChoice(tie, used, max, keyOf) {
    var first = tie.home.rank <= tie.away.rank ? "home" : "away", other = first === "home" ? "away" : "home";
    if ((used[keyOf(tie[first])] || 0) < max) return first;
    if ((used[keyOf(tie[other])] || 0) < max) return other;
    return null;
  }

  // Q, the autopilot: never predicts, takes the automatic pick on every tie.
  // `rounds` is a list in Cup order, each { id, ties: [tie, ...] } with ties in tie order. Uses are counted on every
  // round given; points only where a tie has a winner. Points already include the round multiplier.
  function autopilot(rounds, max, keyOf) {
    var used = {}, out = { points: 0, correct: 0, bestCall: 0, bestGap: 0, bestGapClub: "", rounds: {} };
    rounds.forEach(function (R) {
      var pts = 0, any = false;
      R.ties.forEach(function (T) {
        var ch = autoChoice(T, used, max, keyOf); if (!ch) return;
        var k = keyOf(T[ch]); used[k] = (used[k] || 0) + 1;
        if (T.winner) any = true;
        if (T.winner !== ch) return;
        var p = ch === "home" ? T.ptsHome : T.ptsAway, other = ch === "home" ? "away" : "home", gap = T[ch].rank - T[other].rank;
        pts += p; out.correct++; if (p > out.bestCall) out.bestCall = p;
        if (gap > out.bestGap) { out.bestGap = gap; out.bestGapClub = T[ch].short || T[ch].club || ""; }
      });
      if (any) out.rounds[R.id] = Math.round(pts * 100) / 100;
      out.points += pts;
    });
    out.points = Math.round(out.points * 100) / 100; out.bestCall = Math.round(out.bestCall * 100) / 100;
    return out;
  }

  window.KFA = { VERSION: VERSION, chance: chance, cupBonus: cupBonus, darkBonus: darkBonus, DARK_MULT: DARK_MULT, autoChoice: autoChoice, autopilot: autopilot };
})();
