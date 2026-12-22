// Unboxed Chess rules: chess moves, 60 abilities, 15 boxes and the computer player.
// Squares are 0-63 (row * 8 + column). Side 0 starts on row 0, side 1 on row 7.
// Pieces are never changed in place, so copying a game is cheap.
(function (root) {
  const RAR = {
    C: { name: 'Common', cd: 2, odds: 50, color: '#8fa3ad' },
    R: { name: 'Rare', cd: 3, odds: 25, color: '#2f8fe0' },
    E: { name: 'Epic', cd: 4, odds: 14, color: '#a24fe0' },
    L: { name: 'Legendary', cd: 6, odds: 7, color: '#f0a000' },
    M: { name: 'Mythic', cd: 8, odds: 3, color: '#e8344e' },
    S: { name: 'Special', cd: 10, odds: 1, color: '#12b886' }
  };
  const LUCKY = { L: 70, M: 25, S: 5 };

  // name, price, colour, icon, then abilities: id, icon, name, rarity, kind, settings, what it does
  const BOXES = [
    ['Wooden Box', 100, '#b9773f', '🪵', [
      ['splinter', '🏹', 'Splinter Shot', 'C', 'zap', { range: 2, only: 'p' }, 'Knock out a pawn up to 2 squares away.'],
      ['fence', '🚧', 'Fence Post', 'R', 'wall', { range: 4, turns: 3 }, 'Put a wall on an empty square for 3 turns.'],
      ['rooksac', '🏰', 'The Rook Sacrifice', 'L', 'sac', { range: 7, piece: 'r' }, 'AND HE SACRIFICES THE ROOK! It takes any one enemy with it.']]],
    ['Fruit Box', 100, '#f2b705', '🍌', [
      ['banana', '🍌', 'Banana Peel', 'C', 'slip', { range: 4 }, 'An enemy slips one square sideways.'],
      ['juice', '🧃', 'Juice Boost', 'R', 'moveas', { as: 'n' }, 'This piece jumps like a knight, just once.'],
      ['melon', '🍉', 'Watermelon Smash', 'L', 'blast', { range: 3, shape: 'plus' }, 'Splat! Hits a plus shape up to 3 squares away.']]],
    ['Candy Box', 150, '#ff7eb6', '🍭', [
      ['gum', '🍬', 'Sticky Gum', 'C', 'freeze', { range: 4, turns: 1, rad: 0 }, 'An enemy is stuck for 1 turn.'],
      ['sugar', '🍭', 'Sugar Rush', 'R', 'moveas', { as: 'q', range: 2 }, 'Zoom up to 2 squares in any direction.'],
      ['jaw', '🔴', 'Jawbreaker', 'L', 'zap', { range: 4, only: 'pnbr' }, 'Knock out anything but a queen or king, up to 4 away.']]],
    ['Farm Box', 150, '#c8442f', '🐔', [
      ['chicken', '🐔', 'Chicken Kick', 'C', 'push', { range: 2, dist: 1 }, 'Kick an enemy 1 square away.'],
      ['party', '🎉', 'Pawn Party', 'R', 'revive', { types: 'p' }, 'Bring back one of your lost pawns.'],
      ['tractor', '🚜', 'Runaway Tractor', 'L', 'beam', { dirs: 'fwd', range: 4, max: 3 }, 'Drives straight ahead and flattens up to 3 enemies.']]],
    ['Snow Box', 200, '#8fd6f2', '⛄', [
      ['snowball', '❄️', 'Snowball', 'C', 'push', { range: 4, dist: 1 }, 'Bonk! Push an enemy back from up to 4 away.'],
      ['freeze', '🧊', 'Deep Freeze', 'E', 'freeze', { range: 5, turns: 2, rad: 0 }, 'An enemy is frozen for 2 turns.'],
      ['avalanche', '🏔️', 'Avalanche', 'L', 'freeze', { range: 5, turns: 2, rad: 1 }, 'Freeze a whole 3 by 3 area for 2 turns.']]],
    ['Ocean Box', 250, '#1487c9', '🐙', [
      ['bubble', '🫧', 'Bubble', 'C', 'shield', { range: 2, turns: 1 }, 'A friend nearby cannot be hurt for 1 turn.'],
      ['splash', '💦', 'Splash', 'R', 'burst', { dist: 1 }, 'Push away every enemy that is touching you.'],
      ['octopus', '🐙', 'Octopus Grab', 'E', 'pull', { range: 6 }, 'Drag an enemy over until it is next to you.'],
      ['tidal', '🌊', 'Tidal Wave', 'M', 'wave', {}, 'Push EVERY enemy back one square, if there is room.']]],
    ['Jungle Box', 300, '#3a9a3f', '🐒', [
      ['vine', '🌿', 'Vine Swing', 'C', 'tele', { range: 2 }, 'Swing to an empty square up to 2 away.'],
      ['mswap', '🐒', 'Monkey Swap', 'R', 'swap', { who: 'mine' }, 'Trade places with any of your pieces.'],
      ['pit', '🕳️', 'Pit Trap', 'E', 'trap', { range: 4, wide: 0 }, 'Dig a hole. The next enemy to land there falls in.'],
      ['tiger', '🐯', 'Tiger Pounce', 'L', 'moveas', { as: 'q', range: 4 }, 'Pounce up to 4 squares like a queen.']]],
    ['Castle Box', 350, '#7d8597', '🏰', [
      ['stone', '🧱', 'Stone Wall', 'C', 'wall', { range: 2, turns: 2 }, 'Put a wall nearby for 2 turns.'],
      ['armor', '🛡️', 'Shiny Armor', 'R', 'shield', { range: 3, turns: 2 }, 'A friend cannot be hurt for 2 turns.'],
      ['catapult', '🪨', 'Catapult', 'E', 'zap', { range: 3, only: 'pnb' }, 'Knock out a pawn, knight or bishop up to 3 away.'],
      ['rescue', '👑', 'Royal Rescue', 'L', 'revive', { types: 'rbn' }, 'Bring back your best lost rook, bishop or knight.']]],
    ['Spooky Box', 400, '#6b3fa0', '🎃', [
      ['boo', '👻', 'Boo!', 'C', 'push', { range: 3, dist: 2 }, 'Scare an enemy 2 squares away.'],
      ['ghost', '🌫️', 'Ghost Walk', 'R', 'tele', { range: 4 }, 'Float to an empty square up to 4 away.'],
      ['zombie', '🧟', 'Zombie Pawn', 'E', 'convert', { range: 3 }, 'An enemy pawn joins YOUR team.'],
      ['hex', '🎃', 'Pumpkin Hex', 'M', 'demote', { range: 6 }, 'Turn an enemy piece into a pawn. Even a queen!']]],
    ['Robot Box', 450, '#3f5a73', '🤖', [
      ['circuit', '🔌', 'Short Circuit', 'C', 'jam', { n: 1 }, 'Every enemy ability has to wait 1 more turn.'],
      ['turbo', '🥾', 'Turbo Boots', 'R', 'moveas', { as: 'r', range: 5 }, 'Zoom like a rook, up to 5 squares.'],
      ['chip', '💾', 'Upgrade Chip', 'E', 'promote', { to: 'n', row: 2 }, 'Turn one of your pawns that has moved up into a knight.'],
      ['laser', '🔺', 'Laser Grid', 'L', 'beam', { dirs: 'diag', range: 7, max: 2 }, 'A diagonal laser that hits up to 2 enemies.']]],
    ['Dino Box', 550, '#7a9a2e', '🦖', [
      ['stomp', '🦶', 'Dino Stomp', 'C', 'zap', { range: 1, only: 'pnb' }, 'Squash a pawn, knight or bishop right next to you.'],
      ['egg', '🥚', 'Dino Egg', 'R', 'spawn', {}, 'Hatch a brand new pawn next to this piece.'],
      ['tail', '🦕', 'Tail Whip', 'E', 'burst', { dist: 2 }, 'Launch every enemy touching you 2 squares away.'],
      ['raptor', '🦖', 'Raptor Dash', 'L', 'moveas', { as: 'q' }, 'Dash like a queen, as far as you want.'],
      ['meteor', '☄️', 'Meteor', 'M', 'blast', { range: 5, shape: 'square' }, 'KABOOM! Hits a whole 3 by 3 area.']]],
    ['Pirate Box', 650, '#a8323e', '🏴‍☠️', [
      ['bottle', '🍾', 'Message in a Bottle', 'C', 'skip', { n: 1 }, 'All your other abilities get ready 1 turn sooner.'],
      ['hook', '🪝', 'Grappling Hook', 'R', 'pull', { range: 4 }, 'Hook an enemy and drag it next to you.'],
      ['cannon', '💣', 'Cannonball', 'E', 'beam', { dirs: 'str', range: 5, max: 1 }, 'Fires in a straight line and hits the first enemy.'],
      ['plank', '🏴‍☠️', 'Walk the Plank', 'L', 'zap', { range: 7, only: 'pnbrqk', edge: true }, 'Any enemy on the side edge of the board goes overboard.'],
      ['kraken', '🦑', 'Kraken', 'M', 'freeze', { range: 7, turns: 3, rad: 1 }, 'Tentacles hold a 3 by 3 area for 3 turns.']]],
    ['Volcano Box', 750, '#e2571e', '🌋', [
      ['potato', '🥔', 'Hot Potato', 'C', 'slip', { range: 7 }, 'An enemy anywhere hops one square sideways.'],
      ['smoke', '💨', 'Smoke Cloud', 'R', 'freeze', { range: 3, turns: 1, rad: 1 }, 'Everyone in a 3 by 3 area is stuck for 1 turn.'],
      ['lava', '🔥', 'Lava Pool', 'E', 'trap', { range: 4, wide: 1 }, 'Make a pool of 3 lava squares. Enemies who land there melt.'],
      ['fireball', '🎇', 'Fireball', 'L', 'blast', { range: 5, shape: 'plus' }, 'Hits a plus shape up to 5 squares away.'],
      ['erupt', '🌋', 'Eruption', 'M', 'rain', { n: 3 }, 'Lava rocks hit 3 random enemies.']]],
    ['Space Box', 900, '#27348b', '🚀', [
      ['moon', '🌙', 'Moon Hop', 'C', 'tele', { range: 3 }, 'Bounce to an empty square up to 3 away.'],
      ['worm', '🌀', 'Wormhole', 'R', 'swap', { who: 'enemy' }, 'Trade places with an enemy piece.'],
      ['ufo', '🛸', 'Alien Abduction', 'L', 'zap', { range: 7, only: 'pnbr' }, 'Beam up any enemy except a queen or king.'],
      ['bluebeam', '🔵', 'Mega Blue Beam', 'M', 'beam', { dirs: 'all', range: 7, max: 7 }, 'A GIANT BLUE BEAM wipes out every enemy in a line!'],
      ['blackhole', '⚫', 'Black Hole', 'S', 'blast', { range: 6, shape: 'huge', all: true }, 'Swallows a 5 by 5 area. Careful, your own pieces too!']]],
    ['Golden Box', 1000, '#e0a100', '🏆', [
      ['coin', '🪙', 'Lucky Coin', 'C', 'skip', { n: 2 }, 'All your other abilities get ready 2 turns sooner.'],
      ['gshield', '✨', 'Golden Shield', 'R', 'shield', { range: 7, turns: 3 }, 'Any friend cannot be hurt for 3 turns.'],
      ['crown', '👸', 'Crown of Queens', 'L', 'promote', { to: 'q', row: 4 }, 'A pawn past the middle becomes a QUEEN.'],
      ['time', '⏰', 'Time Machine', 'M', 'revive', { types: 'qrbnp' }, 'Bring back your best lost piece. Even your queen!'],
      ['storm', '⛈️', 'Checkmate Storm', 'S', 'rain', { n: 5 }, 'Lightning strikes 5 random enemies!']]]
  ].map(([name, price, color, icon, list], i) => ({
    i, name, price, color, icon,
    items: list.map(([id, ic, n, rar, kind, p, desc]) => ({ id, icon: ic, name: n, rar, kind, p, desc, box: i, color }))
  }));
  const AB = {};
  BOXES.forEach(b => b.items.forEach(a => { AB[a.id] = a; }));

  function odds(box, lucky) {
    const w = box.items.map(a => lucky ? (LUCKY[a.rar] || 0) : RAR[a.rar].odds);
    const sum = w.reduce((x, y) => x + y, 0);
    return w.map(x => x / sum * 100);
  }
  function openBox(box, lucky, rnd = Math.random) {
    const o = odds(box, lucky); let x = rnd() * 100;
    for (let i = 0; i < o.length; i++) { if (o[i] > 0 && x < o[i]) return box.items[i]; x -= o[i]; }
    return box.items[o.findIndex(v => v > 0)];
  }

  const STR = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIA = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ALL = STR.concat(DIA);
  const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  const R = s => s >> 3, C = s => s & 7, on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8, home = c => c ? 7 : 0;
  const dist = (a, b) => Math.max(Math.abs(R(a) - R(b)), Math.abs(C(a) - C(b)));
  const VAL = { p: 100, n: 310, b: 320, r: 500, q: 900, k: 20000, x: 0 };
  let nid = 1;
  // Dice that live inside the game, so two players online always roll the same thing.
  const rnd = S => { S.rng = (Math.imul(S.rng, 1664525) + 1013904223) >>> 0; return S.rng / 4294967296; };

  function newGame(load0, load1, seed = Math.random() * 4294967296) {
    const b = Array(64).fill(null), back = 'rnbqkbnr';
    for (let c = 0; c < 8; c++) {
      b[c] = { id: nid++, t: back[c], c: 0 }; b[8 + c] = { id: nid++, t: 'p', c: 0 };
      b[48 + c] = { id: nid++, t: 'p', c: 1 }; b[56 + c] = { id: nid++, t: back[c], c: 1 };
    }
    const S = { b, turn: 0, dead: [[], []], cd: [{}, {}], traps: [], ep: -1, load: [load0, load1], n: 0, rng: seed >>> 0 };
    // Every ability starts on cooldown, so nobody loses on the first turn.
    [0, 1].forEach(c => each(S.load[c], (key, a) => { S.cd[c][key] = RAR[a.rar].cd; }));
    return S;
  }
  function each(load, f) { for (const t of 'pnbrqk') (load[t] || []).forEach((id, i) => { if (id && AB[id]) f(t + i, AB[id], t); }); }
  const clone = S => ({ ...S, b: S.b.slice(), dead: [S.dead[0].slice(), S.dead[1].slice()], cd: [{ ...S.cd[0] }, { ...S.cd[1] }], traps: S.traps.slice() });
  const king = (S, c) => S.b.findIndex(p => p && p.t === 'k' && p.c === c);

  function kill(S, s) { const p = S.b[s]; if (!p) return; if (p.c < 2 && p.t !== 'k') S.dead[p.c].push(p.t); S.b[s] = null; }
  function land(S, s) {
    const p = S.b[s]; if (!p) return;
    const i = S.traps.findIndex(t => t.s === s && t.c !== p.c);
    if (i >= 0 && !p.s) { S.traps.splice(i, 1); kill(S, s); }
  }
  function put(S, from, to) { const p = S.b[from]; S.b[from] = null; S.b[to] = { ...p, m: 1 }; land(S, to); }

  function pseudo(S, s, as, range = 8) {
    const p = S.b[s], out = []; if (!p || p.c > 1 || p.f) return out;
    const t = as || p.t, r = R(s), c = C(s), dir = p.c ? -1 : 1;
    const can = to => { const q = S.b[to]; return !q || (q.c === 1 - p.c && !q.s); };
    if (t === 'p') {
      let r1 = r + dir;
      if (on(r1, c) && !S.b[r1 * 8 + c]) {
        out.push({ f: s, t: r1 * 8 + c });
        if (r === (p.c ? 6 : 1) && !S.b[(r1 + dir) * 8 + c]) out.push({ f: s, t: (r1 + dir) * 8 + c, dbl: 1 });
      }
      for (const d of [-1, 1]) if (on(r1, c + d)) {
        const to = r1 * 8 + c + d, q = S.b[to];
        if (q && q.c === 1 - p.c && !q.s) out.push({ f: s, t: to, cap: 1 });
        else if (!q && to === S.ep) { const v = S.b[r * 8 + c + d]; if (v && v.t === 'p' && v.c === 1 - p.c && !v.s) out.push({ f: s, t: to, cap: 1, ep: r * 8 + c + d }); }
      }
    } else if (t === 'n' || t === 'k') {
      for (const [a, b] of t === 'n' ? KN : ALL) if (on(r + a, c + b)) { const to = (r + a) * 8 + c + b; if (can(to)) out.push({ f: s, t: to, cap: S.b[to] ? 1 : 0 }); }
      if (t === 'k' && !as && !p.m && c === 4 && r === home(p.c)) for (const [rc, step] of [[7, 1], [0, -1]]) {
        const k = S.b[r * 8 + rc]; if (!k || k.t !== 'r' || k.m || k.c !== p.c || k.f) continue;
        let ok = true; for (let x = c + step; x !== rc; x += step) if (S.b[r * 8 + x]) ok = false;
        if (ok) out.push({ f: s, t: r * 8 + c + 2 * step, castle: [r * 8 + rc, r * 8 + c + step] });
      }
    } else for (const [a, b] of t === 'b' ? DIA : t === 'r' ? STR : ALL) for (let i = 1; i <= range; i++) {
      if (!on(r + a * i, c + b * i)) break; const to = (r + a * i) * 8 + c + b * i;
      if (can(to)) out.push({ f: s, t: to, cap: S.b[to] ? 1 : 0 });
      if (S.b[to]) break;
    }
    return out;
  }
  function attacked(S, s, by) {
    for (let i = 0; i < 64; i++) {
      const p = S.b[i]; if (!p || p.c !== by || p.f) continue;
      const dr = R(s) - R(i), dc = C(s) - C(i), a = Math.abs(dr), b = Math.abs(dc);
      if (p.t === 'p') { if (dr === (by ? -1 : 1) && b === 1) return true; continue; }
      if (p.t === 'n') { if (a * b === 2) return true; continue; }
      if (p.t === 'k') { if (Math.max(a, b) === 1) return true; continue; }
      const st = a === 0 || b === 0, di = a === b; if (!(st || di) || i === s) continue;
      if ((p.t === 'r' && !st) || (p.t === 'b' && !di)) continue;
      const sr = Math.sign(dr), sc = Math.sign(dc); let x = i + sr * 8 + sc;
      while (x !== s && !S.b[x]) x += sr * 8 + sc;
      if (x === s) return true;
    }
    return false;
  }
  const inCheck = (S, c) => { const k = king(S, c); return k >= 0 && !S.b[k].s && attacked(S, k, 1 - c); };

  function applyMove(S, m) {
    const p = S.b[m.f];
    if (m.ep !== undefined) kill(S, m.ep);
    if (S.b[m.t]) kill(S, m.t);
    put(S, m.f, m.t); if (m.castle) put(S, m.castle[0], m.castle[1]);
    const q = S.b[m.t]; if (q && q.t === 'p' && R(m.t) === home(1 - q.c)) S.b[m.t] = { ...q, t: 'q' };
    S.ep = m.dbl ? (m.f + m.t) / 2 : -1;
    endTurn(S, p.c);
  }
  function endTurn(S, c) {
    for (let i = 0; i < 64; i++) {
      const p = S.b[i]; if (!p) continue;
      if (p.t === 'x') { S.b[i] = p.ttl > 1 ? { ...p, ttl: p.ttl - 1 } : null; continue; }
      if (p.c === c && p.f) S.b[i] = { ...p, f: p.f - 1 };
      else if (p.c !== c && p.s) S.b[i] = { ...p, s: p.s - 1 };
    }
    for (const k in S.cd[c]) if (S.cd[c][k] > 0) S.cd[c][k]--;
    S.turn = 1 - c; S.n++;
  }
  function legal(S, s) {
    const p = S.b[s]; if (!p || p.c !== S.turn) return [];
    return pseudo(S, s).filter(m => {
      const q = S.b[m.t]; if (q && q.t === 'k') return true;
      if (m.castle && (inCheck(S, p.c) || attacked(S, m.castle[1], 1 - p.c))) return false;
      const T = clone(S); applyMove(T, m);
      return king(T, p.c) >= 0 && !inCheck(T, p.c);
    });
  }
  function allLegal(S) { const o = []; for (let i = 0; i < 64; i++) if (S.b[i] && S.b[i].c === S.turn) o.push(...legal(S, i)); return o; }

  // ---- abilities ----
  const foe = (S, c, s) => S.b[s] && S.b[s].c === 1 - c && !S.b[s].s;
  // The back row is safe from every ability that knocks pieces out.
  const hit = (S, c, s) => foe(S, c, s) && R(s) !== home(1 - c);
  const list = f => { const o = []; for (let i = 0; i < 64; i++) if (f(i)) o.push(i); return o; };
  const area = (t, shape) => list(i => shape === 'plus' ? Math.abs(R(i) - R(t)) + Math.abs(C(i) - C(t)) <= 1 : dist(i, t) <= (shape === 'huge' ? 2 : 1));
  const dirs = (d, c) => d === 'fwd' ? [[c ? -1 : 1, 0]] : d === 'str' ? STR : d === 'diag' ? DIA : ALL;
  function ray(s, d, range) { const o = []; for (let i = 1; i <= range; i++) { const r = R(s) + d[0] * i, c = C(s) + d[1] * i; if (!on(r, c)) break; o.push(r * 8 + c); } return o; }
  function shove(S, s, d, n) { let at = s; for (let i = 0; i < n; i++) { const r = R(at) + d[0], c = C(at) + d[1]; if (!on(r, c) || S.b[r * 8 + c] || (S.b[s].t === 'p' && r % 7 === 0)) break; at = r * 8 + c; } if (at !== s) put(S, s, at); return at; }
  const away = (a, b) => [Math.sign(R(b) - R(a)), Math.sign(C(b) - C(a))];
  const room = (S, s, d) => on(R(s) + d[0], C(s) + d[1]) && !S.b[(R(s) + d[0]) * 8 + C(s) + d[1]] && !(S.b[s].t === 'p' && (R(s) + d[0]) % 7 === 0);
  const lostBest = (S, c, types) => [...types].find(t => S.dead[c].includes(t));
  const spots = (S, c) => { const h = home(c), n = c ? 6 : 1; return list(i => (R(i) === h || R(i) === n) && !S.b[i]); };
  const slipTo = (S, s) => [[0, 1], [0, -1]].filter(d => room(S, s, d));
  const KIND = {
    zap: { t: (S, c, s, p) => list(i => hit(S, c, i) && dist(s, i) <= p.range && p.only.includes(S.b[i].t) && (!p.edge || C(i) % 7 === 0)), run: (S, c, s, t) => kill(S, t) },
    beam: {
      t: (S, c, s, p) => dirs(p.dirs, c).flatMap(d => ray(s, d, p.range).filter(i => hit(S, c, i)).slice(0, p.max)),
      run: (S, c, s, t, p) => ray(s, away(s, t), p.range).filter(i => hit(S, c, i)).slice(0, p.max).forEach(i => kill(S, i))
    },
    blast: {
      t: (S, c, s, p) => list(i => dist(s, i) <= p.range && area(i, p.shape).some(j => hit(S, c, j))),
      run: (S, c, s, t, p) => area(t, p.shape).forEach(i => { const q = S.b[i]; if (hit(S, c, i) || (p.all && q && q.c === c && !q.s && q.t !== 'k' && R(i) !== home(c))) kill(S, i); })
    },
    rain: { t: (S, c, s) => list(i => hit(S, c, i)).length ? [s] : [], run: (S, c, s, t, p) => { for (let n = 0; n < p.n; n++) { const l = list(i => hit(S, c, i)); if (l.length) kill(S, l[rnd(S) * l.length | 0]); } } },
    sac: { t: (S, c, s, p) => list(i => hit(S, c, i)), run: (S, c, s, t) => { kill(S, s); kill(S, t); } },
    freeze: {
      t: (S, c, s, p) => list(i => dist(s, i) <= p.range && (p.rad ? area(i, 'square').some(j => foe(S, c, j)) : foe(S, c, i))),
      run: (S, c, s, t, p) => (p.rad ? area(t, 'square') : [t]).forEach(i => { if (foe(S, c, i)) S.b[i] = { ...S.b[i], f: Math.max(S.b[i].f || 0, p.turns) }; })
    },
    slip: { t: (S, c, s, p) => list(i => foe(S, c, i) && dist(s, i) <= p.range && slipTo(S, i).length), run: (S, c, s, t) => { const o = slipTo(S, t); shove(S, t, o[rnd(S) * o.length | 0], 1); } },
    push: { t: (S, c, s, p) => list(i => foe(S, c, i) && dist(s, i) <= p.range && room(S, i, away(s, i))), run: (S, c, s, t, p) => shove(S, t, away(s, t), p.dist) },
    burst: { t: (S, c, s) => list(i => i !== s && dist(s, i) === 1 && foe(S, c, i) && room(S, i, away(s, i))).length ? [s] : [], run: (S, c, s, t, p) => list(i => dist(s, i) === 1 && foe(S, c, i)).forEach(i => shove(S, i, away(s, i), p.dist)) },
    wave: {
      t: (S, c, s) => list(i => foe(S, c, i) && room(S, i, [c ? -1 : 1, 0])).length ? [s] : [],
      run: (S, c) => { const d = [c ? -1 : 1, 0], l = list(i => foe(S, c, i)); if (!c) l.reverse(); l.forEach(i => shove(S, i, d, 1)); }
    },
    pull: {
      t: (S, c, s, p) => list(i => foe(S, c, i) && S.b[i].t !== 'k' && dist(s, i) > 1 && dist(s, i) <= p.range && list(j => dist(s, j) === 1 && !S.b[j] && !(S.b[i].t === 'p' && R(j) % 7 === 0)).length),
      run: (S, c, s, t) => { const o = list(j => dist(s, j) === 1 && !S.b[j] && !(S.b[t].t === 'p' && R(j) % 7 === 0)).sort((a, b) => Math.hypot(R(a) - R(t), C(a) - C(t)) - Math.hypot(R(b) - R(t), C(b) - C(t))); put(S, t, o[0]); }
    },
    swap: {
      t: (S, c, s, p) => list(i => i !== s && (p.who === 'mine' ? S.b[i] && S.b[i].c === c && okRow(S, s, i) : hit(S, c, i) && S.b[i].t !== 'k' && S.b[s].t !== 'k' && okRow(S, s, i))),
      run: (S, c, s, t) => { const a = S.b[s], b = S.b[t]; S.b[s] = { ...b, m: 1 }; S.b[t] = { ...a, m: 1 }; land(S, s); land(S, t); }
    },
    tele: { t: (S, c, s, p) => list(i => !S.b[i] && dist(s, i) <= p.range && okRow(S, s, i)), run: (S, c, s, t) => put(S, s, t) },
    moveas: { t: (S, c, s, p) => pseudo(S, s, p.as, p.range).map(m => m.t).filter(i => (!S.b[i] || hit(S, c, i)) && okRow(S, s, i)), run: (S, c, s, t) => { if (S.b[t]) kill(S, t); put(S, s, t); } },
    revive: { t: (S, c, s, p) => lostBest(S, c, p.types) ? spots(S, c).filter(i => lostBest(S, c, p.types) !== 'p' || R(i) !== home(c)) : [], run: (S, c, s, t, p) => { const x = lostBest(S, c, p.types); S.dead[c].splice(S.dead[c].indexOf(x), 1); S.b[t] = { id: nid++, t: x, c, m: 1 }; land(S, t); } },
    spawn: { t: (S, c, s) => list(i => dist(s, i) === 1 && !S.b[i] && R(i) % 7 !== 0), run: (S, c, s, t) => { S.b[t] = { id: nid++, t: 'p', c, m: 1 }; land(S, t); } },
    shield: { t: (S, c, s, p) => list(i => S.b[i] && S.b[i].c === c && dist(s, i) <= p.range), run: (S, c, s, t, p) => { S.b[t] = { ...S.b[t], s: p.turns }; } },
    promote: { t: (S, c, s, p) => list(i => S.b[i] && S.b[i].c === c && S.b[i].t === 'p' && (c ? 7 - R(i) : R(i)) >= p.row), run: (S, c, s, t, p) => { S.b[t] = { ...S.b[t], t: p.to }; } },
    demote: { t: (S, c, s, p) => list(i => hit(S, c, i) && 'nbrq'.includes(S.b[i].t) && dist(s, i) <= p.range && R(i) % 7 !== 0), run: (S, c, s, t) => { S.b[t] = { ...S.b[t], t: 'p' }; } },
    convert: { t: (S, c, s, p) => list(i => hit(S, c, i) && S.b[i].t === 'p' && dist(s, i) <= p.range && R(i) % 7 !== 0), run: (S, c, s, t) => { S.b[t] = { ...S.b[t], c, f: 0 }; } },
    skip: { t: (S, c, s) => Object.values(S.cd[c]).some(v => v > 0) ? [s] : [], run: (S, c, s, t, p) => { for (const k in S.cd[c]) S.cd[c][k] = Math.max(0, S.cd[c][k] - p.n); } },
    jam: { t: (S, c, s) => Object.keys(S.cd[1 - c]).length ? [s] : [], run: (S, c, s, t, p) => { for (const k in S.cd[1 - c]) S.cd[1 - c][k] += p.n; } },
    wall: { t: (S, c, s, p) => list(i => !S.b[i] && dist(s, i) <= p.range), run: (S, c, s, t, p) => { S.b[t] = { id: nid++, t: 'x', c: 2, ttl: p.turns * 2 + 1 }; } },
    trap: {
      t: (S, c, s, p) => list(i => !S.b[i] && dist(s, i) <= p.range && !S.traps.some(x => x.s === i)),
      run: (S, c, s, t, p) => list(i => R(i) === R(t) && Math.abs(C(i) - C(t)) <= p.wide && !S.b[i] && !S.traps.some(x => x.s === i)).forEach(i => S.traps.push({ s: i, c, lava: p.wide }))
    }
  };
  // Pawns may not be teleported onto the first or last row.
  function okRow(S, s, i) { const a = S.b[s], b = S.b[i]; return !(a && a.t === 'p' && R(i) % 7 === 0) && !(b && b.t === 'p' && R(s) % 7 === 0); }

  function targets(S, s, id) {
    const p = S.b[s], a = AB[id]; if (!p || !a || p.c > 1 || p.f || (a.p.piece && a.p.piece !== p.t)) return [];
    return [...new Set(KIND[a.kind].t(S, p.c, s, a.p))];
  }
  function useAbility(S, s, slot, t) {
    const p = S.b[s], key = p.t + slot, a = AB[S.load[p.c][p.t][slot]];
    KIND[a.kind].run(S, p.c, s, t, a.p);
    S.cd[p.c][key] = RAR[a.rar].cd + 1; S.ep = -1;
    endTurn(S, p.c);
    return a;
  }
  function options(S) {
    const o = [];
    for (let s = 0; s < 64; s++) {
      const p = S.b[s]; if (!p || p.c !== S.turn || p.f) continue;
      (S.load[p.c][p.t] || []).forEach((id, slot) => { if (id && !S.cd[p.c][p.t + slot]) targets(S, s, id).forEach(t => o.push({ s, slot, t, id })); });
    }
    return o;
  }
  // null while playing, otherwise { w: 0, 1 or -1 for a tie, why }
  function result(S) {
    if (king(S, 1) < 0) return { w: 0, why: 'king' };
    if (king(S, 0) < 0) return { w: 1, why: 'king' };
    if (S.b.filter(p => p && p.c < 2).length === 2) return { w: -1, why: 'Only kings are left' };
    if (S.n > 400) return { w: -1, why: 'That was a super long game' };
    if (allLegal(S).length || options(S).length) return null;
    return inCheck(S, S.turn) ? { w: 1 - S.turn, why: 'mate' } : { w: -1, why: 'Nobody can move' };
  }

  // ---- computer player ----
  function score(S) {
    let v = 0;
    for (let i = 0; i < 64; i++) {
      const p = S.b[i]; if (!p || p.c > 1) continue;
      const adv = p.c ? 7 - R(i) : R(i), mid = 3.5 - Math.max(Math.abs(R(i) - 3.5), Math.abs(C(i) - 3.5));
      let x = VAL[p.t] + (p.t === 'p' ? adv * adv * 1.5 + mid * 4 : p.t === 'k' ? -adv * 14 : mid * 7);
      if (p.f) x -= Math.min(60, VAL[p.t] * .12) * p.f; if (p.s) x += 12;
      v += p.c ? -x : x;
    }
    return S.turn ? -v : v;
  }
  function moves(S, capsOnly) {
    const o = [];
    for (let i = 0; i < 64; i++) if (S.b[i] && S.b[i].c === S.turn) for (const m of pseudo(S, i)) if (!m.castle && (!capsOnly || m.cap)) { m.v = m.cap ? VAL[(S.b[m.t] || { t: 'p' }).t] * 10 - VAL[S.b[i].t] : 0; o.push(m); }
    return o.sort((a, b) => b.v - a.v);
  }
  function search(S, d, a, b) {
    if (king(S, S.turn) < 0) return -30000 - d;
    if (d <= 0) { const v = score(S); if (d <= -3 || v >= b) return v; if (v > a) a = v; }
    for (const m of moves(S, d <= 0)) {
      const T = clone(S); applyMove(T, m);
      const v = -search(T, d - 1, -b, -a);
      if (v >= b) return v; if (v > a) a = v;
    }
    return a;
  }
  // level 0 easy, 1 medium, 2 hard
  function think(S, level) {
    S = clone(S); S.rng = Math.random() * 4294967296 >>> 0; // no peeking at the dice
    const d = [0, 1, 2][level], noise = [160, 30, 4][level]; let best = null, bv = -1e9;
    const few = S.b.filter(p => p && p.c === 1 - S.turn).length < 5;
    const consider = (T, act) => {
      let v = -search(T, d, -1e6, 1e6) + Math.random() * noise;
      if (few) { const e = result(T); if (e) v = e.w < 0 ? -300 : 1e6; } // finish the game, don't tie it
      if (v > bv) { bv = v; best = act; } };
    const L = allLegal(S), O = options(S);
    for (const m of L) { const T = clone(S); applyMove(T, m); consider(T, { move: m }); }
    const cand = O.map(o => { const T = clone(S); useAbility(T, o.s, o.slot, o.t); return { o, T, v: -score(T) + Math.random() * 20 }; }).sort((x, y) => y.v - x.v).slice(0, level === 2 ? 10 : 6);
    if (level > 0 || Math.random() < .45 || !L.length) for (const x of cand) consider(x.T, { ability: x.o });
    return best;
  }
  function botLoad(level) {
    const ids = Object.keys(AB), ok = [['C', 'R'], ['C', 'R', 'E', 'L'], ['R', 'E', 'L', 'M']][level], used = {}, L = {};
    for (const t of 'pnbrqk') {
      L[t] = [null, null];
      for (let i = 0; i < (level ? 2 : 1); i++) {
        const o = ids.filter(id => !used[id] && ok.includes(AB[id].rar) && (!AB[id].p.piece || AB[id].p.piece === t));
        const id = o[Math.random() * o.length | 0]; used[id] = 1; L[t][i] = id;
      }
    }
    return L;
  }
  // Checks something another player sent before it is allowed into the game.
  function check(S, a) {
    if (!a || a.n !== S.n) return null; const i = x => Number.isInteger(x) && x >= 0 && x < 64;
    if (a.k === 'm' && i(a.f) && i(a.t)) { const m = legal(S, a.f).find(m => m.t === a.t); return m ? { move: m } : null; }
    if (a.k === 'a' && i(a.s) && i(a.t) && (a.i === 0 || a.i === 1)) { const o = options(S).find(o => o.s === a.s && o.slot === a.i && o.t === a.t); return o ? { ability: o } : null; }
    return null;
  }
  function cleanLoad(L) {
    const used = {}, o = {};
    for (const t of 'pnbrqk') o[t] = [0, 1].map(i => { const id = L && Array.isArray(L[t]) ? L[t][i] : null; if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(AB, id) || used[id] || (AB[id].p.piece && AB[id].p.piece !== t)) return null; used[id] = 1; return id; });
    return o;
  }
  function nuke(S, c) { for (let i = 0; i < 64; i++) if (S.b[i] && S.b[i].c === 1 - c) kill(S, i); }

  const api = { RAR, BOXES, AB, KIND, VAL, odds, openBox, newGame, clone, legal, allLegal, applyMove, targets, useAbility, options, result, inCheck, king, think, botLoad, nuke, check, cleanLoad, dist, each };
  // Loaded as a worker, this file thinks for the computer player so VR never stutters.
  if (typeof importScripts === 'function') onmessage = e => postMessage({ n: e.data.n, act: think(e.data.S, e.data.level) });
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.UC = api;
})(globalThis);
