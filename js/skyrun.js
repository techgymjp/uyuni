// 「空を歩く」の決まりごと。画面から独立させて、確認できるようにしてある。
// side: 1=水の上、-1=鏡の中。時間の単位は拍。
export const BEAT_SEC = 10500 / 22050, GOAL = 10;
const HIT = .03 / BEAT_SEC, NEAR = .17 / BEAT_SEC;
// 半拍ごとの並び。A,B=互いに反対の世界の障害物、X=手前でAからBへ入れ替わる障害物。どれも最後の1拍は空ける
const PHRASES = [
  ['A.......', 'A...B...', '....A...'],
  ['A...B...', 'A...A...', 'A..B....', 'A...B...', '..A...B.'],
  ['A.B.A...', 'A.A.B...', 'A..B..A.', 'A.B...A.', 'A..B.A..'],
  ['A.B.A.B.', 'AAA.B...', 'AB..A...', 'A.B..AB.', 'X...B...', '..X...A.', 'AA.BB...'],
  ['AB.AB...', 'ABA..B..', 'A.BA.B..', 'AAAB.A..', 'X..A.B..', 'A.X..AB.', 'AB.A.BA.', 'A.B.A.B.'],
];
export const levelOf = n => n < 2 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 17 ? 3 : 4;
export const speedOf = beat => 9 + 5.5 * (1 - Math.exp(-Math.max(0, beat) / 110)); // m/秒

export function createRun(rnd = Math.random) {
  const run = { beat: 0, side: 1, flips: 0, flipAt: -9, stars: 0, shield: false, safe: -9, dead: false, dist: 0, near: 0, items: [], phrase: 0, next: 8, last: -1 };
  function add(kind, at, side, o) { run.items.push({ kind, at, side, done: false, seed: rnd(), ...o }); }
  function grow() {
    const lv = levelOf(run.phrase), list = PHRASES[lv], p = run.phrase ? list[Math.floor(rnd() * list.length)] : 'A...B...', a = run.phrase ? (rnd() < .5 ? 1 : -1) : 1;
    for (let i = 0; i < 8; i++) {
      const c = p[i], at = run.next + i / 2; if (c === '.') continue;
      const side = c === 'A' ? a : -a;
      if (c === 'X') add('rock', at, side, { from: -side, turn: at - 2.4 }); else add('rock', at, side);
      const gap = i === 0 || p[i - 1] === '.';
      if (gap && lv > 0 && rnd() < .5) add('star', at - .5, side); // ぶつかる側の直前に置く。取るなら、ぎりぎりで入れ替わる
      else if (gap && rnd() < .7) add('star', at - .5, -side);
      if (rnd() < .6) add('star', at, -side);
    }
    run.phrase++; run.next += 4;
  }
  run.flip = () => { if (run.dead) return false; run.side = -run.side; run.flips++; run.flipAt = run.beat; return true; };
  // beat まで進める。起きたことを順に返す
  run.step = beat => {
    const ev = [], dt = (beat - run.beat) * BEAT_SEC; if (dt <= 0 || run.dead) return ev;
    run.beat = beat; run.dist += speedOf(beat) * dt;
    while (run.next < beat + 14) grow();
    for (const it of run.items) {
      if (it.turn !== undefined && !it.turned && beat >= it.turn) { it.turned = true; ev.push({ type: 'turn', it }); }
      if (it.done) continue;
      if (it.kind === 'star') { if (beat >= it.at) { it.done = true; if (run.side === it.side) gain(1, ev, it); } continue; }
      if (beat < it.at - HIT) continue;
      if (run.side === it.side && beat > run.safe) {
        it.done = true;
        if (run.shield) { run.shield = false; run.safe = beat + 1.1; it.broken = true; ev.push({ type: 'guard', it }); }
        else { run.dead = true; it.hit = true; ev.push({ type: 'crash', it }); return ev; }
      } else if (beat >= it.at + HIT) {
        it.done = true;
        if (run.side !== it.side && it.at - run.flipAt < NEAR && it.at >= run.flipAt) { run.near++; ev.push({ type: 'near', it }); gain(2, ev, it); }
      }
    }
    while (run.items.length && run.items[0].at < beat - 3) run.items.shift();
    return ev;
  };
  function gain(n, ev, it) {
    ev.push({ type: 'star', it, n }); if (run.shield) return;
    run.stars += n; if (run.stars >= GOAL) { run.stars = 0; run.shield = true; ev.push({ type: 'shield' }); }
  }
  // お手本。lead 拍だけ手前で入れ替わる
  run.auto = (lead = .4) => {
    const it = run.items.find(i => i.kind === 'rock' && !i.done);
    if (it && it.side === run.side && it.at - run.beat < lead) { run.flip(); return true; }
    return false;
  };
  return run;
}
