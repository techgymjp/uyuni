// 「最後の一台」の決まりごと。画面から独立させて、確認できるようにしてある。単位はメートルと秒。
// 向き h は、0で奥（-z）。右へ曲がると減る。
export const PEOPLE = 10, DAY = 65, INN_R = 17, WALL_R = 7.5;
const DIST = [95, 140, 170, 200, 230, 260, 290, 315, 340, 365];
export const topSpeed = n => 34 * (1 - .045 * n);
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createRide(rnd = Math.random) {
  const g = { x: 0, z: -24, h: 0, v: 12, vx: 0, vz: -12, steer: 0, time: 0, aboard: 0, home: 0, done: false, people: [], rocks: [], pools: [], wet: false, bumpAt: -9, last: 0, ramps: [], flocks: [], y: 0, vy: 0, charge: 0, level: 0, drift: false, boost: .5, boosts: 0, air: 0, chain: 0, chainAt: -99, nearAt: -9, rush: 0, gear: 0 };
  const near = (x, z, r, list) => list.some(o => Math.hypot(o.x - x, o.z - z) < r + (o.r || 0));
  // 出だしの3つで遊び方が分かるようにする。1人目は、何もしなくても飛び乗れる正面に。
  // 2人目は、画面に見える少し横に。その先に、跳べる丘を置く
  const side = rnd() < .5 ? -1 : 1, one = { x: side * -4, z: -112 }, two = { x: side * (27 + rnd() * 6), z: -200 }, hill = { x: two.x * 1.5, z: two.z - 42 };
  for (const p of [one, two]) g.people.push({ ...p, state: 0, seed: rnd() });
  const path = (x, z) => { const k = Math.max(0, Math.min(1, (-z - 24) / (-hill.z - 24))), q = k < .42 ? 0 : (k - .42) / .58 * hill.x; return z < 10 && z > hill.z - 30 && Math.abs(x - q) < 12; };
  // 残りは四方に散らす
  let a = 2.4 + rnd() * .8;
  DIST.slice(2).forEach(d => { g.people.push({ x: -Math.sin(a) * d, z: -Math.cos(a) * d, state: 0, seed: rnd() }); a += 2.4 + (rnd() - .5) * .7; });
  const scatter = (n, r0, r1, list, gap, make) => { for (let k = 0, i = 0; i < n && k < 900; k++) { const t = rnd() * 6.283, d = 42 + 420 * Math.sqrt(rnd()), x = Math.sin(t) * d, z = Math.cos(t) * d, r = r0 + rnd() * (r1 - r0); if (near(x, z, r + 11, g.people) || near(x, z, r + gap, g.rocks) || near(x, z, r + gap, g.pools) || near(x, z, r + gap, g.ramps) || path(x, z)) continue; list.push(make(x, z, r)); i++; } };
  scatter(46, 1, 1, g.rocks, 7, (x, z, r) => ({ x, z, r: 1.1, kind: rnd() < .68 ? 'pile' : 'cactus', seed: rnd(), s: 1 + rnd() * .7 }));
  scatter(22, 5, 11, g.pools, 5, (x, z, r) => ({ x, z, r, seed: rnd() }));

  // 塩の丘（跳べる）
  g.ramps.push({ ...hill, r: 4.6, used: -9 });
  scatter(12, 4.6, 4.6, g.ramps, 9, (x, z, r) => ({ x, z, r, used: -9 }));
  scatter(6, 8, 8, g.flocks, 6, (x, z, r) => ({ x, z, r, seed: rnd(), fly: -1, dir: 0 }));
  const push = (sec, ev, why) => { g.boost = Math.min(2.8, Math.max(g.boost, sec)); { const k = Math.min(1, sec) * (why === 'drift' ? 15 : 8); g.v += k; g.vx -= Math.sin(g.h) * k; g.vz -= Math.cos(g.h) * k; } // その場で蹴り出す
    g.boosts++; ev.push({ type: 'boost', why, sec }); };

  // steer は -1（左）〜 1（右）。起きたことを順に返す
  // 速くても障害物をすり抜けないよう、細かく刻んで進める
  g.step = (dt, steer) => { const n = Math.ceil(dt / .012), ev = []; for (let i = 0; i < n; i++) ev.push(...move(dt / n, steer)); return ev; };
  const move = (dt, steer) => {
    const ev = []; if (g.done) return ev; g.time += dt;
    g.steer += (Math.max(-1, Math.min(1, steer)) - g.steer) * (1 - Math.exp(-dt * 11));
    const wasWet = g.wet; g.wet = g.y < .1 && g.pools.some(p => Math.hypot(p.x - g.x, p.z - g.z) < p.r * .86);
    if (g.wet && !wasWet) ev.push({ type: 'pool' });
    // 大きく曲がり続けると力がたまり、ハンドルを戻した時に加速する
    const sp = Math.hypot(g.vx, g.vz), hard = Math.abs(g.steer);
    if (g.y < .1 && sp > 13 && hard > (g.drift ? .45 : .7)) { if (!g.drift) { g.drift = true; ev.push({ type: 'drift' }); } g.charge += dt * (.5 + hard * .5); const lv = g.charge > 1.15 ? 2 : g.charge > .45 ? 1 : 0; if (lv > g.level) { g.level = lv; ev.push({ type: 'charge', lv }); } }
    else if (g.drift && hard < .45) { g.drift = false; if (g.level && !g.wet) push(g.level === 2 ? 1.5 : .8, ev, 'drift'); g.charge = g.level = 0; }
    // まっすぐ走り続けるほど、3段に伸びる
    g.rush = Math.max(0, Math.min(1, g.rush + dt * (g.wet ? -1.5 : hard < .4 && sp > 17 ? .36 : hard > .6 ? (g.drift ? -.22 : -.5) : 0)));
    const gear = g.rush >= 1 ? 3 : g.rush > .62 ? 2 : g.rush > .28 ? 1 : 0; if (gear > g.gear) ev.push({ type: 'gear', gear }); g.gear = gear;
    g.boost = Math.max(0, g.boost - dt); const go = g.boost > 0 && !g.wet;
    const top = topSpeed(g.aboard) * (1 - Math.abs(g.steer) * .16) * (1 + .62 * g.rush) * (go ? 1.5 : 1) * (g.wet ? .3 : 1);
    g.v += (top - g.v) * (1 - Math.exp(-dt * (g.v > top ? (g.wet ? 3.2 : .8) : go ? 5.5 : 1.25 - g.aboard * .035)));
    g.h -= g.steer * dt * Math.max(.92, 1.9 - .021 * Math.abs(g.v)) * Math.min(1, Math.abs(g.v) / 6) * (1 - g.aboard * .02) * (g.drift ? 1.22 : 1);
    const grip = 1 - Math.exp(-dt * (g.y > .1 ? .9 : g.drift ? 2.3 : 5)), dx = -Math.sin(g.h) * g.v, dz = -Math.cos(g.h) * g.v; // 少し横すべりする
    g.vx += (dx - g.vx) * grip; g.vz += (dz - g.vz) * grip; g.x += g.vx * dt; g.z += g.vz * dt;
    // 跳ぶ
    if (g.y > 0 || g.vy > 0) { g.vy -= 13 * dt; g.y += g.vy * dt; g.air += dt; if (g.y <= 0) { const a = g.air; g.y = g.vy = g.air = 0; ev.push({ type: 'land', air: a }); if (a > .5) push(.7, ev, 'land'); } }
    else for (const r of g.ramps) if (sp > 12 && g.time - r.used > 2 && Math.hypot(r.x - g.x, r.z - g.z) < r.r * .55) { r.used = g.time; g.vy = 3.4 + Math.min(44, sp) * .13; g.y = 1.1; g.air = 0; ev.push({ type: 'jump' }); break; }
    for (const f of g.flocks) if (f.fly < 0 && Math.hypot(f.x - g.x, f.z - g.z) < f.r + 8 + sp * .55) { f.fly = g.time; f.dir = Math.atan2(g.vx, g.vz); ev.push({ type: 'flock', f }); push(.6, ev, 'flock'); }
    const hit = (o, r) => {
      if (g.y > 2.2 && o.r) return;
      const ex = g.x - o.x, ez = g.z - o.z, d = Math.hypot(ex, ez) || 1; if (d >= r) { if (o.r && d < r + 1.5 && sp > 22 && g.time - g.nearAt > .8 && (ex * g.vx + ez * g.vz) > 0) { g.nearAt = g.time; ev.push({ type: 'near' }); push(.45, ev, 'near'); } return; }
      const nx = ex / d, nz = ez / d, into = -(g.vx * nx + g.vz * nz); g.x = o.x + nx * r; g.z = o.z + nz * r; if (into <= 0) return;
      const keep = Math.max(.25, 1 - into / 30); g.vx = (g.vx + nx * into * 1.5) * keep; g.vz = (g.vz + nz * into * 1.5) * keep; g.v *= Math.max(.15, 1 - into / 24);
      // 正面からぶつかって動けなくならないよう、向きも少し逃がす
      const side = Math.sign(turnTo(Math.atan2(-nx, -nz) - g.h)) || 1; g.h += side * Math.min(.5, into * .03);
      if (into > 4 && g.time - g.bumpAt > .4) { g.bumpAt = g.time; g.rush *= .3; g.boost = 0; ev.push({ type: 'bump', power: Math.min(1, into / 22) }); }
    };
    hit({ x: 0, z: 0 }, WALL_R + 1.2); for (const o of g.rocks) hit(o, o.r * o.s + 1.15);
    const far = Math.hypot(g.x, g.z); if (far > 540) { g.h += turnTo(Math.atan2(g.x, g.z) - g.h) * Math.min(1, dt * 2.5); } // 湖の端では、自然に戻る向きになる
    // 車の前へ来る前に、自分から荷台へ飛び乗る。進む向きで見て、0.55秒先までに横を通る人が対象
    const ux = sp > 1 ? g.vx / sp : 0, uz = sp > 1 ? g.vz / sp : 0;
    const reach = p => { const x = p.x - g.x, z = p.z - g.z, a = x * ux + z * uz, s = Math.abs(x * uz - z * ux); return Math.hypot(x, z) < 6.5 || s < 6.5 && a > 0 && a < Math.max(7, Math.min(30, sp * .5)); };
    for (const p of g.people) if (p.state === 0 && reach(p)) { p.state = 1; g.aboard++; g.chain = g.time - g.chainAt < 9 ? g.chain + 1 : 1; g.chainAt = g.time; ev.push({ type: 'pick', p, chain: g.chain }); push(.5 + Math.min(4, g.chain) * .15, ev, 'pick'); }
    if (g.aboard && Math.hypot(g.x, g.z) < INN_R) { const n = g.aboard; g.home += n; g.aboard = 0; for (const p of g.people) if (p.state === 1) p.state = 2; ev.push({ type: 'home', n }); push(.6 + n * .25, ev, 'home'); }
    const left = Math.ceil(DAY - g.time); if (left !== g.last && left <= 10 && left > 0) ev.push({ type: 'tick', left }); g.last = left;
    if (g.home === PEOPLE || g.time >= DAY) { g.done = true; ev.push({ type: 'end', all: g.home === PEOPLE }); }
    return ev;
  };
  // お手本の運転。load 人まで乗せたら帰る
  g.auto = (load = 4) => {
    const left = DAY - g.time, back = Math.hypot(g.x, g.z), rest = g.people.filter(p => p.state === 0); let t = { x: 0, z: 0 };
    if (g.aboard < load && rest.length) { const b = rest.map(p => [Math.hypot(p.x - g.x, p.z - g.z) + Math.hypot(p.x, p.z) * .25, p]).sort((u, v) => u[0] - v[0])[0][1]; if (!g.aboard || (Math.hypot(b.x - g.x, b.z - g.z) + Math.hypot(b.x, b.z)) / 22 < left - 2) t = b; }
    let e = turnTo(Math.atan2(g.x - t.x, g.z - t.z) - g.h);
    for (const o of [...g.rocks, ...g.pools]) { const ox = o.x - g.x, oz = o.z - g.z, d = Math.hypot(ox, oz); if (d > 38 || d > Math.hypot(t.x - g.x, t.z - g.z)) continue; const b = turnTo(Math.atan2(-ox, -oz) - g.h), w = Math.atan2(o.r * (o.s || 1) + 3, d); if (Math.abs(b) < w) e = b + (b > 0 ? -w : w) * 1.3; }
    return Math.max(-1, Math.min(1, -e * 2.4));
  };
  return g;
}
export const bearing = (g, o) => turnTo(Math.atan2(g.x - o.x, g.z - o.z) - g.h); // 正が左
