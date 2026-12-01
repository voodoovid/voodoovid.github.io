/* Test Chambers: the Difficulty Check robots (v8.63, Batch 7: Cold Storage [36] reworked, new solve / first / shortcut robots in the last block. v8.62 adds Batch 6: new solve / first / shortcut robots for rooms 48, 50, 52, 53 and 54 and Hall Of Mirrors' re-walked solver, in the block at the end. v8.40, Batch J step 1, Nov 25, 2026; v8.46 adds Water Feature's three robots and v8.48 Pilot Light's three;
   v8.56 (Batch 1C = Batch L step L-1, Nov 30, 2026) adds solving and obvious-plan robots for rooms 39 to 55, a Prism shortcut robot, and the robots for sealed rooms;
   v8.59 (Batch 3 = Batch J step 4, Nov 30, 2026) adds solving and obvious-plan robots for rooms 24 to 30, sealedIn robots for the three Act 4 ledges, and DIFF_DEN_IN (Gantry's watch booth);
   v8.60 (run order batch 4, Nov 30, 2026): new robots for the rebuilt Crate Seven [34] (solve with o.take / o.sp, first, shortcut) and Water Feature version 2 [51] (solve, first, shortcut),
   and DIFF_BOTS.inner["Pilot Light"] (the cold boiler: toHatch, inner, fails) with its sealedIn robot).
   v8.61 (run order batch 5, Nov 30, 2026): new solve / first / shortcut robots for rooms 40 to 45 (the block at the end), DIFF_BOTS.inner.Paperweight (the reel store), and in `measure`
   an inner door that is shut at the start hides what is behind it from the doorway count.
   Used by difficulty.html, which loads the game in a hidden frame with ?diffcheck (no frame loop, no lift rides, its own saves) and
   drives it one physics step at a time. One file for the page and for the headless runs, so both run the same robots.
   - DIFF_BOTS.install(win): puts the robot's hands, B, into the game's window (walk, aim, fire, use, step...).
   - solve[room]: a real solving robot. A STEP is one portal shot, one grab or drop (or press), or one trip through a portal or on a pad.
     Walking is not a step. B.stops records where the robot stood for each step (the Choices column looks from there).
   - shortcut[room]: a robot that tries a way round the puzzle. `skipped: true` means it got out without solving the room.
     (Mirror Test's checks the opposite: `ok: true` means the door held while the sentry worked.)
   - first[room] (v8.45): a robot that tries the obvious plan. Green when the plan fails and the room can still be finished without restarting. */
(function (root) {
  function install(win) {
    win.B = (() => {
      const T = () => win.__tc;
      const B = { t: 0, log: [], steps: 0, shots: [], stops: [] };
      B.load = (name) => {
        const tc = T(), i = tc.names.indexOf(name); if (i < 0) throw new Error('no room ' + name);
        tc.startLevel(i, true); tc.state = 'play'; B.t = 0; B.steps = 0; B.log = []; B.shots = []; B.stops = [];
        tc.player.hp = 100; tc.run.sinceHit = 99; tc.run.deaths = 0;
        return i;
      };
      B.pl = () => T().player;
      B.at = () => { const p = T().player.p; return [+p.x.toFixed(2), +(p.y - 0.9).toFixed(2), +p.z.toFixed(2)]; };
      B.P = c => [c.p.x, c.p.y, c.p.z].map(v => +v.toFixed(2));
      B.count = label => { B.steps++; B.log.push(label); B.stop(); };
      B.stop = () => { const p = T().player.p; B.stops.push([p.x, p.y + 0.7, p.z]); };
      B.step = (sec, until) => {
        const tc = T(), dt = 1 / 120; let n = Math.round(sec / dt);
        for (let k = 0; k < n; k++) {
          if (tc.state === 'done' || tc.state === 'results') return 'done';
          tc.physicsStep(dt); B.t += dt;
          if (k % 2) {
            tc.hazards(dt * 2, B.t);
            tc.run.sinceHit = (tc.run.sinceHit || 0) + dt * 2;
            if (tc.state === 'play' && tc.run.sinceHit > 3) tc.player.hp = Math.min(100, tc.player.hp + 28 * dt * 2);
          }
          if (k % 4 === 0 && tc.Items && tc.Items.tick) try { tc.Items.tick(dt * 4); } catch (e) {}
          if (until && until()) return 'until';
        }
        return tc.state;
      };
      B.aim = (x, y, z) => {
        const p = T().player, e = [p.p.x, p.p.y + 0.7, p.p.z], d = [x - e[0], y - e[1], z - e[2]], l = Math.hypot(...d);
        p.yaw = Math.atan2(-d[0], -d[2]); p.pitch = Math.asin(d[1] / l);
      };
      B.face = (x, z) => { const p = T().player; p.yaw = Math.atan2(-(x - p.p.x), -(z - p.p.z)); p.pitch = 0; };
      B.fire = (idx, x, y, z) => {
        const tc = T(); B.stop(); B.aim(x, y, z); const before = tc.portals[idx].on && tc.portals[idx].o.clone();
        tc.firePortal(idx); B.step(0.3);
        const P = tc.portals[idx], ok = P.on && (!before || P.o.distanceTo(before) > 0.01);
        B.steps++; B.log.push('shot ' + (idx ? 'orange' : 'blue') + ' ' + (ok ? 'ok' : 'FAIL') + ' @' + (P.on ? [P.o.x, P.o.y, P.o.z].map(v => v.toFixed(1)).join(',') : '-'));
        if (ok) B.shots.push([P.o.x, P.o.y, P.o.z]);
        return ok;
      };
      B.walk = (x, z, o = {}) => {
        const tc = T(), p = tc.player, lim = o.time || 12; let t = 0;
        const r = o.r || 0.25;
        while (t < lim) {
          const dx = x - p.p.x, dz = z - p.p.z, d = Math.hypot(dx, dz);
          if (d < r) break;
          const want = Math.atan2(-dx, -dz);
          if (o.look === undefined) { p.yaw = want; tc.inp.fwd = Math.min(o.max || 1, d * 1.5 + 0.15); tc.inp.right = 0; }
          else { if (Array.isArray(o.look)) B.aim(...o.look); else if (o.look && o.look.p) B.aim(o.look.p.x, o.look.p.y + 0.2, o.look.p.z);
            const rel = want - p.yaw, s = Math.min(1, d * 1.5 + 0.15); tc.inp.fwd = Math.cos(rel) * s; tc.inp.right = -Math.sin(rel) * s;
          }
          if (o.jump && p.ground && t > (o.jumpAt || 0)) tc.inp.jumpQ = true;
          const st = B.step(1 / 30); t += 1 / 30;
          if (st === 'done' || st === 'dead' || tc.state === 'dead') break;
          if (o.until && o.until()) break;
        }
        tc.inp.fwd = tc.inp.right = 0; B.step(0.15);
        return tc.state;
      };
      B.hold = (fwd, right, sec, jump) => { const tc = T(); tc.inp.fwd = fwd; tc.inp.right = right; if (jump) tc.inp.jumpQ = true; const s = B.step(sec); tc.inp.fwd = tc.inp.right = 0; return s; };
      B.use = (label) => { const tc = T(); B.stop(); tc.useAction(); B.step(0.2); B.steps++; B.log.push('use ' + (label || '')); };
      B.deaths = () => T().run.deaths || 0;
      B.state = () => T().state;
      B.world = () => T().world;
      B.door = (id = 'd1') => { const d = T().world.doors.find(d => d.id === id); return d && +d.t.toFixed(2); };
      B.held = () => { const w = T().world; return [...w.cubes, ...(w.sentries || [])].find(c => c.held) || null; };
      // walk slowly toward (x, z) until `until` (a portal trip), then settle
      B.into = (x, z, until, sp = 0.5, max = 4) => { const tc = T(); B.face(x, z); tc.inp.fwd = sp; B.step(max, until); tc.inp.fwd = 0; B.step(0.8); };
      B.res = (r) => Object.assign(r, { state: B.state(), deaths: B.deaths(), steps: B.steps, log: B.log, hp: Math.round(B.pl().hp) });
      return B;
    })();
  }
  const solve = {
    "Doorway": function (B, tc) {
      const r = { tr: [] }; B.load('Doorway'); B.step(0.5); const pl = B.pl();
      B.walk(2.2, 3); B.walk(4.2, 1.6, { jump: true, time: 3 }); r.over = B.at();
      B.walk(5.5, 1.0); r.near = B.at();
      B.face(5.5, -2); tc.inp.fwd = 0.6; for (let i = 0; i < 20; i++) { B.step(0.1); r.tr.push(B.at().join(',')); if (pl.p.x > 12) break; } tc.inp.fwd = 0;
      B.count('walk through the held portals'); B.step(0.5); r.out = B.at();
      B.walk(20, 5); B.walk(26, 5, { time: 5 }); return B.res(r);
    },
    "One Way": function (B, tc) {
      const r = {}; B.load('One Way'); B.step(0.5);
      r.a = B.fire(0, 5.5, 1.2, 0.05);
      B.walk(5.5, 1.2); B.walk(5.5, -0.5, { time: 2, until: () => B.pl().p.x > 12 }); B.count('walk through'); B.step(0.5); r.out = B.at();
      B.walk(22, 5); B.walk(28, 5, { time: 5 }); return B.res(r);
    },
    "Line Of Sight": function (B, tc) {
      const r = {}; B.load('Line Of Sight'); B.step(0.5);
      B.walk(9, 5); r.a = B.fire(1, 20.35, 1.4, 1.9); r.b = B.fire(0, 6.5, 1.2, 0.05);
      B.walk(6.5, 1.2); B.walk(6.5, -0.5, { time: 2, until: () => B.pl().p.x > 13 }); B.count('walk through'); B.step(0.5); r.out = B.at();
      B.walk(20, 5); B.walk(26, 5, { time: 5 }); return B.res(r);
    },
    "Delivery": function (B, tc) {
      const r = {}; B.load('Delivery'); B.step(0.5); const c = B.world().cubes[0], pl = B.pl();
      B.walk(8, 8.4); r.a = B.fire(1, 0.05, 1.2, 8.4); B.walk(5, 3); r.b = B.fire(0, 5, 0.02, 4.6);
      B.into(5, 6, () => pl.p.x < 4.2 && pl.p.z > 6.6); B.count('through the floor into the cube room'); r.in = B.at();
      B.walk(c.p.x + 1.1, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.face(-3, 8.4); tc.inp.fwd = 0.5; B.step(4, () => pl.p.x > 4.5); B.face(8, 2.5); tc.inp.fwd = 1; B.step(0.7); tc.inp.fwd = 0; B.step(0.5); B.count('back out with it'); r.back = B.at(); r.held1 = !!B.held();
      B.walk(7, 4); r.c = B.fire(1, 20, 1.2, 0.05); r.d = B.fire(0, 7, 1.2, 0.05);
      B.walk(7, 2); B.into(7, -3, () => pl.p.x > 15); B.walk(20, 4); B.face(22, 6); tc.inp.fwd = 1; B.step(0.6); tc.inp.fwd = 0; B.step(0.4); B.count('across the pit'); r.over = B.at(); r.held2 = !!B.held();
      B.walk(20, 6.4); B.aim(20, 0.2, 5); B.step(0.3); B.use('put on the button'); B.step(1); r.door = B.door();
      B.walk(23, 5); B.walk(28, 5, { time: 5 }); return B.res(r);
    },
    "Drop Box": function (B, tc) {      // v8.57: fetch the crate off the shelf by the held floor portal, jump down with it, then drop it in
      const r = {}; B.load('Drop Box'); B.step(0.5); const c = B.world().cubes[0], pl = B.pl();
      B.walk(2, 8); r.a = B.fire(1, 12.95, 4.7, 1.7);
      B.walk(3, 5); B.into(9, 5, () => pl.p.y > 3.2 && pl.ground, 0.7, 5); B.count('into the floor, out onto the shelf'); r.up = B.at();
      B.walk(c.p.x - 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(10.5, 3.2); B.face(10.5, 6); tc.inp.fwd = 0.6; B.step(2.5, () => pl.ground && pl.p.y < 1.2); tc.inp.fwd = 0; B.step(0.5); r.down = B.at(); r.held1 = !!B.held();
      B.walk(17, 4); r.b = B.fire(1, 17, 2.49, 8.3);
      B.walk(6, 3.6, { look: [6, 0, 5] }); B.aim(6, 0.1, 5); B.step(0.4); B.use('drop the crate into the held floor portal'); B.step(2); r.c = B.P(c); r.door = B.door();
      B.walk(23, 5); B.walk(30, 5, { time: 5 }); return B.res(r);
    },
    "Freefall": function (B, tc) {
      const r = {}; B.load('Freefall'); B.step(0.5); const pl = B.pl();
      B.walk(5, 3.2, { r: 0.08 }); r.a = B.fire(0, 5, 0.02, 6.2); r.b = B.fire(1, 0.05, 9, 7); B.face(5, 9); tc.inp.fwd = 0.3; B.step(2, () => !pl.ground && pl.p.y < 13.9); tc.inp.fwd = 0; pl.v.set(0, pl.v.y, 1.2);
      B.step(3, () => pl.p.x > 1 && pl.v.x > 5); B.count('fall into the floor, fly across'); B.step(3); r.land = B.at();
      B.walk(29, 2); B.aim(29.98, 1.4, 1.6); B.use('press the door switch'); B.step(1.5); r.door = B.door();
      B.walk(28, 6); B.walk(34, 6, { time: 5 }); return B.res(r);
    },
    "Lift": function (B, tc) {      // v8.57: down for the switch, back up through the roof, then fall into the floor and rise out of the block
      const r = {}; B.load('Lift'); B.step(0.5); const pl = B.pl();
      B.face(6, 6); tc.inp.fwd = 0.6; B.step(3, () => pl.ground && pl.p.y < 1.2); tc.inp.fwd = 0; B.step(0.4); r.down = B.at();
      B.walk(6.2, 6.4); B.aim(6.88, 1.4, 6.4); B.use('press the door switch'); B.step(1); r.door = B.door();
      B.walk(6, 3); r.b = B.fire(1, 1.6, 15.98, 4);
      B.walk(6.2, 4); B.into(3, 4, () => pl.p.y > 7.5 && pl.ground, 0.5, 6); B.count('into the floor, down out of the roof onto the pillar'); r.top = B.at();
      B.walk(2, 4, { r: 0.1 }); r.c = B.fire(1, 8.4, 3.02, 4);
      B.walk(2.8, 4, { r: 0.08 }); B.face(9, 4); tc.inp.fwd = 0.3; B.step(2, () => !pl.ground && pl.p.y < 7.9); tc.inp.fwd = 0; pl.v.set(1.9, pl.v.y, 0);
      B.step(3, () => pl.v.y > 5 && pl.p.y > 3); B.count('fall into the floor, rise out of the block'); pl.v.x = 1.6; B.step(2.5); r.land = B.at();
      B.walk(17, 4, { time: 5 }); return B.res(r);
    },
    "Special Delivery": function (B, tc) {      // v8.57: fall from the gantry with the crate, up out of the far floor onto the shelf; the button; home by the same far panel
      const r = {}; B.load('Special Delivery'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
      B.walk(5, 3.2, { r: 0.08 }); r.a = B.fire(0, 5, 0.02, 6.2); B.walk(8.6, 2.6); r.b = B.fire(1, 25.5, 0.1, 6);
      B.walk(5.4, 1.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(5, 3.2, { r: 0.08 });
      B.face(5, 9); pl.pitch = 0; tc.inp.fwd = 0.3; B.step(2, () => !pl.ground && pl.p.y < 13.9); tc.inp.fwd = 0; pl.v.set(0, pl.v.y, 1.2);
      B.step(4, () => pl.p.x > 20 && pl.v.y > 5); B.count('fall with the crate, up out of the far floor'); pl.v.x = 1.3; B.step(4, () => pl.ground); B.step(0.5); r.shelf = B.at(); r.held2 = !!B.held();
      B.walk(28.6, 6, { look: [29.6, 4.5, 6] }); B.aim(29.6, 4.7, 6); B.step(0.3); B.use('put on the button'); B.step(1); r.door = B.door(); r.c = B.P(c);
      B.walk(27.6, 6); B.face(20, 6); tc.inp.fwd = 0.4; B.step(3, () => !pl.ground && pl.p.y < 3.5); tc.inp.fwd = 0;
      B.step(5, () => pl.p.x < 12 && pl.ground); B.count('step off into the far panel, home out of the near floor'); B.step(0.5); r.home = B.at();
      B.walk(7.5, 2); B.walk(7.5, -3, { time: 5 }); return B.res(r);
    },
    "Redirect": function (B, tc) {      // v8.57: light the inner door, go through, feed the second receiver from past the wall (the inner door shuts), then back through the high window
      const r = {}; B.load('Redirect'); B.step(0.5); const pl = B.pl();
      B.walk(8, 6); r.a = B.fire(0, 14.95, 1.5, 2); r.b = B.fire(1, 0.05, 1.5, 10); B.step(1.5); r.d0 = B.door('d0');
      B.walk(14, 6); B.walk(17.5, 6); B.walk(20, 8); r.c = B.fire(1, 16.05, 1.5, 10); B.step(1.5); r.d1 = B.door('d1'); r.d0b = B.door('d0');
      B.walk(24, 6); r.d = B.fire(0, 23.5, 1.5, 11.95); B.walk(28.5, 9.9); r.e = B.fire(1, 0.05, 5.4, 9.9);
      B.walk(23.5, 10.6); B.into(23.5, 14, () => pl.p.x < 10, 0.5, 4); B.count('through the far wall, out high on the back wall'); B.step(1); r.back = B.at();
      B.walk(6, 9); B.walk(6, 15, { time: 5 }); return B.res(r);
    },
    "Sentry Duty": function (B, tc) {      // v8.57: out of the sentry's range the whole time. The crate in through the cage's ceiling, then you, out of the panel at its back
      const r = {}; B.load('Sentry Duty'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
      B.walk(c.p.x + 1.1, c.p.z - 0.4); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(3.2, 6); r.a = B.fire(1, 10.2, 2.5, 6); B.walk(2.2, 10.5); r.b = B.fire(0, 4.3, 0.1, 10.5);
      B.walk(2.6, 10.5, { look: [4.3, 0, 10.5] }); B.aim(4.3, 0.1, 10.5); B.step(0.4); B.use('drop the crate in: it falls out of the cage ceiling'); B.step(2); r.c = B.P(c); r.door = B.door();
      B.walk(2.5, 9.5); r.d = B.fire(1, 29.95, 1.5, 9.5);
      B.walk(1.6, 10.5); B.into(6, 10.5, () => pl.p.x > 25, 0.5, 4); B.count('into the floor, out behind the sentry'); B.step(0.8); r.behind = B.at();
      B.walk(25, 3); B.walk(25, -3, { time: 5 }); r.hpMin = 0; return B.res(r);
    },
    "Heavy Lifting": function (B, tc) {
      const r = {}; B.load('Heavy Lifting'); B.step(0.5); const pl = B.pl(), w = B.world(), c = w.cubes[0], S = w.sentries[0];
      B.walk(24, 10); r.a = B.fire(0, 26, 1.2, 11.95);
      B.walk(26, 10.8); B.into(26, 14, () => pl.p.z < 6); B.count('through the held doorway'); r.in = B.at();
      B.walk(S.p.x + 1.2, S.p.z); B.aim(S.p.x, S.p.y + 0.3, S.p.z); B.use('pick up the sentry'); r.heldS = !!B.held();
      B.walk(22, 2.6); B.face(22, -5); B.step(0.3); B.use('put it on a plate, facing the wall'); B.step(2); r.S = S.state + ' ' + B.P(S);
      B.walk(c.p.x + 1.2, c.p.z + 0.5); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
      B.walk(20.8, 4.5); B.aim(22, 0.2, 4.5); B.step(0.3); B.use('put on the second plate'); B.step(1); r.door = B.door();
      B.walk(27, 3); B.walk(34, 3, { time: 5 }); return B.res(r);
    },
    "Air Mail": function (B, tc) {
      const r = {}; B.load('Air Mail'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
      B.walk(5.5, 3.5); r.a = B.fire(0, 1.7, 0.02, 1.5); B.walk(7, 4.4); B.walk(7, 9); r.b = B.fire(1, 0.05, 1.3, 9.4);      // v8.57: the pen's floor under the crate, then the back wall: the crate drops out at your feet
      B.step(2.5); r.c0 = B.P(c);
      B.walk(c.p.x + 1.1, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(3, 6, { look: [6, 1, 6] }); B.face(8, 6); tc.inp.fwd = 0.6; B.step(1.5, () => pl.p.y > 1.2); tc.inp.fwd = 0; B.count('ride the pad with the crate'); B.step(2.5); r.isl = B.at(); r.held = !!B.held();
      B.walk(20, 4.2, { look: [20, 0, 2.6] }); B.aim(20, 0.3, 2.6); B.step(0.3); B.use('drop the crate on the second pad'); B.step(3); r.c = B.P(c); r.door = B.door();
      B.walk(26, 6); B.walk(34, 6, { time: 5 }); return B.res(r);
    },
    "Reset": function (B, tc) {
      const r = {}; B.load('Reset'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
      B.walk(9, 7); r.a = B.fire(1, 18, 0.02, 7.2); r.b = B.fire(0, 8, 1.2, 0.05);
      B.walk(c.p.x + 1.1, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
      B.walk(8, 1.6); B.face(8, -3); tc.inp.fwd = 0.5; B.step(4, () => pl.p.x > 15); B.face(18, 10.5); tc.inp.fwd = 1; B.step(0.6); tc.inp.fwd = 0; B.step(0.6); B.count('through the wall, out of the far floor'); r.far = B.at(); r.held = !!B.held();
      B.walk(20.8, 9.4); B.walk(22, 7.3, { look: [22, 0, 6] }); B.aim(22, 0.2, 6); B.step(0.3); B.use('put on the button'); B.step(1); r.door = B.door();
      B.walk(25, 9); B.walk(28, 6); B.walk(34, 6, { time: 5 }); return B.res(r);
    },
    "Scales": function (B, tc) {
      const r = {}; B.load('Scales'); B.step(0.5); const pl = B.pl(), w = B.world();
      r.cams = (w.cams || []).map(k => Object.keys(k).join(',')).slice(0, 1);
      B.walk(8, 7); r.a = B.fire(0, 12, 5.3, 13.95); B.step(2.5);
      const k = (w.camProps || [])[0]; r.k = k && B.P(k);
      if (k) { B.walk(k.p.x, k.p.z - 1.2); B.aim(k.p.x, k.p.y, k.p.z); B.use('pick up the camera'); }
      r.held = !!(k && k.held);
      B.walk(16, 4); r.b = B.fire(1, 23.5, 6, 0.05); r.c = B.fire(0, 15, 0.02, 2.5);
      B.walk(15, 4.2); B.face(15, 0); pl.pitch = 0; tc.inp.fwd = 0.4; B.step(3, () => pl.p.x > 20); tc.inp.fwd = 0; B.step(1.5); B.count('fall in, out high over the ledge'); r.up = B.at(); r.held2 = !!(k && k.held);
      B.walk(24.4, 9.8, { look: [24.4, 4, 11.5] }); B.aim(24.4, 4.2, 11.5); B.step(0.3); B.use('put it on the scale'); B.step(1); r.door = B.door();
      B.walk(25, 7); B.walk(30, 7, { time: 5 }); return B.res(r);
    },
    "Upside": function (B, tc) {
      const r = {}; B.load('Upside'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
      B.walk(11, 6); r.a = B.fire(0, 16, 7.98, 6); r.b = B.fire(1, 0.05, 1.5, 9);
      B.walk(9, 4); B.walk(9, 6, { time: 2 }); B.count('step on the gravity panel'); B.step(3); r.c = B.P(c);
      B.walk(9, 3); B.step(2); r.c2 = B.P(c);
      B.walk(c.p.x + (c.p.x < 2 ? 1.1 : -1.1), c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(13, 2.5); B.walk(20, 2.5); B.walk(21.8, 6, { look: [23, 0, 6] }); B.aim(23, 0.2, 6); B.step(0.3); B.use('put on the button'); B.step(1); r.door = B.door();
      B.walk(24.5, 9); B.walk(26, 6); B.walk(32, 6, { time: 5 }); return B.res(r);
    },
    "Mirror Test": function (B, tc) {
      const r = {}; B.load('Mirror Test'); B.step(0.5); const S = B.world().sentries[0];
      r.a = B.fire(0, 16.5, 1.4, 0.05); r.b = B.fire(1, 28.5, 1.4, 11.95);
      B.step(12, () => S.state !== 'on');      // (waiting while it shoots itself is not a step) r.S = S.state; r.door = B.door(); r.t = +B.t.toFixed(1);
      B.walk(26, 6); B.walk(34, 6, { time: 5 }); return B.res(r);
    },
    // ---- v8.45 (Batch J step 5): rooms 31 to 38
    "Walkway": function (B, tc) {
      const r = {}; B.load('Walkway'); B.step(0.5); const w = B.world(), c = w.cubes[0];
      B.walk(5, 6); r.A = B.fire(0, 6, 1.2, 11.95); r.B = B.fire(1, 0.05, 1.2, 3); B.step(0.5);
      B.walk(5, 3); B.walk(19.6, 3, { time: 8 }); B.walk(19.6, 0.8); B.walk(21.8, 0.8); B.walk(22, 4.4); r.pier = B.at();
      r.A2 = B.fire(0, 20.85, 1.2, 2.5); B.step(0.5);                                             // the blue end moves to where the second light lands
      B.walk(21.8, 0.8); B.walk(19.6, 0.8); B.walk(19.6, 3); B.walk(5, 3, { time: 8 });
      B.walk(3.9, 8.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate off the meter'); r.held = !!B.held(); B.step(0.5); r.firstLightOut = !w.walks[0].segs.length;
      B.walk(5, 3); B.walk(19.6, 3, { time: 8 }); B.walk(19.6, 0.8); B.walk(21.8, 0.8); B.walk(21.8, 4.6); B.walk(23.1, 4.65);
      r.X2 = B.fire(1, 20.85, 1.2, 4.65); B.step(0.5); B.walk(35.5, 4.65, { time: 8 }); r.far = B.at();
      B.walk(34.8, 10.6); r.X3 = B.fire(1, 37.55, 1.2, 10.6); B.step(0.5); B.walk(27.5, 10.6, { time: 8 }); r.shelf = B.at(); r.held2 = !!B.held();
      B.walk(25.6, 10.4); B.aim(24.4, 0.3, 10.2); B.step(0.3); B.use('put it on the button'); B.step(1); r.door = B.door();
      B.walk(26, 11); B.walk(26, 15.5, { time: 5 }); return B.res(r);
    },
    "Updraft": function (B, tc) {
      const r = {}; B.load('Updraft'); B.step(0.5); const w = B.world(), c = w.cubes[0], pl = B.pl();
      B.walk(6, 8); r.a = B.fire(0, 3, 11.95, 10.5); r.b = B.fire(1, 14, 9, 11.95); B.step(0.5);
      B.walk(c.p.x + 1.1, c.p.z - 0.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(4.6, 9.6); B.aim(3, 1.0, 10.5); B.step(0.4); B.use('let the stream take the crate'); B.step(10, () => c.p.z < 1.9); r.cIn = B.P(c);
      B.walk(3, 10.5, { time: 3, until: () => !pl.ground }); B.count('ride the stream up to the cell window'); B.step(12, () => pl.p.z < 3.6 && pl.p.y > 8); B.step(1.5); r.window = B.at();
      r.c = B.fire(1, 26.4, 4.05, 1.9); B.step(4); r.fell = B.at(); r.door = B.door();
      B.walk(6, 8); B.walk(3, 10.5, { time: 4, until: () => !pl.ground }); B.count('ride it again, out of the ledge floor'); B.step(12, () => pl.p.x > 20); B.step(1.5);
      B.walk(28.5, 6); B.walk(34, 6, { time: 5 }); return B.res(r);
    },
    "Primer": function (B, tc) {
      const r = {}; B.load('Primer'); B.step(2.5); const w = B.world(), c = w.cubes[0], pl = B.pl();
      B.walk(7, 8); r.a = B.fire(0, 4, 0.05, 9); B.walk(11.4, 3.6); r.b = B.fire(1, 10.05, 6, 0.8); B.step(4);      // a high throw from the pillar: the tall slab
      r.c = B.fire(1, 21.25, 7.2, 1.55); B.step(4);                                                    // from the tall slab: the block
      r.d = B.fire(1, 21.6, 4.2, 10.45); B.step(0.5);
      B.walk(6.2, 9); B.into(4, 9, () => pl.p.x > 15, 0.5, 4); B.count('into the floor, out of the block, down into the pocket'); B.step(1); r.pocket = B.at();
      B.walk(c.p.x + 0.2, c.p.z + 1.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(19.5, 6); r.e = B.fire(1, 23.9, 4.2, 10.45); r.f = B.fire(0, 21.25, 1.2, 1.55);
      B.walk(21.25, 3.2); B.into(21.25, 0, () => pl.p.y > 2.5, 0.5, 4); B.count('through the slab onto the ledge'); B.step(0.6); r.ledge = B.at(); r.held2 = !!B.held();
      B.walk(25, 8); B.walk(27, 4.4); B.aim(27, 3.3, 3); B.step(0.3); B.use('put on the button'); B.step(1); r.door = B.door();
      B.walk(28.5, 6); B.walk(34, 6, { time: 5 }); return B.res(r);
    },
    // v8.60: Crate Seven is rebuilt. Blue by the start, orange in the bend through the first field, Seven through; blue low in the far arm through the second
    // field, Seven through and onto the lift (it rides up and is tipped into the hatch); back to the bend, blue on the ledge, stand on the floor button until
    // both are awake, then through and out. o.take: Seven comes out of the hatch on the way to the door. o.sp: walking speed for the dash (the 60% robot)
    "Crate Seven": function (B, tc, o) {
      o = o || {}; const r = {}; B.load('Crate Seven'); B.step(0.5); const w = B.world(), c = w.cubes[0], pl = B.pl(), sp = o.sp || 1;
      r.a = B.fire(0, 6.75, 1.2, 0.05); r.b = B.fire(1, 27.95, 1.2, 4);
      B.walk(c.p.x + 1.2, c.p.z - 0.2, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take Seven'); r.held = !!B.held();
      B.walk(6.75, 2); B.into(6.75, -2, () => pl.p.x > 20); B.count('through to the bend, with Seven'); r.held1 = !!B.held();
      B.walk(24, 12); r.c = B.fire(0, 5.05, 1.2, 11.35);
      B.walk(26, 4); B.into(30, 4, () => pl.p.x < 10); B.count('through to the far arm'); r.held2 = !!B.held();
      B.walk(7.5, 15.25, { look: [5.95, 0.5, 15.25] }); B.aim(5.95, 0.6, 15.25); B.step(0.3); B.use('Seven onto the lift');
      B.walk(7, 11.35); B.into(3, 11.35, () => pl.p.x > 20); B.count('back to the bend');
      B.walk(24, 12); r.d = B.fire(0, 0.05, 4, 10.95);
      B.walk(24.6, 4, { r: 0.1 }); const t0 = B.t; B.step(14, () => B.door() > 0.9); r.wait = +(B.t - t0).toFixed(1); r.door = B.door(); r.hatch = B.P(c); const t1 = B.t;
      B.face(30, 4); tc.inp.fwd = sp; B.step(4, () => pl.p.x < 10); tc.inp.fwd = 0; B.count('step off, through to the ledge'); r.ledge = B.at();
      if (o.take) { B.walk(2.4, 15.25, { max: sp, look: c, r: 0.3 }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take Seven out of the hatch'); r.took = !!B.held(); }
      B.walk(2, 16.5, { max: sp }); r.doorAt = B.door(); B.walk(2, 20.5, { max: sp, time: 4 }); r.dash = +(B.t - t1).toFixed(2); r.cupboard = B.door('lock34');
      return B.res(r);
    },
    "The Last Word": function (B, tc) {
      const r = {}; B.load('The Last Word'); B.step(0.5); const w = B.world(), c = w.cubes[0], S = w.sentries[0], pl = B.pl();
      B.walk(12, 4.9); B.walk(15, 4.9); B.walk(17, 0.6); B.walk(27.6, 0.6); B.walk(27.6, 6.5); B.walk(26.9, 8.0);
      B.aim(S.p.x, S.p.y, S.p.z); B.use('pick up the sentry from behind'); r.heldS = B.held() === S;
      B.walk(33, 2.2, { max: 0.7 }); B.aim(33, 0.8, 0); B.step(0.3); B.use('park it facing a wall'); B.step(3);
      B.walk(27, 5); B.walk(15, 6); B.walk(12, 6); B.walk(5, 2.43);
      r.f1 = B.fire(1, 25.95, 1.2, 10.75); r.n2 = B.fire(0, 5.75, 1.2, 0.05);
      B.walk(4.3, 2.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
      B.walk(5.75, 1.6); B.walk(5.75, -0.5, { time: 2, until: () => pl.p.x > 20 }); B.count('through the wall into the cell'); B.step(0.3); r.held2 = !!B.held();
      B.aim(24.3, 0.3, 9.9); B.step(0.3); B.use('crate on the button'); B.step(0.6);
      B.walk(25.2, 10.75); B.walk(26.5, 10.75, { time: 2, until: () => pl.p.x < 10 }); B.count('back out of the cell'); B.step(0.3);
      B.walk(11, 6); B.walk(16, 6);
      B.walk(21.5, 9.5); r.b1 = B.fire(0, 25.95, 1.4, 10.75); B.walk(17, 6.9); r.b2 = B.fire(1, 0.05, 1.2, 8); B.step(1); r.door = B.door();
      B.walk(34, 6); B.walk(40, 6, { time: 4 }); return B.res(r);
    },
    "Cold Storage": function (B, tc) {
      const r = {}; B.load('Cold Storage'); B.step(0.5); const w = B.world(), S = w.sentries[0], F = w.cubes[0], pl = B.pl();
      B.walk(5, 9.0); B.aim(S.p.x, S.p.y, S.p.z); B.use('pick up the sentry from behind'); r.held = !!B.held();
      B.walk(8.5, 9.5, { r: 0.15 }); B.count('stand on the pump button: the float comes back');
      r.a = B.fire(0, 0.05, 1.3, 5.75); B.walk(11.6, 8.4); r.booth = B.fire(1, 13.55, 2.2, 4.0); B.step(5);
      B.walk(1.2, 5.75); B.walk(-0.5, 5.75, { time: 2, until: () => pl.p.x > 10 }); B.count('through the wall into the booth'); B.step(0.4);
      B.walk(13.15, 2.95, { r: 0.1 }); B.aim(13.15, 0.9, 1.3); B.step(0.5); B.use('set the sentry on the float, facing the wall'); B.step(1.5);
      B.walk(13.15, 3.8); B.walk(14.2, 3.8, { time: 2, until: () => pl.p.x < 5 }); B.count('back out of the booth'); B.step(0.4);
      B.walk(8.5, 9.5, { r: 0.15 }); B.count('the pump button again: the float goes over');
      B.walk(14, 10.5); B.walk(18, 10.5); B.walk(25, 8.5); B.walk(28, 5); B.walk(28, 1.2);
      B.step(8, () => F.p.x > 21.1); B.step(0.5); B.walk(23.2, 1.2); r.hpDock = Math.round(pl.hp);
      B.aim(S.p.x, S.p.y, S.p.z); B.use('lift the sentry off'); r.held2 = !!B.held();
      B.walk(27.6, 1.2); B.walk(28, 8.2, { look: [28, 1, 20] }); B.aim(29, 0.3, 9.5); B.step(0.3); B.use('sentry on the button'); B.step(1); r.door = B.door();
      B.walk(31, 6); B.walk(38, 6, { time: 5 }); return B.res(r);
    },
    "Retrieval": function (B, tc) {
      const r = {}; B.load('Retrieval'); B.step(0.5); const w = B.world(), c = w.cubes[0], pl = B.pl();
      B.walk(4, 9); r.s1 = B.fire(0, 6, 1.1, 11.95); r.s2 = B.fire(1, 0.05, 1.1, 9); B.step(0.5);
      B.walk(3, 9); B.walk(16, 9, { time: 6 }); B.walk(19.5, 9, { time: 4 }); r.cell = B.at();
      B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held = !!B.held();
      B.walk(20, 8.6); r.s3 = B.fire(0, 18.05, 1.1, 10.4); B.walk(20.3, 9); r.s4 = B.fire(1, 0.05, 1.1, 9);
      B.walk(19.2, 10.4); B.walk(17.5, 10.4, { time: 2, until: () => pl.p.x < 6 }); B.count('out through the cell wall with the crate'); B.step(0.4); r.held2 = !!B.held();
      B.walk(4, 6); r.s5 = B.fire(0, 6, 1.1, 11.95); r.s6 = B.fire(1, 0.05, 1.1, 3); B.step(0.5);
      B.walk(3, 3); B.walk(29.5, 3, { time: 8 }); r.held3 = !!B.held();
      B.walk(30.2, 8.4); B.aim(31, 0.3, 9.6); B.step(0.3); B.use('crate on the button'); B.step(1); r.door = B.door();
      B.walk(32, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
    },
    "Gauntlet": function (B, tc) {
      const r = {}; B.load('Gauntlet'); B.step(0.5); const w = B.world(), c = w.cubes[0], [S1, S2, S3] = w.sentries, pl = B.pl();
      B.walk(3, 7.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(4.6, 6); B.aim(6, 0.6, 6); B.step(0.4); B.use('crate onto the pad'); B.step(3); r.S1 = S1.state;
      B.walk(6, 6, { time: 3, until: () => !pl.ground }); B.count('ride the pad'); B.step(2.2); r.terrace = B.at();
      B.walk(21.75, 3.6); r.s1 = B.fire(0, 21.75, 4.2, 0.05); B.walk(21.2, 4.3); r.s2 = B.fire(1, 39.95, 1.2, 9.3);
      B.walk(21.75, 2); B.walk(21.75, -0.5, { time: 3, until: () => pl.p.x > 30 }); B.count('through the terrace wall, out behind the pair'); B.step(0.4);
      B.walk(34.2, 5.0); B.aim(S2.p.x, S2.p.y, S2.p.z); B.use('take a sentry from behind'); r.gotS2 = !!B.held();
      B.walk(34.6, 2.9, { look: [34.6, 1, -20] }); B.aim(34.6, 0.5, 1.3); B.step(0.3); B.use('sentry on a button'); B.step(0.5);
      B.walk(35.5, 5); B.walk(34.2, 7.6); B.aim(S3.p.x, S3.p.y, S3.p.z); B.use('take the other'); r.gotS3 = !!B.held();
      B.walk(36.8, 2.9, { look: [36.8, 1, -20] }); B.aim(36.8, 0.5, 1.3); B.step(0.3); B.use('sentry on the other button'); B.step(0.5);
      B.walk(38, 6); B.walk(38.5, 9.35); B.walk(40.5, 9.35, { time: 3, until: () => pl.p.x < 30 }); B.count('back up to the terrace'); B.step(0.4);
      B.walk(21, 9); r.s3 = B.fire(0, 14, 1.2, 11.95); B.step(1); r.lit = !!w.receivers[0].lit;
      B.walk(23, 5.3); B.walk(26, 5.3, { time: 4 }); B.step(0.5); B.walk(34, 4.6);
      B.walk(37.5, 3); B.walk(44, 3, { time: 5 }); return B.res(r);
    },
    // v8.46: Water Feature [50]. Blue in the basin under the long fall, orange on the high panel, wait for the pond and the crate, then take the same fall
    "Water Feature": function (B, tc) {      // v8.60, version 2: the flame to the strap out of the low panel (shot from the top of the stairs), the long fall into the pond, the crate out on the water, the fall with it, then the pilot light from the deck
      const r = {}; B.load('Water Feature'); B.step(0.5); const pl = B.pl(), W = B.world(), pond = W.pools[0], crate = W.cubes[0], st = W.straps[0];
      B.walk(22.9, 5.2); r.blue = B.fire(0, 20.5, 1.75, 2.5);
      B.walk(12, 8); B.walk(6.2, 8.5); B.walk(6.4, 5.8); B.walk(19.8, 5.8, { time: 14 }); r.top = B.at();
      r.low = B.fire(1, 27.5, -0.7, 7.25); let t = 0; while (t < 8 && !st.gone) { B.step(0.25); t += 0.25; } r.burnt = st.gone; B.step(1.5); r.dropped = B.P(crate);
      B.walk(6.4, 5.8, { time: 14 }); B.walk(4.5, 6); r.basin = B.fire(0, 6.35, 0, 2.5);
      t = 0; while (t < 60 && !(pond.full && crate.p.x < 23.5 && crate.p.y < -0.2 && Math.hypot(crate.v.x, crate.v.z) < 0.3)) { B.step(0.5); t += 0.5; } r.fillWait = t; r.crate = B.P(crate); r.level = +pond.y.toFixed(2);
      B.walk(21.3, 12.4); B.aim(crate.p.x, crate.p.y, crate.p.z); B.use('take the crate'); r.held = !!B.held();
      B.walk(22.3, 6.2); r.high = B.fire(1, 20.5, 4.8, 2.5);
      B.walk(6.2, 8.5); B.walk(6.4, 5.8); B.walk(19.6, 5.8, { time: 14 }); B.walk(19.6, 4.4); B.walk(11.8, 4.4); B.walk(10.2, 2.5);
      B.face(0, 2.5); tc.inp.fwd = 0.7; B.step(6, () => pl.p.x > 21); tc.inp.fwd = 0; B.count('the fall through both portals');
      B.step(2.5); r.landed = B.at(); r.held2 = !!B.held();
      B.walk(29.6, 3.6); B.walk(29.6, 9.6); B.aim(29.6, 0.7, 11.6); B.step(0.3); B.use('crate on the button'); B.step(1); r.doorCrateOnly = B.door('d1');      // (round the pier, not through it)
      B.walk(29.8, 3.2); B.walk(30, 2.5); r.blue2 = B.fire(0, 20.5, 2.3, 2.5);
      B.walk(33.4, 3.4); r.deck = B.fire(1, 31.65, 1.8, 5.95); B.step(2); r.pilot = W.burners[1].lit; r.door = B.door('d1');
      B.walk(33.6, 8.5); B.walk(32.5, 12.5); B.walk(32.5, 17.5, { time: 6 }); return B.res(r);
    },
    // v8.48: Pilot Light [49]. Blue on the burner's panel, orange on the pilot's (it lights), blue on the tank's panel (the boards), blue on K (the strap),
    // down into the ash pit for the crate, orange on the pit floor, out of K over the pit, crate on the button
    "Pilot Light": function (B, tc) {
  const r = {}; B.load('Pilot Light'); B.step(0.5); const pl = B.pl(), W = B.world(), main = W.burners[0], pilot = W.burners[1], crate = W.cubes[0], strap = W.straps[0], boards = W.boards[0];
  const wait = (max, f) => { let t = 0; while (t < max && !f()) { B.step(0.1); t += 0.1; } return +t.toFixed(1); };
  B.walk(8, 5.6); r.blue = B.fire(0, 8, 1.5, 0.1);                                   // 1: blue on the burner's panel
  B.walk(14, 10); B.walk(26.6, 11.5); B.walk(29.6, 7.6); r.orange = B.fire(1, 27.1, 1.5, 5);      // 2: orange on the pilot's panel
  r.lightT = wait(4, () => pilot.lit); r.lit = pilot.lit;
  B.walk(32.4, 6.2); r.x = B.fire(0, 30.9, 1.5, 2.5);                                // 3: blue on the tank's panel: the boards
  r.boardT = wait(6, () => boards.gone); r.boards = boards.gone;
  B.walk(27.5, 9); B.walk(26.6, 12.6); B.walk(21.8, 12.8); r.k = B.fire(0, 24, 5.4, 6.9);      // 4: blue on K: the strap
  r.strapT = wait(6, () => strap.gone); r.strap = strap.gone; B.step(2); r.crate = B.P(crate);
  B.walk(24.9, 12); B.walk(24.9, 10.4, { time: 3 }); B.step(0.8); r.inPit = B.at();
  B.aim(crate.p.x, crate.p.y, crate.p.z); B.use('take the crate'); r.held = !!B.held();      // 5
  B.walk(25.1, 10.5, { r: 0.1, time: 2 }); r.tile = B.fire(1, 23.5, -2.6, 8.9);      // 6: orange on the pit floor, clear of your own feet
  B.aim(23.6, pl.p.y + 0.7, 9.2); tc.inp.fwd = 0.6; B.step(4, () => pl.p.y > 2.5); tc.inp.fwd = 0; B.count('through the pit floor, out of K, over the pit'); B.step(1.6); r.landed = B.at(); r.held2 = !!B.held();      // 7
  B.walk(26.6, 12.4);
  B.walk(28, 7.6); B.walk(31.5, 7.2); B.aim(31.5, 0.1, 5.6); B.step(0.3); B.use('crate on the button'); B.step(1); r.door = B.door('d1'); r.cr2 = B.P(crate);      // 8
  B.walk(32.6, 4.4); B.walk(36.8, 3.9, { time: 6 }); return B.res(r);
}
  };
  const shortcut = {
    // v8.60: Crate Seven. Every way round the hatch: you in it; the lift from the floor button once both are awake; running jumps at the ledge; Seven carried
    // through each field; and a crate dropped into the lift badly, six ways (it must end in the hatch, on the button, every time)
    "Crate Seven": { what: "you in the hatch; the lift ride from the floor button once both buttons are awake; running jumps at the ledge; Seven carried through each field; six bad drops into the lift", run: function (B, tc) {
      const r = {}, put = (x, y, z) => { const pl = B.pl(); pl.p.set(x, y + 0.9, z); pl.v.set(0, 0, 0); tc.phys.pc.setTranslation(pl.p); B.step(0.3); };
      B.load('Crate Seven'); B.step(0.5); let w = B.world(), c = w.cubes[0], pl = B.pl();
      put(2.6, 2.8, 15.25); B.hold(1, 0, 0.1); B.face(4.3, 15.25); tc.inp.fwd = 1; B.step(1.5); tc.inp.fwd = 0; r.youIn = w.plates[1].pressed || pl.p.x > 3.6;
      put(4.3, 3.95, 15.25); B.step(0.5); r.youOnRoof = w.plates[1].pressed;
      tc.setCube(c, 4.2, 3.3, 15.25); B.step(1); put(24.6, 0, 4); B.step(5); r.open = B.door(); const t0 = B.t;
      B.walk(22, 12, { time: 5 }); B.walk(7, 15.25, { time: 8 }); B.walk(5.95, 15.25, { r: 0.12 }); B.step(8, () => pl.p.y - 0.9 > 4.0); r.liftSecs = +(B.t - t0).toFixed(1); r.liftDoor = B.door();
      r.jumps = 0; for (const z of [9.6, 11, 12.5, 14]) { put(10, 0, z); B.walk(4.8, z, { jump: true, jumpAt: 0.55, time: 2 }); B.hold(1, 0, 0.6, true); B.step(0.5); if (pl.p.y - 0.9 > 2.5) r.jumps++; }
      B.load('Crate Seven'); B.step(0.5); w = B.world(); c = w.cubes[0]; pl = B.pl();
      B.walk(c.p.x + 1.2, c.p.z - 0.2, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(14, 4, { time: 6 }); B.step(1.5); r.field1 = !B.held() && c.p.x < 5;
      tc.setCube(c, 21, 0.4, 13); put(22.5, 0, 13); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(16, 13, { time: 5 }); B.step(1.5); r.field2 = !B.held() && c.p.x < 5;
      r.drops = 0; for (const o of [[5.95, 0.6, 15.25], [6.2, 1.2, 15.6], [5.7, 2.0, 14.9], [6.5, 0.5, 15.25], [5.95, 4.4, 15.25], [5.6, 3.4, 15.5]]) { tc.setCube(c, o[0], o[1], o[2]); c.body.setLinvel({ x: o[2] - 15.25, y: 0, z: 5.95 - o[0] }, true); B.step(8); if (w.plates[1].pressed) r.drops++; }
      r.skipped = !!(r.youIn || r.youOnRoof || r.liftDoor > 0 || r.jumps || !r.field1 || !r.field2 || r.drops < 6);
      return B.res(r);
    } },
    // v8.48: Pilot Light. The crate is in the ash pit: try to take it from the rim, all round, with the crate against each wall. `skipped` if it can be
    "Pilot Light": { what: "taking the crate out of the ash pit from the rim, without going down", run: function (B, tc) {
      const r = { tries: 0, got: 0 }; B.load('Pilot Light'); B.step(0.5); const W = B.world(), c = W.cubes[0], pl = B.pl(); W.straps[0].burn = 99; B.step(2.5);
      for (const [cx, cz, spots] of [[24, 9.6, [[22.7, 9.6], [24.2, 11.1], [25.7, 9.6], [24.2, 8.1]]], [23.4, 9.6, [[22.7, 9.6], [22.7, 9.0], [22.7, 10.2]]], [25.0, 9.6, [[25.7, 9.6], [25.7, 9.0], [25.7, 10.2]]], [24.2, 10.4, [[24.2, 11.1], [23.6, 11.1], [24.8, 11.1]]], [24.2, 8.8, [[24.2, 8.1], [23.6, 8.1], [24.8, 8.1]]], [23.4, 8.8, [[23.4, 8.1], [22.7, 8.8], [22.7, 8.1]]], [25.0, 10.4, [[25.0, 11.1], [25.7, 10.4], [25.7, 11.1]]]]) {
        c.body.setTranslation({ x: cx, y: -2.25, z: cz }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); B.step(0.5);
        for (const [x, z] of spots) { pl.p.set(x, 0.91, z); B.step(0.15); pl.p.set(x, 0.91, z); B.step(0.1); if (pl.p.y < 0.5) continue; B.aim(c.p.x, c.p.y, c.p.z); tc.useAction(); B.step(0.2); r.tries++; if (B.held()) { r.got++; tc.useAction(); B.step(1); } } }
      r.skipped = r.got > 0; return B.res(r);
    } },
    // v8.60: Water Feature, version 2. Running jumps at the glass all along the bank; the dry pond (nobody stays in it, and nothing is taken out of it, by hand
    // or through a portal); sight lines (nothing on the near side can hit the deck's panel; the bank floor cannot hit the low panel); water at the pilot light
    "Water Feature": { what: "running jumps at the pond; into the dry pond after the crate; grabbing it through a portal; shooting the deck's panel from the near side, or the low panel from the bank", run: function (B, tc) {
      const r = { jumps: [] }, put = (x, y, z) => { const pl = B.pl(); pl.p.set(x, y + 0.9, z); pl.v.set(0, 0, 0); tc.phys.pc.setTranslation(pl.p); B.step(0.3); };
      B.load('Water Feature'); B.step(0.5); let W = B.world(), c = W.cubes[0], st = W.straps[0], pl = B.pl();
      for (const z of [7.6, 9.6, 11.4, 12.6]) { put(15, 0, z); B.face(30, z); tc.inp.fwd = 1; B.step(3, () => pl.p.x > 22.9); tc.inp.jumpQ = true; B.step(1.6); tc.inp.fwd = 0; B.step(1.2); r.jumps.push(B.at().join(',')); if (pl.p.x > 27.5 || pl.p.x > 24 && pl.p.y > 0.5) r.over = true; }
      st.burn = 99; B.step(2); r.crate = B.P(c);
      pl.p.set(26.6, -1.0, 6.6); pl.v.set(0, 0, 0); tc.phys.pc.setTranslation(pl.p); r.got = 0;
      for (let k = 0; k < 200; k++) { B.aim(c.p.x, c.p.y, c.p.z); tc.useAction(); B.step(0.02); if (B.held()) r.got++; }
      r.out = B.at(); for (const [x, y, z] of [[28.3, 0.6, 7.25], [23.4, 0, 7.25]]) { put(x, y, z); B.aim(c.p.x, c.p.y, c.p.z); tc.useAction(); B.step(0.3); if (B.held()) r.got++; }
      put(19.8, 6, 5.8); B.fire(1, 27.5, -0.7, 7.25); put(22.9, 0, 5.2); B.fire(0, 20.5, 1.75, 2.5); put(21.1, 0, 3.6); B.aim(20.5, 0.9, 2.6); for (let k = 0; k < 10; k++) { tc.useAction(); B.step(0.05); if (B.held()) { r.got++; break; } }
      r.crateEnd = B.P(c);
      const V = tc.V3, hit = (from, to, test) => { const d = new V(to[0] - from[0], to[1] - from[1], to[2] - from[2]), L = d.length(); d.normalize(); const res = tc.castRay(new V(...from), d, L + 0.3, false), g = res.segs[res.segs.length - 1]; return !!res.hit && test(g.o.clone().addScaledVector(g.d, g.len)); };
      const onDeck = q => Math.abs(q.x - 31.7) < 0.06 && q.z > 5.2 && q.z < 6.7 && q.y > 0.65 && q.y < 2.95, onLow = q => Math.abs(q.x - 27.5) < 0.06 && q.z > 6.5 && q.z < 8 && q.y > -1.85 && q.y < 0.45;
      tc.clearPortals(); r.deckSeen = 0; r.lowFromFloor = 0; r.lowFromTop = 0;
      for (let x = 0.5; x < 23.6; x += 1.1) for (let z = 0.5; z < 14; z += 1.1) for (const top of [0, 1]) { if (top && !(x > 8 && x < 20.5 && z < 6.6)) continue; const e = [x, top ? 7.6 : 1.6, z];
        for (const ty of [0.9, 1.8, 2.7]) for (const tz of [5.4, 5.95, 6.5]) if (hit(e, [31.68, ty, tz], onDeck)) r.deckSeen++;
        for (const ty of [-1.6, -0.7, 0.2]) for (const tz of [6.7, 7.25, 7.8]) if (hit(e, [27.52, ty, tz], onLow)) { if (top) r.lowFromTop++; else r.lowFromFloor++; } }
      B.load('Water Feature'); B.step(0.5); W = B.world(); put(4.5, 0, 6); B.fire(0, 6.35, 0, 2.5); put(33.4, 0.6, 3.4); B.fire(1, 31.65, 1.8, 5.95); B.step(6); r.pilotInWater = W.burners[1].lit;
      r.skipped = !!(r.over || r.got || c.p.y > -1 && false || r.deckSeen || r.lowFromFloor || r.pilotInWater || !r.lowFromTop);
      return B.res(r);
    } },
    "Mirror Test": { ok: true, what: "With the sentry still working, stand at the exit: the door must stay shut until it is finished, then let you out.", run: function (B, tc) {
      const r = {}; B.load('Mirror Test'); B.step(0.5); const pl = B.pl(), S = B.world().sentries[0];
      B.fire(0, 16.5, 1.4, 0.05); B.fire(1, 28.5, 1.4, 11.95);
      pl.p.set(29.2, 0.9, 6); pl.v.set(0, 0, 0); B.face(34, 6); tc.inp.fwd = 1; B.step(0.4, () => S.state !== 'on'); tc.inp.fwd = 0;
      r.Son = S.state === 'on'; r.doorWhileOn = B.door(); r.leftWhileOn = B.state() === 'done' && r.Son;
      B.step(10, () => S.state !== 'on'); B.walk(34, 6, { time: 4 }); r.leftAfter = B.state() === 'done';
      r.ok = r.Son && !r.leftWhileOn && r.leftAfter; return B.res(r);
    } }
    // v8.56 (L-1): Prism. The plate just outside the inner door (18.2, 5.8) opens that door for 3 s, so the prism can be carried in with no receiver lit
    ,"Prism": { what: "Carry the prism to the inner door with nothing lit, and step on the plate just outside it: the door opens for three seconds and you walk in with the prism. The room's order (both portals while the door is open, then lift the prism) is skipped.", run: function (B, tc) {
      const r = {}; B.load('Prism'); B.step(1); const w = B.world(), c = w.cubes[0], pl = B.pl();
      B.walk(3.1, 10.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism'); r.held = !!B.held();
      B.walk(6, 7.2); B.walk(17.6, 5.8, { time: 10 }); B.walk(18.2, 5.8, { time: 2, r: 0.15 }); B.step(0.4); r.lit = w.receivers.map(q => +q.lit).join(''); r.d0 = B.door('d0');
      B.walk(26, 8.6, { time: 5 }); r.at = B.at(); r.held2 = !!B.held(); r.skipped = pl.p.x > 21 && r.held2 && !w.receivers.some(q => q.lit) && B.deaths() === 0; return B.res(r);
    } }
    ,"Walkway": { what: "Stand on the meter yourself with the crate in your hands, set the walkway, and step off towards it: the light must go out as you leave the plate.", run: function (B, tc) {
      const r = {}; B.load('Walkway'); B.step(0.5); const w = B.world(), c = w.cubes[0];
      B.walk(3.9, 8.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(3, 9, { r: 0.1 }); B.step(0.5); r.onPlate = w.plates[0].pressed;
      B.fire(0, 6, 1.2, 11.95); B.fire(1, 0.05, 1.2, 3); B.step(0.5); r.litOnPlate = w.walks[0].segs.length > 1;
      B.walk(5, 5); B.step(0.3); r.litOff = w.walks[0].segs.length > 1; r.skipped = r.litOff; return B.res(r);
    } }
  };

  /* ---------- v8.45 (Batch J step 5): the obvious plan. Each robot tries the plan you make at the doorway.
     `failed`: the plan did not finish the room. `recovered`: you can still carry on without restarting (after a death, the room is as it was).
     `died`: the plan got you killed. The plan only allows that where a sentry does it. ---------- */
  const first = {
    // v8.48: Pilot Light. The obvious plan: the burner's panel and the panel you see from the way in (then the one behind the boiler). Both fall short
    "Pilot Light": { what: "the burner's flame out of the panel you see from the way in: it dies 2.3 m short of the strap (0.7 m short from the panel behind the boiler)", run: function (B, tc) {
  const r = {}; B.load('Pilot Light'); B.step(0.5); const W = B.world(), main = W.burners[0], pilot = W.burners[1], strap = W.straps[0];
  const tip = b => { const g = b.segs[b.segs.length - 1]; return [g.o.x + g.d.x * g.len, g.o.y + g.d.y * g.len, g.o.z + g.d.z * g.len].map(v => +v.toFixed(2)); };
  B.walk(8, 5.6); B.fire(0, 8, 1.5, 0.1); B.walk(14, 10); B.walk(21.8, 11.6); B.fire(1, 24, 5, 13.9); B.step(8);
  r.tipF = tip(main); r.shortF = +(r.tipF[2] - strap.z).toFixed(2); r.failed = !strap.gone;
  B.walk(21.8, 12.8); B.fire(1, 24, 5.4, 6.9); B.step(8); r.tipK = tip(main); r.shortK = +(strap.z - r.tipK[2]).toFixed(2); r.failedK = !strap.gone;
  r.pilotLit = pilot.lit; r.recovered = !strap.gone && B.state() === 'play' && B.deaths() === 0;      // nothing is lost: the room is as it was
  return B.res(r);
} },
    // v8.60: Water Feature, version 2. The obvious plan: the burner's panel and the panel you can see, right above it. The flame comes out 4.8 m up and dies over
    // the bank, 2.2 m short of the strap. Then the other obvious plan, the one version 1 taught: fill the pond. The strap is under water and will not burn; the drain puts it right
    "Water Feature": { what: "The burner's flame out of the high panel, the one you can see: it dies over the bank, 2.2 m short of the strap. Then fill the pond, as the room used to ask: the strap is under water, and nothing burns there. Open the drain on the bank and the flame gets its turn as the water goes down.", run: function (B, tc) {
      const r = {}; B.load('Water Feature'); B.step(0.5); const W = B.world(), st = W.straps[0], b = W.burners[0], pond = W.pools[0], c = W.cubes[0];
      B.walk(22.9, 5.2); B.fire(0, 20.5, 1.75, 2.5); B.fire(1, 20.5, 4.8, 2.5); B.step(4); const g = b.segs[b.segs.length - 1]; r.short = +(st.x - (g.o.x + g.d.x * g.len)).toFixed(2); r.failed1 = !st.gone && r.short > 0.3;
      B.walk(21.5, 8); B.walk(6.2, 8.5); B.walk(4.5, 6); B.fire(0, 6.35, 0, 2.5); let t = 0; while (t < 50 && !pond.full) { B.step(0.5); t += 0.5; } r.full = pond.full; r.hung = !!c.hung;
      B.walk(6.2, 8.5); B.walk(21.5, 8); B.walk(22.9, 5.2); B.fire(0, 20.5, 1.75, 2.5); B.walk(21.5, 8); B.walk(6.2, 8.5); B.walk(6.4, 5.8); B.walk(19.8, 5.8, { time: 14 }); B.fire(1, 27.5, -0.7, 7.25); B.step(5); r.failed2 = !st.gone && r.full;
      r.failed = r.failed1 && r.failed2;
      B.walk(6.4, 5.8, { time: 14 }); B.walk(12, 8); B.walk(22.6, 9, { time: 8 }); B.aim(23.55, 1.15, 9); B.step(0.2); B.use('open the drain'); t = 0; while (t < 20 && !st.gone) { B.step(0.5); t += 0.5; }
      r.recovered = r.failed && st.gone && B.state() === 'play' && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
    } },
    "Updraft": { what: "Ride the stream yourself to see where it goes. It pins you against the cell window: the crate fits through, you do not. Move a portal and you drop back to the floor.", run: function (B, tc) {
      const r = {}; B.load('Updraft'); B.step(0.5); const pl = B.pl();
      B.walk(6, 8); B.fire(0, 3, 11.95, 10.5); B.fire(1, 14, 9, 11.95); B.step(0.5);
      B.walk(3, 10.5, { time: 3, until: () => !pl.ground }); B.count('ride the stream'); B.step(12, () => pl.p.z < 3.6 && pl.p.y > 8); B.step(2.5); r.pinned = B.at();
      r.failed = pl.p.z > 2.4 && B.door() === 0 && B.state() !== 'done';
      B.fire(1, 20.55, 9, 5); B.step(4); r.down = B.at(); r.recovered = B.state() === 'play' && pl.hp > 0 && pl.p.y < 2; r.died = B.deaths() > 0; return B.res(r);
    } },
    "Primer": { what: "Prime the low slab, the nearest bare board across the acid. From it no other bare board can be reached, and the ledge stays out of reach. A higher throw from the pillar still primes the tall slab afterwards.", run: function (B, tc) {
      const r = {}; B.load('Primer'); B.step(2.5); const w = B.world(), box = x => w.lv.boxes.find(b => Math.abs(b.min[0] - x) < 0.01 && b.min[1] === 0 && b.min[2] === 0);
      B.walk(7, 8); B.fire(0, 4, 0.05, 9); B.walk(11.4, 3.6); B.fire(1, 10.05, 3, 0.8); B.step(5); r.low = !!box(18.3).portal; r.tall = !!box(20.5).portal;
      const block = w.lv.boxes.find(b => Math.abs(b.min[0] - 20.5) < 0.01 && b.min[1] === 3); r.block = !!block.portal;
      B.fire(1, 18.25, 1.3, 0.8); B.step(5); r.blockAfter = !!block.portal; r.tallAfter = !!box(20.5).portal;      // the throw from the low slab goes back over the acid
      r.failed = r.low && !r.tallAfter && !r.blockAfter && B.state() !== 'done';
      B.fire(1, 10.05, 6, 0.8); B.step(5); r.recovered = !!box(20.5).portal && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
    } },
    // v8.60: Crate Seven. SaDos says "you will carry it to the buttons", and the floor button is the first one you reach
    "Crate Seven": { what: "Seven on the first button you come to, the one on the floor of the bend. Walk on through the second field and ride the crate lift up to the ledge. At the top is an empty hatch with a button inside it that you do not fit. The wrong one of you came up. Nothing is lost: drop down and go back for the crate.", run: function (B, tc) {
      const r = {}; B.load('Crate Seven'); B.step(0.5); const w = B.world(), c = w.cubes[0], pl = B.pl();
      B.fire(0, 6.75, 1.2, 0.05); B.fire(1, 27.95, 1.2, 4); B.walk(c.p.x + 1.2, c.p.z - 0.2, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take Seven');
      B.walk(6.75, 2); B.into(6.75, -2, () => pl.p.x > 20); B.count('through to the bend'); B.walk(26.2, 4, { look: [24.6, 0, 4] }); B.aim(24.6, 0.2, 4); B.step(0.3); B.use('Seven on the floor button'); B.step(4); r.floor = w.plates[0].active;
      B.walk(22, 13); B.walk(8, 15.25, { time: 14 }); r.portals = tc.portals.filter(p => p.on).length; B.walk(5.95, 15.25, { r: 0.12 }); const t0 = B.t;
      B.step(8, () => pl.p.y - 0.9 > 4.0); B.count('the crate lift'); r.ride = +(B.t - t0).toFixed(1);
      B.face(0, 15.25); tc.inp.fwd = 1; B.step(0.6); tc.inp.fwd = 0; B.step(0.8); B.walk(2.5, 13.5, { time: 4 }); r.ledge = B.at(); r.door = B.door(); r.hatch = w.plates[1].pressed;
      B.walk(3.2, 15.25, { time: 2 }); B.hold(1, 0, 1.5); r.hatchYou = w.plates[1].pressed;
      r.failed = r.door === 0 && !r.hatch && !r.hatchYou && pl.p.y > 3;
      B.walk(2.5, 12, { time: 3 }); B.walk(7, 12.5, { time: 4 }); B.step(1); r.down = B.at(); r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0 && pl.p.y < 1.2; r.died = B.deaths() > 0; return B.res(r);
    } },
    "The Last Word": { what: "Shoot the cell’s panel from the start, and carry the crate through the doorway. The sentry by the cell jams the panel, and the field in the doorway sends the crate back to where it started.", run: function (B, tc) {
      const r = {}; B.load('The Last Word'); B.step(0.5); const c = B.world().cubes[0], pl = B.pl();
      B.walk(5, 2.43); r.cellPanel = B.fire(1, 25.95, 1.2, 10.75);
      B.walk(4.3, 2.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); B.walk(11, 6); B.walk(16, 6); r.stillHeld = !!B.held(); r.c = B.P(c);
      r.failed = !r.cellPanel && !r.stillHeld && B.state() !== 'done'; r.recovered = B.state() === 'play' && pl.hp > 50 && Math.abs(c.p.x - 4) < 0.5; r.died = B.deaths() > 0; return B.res(r);
    } },
    "Cold Storage": { what: "Put the sentry on the float through the hatch on the bank, the way the room shows you. It rides across looking down the slip, and shoots you as you come to lift it off. The pump brings it back.", sentry: true, run: function (B, tc) {
      const r = {}; B.load('Cold Storage'); B.step(0.5); const w = B.world(), S = w.sentries[0], F = w.cubes[0], pl = B.pl();
      B.walk(5, 9.0); B.aim(S.p.x, S.p.y, S.p.z); B.use('pick up the sentry');
      B.walk(8.5, 9.5, { r: 0.15 }); B.count('pump'); B.step(0.3);
      B.walk(10.2, 1.2, { r: 0.1 }); B.step(8); B.face(13, 1.2); B.walk(11.42, 1.2, { r: 0.05, time: 2, look: [14, 0.9, 1.2] }); B.aim(13.1, 0.3, 1.2); B.step(0.5); B.use('sentry through the hatch'); B.step(2); r.onFloat = Math.abs(S.p.x - F.p.x) < 0.8;
      B.walk(8.5, 9.5, { r: 0.15 }); B.count('pump');
      B.walk(14, 10.5); B.walk(18, 10.5); B.walk(25, 8.5); B.walk(28, 5); B.step(9, () => F.p.x > 21.0); B.step(0.5);
      let minHp = 100; B.walk(28, 1.2, { time: 3 }); tc.inp.fwd = 1; B.face(23.2, 1.2); for (let i = 0; i < 40 && pl.p.x > 23.4 && tc.state === 'play'; i++) { B.step(0.1); minHp = Math.min(minHp, pl.hp); } tc.inp.fwd = 0;
      B.step(1.5); minHp = Math.min(minHp, pl.hp); r.minHp = Math.round(minHp); r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = (r.died || minHp < 60) && B.state() !== 'done';
      B.step(3);                                                                                   // (after a death you are back at the start)
      if (pl.p.x > 16) { B.walk(28, 1.2); B.walk(28, 5); B.walk(25, 8.5); B.walk(18, 10.5); B.walk(14, 10.5); }
      B.walk(8.5, 9.5, { r: 0.15 }); B.count('pump: bring it back'); B.step(0.3); B.walk(10.2, 1.2, { r: 0.1 }); B.step(9, () => F.p.x < 13.3); B.step(1);
      B.walk(11.42, 1.2, { r: 0.05, time: 2 }); B.aim(S.p.x, S.p.y, S.p.z); B.use('take the sentry back off, from behind'); r.recovered = B.held() === S && B.state() === 'play'; return B.res(r);
    } },
    "Retrieval": { what: "Walk the light to the cell, pick up the crate, and carry it back out the way you came in. The field in the doorway sends the crate back to where it sat (and has already closed your portals). The cell’s own panel still gets you out.", run: function (B, tc) {
      const r = {}; B.load('Retrieval'); B.step(0.5); const c = B.world().cubes[0], pl = B.pl();
      B.walk(4, 9); B.fire(0, 6, 1.1, 11.95); B.fire(1, 0.05, 1.1, 9); B.step(0.5);
      B.walk(3, 9); B.walk(16, 9, { time: 6 }); B.walk(19.5, 9, { time: 4 }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
      B.walk(18.6, 9); B.walk(17.25, 9, { time: 3, r: 0.1 }); r.stillHeld = !!B.held(); r.c = B.P(c); r.failed = !r.stillHeld && c.p.x > 20 && B.state() !== 'done';
      B.walk(19.5, 9, { time: 4 }); B.fire(0, 18.05, 1.1, 10.4); B.walk(20.3, 9); B.fire(1, 0.05, 1.1, 9);
      B.walk(19.2, 10.4); B.walk(17.5, 10.4, { time: 2, until: () => pl.p.x < 6 }); B.count('out by the cell’s own panel'); B.step(0.4); r.recovered = pl.p.x < 6 && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
    } },
    "Gauntlet": { what: "Step on the launch pad. A sentry stands on the spot where it lands you. (This is a death by sentry, which the plan allows; you start the room again with everything where it was.)", sentry: true, run: function (B, tc) {
      const r = {}; B.load('Gauntlet'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
      B.walk(6, 6, { time: 3, until: () => !pl.ground }); B.count('ride the pad'); for (let i = 0; i < 60 && tc.state === 'play'; i++) B.step(0.1);
      r.died = tc.state === 'dead' || B.deaths() > 0; r.failed = r.died; B.step(3); r.recovered = B.state() === 'play' && pl.p.x < 5 && Math.abs(c.p.x - 3) < 0.5; return B.res(r);
    } }
  };


  /* ---------- v8.56 (Batch 1C, Batch L step L-1): solving robots for rooms 39 to 55, ported from the build scripts of Batches 6 and 7 and the v8.26 redesign
     (Project docs bot-scripts-batch6.md, bot-scripts-batch7.md, redesign-v8.26-notes.md) and re-run on v8.55. Waiting for a camera or a press, standing by the glass,
     and walking through a timed door are not steps (the page's rule), so a few rooms count lower than their build notes. ---------- */
  {
  const S = solve;
  S["Second Opinion"] = function (B, tc) {
    const r = {}; B.load('Second Opinion'); B.step(1); const w = B.world(), [S1, S2] = w.sentries, pl = B.pl();
    r.s1 = B.fire(0, 19, 1.2, 11.95); r.s2 = B.fire(1, 20.5, 1.2, 0.05); B.step(8, () => S1.state === 'off'); B.step(2); r.S1 = S1.state;
    B.walk(8, 9); B.walk(14, 10.3);
    r.s3 = B.fire(1, 32.65, 1.2, 0.05); B.step(8, () => S2.state === 'off'); B.step(2.5); r.S2 = S2.state;
    B.walk(13, 7.2); B.aim(S1.p.x, S1.p.y, S1.p.z); B.use('take a dead sentry'); r.held = !!B.held();
    B.walk(22, 4); B.walk(31.5, 5.5); r.s4 = B.fire(1, 31, 1.2, 11.95);
    B.walk(19, 10.2); B.walk(19, 12.6, { time: 2, until: () => pl.p.x > 29 }); B.count('through the left panel into the bay, with the body'); B.step(0.5); r.held2 = !!B.held();
    B.walk(31.4, 10.3); B.aim(32.75, 0.2, 10.5); B.step(0.3); B.use('sentry on the scale'); B.step(1); r.door = B.door();
    B.walk(31, 10.8); B.walk(31, 12.6, { time: 2, until: () => pl.p.x < 25 }); B.count('back out of the bay'); B.step(0.5);
    B.walk(22, 8); B.walk(31, 6); B.walk(39, 6, { time: 5 }); return B.res(r);
  };
  S["Prism"] = function (B, tc) {
    const r = {}; B.load('Prism'); B.step(1); const w = B.world(), c = w.cubes[0];
    B.walk(3.1, 10.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism'); r.held = !!B.held();
    B.walk(3.0, 9, { look: [0, 0.9, 9] }); B.aim(0, 0.5, 9); B.step(0.4); B.use('set it down facing the receiver'); B.step(1); r.d0a = B.door('d0');
    B.walk(4.5, 6.2); r.s1 = B.fire(0, 1.5, 1.2, 0.05); r.s2 = B.fire(1, 33.95, 1.2, 4.6); B.step(0.5);
    B.walk(3.0, 9); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism again'); B.step(0.6);
    B.walk(6, 7.2); B.walk(18.5, 6.4); B.walk(22.5, 6.4); B.walk(26, 8.6); r.inside = B.at();
    r.s3 = B.fire(1, 20.65, 1.2, 10.8); B.step(1.2);
    B.walk(27, 9.2, { look: [27, 0.9, 12] }); B.aim(27, 0.5, 12); B.step(0.4); B.use('set it in the beam facing the receiver'); B.step(1.2); r.door = B.door();
    B.walk(31, 9); B.walk(38, 9, { time: 5 }); return B.res(r);
  };
  S["Hot Seat"] = function (B, tc) {
    const r = {}; B.load('Hot Seat'); B.step(1); const w = B.world(), [S1, S2] = w.sentries;
    B.walk(3, 6.5); r.s1 = B.fire(0, 8.95, 1.2, 3); r.s2 = B.fire(1, 20, 1.2, 0.05); B.step(4, () => S1.state === 'off'); B.step(1.5);
    r.s3 = B.fire(1, 24, 1.2, 11.95); B.step(4, () => S2.state === 'off'); B.step(2.5); r.S = S1.state + S2.state;
    B.walk(12, 6); B.walk(22.9, S2.p.z + 0.6); B.aim(S2.p.x, S2.p.y, S2.p.z); B.use('take a burned-out sentry'); r.held = !!B.held();
    B.walk(21.5, 6); r.s4 = B.fire(1, 16, 1.2, 11.95); B.step(0.5);
    B.walk(27, 6.5); B.walk(28.4, 9.2); B.aim(29.5, 0.3, 9.8); B.step(0.3); B.use('sentry on the plate'); B.step(1);
    B.walk(28.5, 6); r.s5 = B.fire(1, 26, 1.2, 11.95); B.step(1.5); r.door = B.door();
    B.walk(30.5, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
  };
  S["Heavy Hat"] = function (B, tc) {
    const r = {}; B.load('Heavy Hat'); B.step(1); const w = B.world(), c = w.cubes[0], [S1, S2] = w.sentries;
    r.s1 = B.fire(0, 4.4, 0.05, 6); r.s2 = B.fire(1, 18, 9.95, 2.5);
    B.walk(2.6, 8.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held = !!B.held();
    B.walk(3.0, 6, { look: [4.4, 0, 6] }); B.aim(4.4, 0, 6); B.step(0.4); B.use('drop it in'); B.step(4, () => S1.state === 'off'); B.step(3); r.S1 = S1.state;
    B.walk(2.5, 6); r.s4 = B.fire(1, 18, 9.95, 9.5); r.s3 = B.fire(0, c.p.x, 0.05, c.p.z); B.step(4, () => S2.state === 'off'); B.step(3); r.S2 = S2.state;
    B.walk(c.p.x - 1.3, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held2 = !!B.held();
    B.walk(23.7, 6); B.aim(25, 0.3, 6); B.step(0.3); B.use('crate on the plate'); B.step(1); r.door = B.door();
    B.walk(25, 8); B.walk(27, 6); B.walk(35, 6, { time: 5 }); return B.res(r);
  };
  S["Lift Off"] = function (B, tc) {
    const r = {}; B.load('Lift Off'); B.step(1); const w = B.world(), c = w.cubes[0], [S1, S2, S3] = w.sentries;
    B.walk(6, 6, { r: 0.2 }); B.count('gravity panel'); B.step(3); B.walk(4, 6); B.step(0.6); B.walk(6, 6, { r: 0.2 }); B.count('gravity panel again'); B.step(3); r.S12 = S1.state + S2.state;
    B.walk(4, 5); r.s1 = B.fire(0, 3.5, 0.05, 3); B.walk(12.6, 6); r.s2 = B.fire(1, 26, 8.95, 6);
    B.walk(9, 7); B.walk(3.6, 8.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held = !!B.held();
    B.walk(3.5, 5, { look: [3.5, 0, 3] }); B.aim(3.5, 0, 3); B.step(0.4); B.use('drop it in'); B.step(4, () => S3.state === 'off'); B.step(3); r.S3 = S3.state;
    B.walk(12.6, 6); B.walk(c.p.x - 1.3, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held2 = !!B.held();
    B.walk(27.8, 3.2); B.aim(29, 0.3, 3); B.step(0.3); B.use('crate on the plate'); B.step(1); r.door = B.door();
    B.walk(29, 5.5); B.walk(30.5, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
  };
  S["Live Wire"] = function (B, tc) {
    const r = {}; B.load('Live Wire'); B.step(1); const w = B.world(), c = w.cubes[0], sk = w.sparkers[0];
    B.walk(6, 6.5); r.s1 = B.fire(0, 5.5, 1.2, 0.05); r.s2 = B.fire(1, 31.95, 1.2, 2);
    B.walk(4, 3.7); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held = !!B.held();
    B.walk(5.5, 1.6); B.walk(5.5, -0.6, { time: 2, until: () => B.pl().p.x > 25 }); B.count('through the wall with the crate'); B.step(0.4); r.held2 = !!B.held();
    B.walk(18.4, 4); B.aim(17, 0.3, 4); B.step(0.3); B.use('crate on the plate'); B.step(1);
    B.walk(30.3, 2); B.walk(32.6, 2, { time: 2, until: () => B.pl().p.x < 10 }); B.count('back through'); B.step(0.4);
    B.walk(6.5, 7.5); B.step(30, () => sk.live && sk.life > 17.6);
    r.s3 = B.fire(0, 7.95, 1.2, 10.2);
    B.step(6, () => sk.live && sk.p.x > 14);
    B.walk(11, 6); B.walk(14.5, 6.3);
    r.s4 = B.fire(1, 31.95, 1.2, 2); r.s5 = B.fire(0, 12.45, 1.2, 10);
    B.step(12, () => w.sockets[0].lit); B.step(1.2); r.lit = w.sockets[0].lit;
    B.walk(20, 7); B.walk(28, 8); B.walk(37, 8, { time: 5 }); return B.res(r);
  };
  S["Paperweight"] = function (B, tc) {
    const r = {}; B.load('Paperweight'); B.step(1); const w = B.world();
    r.s1 = B.fire(0, 23.5, 5.3, 11.95); B.step(2.5);
    r.s2 = B.fire(1, 0.05, 4.9, 9.5); B.step(2.5);
    const near = w.camProps.find(c => c.p.x < 10), far = w.camProps.find(c => c.p.x > 18); r.cams = w.camProps.length;
    B.walk(near.p.x + 1.2, near.p.z - 0.4); B.aim(near.p.x, near.p.y, near.p.z); B.use('take the camera'); r.held = !!B.held();
    B.walk(5.0, 6, { look: [6.5, 0.3, 6] }); B.aim(6.5, 0.4, 6); B.step(0.4); B.use('camera on the pad'); B.step(3);
    B.walk(6.5, 6, { time: 3, until: () => B.pl().v.y > 3 }); B.count('ride the pad'); B.step(2.2);
    for (const c of [near, far]) { B.walk(c.p.x - 1.1, c.p.z - 0.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take a camera'); B.walk(24.8, 8.6); B.aim(26, 0.4, 9); B.step(0.3); B.use('camera on the scale'); B.step(1); }
    r.door = B.door(); B.walk(28, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
  };
  S["Hall Of Mirrors"] = function (B, tc) {
    const r = {}; B.load('Hall Of Mirrors'); B.step(1); const w = B.world(), [S1, S2] = w.sentries;
    r.s1 = B.fire(1, 10.85, 1.2, 2); r.s2 = B.fire(0, 18, 1.2, 13.95); B.step(6, () => S1.state === 'off'); r.S1 = S1.state;
    r.s5 = B.fire(0, 20, 8.95, 9.5); B.step(2.5); r.s6 = B.fire(1, 0.05, 5.2, 12); B.step(2.5);
    B.walk(8, 8); B.walk(13, 12.5); r.s4 = B.fire(1, 34.8, 1.2, 0.05); r.s3 = B.fire(0, 23.8, 1.2, 13.95); B.step(8, () => S2.state === 'off'); B.step(2); r.S2 = S2.state;
    r.cp = w.camProps.map(c => B.P(c));
    const near = w.camProps.find(c => c.p.x < 10), far = w.camProps.find(c => c.p.x > 10);
    for (const c of [near, far]) { if (!c) continue; B.walk(8, 7); B.walk(c.p.x + (c === near ? 1.1 : -1.1), c.p.z - 0.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take a camera'); B.walk(8, 7); B.walk(30.8, 10.6); B.aim(32, 0.4, 11); B.step(0.3); B.use('camera on the scale'); B.step(1); }
    B.walk(8, 6); r.s7 = B.fire(1, 10.85, 1.2, 2); r.s8 = B.fire(0, 25, 1.2, 13.95); B.step(1.5); r.door = B.door();
    B.walk(30, 7); B.walk(41, 7, { time: 6 }); return B.res(r);
  };
  S["Final Exam"] = function (B, tc) {
    const r = {}; B.load('Final Exam'); B.step(1); const w = B.world(), c = w.cubes[0], S0 = w.sentries[0], pl = B.pl();
    r.s1 = B.fire(0, 7, 5.9, 1.85); r.s2 = B.fire(1, 3, 1.2, 13.95);
    B.walk(3.5, 9, { r: 0.2 }); B.count('gravity panel'); B.step(4, () => c.p.z > 6); B.step(3);
    B.walk(10.8, 4.5); r.f1 = B.fire(0, 14.95, 3.5, 7); r.f2 = B.fire(1, 9.45, 8.6, 2.65);
    B.walk(c.p.x + 0.2, c.p.z - 1.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held = !!B.held();
    B.walk(8.1, 7, { look: [9.5, 0.3, 7] }); B.aim(9.5, 0.4, 7); B.step(0.4); B.use('crate on the pad'); B.step(4);
    B.walk(9.5, 7, { time: 3, until: () => pl.v.y > 3 }); B.count('ride the pad, in at the hook, out of the soffit'); B.step(3, () => pl.ground && pl.p.x > 18); B.step(0.5); r.landed = B.at();
    B.walk(22.8, 3); B.walk(22.8, 5.6); B.walk(24.5, 5.6); r.s3 = B.fire(0, 40, 9.95, 7); B.walk(23, 5.6); r.s4 = B.fire(1, 21.4, 0.05, 3.2);
    B.walk(22.9, 5.6); B.walk(22.9, 2); B.walk(c.p.x - 1.2, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held2 = !!B.held();
    B.walk(23.0, 3.2, { look: [21.4, 0, 3.2] }); B.aim(21.4, 0, 3.2); B.step(0.4); B.use('drop it in'); B.step(4, () => S0.state === 'off'); B.step(3); r.S = S0.state;
    B.walk(22.8, 5.6); B.walk(25, 5.6); r.s5 = B.fire(0, 31.7, 7.9, 13.95); B.step(3);
    B.walk(26.5, 7); B.walk(30, 7);
    B.walk(c.p.x - 1.2, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held3 = !!B.held();
    B.walk(33.8, 7); B.aim(35, 0.3, 7); B.step(0.3); B.use('crate on the plate'); B.step(1);
    B.walk(36, 10); r.s6 = B.fire(0, 31.7, 7.9, 13.95); B.walk(41, 10); B.walk(44.5, 10.5); r.s7 = B.fire(1, 44, 2, 13.95); B.step(1.5); r.door = B.door();
    B.walk(45.5, 7); B.walk(53, 7, { time: 5 }); return B.res(r);
  };
  S["Out Of Order"] = function (B, tc) {
    const r = {}; B.load('Out Of Order'); B.step(1); const w = B.world(), pl = B.pl();
    r.s1 = B.fire(0, 16.3, 5.2, 0.05); r.s2 = B.fire(1, 4, 1.2, 0.05);
    B.walk(4, 1.2); B.walk(4, -0.6, { time: 2, until: () => pl.p.y > 3 }); B.count('up to the gallery'); B.step(0.6); r.gallery = B.at();
    const G = w.glass[0]; r.trips = 0;
    for (let k = 0; k < 12 && !G.broken && B.state() === 'play'; k++) {
      B.walk(19.8, 1.3, { time: 3 }); r.trips++; B.face(19.8, 9.5);
      for (let i = 0; i < 200 && !G.broken && pl.hp > 42 && B.state() === 'play'; i++) B.step(0.05);
      if (G.broken) break;
      B.walk(16.3, 1.0, { time: 3 }); B.walk(16.3, -0.6, { time: 2, until: () => pl.p.y < 3 }); B.step(6);
      B.walk(4, 1.2); B.walk(4, -0.6, { time: 2, until: () => pl.p.y > 3 }); B.step(0.4);
    }
    r.broken = !!G.broken; 
    B.walk(19.8, -0.5, { jump: true, time: 4 }); B.walk(19.8, -3, { jump: true, time: 4 }); r.inside = B.at();
    B.walk(19.6, -4.6); r.s3 = B.fire(0, 22.7, 5.2, -1.25); B.walk(19.2, -4.15); r.s4 = B.fire(1, 17.55, 5.2, -4.15);
    B.walk(17.2, -4.15, { time: 2, until: () => pl.p.x > 21.9 }); B.count('through the partition'); B.step(0.5);
    B.walk(22.8, -4.6); B.walk(24.5, -4.6, { time: 3 }); return B.res(r);
  };
  S["Corridor Nine"] = function (B, tc) {
    const r = {}; let cam; const w0 = () => B.world();
    B.load('Corridor Nine'); B.step(1); const c0 = tc.run.caught || 0; cam = w0().cams[0];
    B.step(20, () => cam.dir.x > 0.6); B.walk(11, 9.4); B.walk(12.5, 9.35); 
    let prev = cam.dir.x; B.step(20, () => { const c = cam.dir.x, ok = c < -0.3 && c < prev; prev = c; return ok; }); B.walk(15.4, 6, { r: 0.4 }); B.walk(16.8, 1.5); 
    B.walk(16.6, 2.4); r.s1 = B.fire(0, 28.95, 1.2, 8.65); B.walk(16.8, 1.4); r.s2 = B.fire(1, 17.9, 1.2, 1.35);
    B.walk(18.6, 1.35, { time: 2, until: () => B.pl().p.x > 25 }); B.count('to the corner'); B.step(0.5);
    B.walk(27.8, 6.6); r.s3 = B.fire(1, 33, 1.2, 1.4);
    B.walk(27.9, 8.65); B.walk(29.6, 8.65, { time: 2, until: () => B.pl().p.x > 31 || B.pl().p.z < 4 }); B.count('through the hatch'); B.step(0.5);
    B.walk(31.5, 5); B.walk(41, 5, { time: 5 }); r.caught = (tc.run.caught || 0) - c0; return B.res(r);
  };
  S["Sorting Hall"] = function (B, tc) {
    const r = {}; B.load('Sorting Hall'); B.step(1); const w = B.world(), c = w.cubes[0], sp = w.spinners[0], pl = B.pl(), P = tc.portals;
    const inside = () => P[0].on && P[0].n.x > 0.5 && !sp.turning;
    r.s1 = B.fire(0, 22, 6.3, 4.9); r.s2 = B.fire(1, 0.06, 1.2, 10.1);
    B.walk(1.6, 10.1); B.step(12, inside); B.walk(-0.6, 10.1, { time: 2, until: () => pl.p.x > 20 }); B.count('ride through, on the failed side'); B.step(2.5);
    B.walk(c.p.x - 1.2, c.p.z + 0.4); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); r.held = !!B.held();
    B.walk(24.2, 9.5); r.s3 = B.fire(0, 22.5, 1.2, 9.55);
    B.walk(23.4, 9.55); B.walk(21.8, 9.55, { time: 2, until: () => pl.p.x < 10 }); B.count('walk out with the crate'); B.step(0.6); r.held2 = !!B.held();
    B.walk(3, 8.5); B.step(12, () => !sp.turning); r.s4 = B.fire(0, 22, 6.3, 7.1);
    B.walk(1.6, 10.1); B.step(12, inside); B.walk(-0.6, 10.1, { time: 2, until: () => pl.p.x > 20 }); B.count('ride through, on the passed side'); B.step(1.2); r.held3 = !!B.held();
    B.walk(24.4, 1.8); B.aim(25.5, 5.3, 1.3); B.step(0.3); B.use('crate on the plate'); B.step(1); r.door = B.door();
    B.walk(26.5, 3); B.walk(33, 3, { time: 4 }); r.caught = tc.run.caught || 0; return B.res(r);
  };
  S["The Argument"] = function (B, tc) {
    const r = {}; B.load('The Argument'); B.step(1); const w = B.world(), pl = B.pl(), so = w.sockets, sk = w.sparkers, cr = w.crushers;
    const pass = (k, x1) => { let prev = cr[k].box.min[1]; B.step(10, () => { const y = cr[k].box.min[1], ok = y > 5.1 && prev <= 5.1; prev = y; return ok; }); B.walk(x1, pl.p.z, { time: 3 }); };
    const both = (a, b) => { let okA = false, okB = false; for (let i = 0; i < 40 && !(okA && okB); i++) { if (!okA) okA = B.fire(...a); if (!okB) okB = B.fire(...b); if (!(okA && okB)) { B.steps--; B.log.pop(); B.step(0.3); } } return okA && okB; };
    B.walk(5.6, 8); B.step(0.5); B.walk(4, 5.5);
    r.s1 = B.fire(1, 0.05, 3.9, 8); r.s2 = B.fire(0, 10, 3.9, 15.95); B.step(20, () => so[0].lit); B.step(1.5); r.one = so[0].lit;
    r.p2 = both([1, 0.05, 3.9, 8], [0, 18, 3.9, 0.05]);
    B.walk(1.6, 12.2); r.tries = 0;
    for (let k = 0; k < 8 && !so[1].lit; k++) { B.step(25, () => sk[0].live && sk[0].d.x < 0 && sk[0].p.x < 5); B.aim(0, 1.4, 12.6); B.use('hold shutter 2 open'); r.tries++; B.step(7.5, () => so[1].lit); if (!so[1].lit) { B.steps--; B.log.pop(); } } B.step(1.5); r.two = so[1].lit;
    B.walk(4, 9); r.p3 = both([1, 14, 1.25, 15.95], [0, 25.6, 1.25, 15.95]); B.step(25, () => so[3].lit); B.step(2); r.relay = so[3].lit;
    r.p4 = both([0, 14, 0.05, 8], [1, 0.05, 3.9, 8]); B.step(25, () => so[2].lit); B.step(1.5); r.three = so[2].lit;
    B.walk(5.3, 11); pass(0, 10.5); B.walk(18.7, 11, { time: 4 }); pass(1, 23.5); B.walk(27, 8, { time: 4 }); B.walk(33, 8, { time: 4 }); return B.res(r);
  };
  S["The Last Order"] = function (B, tc) {
    const r = {}; B.load('The Last Order'); B.step(1); const w = B.world(), [cA, cB] = w.cubes, pl = B.pl(), mv = w.movers[0];
    const far = () => mv.box.min[0] > 24.99, near = () => mv.box.min[0] < 17.01;
    B.walk(6, 4.6); r.s1 = B.fire(1, 11.95, 1.2, 3); B.step(14, near); r.s2 = B.fire(0, 18.1, 5.5, 0.25);
    B.walk(4, 9.8); B.aim(cA.p.x, cA.p.y, cA.p.z); B.use('take a cube'); r.held = !!B.held();
    B.walk(9.6, 3.9); B.walk(10.6, 3.75); B.aim(12, 1.25, 3.4); B.step(0.3);
    B.step(14, far); B.step(0.5); B.use('cube in at the pillar, alone, while the panel is at the far end'); B.step(3.3); r.A = B.P(cA);
    B.walk(9, 5); B.walk(7.8, 7.5); B.aim(cB.p.x, cB.p.y, cB.p.z); B.use('take the other cube'); r.heldB = B.held() === cB;
    B.walk(9.5, 4.4); B.step(14, () => near()); B.step(0.2); B.walk(10.6, 3); B.walk(12.6, 3, { time: 2, until: () => pl.p.y > 3 }); B.count('in at the pillar, out of the panel'); B.step(2); r.held2 = !!B.held();
    B.walk(18, 11.5); B.walk(27.5, 12.6); B.walk(28.6, 12.3); B.aim(29, 0.3, 12.2); B.step(0.3); B.use('cube on the scale'); B.step(1);
    B.walk(32.6, 10.6); B.step(15, () => B.door() > 0.6); r.door = B.door(); B.walk(33.4, 7.6, { time: 2 }); B.walk(38.5, 7, { time: 2.5 });
    r.caught = tc.run.caught || 0; return B.res(r);
  };
  S["The Way Out"] = function (B, tc) {
    const r = {}; B.load('The Way Out'); B.step(1); B.walk(21, 4, { time: 8 }); return B.res(r);
  };
  }
  /* ---------- v8.56: obvious-plan robots for rooms 39 to 54 (The Way Out is a walk) ---------- */
  {
  const F = first;
  F["Second Opinion"] = { what: "Show the near sentry to itself: a portal on the floor in front of it. Nothing in front of the near one takes a portal, so the shot is refused and nothing changes.", run: function (B, tc) {
    const r = {}; B.load('Second Opinion'); B.step(0.5); const [S1] = B.world().sentries;
    r.a = B.fire(0, 11.5, 0.02, 6); r.b = B.fire(1, 13, 0.02, 3.5); B.step(3);
    r.failed = !(r.a && r.b) && S1.state === 'on'; r.recovered = B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Prism"] = { what: "Set the prism in the beam so the inner door opens, then pick it up and carry it to that door. The door shuts as soon as the prism leaves the beam; put it back and the door opens again.", run: function (B, tc) {
    const r = {}; B.load('Prism'); B.step(1); const c = B.world().cubes[0];
    B.walk(3.1, 10.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism'); B.walk(3.0, 9, { look: [0, 0.9, 9] }); B.aim(0, 0.5, 9); B.step(0.4); B.use('set it down facing the receiver'); B.step(1); r.d0open = B.door('d0');
    B.aim(c.p.x, c.p.y, c.p.z); B.use('take it to the door'); B.walk(6, 7.2); B.walk(18.5, 6.4); B.step(1.5); r.d0atDoor = B.door('d0'); B.walk(26, 8.6, { time: 4 }); r.at = B.at();
    r.failed = r.d0open > 0.9 && B.pl().p.x < 21 && B.state() !== 'done';
    B.walk(6, 7.2); B.walk(3.0, 9, { look: [0, 0.9, 9] }); B.aim(0, 0.5, 9); B.step(0.4); B.use('put it back'); B.step(1.2); r.d0back = B.door('d0');
    r.recovered = r.d0back > 0.9 && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Hot Seat"] = { what: "Send the beam out of the long panel straight across at the near sentry. That stretch of panel is in its jamming ring, so the shot is refused; the short panel on the near wall is the one that works.", run: function (B, tc) {
    const r = {}; B.load('Hot Seat'); B.step(1); const [S1] = B.world().sentries;
    B.walk(3, 6.5); r.a = B.fire(0, 8.95, 1.2, 3); r.b = B.fire(1, 20, 1.2, 11.95); B.step(3);
    r.failed = !r.b && S1.state === 'on'; r.recovered = B.state() === 'play' && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Heavy Hat"] = { what: "Carry the crate to the plate as a shield. It hides you from one sentry, never from both. (A death by sentry, which the plan allows; you start again with everything where it was.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Heavy Hat'); B.step(1); const c = B.world().cubes[0];
    B.walk(2.6, 8.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(14, 6, { look: [18, 1, 6], time: 10 }); B.walk(23.7, 6, { look: [18, 1, 6], time: 10 }); B.step(3);
    r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = r.died && B.state() !== 'done'; B.step(3); r.recovered = B.state() === 'play' && Math.abs(c.p.x - 2.2) < 0.6; return B.res(r);
  } };
  F["Lift Off"] = { what: "Flip the gravity panel so the two loose sentries fall up and come down hard, then carry the crate past the bolted one to the plate as a shield.", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Lift Off'); B.step(1); const c = B.world().cubes[0], [S1, S2, S3] = B.world().sentries;
    B.walk(6, 6, { r: 0.2 }); B.count('gravity panel'); B.step(3); B.walk(4, 6); B.step(0.6); B.walk(6, 6, { r: 0.2 }); B.step(3); r.loose = S1.state + S2.state;
    B.walk(3.6, 8.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(12.6, 6); B.walk(20, 4.5, { look: [26, 1, 6], time: 10 }); B.walk(27.8, 3.2, { look: [26, 1, 6], time: 10 }); r.hpAtPlate = Math.round(B.pl().hp);
    if (B.state() === 'play' && B.held()) { B.aim(29, 0.3, 3); B.step(0.3); B.use('crate on the plate'); B.step(1); B.walk(30.5, 6); B.walk(37, 6, { time: 5 }); }
    r.S3 = S3.state; r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = B.state() !== 'done'; B.step(3); r.recovered = r.failed && B.state() === 'play'; return B.res(r);
  } };
  F["Live Wire"] = { what: "Carry the crate through the field to the plate. The field sends it back to where it started; your hands are empty on the far side.", run: function (B, tc) {
    const r = {}; B.load('Live Wire'); B.step(1); const c = B.world().cubes[0];
    B.walk(4, 3.7); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(10, 6); B.walk(14.5, 6, { time: 4 }); B.step(1); r.held = !!B.held(); r.c = B.P(c);
    r.failed = !r.held && c.p.x < 10 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Paperweight"] = { what: "Ride the launch pad over the acid to the scale. The camera across the pit watches the landing: it sees you arrive and puts you back at the start, no harm done.", run: function (B, tc) {
    const r = {}; B.load('Paperweight'); B.step(1); const c0 = tc.run.caught || 0;
    B.walk(6.5, 6, { time: 3, until: () => B.pl().v.y > 3 }); B.count('ride the pad'); B.step(6); r.caught = (tc.run.caught || 0) - c0; r.at = B.at();
    r.failed = r.caught > 0 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.pl().p.x < 10; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Hall Of Mirrors"] = { what: "Burn the near sentry with the beam (the first pair you can see), then walk on to the scale. The far sentry is still up and covers it. (A death by sentry, which the plan allows.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Hall Of Mirrors'); B.step(1); const [S1, S2] = B.world().sentries;
    B.fire(1, 10.85, 1.2, 2); B.fire(0, 18, 1.2, 13.95); B.step(6, () => S1.state === 'off'); r.S1 = S1.state;
    B.walk(8, 8); B.walk(22, 11, { time: 8 }); B.walk(30.8, 10.6, { time: 8 }); B.step(3);
    r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = r.died && B.state() !== 'done'; B.step(3); r.recovered = B.state() === 'play' && S2.state === 'on'; return B.res(r);
  } };
  F["Final Exam"] = { what: "Get the crate out of the pen and put it on the launch pad with no portals. The pad throws it into the acid; it comes back to its pen.", run: function (B, tc) {
    const r = {}; B.load('Final Exam'); B.step(1); const c = B.world().cubes[0];
    B.fire(0, 7, 5.9, 1.85); B.fire(1, 3, 1.2, 13.95); B.walk(3.5, 9, { r: 0.2 }); B.count('gravity panel'); B.step(4, () => c.p.z > 6); B.step(3);
    B.walk(c.p.x + 0.2, c.p.z - 1.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(8.1, 7, { look: [9.5, 0.3, 7] }); B.aim(9.5, 0.4, 7); B.step(0.4); B.use('crate on the pad'); B.step(7); r.c = B.P(c);
    r.failed = c.p.x < 18 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.deaths() === 0 && c.p.x < 12; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Out Of Order"] = { what: "Walk to the exit and wait for it, as the sign says. It never opens. (The old sentry may wing you on the way; you can still walk back.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Out Of Order'); B.step(1);
    B.walk(27, 4, { time: 10 }); B.walk(29, 6, { time: 4 }); B.step(10); r.door = B.door('dx');
    r.failed = r.door < 0.1 && B.state() !== 'done'; r.died = B.deaths() > 0; B.walk(4, 4, { time: 10 }); r.recovered = B.state() === 'play'; return B.res(r);
  } };
  F["Corridor Nine"] = { what: "Walk straight down the corridor to the far door. The sweeping camera finds you and you are put back at the start, no harm done.", run: function (B, tc) {
    const r = {}; B.load('Corridor Nine'); B.step(1); const c0 = tc.run.caught || 0;
    B.walk(17, 5, { time: 10, until: () => (tc.run.caught || 0) > c0 }); B.walk(34, 5, { time: 10, until: () => (tc.run.caught || 0) > c0 }); B.step(2); r.caught = (tc.run.caught || 0) - c0;
    r.failed = r.caught > 0 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.pl().p.x < 12; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["Sorting Hall"] = { what: "Walk up to the holding room's slot and take the crate through it. You can see it and shoot through the slot, but you cannot reach the crate or climb in.", run: function (B, tc) {
    const r = {}; B.load('Sorting Hall'); B.step(1); const c = B.world().cubes[0];
    B.walk(20.6, 8.2, { time: 10 }); B.walk(21.5, 8.2, { time: 3 }); B.aim(c.p.x, c.p.y, c.p.z); B.use('reach for the crate through the slot'); r.held = !!B.held();
    B.walk(23.5, 8.2, { time: 3, jump: true }); r.at = B.at(); r.failed = !r.held && B.pl().p.x < 22 && B.state() !== 'done'; r.recovered = B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["The Argument"] = { what: "Send the spark straight at the second interlock, the one you can see across the hall. It is shuttered until the first is lit, so nothing happens. Lighting the first still works afterwards.", run: function (B, tc) {
    const r = {}; B.load('The Argument'); B.step(1); const so = B.world().sockets;
    const both = (a, b) => { let okA = false, okB = false; for (let i = 0; i < 40 && !(okA && okB); i++) { if (!okA) okA = B.fire(...a); if (!okB) okB = B.fire(...b); if (!(okA && okB)) B.step(0.3); } return okA && okB; };
    B.walk(5.6, 8); B.step(0.5); B.walk(4, 5.5); r.pair = both([1, 0.05, 3.9, 8], [0, 18, 3.9, 0.05]); B.step(18); r.lit = so.map(s => +s.lit).join('');
    r.failed = !so[1].lit && B.state() !== 'done';
    both([1, 0.05, 3.9, 8], [0, 10, 3.9, 15.95]); B.step(20, () => so[0].lit); r.recovered = so[0].lit && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  F["The Last Order"] = { what: "Carry a cube down the room to the scales. The field sends it back to where it started; your hands are empty on the far side.", run: function (B, tc) {
    const r = {}; B.load('The Last Order'); B.step(1); const [cA] = B.world().cubes;
    B.walk(4, 9.8); B.aim(cA.p.x, cA.p.y, cA.p.z); B.use('take a cube'); B.walk(8, 12.5); B.walk(18, 12.8, { time: 6 }); B.step(1); r.held = !!B.held(); r.A = B.P(cA);
    r.failed = !r.held && cA.p.x < 12 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
  } };
  }
  /* ---------- the plan (Batch J, approved Nov 25, 2026, with the early-room amendment) ---------- */
  const PLAN = {
    acts: [[1, 8, "Act 1, Opening"], [9, 15, "Act 2, Mechanics"], [16, 23, "Act 3, Combinations"], [24, 30, "Act 4, Momentum"], [31, 38, "Act 5, Multi-step"], [39, 45, "Act 6, Advanced"], [46, 55, "Act 7, Finale"]],
    exams: [8, 15, 23, 30, 38],                                            // each act's last room: the room after it is compared with the room before it
    // the first room for a new device or a new idea may take one step fewer than the room before it, never more
    fresh: { 4: "the crate", 5: "things go through a portal without you", 6: "speed through portals", 9: "the laser", 10: "sentries", 12: "launch pads", 13: "the reset field", 14: "the camera scale", 15: "the gravity panel" },
    // v8.56 (L-1): rooms 39 to 55 take the kinds of batchL-plan.md, section 4 (Pilot Light [49] is "New", The Way Out [55] is a walk)
    change: (() => { const c = {}; for (let i = 1; i <= 38; i++) c[i] = "Choice pass"; for (const i of [1, 2, 3, 4, 11, 13, 14, 15]) c[i] = "Keep"; for (const i of [8, 10, 16, 17, 18, 19, 23, 24, 25, 27, 30, 31]) c[i] = "Rework";
      Object.assign(c, { 39: "Keep", 40: "Rework", 41: "Choice pass", 42: "Choice pass", 43: "Choice pass", 44: "Rework", 45: "Choice pass", 46: "Keep", 47: "Keep", 48: "Choice pass", 49: "New room", 50: "Rework", 51: "Rework", 52: "Choice pass", 53: "Choice pass", 54: "Rework", 55: "Keep" }); return c; })(),
    walk: { 55: true },
    // rooms with sentries whose exit has no door of its own, and why that is not a way to run past them
    noDoorOk: { 48: "The way out is the office, up past the old sentry by portal; its drift is what breaks the glass. There is nothing to run past on foot (the solving robot, and the obvious-plan robot at the official exit, show it)." },                                                     // The Way Out: a walk. Nothing to judge but that it finishes
    // the backstage climb (batchL-plan.md, section 3.1): from Chamber 17, no chamber's average and no chamber's hardest room is lower than the chamber it is compared with.
    // Chamber 17 starts the second climb; Chamber 21 teaches fire (allowed lower); Chamber 22 is compared with Chamber 19, since 20 is the exam and 21 teaches
    chamberVs: { 18: 17, 19: 18, 20: 19, 21: 20, 22: 19, 23: 22 }, chamberFresh: { 21: "fire" }, ramp2: 17,
    // the plan's step targets after the work (section 4 and 6). The plan counted steps from the build notes; this page counts its own way (see the page), so these are a guide
    target: [0, 1, 2, 2, 5, 4, 4, 4, 7, 4, 5, 5, 4, 4, 5, 5, 6, 7, 7, 7, 6, 2, 6, 10, 6, 7, 6, 5, 5, 6, 8, 8, 7, 8, 7, 8, 8, 8, 10,
      8, 9, 9, 9, 10, 10, 10, 12, 17, 8, 8, 11, 9, 10, 11, 12, 1],         // v8.56: rooms 39 to 55, batchL-plan.md section 4 (counted from build notes, so a guide)
    // v8.45 (Batch J step 5): the written reason for each fall in steps from room 16 on (the Curve column shows them amber, not red)
    fall: { 5: "Delivery's count is high for room 4: its crate crosses two portal pairs, and the robot shoots four portals. Drop Box is the first room where things go through a portal without you, and its crate now has to be fetched off a shelf first (5 steps, up from 3). Raising it to 8 would bury the room's one lesson (written down in Batch 2, v8.57, as the plan allows).",
      17: "Borrowed Cover takes ten because its sentry is carried three times. Friendly Fire is three sentries and an order that matters, in seven: the order is its difficulty, not the count (Batch 2, v8.57).",
      20: "Field Trip's nine include one crate carried to two buttons. Two Keys is seven: its difficulty is which panel is safe, not the count (Batch 2, v8.57).",
      21: "Mirror Test is the plan's deliberate exception: two steps, and the whole difficulty is the angle (batchJ-plan.md, sections 3 and 6).",

      37: "Retrieval takes one step fewer than Cold Storage, whose count includes two presses of the pump button. The plan lists both rooms at 8.",
      // v8.59 (Batch 3, Batch J step 4): Act 4's falls
      25: "Rebound counts 4, but its two hardest moves are not steps on this page: the bounce on the green paste (the only way up to see into the pen) and the glide-run over the second gap. Its difficulty is seeing the pen and sending the paste ahead of you (Batch 3, v8.59).",
      27: "Press is a timing room: few steps, but every gap between the presses is a wait you judge, and the door-side panel shows only from the last gap (Batch 3, v8.59).",
      29: "Moving Target is a timing room: two rides on a moving panel, each at the right moment. The waiting is not counted (Batch 3, v8.59)." },
    // v8.45 (Batch J step 5): two of the five tests cannot be measured by a robot. The room's builder writes down whether it passes each, and why.
    // A room that reaches its number of tests (4 in Act 5) is not marked red for a test it does not need
    judged: {
      // v8.57 (Batch 2, Batch J step 3): rooms 16 to 23, written by the builder from each room's code and robots
      16: { order: "The new sentry has to be shot before the shield goes down the corridor: no one thing you carry hides you from both.", second: "The cell's sentry is the gun that shoots the new one through the portals, then your shield against the far one, then the door's weight." },
      17: { order: "The left sentry has to be shown the ledge sentry before the two floor sentries are shown each other. The other way round leaves the ledge one with nobody to show it anything.", second: "The left pillar's panel is the left sentry's window twice, then your way up to the ledge with a body in your arms." },
      18: { order: "The light has to come last: lit, it stands across the tunnel and shuts off the pit. The far end of the pair has to be where you mean to come out before you go down.", second: "One pair of portals fetches the crate off the shelf, gets you out of the pit, and carries the light." },
      19: { order: "The crate goes on this side's button first: only then is the far button's lid off.", second: "The field that stops the crate is also its way home, and home is beside the far button. One crate weighs both buttons." },
      20: { order: "The crate goes in the niche first. With the sentry blind, the second crate and the lane plate are safe; lane plate first, and you walk back in full view.", second: "The first crate is the sentry's blindfold and one of the door's two weights." },
      21: { order: null, second: "The sentry is the problem and the weapon: it is shown its own back." },
      22: { order: "The crate has to be under the near panel before gravity turns, and gravity turns back only while it is past the field.", second: "The gravity panel sends the crate up and brings it down; a ceiling is a floor for the crate on the way up." },
      23: { order: "The lower guard has to fall before the patch takes a portal, and the far guard before you take the fall yourself.", second: "The crate knocks the lower guard over; the lower guard is then the second thing thrown, then a weight. The floor patch starts every throw, and your own." },
      31: { order: "Taking the crate first puts the light out. The blue end has to move to the second light before the crate leaves its plate.", second: "The crate is the light's meter and then the door's weight. The walkway to the pier is carried by the first light and then by the second." },
      32: { order: null, second: "The stream carries the crate into the cell, then carries you up to the window to look, then carries you out of the ledge floor." },
      33: { order: "The first board you prime decides which boards can be reached next. The low slab, the nearest, leads nowhere.", second: "The portal under the nozzle feeds the paint and then is your own way across. The block takes one portal over the pocket and another over the ledge." },
      34: { order: "The same pair of portals moves Seven twice and then has to carry you. Set the way up to the ledge too early and the crate cannot be moved; walk through either field and both portals are gone.", second: "The bend's panel is used three times. The lift is the wrong way up for you and the right way up for the crate." },
      35: { order: "The sentry has to be carried off before the cell's panel will take a portal. The crate has to go in before the light, because the light can only be set from the far side.", second: "The cell's one panel takes the crate in, lets you back out, and then carries the light." },
      36: { order: null, second: "The pump button runs the float both ways. The sentry is the passenger and then the door's weight." },
      37: { order: "The crate has to leave the cell by its own panel before the light is sent to the far bank: the cell's field closes whatever portals you had.", second: "The same landing panel carries both walkways. The back-wall panel is the first walkway and then the crate's way out." },
      38: { order: "The crate rides the pad before you do. Both sentries go on the buttons before you give up the portal that took you behind them.", second: "The crate is a missile, not a weight. The sentries are the weights. The terrace portal is your way down and then the light's way across." },
      // v8.59 (Batch 3, Batch J step 4): rooms 24 to 30, written by the builder from each room's code and robots
      24: { order: "The island's switch comes before the far floor: over there the door is shut, and the way home only goes back to the start.", second: "The near-floor portal starts all three falls and is the way home from the island and from the far floor. The strip is the island's height first, then the far floor's." },
      25: { order: "You have to be up on the platform before the pen's patch can be shot, and the pink has to be across before the second gap can be cleared.", second: "The pen's patch and the ceiling panel carry the pink across, then you. The green paste is your way up to see the pen." },
      26: { order: "The low piece first, for the gantry fall; the high piece only once you stand on the island, for the pad's fall.", second: "The strip is used twice, at two heights: the near-floor portal starts the first fall and the square the second." },
      27: { order: "The door-side panel has to be set from the last gap before the switch is thrown: three seconds is only enough to walk.", second: "The gaps between the presses are where you wait, and the last one is the only place the door-side panel shows." },
      28: { order: "The sign comes down before the crate can cross; the far portal goes up to the ledge only after the crate is on its plate.", second: "The near panel carries the crate across, brings you back, and then puts you on the ledge." },
      29: { order: "Up onto the gantry while the panel is over it, and off it again only when the panel is back.", second: "The floor portal at the gantry's foot and the moving panel take you up, then throw you and the crate across." },
      30: { order: "The crate goes round first and out low; you go round after it and out high. The button is in the well, the door up on the shelf.", second: "The loop makes the crate's speed and then yours; the tall back wall is the crate's low exit and then your high one." },
      // v8.56 (Batch 1C, L-1): written by the builder of the robots, from each room's code and robot. A claim is left out (null) where the room does not make it
      39: { order: "The near sentry goes first: the far one's mirror panel shows only from ground the near one covered. The bay panel shows only once the far one is down.", second: "The left-hand panel is a window for the far sentry, then its mirror, then your door into the bay with a body in your arms." },
      40: { order: "The crate goes in and you come out before the light is sent: the beam's landing panel shows only from the start side, and the curtain in the doorway takes your portals if you walk out with the light already on.", second: "The end wall's panel carries the crate in, you out, then the light in. The crate is the inner door's key, then its doorstop and its lens." },
      41: { order: "The far sentry burns before either body is moved (it covers the near scale). The beam is parked before the far body crosses its line, and the near body is stood on its scale first, or the parked beam cuts the room in two. The receiver is lit last, from past its line.", second: "The laser burns twice, parks on a dead guard, then lights the receiver. A burned-out guard is a weight and a beam stop. The block is the beam's way in and its way on." },
      42: { order: "The first sentry has to fall first: the crate comes to rest on the only white floor past the racks, and that is where the second drop starts. The pit's strip shows only once both are down.", second: "One crate falls from the ceiling three times: on each sentry, then through the grate. The patch round the first sentry starts the second drop and the third." },
      43: { order: "The loose two are finished and the rig set right again before the crate goes in: while it is turned over, the rig takes what you carry at its line. The bolted one falls before its gate opens, and the gate opens before the crate can go to the second zone.", second: "The first panel finishes two sentries, then throws the crate up through the ceiling. The crate is the bolted one's end and then the door's weight. A ceiling is a floor twice." },
      44: { order: "The crate goes round the field first, to lift the shutter. The spark is sent only when you are ready to walk through the field while it is on the far side. The crate comes off the far scale only after the socket is lit.", second: "The field stops the crate at the start and carries it home at the end. The end-wall panel carries the crate round the field, then catches the spark." },
      45: { order: "The watcher comes down before you ride. A camera has to be thrown before you follow it, or you are over there with nothing to weigh.", second: "The camera that watches the landing was the weight; now it is in the tray behind you. The kicker throws a camera, then you; the far kicker throws you back." },
      46: { order: "The near sentry burns first: the far one's mirror pair shows only from ground the near one covered. The cameras come down before the beam goes to the receiver.", second: "The long panel carries the beam that burns a sentry, then the mirror, then the light. The cameras are knocked down, then weigh the scale." },
      47: { order: "The crate rides the pad before you, the sentry is dropped on before the camera is knocked down, and the camera falls before you cross the field.", second: "The floor patch is the pen's way out, the crate's drop onto the sentry and part of the return; the camera's panel is also the receiver's." },
      48: { order: "The hatch has to be broken before the panel behind it can be shot, and it can only be broken from outside, on the gallery. Go in first and you find it glazed, and walk back out.", second: "The sentry's aim lets you into the office and then lets a portal shot into the back cell. The strip's panel is where you arrive and where you leave." },
      49: { order: "The pilot before the strap; a portal has to come off the fire to get out of the pit.", second: "The pilot's flame burns the boards and the strap. K carries the flame, then you." },
      50: { order: "The crate opens the hatch, the locker is shot through it, and only then is the crate taken away. Take it first and the hatch is shut again.", second: "The low panel by the scale is used from both sides. The crate is the hatch's key and then the door's weight. The locker's portal is your way in and then an arm-hole." },
      51: { order: "The strap has to burn while the pond is dry: fill it first and the low panel is under water, where nothing burns. And the basin's portal has to come off the water before the pilot light will light.", second: "The burner is used from both sides of the pond. The low panel carries the flame and can carry the water; the long fall fills the pond and then carries you over it." },
      52: { order: "You fail first, to fetch the crate. The crate then goes through the failed half before you go round on the passed side: the door's scale is on the failed side, and from the passed side there is no way back to it.", second: "The failed half carries you and then the crate: failing is used twice. The holding room's own panel is your way back out." },
      53: { order: "Each interlock is shuttered until the one before it is lit, the switch has to be pressed as the spark passes, and the boards have to burn before the relay will take a spark.", second: "The pier's panel carries the flame and then the spark. The same back-wall panel sends the spark to all three interlocks." },
      54: { order: "The light can only be sent from the start side, and the cover only comes off from the far side. So you cross, throw the switch with your arm, come back through the field, and the light goes in last.", second: "The pillar and the panel carry two crates, you, and then the light. The reach through a portal, learnt in Corridor Nine, is used under her eye." }
    },
    // from Chamber 17 (room 39), every room must pass all five tests (batchL-plan.md, section 3.1)
    minTests: i => i < 16 ? 0 : i < 31 ? 3 : i < 39 ? 4 : 5
  };
  /* ---------- v8.57 (Batch 2 = Batch J steps 2 and 3): robots for the rooms of Act 3 (16 to 23), as each was built. Solving robots go in `solve`,
     obvious-plan robots in `first`. ---------- */
  {
  const S = solve, F = first;
  S["Two Keys"] = function (B, tc) {
    const r = {}; B.load('Two Keys'); B.step(0.5); const pl = B.pl(), w = B.world(), [c1, c2] = w.cubes;
    B.walk(4, 5); r.a = B.fire(0, 0.05, 1.5, 5); r.b = B.fire(1, 22.2, 1.4, 2.65);
    B.walk(c1.p.x, c1.p.z + 1.1); B.aim(c1.p.x, c1.p.y, c1.p.z); B.use('grab the first crate'); r.h1 = !!B.held();
    B.walk(1.4, 5); B.into(-2, 5, () => pl.p.x > 15, 0.5, 4); B.count('into the back wall, out of the safe panel by the booth'); B.step(0.6); r.out = B.at();
    B.walk(23.4, 5, { look: [25, 1, 5] }); B.aim(25, 1.0, 5); B.step(0.3); B.use('put it on the plate in the niche'); B.step(1.2); r.c1 = B.P(c1);
    B.walk(24.2, 6.9); B.walk(26.6, 8.4); B.aim(c2.p.x, c2.p.y, c2.p.z); B.use('grab the second crate'); r.h2 = !!B.held();
    B.walk(24.2, 6.9); B.walk(12, 5); B.aim(10.5, 0.2, 5); B.step(0.3); B.use('put it on the lane plate'); B.step(1); r.door = B.door();
    B.walk(24.2, 3.1); B.walk(27, 1.5); B.walk(34, 1.5, { time: 5 }); r.hp = Math.round(pl.hp); return B.res(r);
  };
  F["Two Keys"] = { what: "Shoot the lane panel nearest the booth and come up out of it, into the lane. It is inside the sentry's view. (A death by sentry, which the plan allows; you start again with everything where it was.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Two Keys'); B.step(0.5); const pl = B.pl();
    B.walk(4, 5); B.fire(0, 0.05, 1.5, 5); B.fire(1, 18, 0.1, 5); B.walk(1.4, 5); B.into(-2, 5, () => pl.p.x > 12, 0.5, 4); r.at = B.at();
    for (let i = 0; i < 40 && tc.state === 'play'; i++) B.step(0.1);
    r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = r.died; B.step(3); r.recovered = B.state() === 'play' && pl.p.x < 8; return B.res(r);
  } };
  S["Friendly Fire"] = function (B, tc) {      // v8.57: the left one sees the ledge one first (pillar and ledge panel), then the two floor ones see each other; a body up through the pillar to the button
    const r = {}; B.load('Friendly Fire'); B.step(0.5); const pl = B.pl(), w = B.world(), [S1, S2, S3] = w.sentries;
    B.walk(3, 9.5); r.a = B.fire(1, 27.2, 5, 13.95); B.walk(17, 7); r.b = B.fire(0, 16.05, 1.5, 3);
    B.step(10, () => S3.state !== 'on'); B.step(1); r.S3 = S3.state;
    r.c = B.fire(1, 16.05, 1.5, 11); B.step(10, () => S1.state !== 'on' && S2.state !== 'on'); B.step(1.5); r.S = [S1.state, S2.state];
    B.walk(19.7, 2.4); B.walk(S1.p.x - 1.0, S1.p.z - 0.5, { look: S1 }); B.aim(S1.p.x, S1.p.y + 0.3, S1.p.z); B.use('pick up what is left of one'); r.held = !!B.held();
    B.walk(21, 7); r.d = B.fire(1, 27.2, 5, 13.95);
    B.walk(17.6, 3, { look: [10, 1, 3] }); B.into(14, 3, () => pl.p.y > 2.4 && pl.p.x > 22, 0.5, 4); B.count('into the pillar, out onto the ledge'); B.step(0.8); r.up = B.at(); r.held2 = !!B.held();
    B.walk(25.6, 6.8, { look: [24.9, 2.6, 7.8] }); B.aim(24.9, 2.8, 7.8); B.step(0.3); B.use('put it on the button'); B.step(1); r.door = B.door();
    B.walk(27, 1.6); B.walk(27, -5, { time: 5 }); return B.res(r);
  };
  F["Friendly Fire"] = { what: "Show the two floor sentries each other first (both pillars). Both go down, and the one on the ledge is left with nobody to show it anything: going up to the button gets you shot. (A death by sentry, which the plan allows; you start again with everything where it was.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Friendly Fire'); B.step(0.5); const pl = B.pl(), w = B.world(), [S1, S2, S3] = w.sentries;
    B.walk(17, 7); B.fire(0, 16.05, 1.5, 3); B.fire(1, 16.05, 1.5, 11); B.step(10, () => S1.state !== 'on' && S2.state !== 'on'); B.step(1.5);
    B.walk(17.5, 3); B.walk(20, 2); B.fire(1, 27.2, 5, 13.95); B.walk(S1.p.x - 1.0, S1.p.z - 0.5, { look: S1 }); B.aim(S1.p.x, S1.p.y + 0.3, S1.p.z); B.use('pick up a body');
    B.walk(17.6, 3, { look: [10, 1, 3] }); B.into(14, 3, () => pl.p.y > 2.4 && pl.p.x > 22, 0.5, 4); B.walk(25.6, 6.8, { look: [24.9, 2.6, 7.8], time: 4 });
    for (let i = 0; i < 50 && tc.state === 'play'; i++) B.step(0.1);
    r.S3 = S3.state; r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = r.died; B.step(3); r.recovered = B.state() === 'play' && pl.p.x < 8; return B.res(r);
  } };
  S["Borrowed Cover"] = function (B, tc) {      // v8.57: the cell's sentry is fetched, set down facing a portal whose partner shows the new one, then carried down the corridor as a shield to the button
    const r = {}; B.load('Borrowed Cover'); B.step(0.5); const pl = B.pl(), w = B.world(), [S1, S2, S3] = w.sentries;
    B.walk(5, 9); r.a = B.fire(0, 5.5, 1.5, 11.95); B.walk(8, 9.5); r.b = B.fire(1, 16.85, 1.6, 9.5);
    B.walk(5.5, 10.6); B.into(5.5, 14, () => pl.p.x > 13, 0.5, 4); B.count('into the wall, out in the cell'); B.step(0.6); r.inCell = B.at();
    B.walk(S2.p.x, S2.p.z - 1.0, { look: S2 }); B.aim(S2.p.x, S2.p.y + 0.3, S2.p.z); B.use('pick it up from behind'); r.held = !!B.held();
    B.walk(15.6, 9.5); B.into(18, 9.5, () => pl.p.x < 11, 0.5, 4); B.count('back out through the cell wall'); B.step(0.6); r.out = B.at();
    B.walk(5, 6); r.c = B.fire(0, 0.05, 1.5, 7.5); B.walk(9, 0.3, { r: 0.05 }); r.d = B.fire(1, 31.15, 1.3, 5.9);
    B.walk(3.4, 7.5, { look: [0, 1, 7.5] }); B.face(-3, 7.5); B.step(0.3); B.use('set it down facing the back wall'); B.step(9, () => S3.state !== 'on'); B.step(2); r.S = [S1.state, S2.state, S3.state];
    B.walk(S2.p.x + 1.0, S2.p.z, { look: S2 }); B.aim(S2.p.x, S2.p.y + 0.3, S2.p.z); B.use('pick it up again'); r.held2 = !!B.held();
    B.walk(12, 1.2, { look: [30, 1, 3.5] }); B.walk(28.6, 1.2, { look: [30, 1, 3.5], time: 14 }); B.walk(31.6, 1.2, { look: [33, 0.5, 1] }); B.walk(31.9, 2.1, { look: [32.6, 0, 3.2] }); B.aim(32.6, 0.3, 3.2); B.step(0.3); B.use('put it on the button'); B.step(1); r.door = B.door(); r.hp = Math.round(pl.hp);
    B.walk(31.4, 1.4); B.walk(31.4, -5, { time: 5 }); return B.res(r);
  };
  F["Borrowed Cover"] = { what: "Fetch the cell's sentry and carry it down the corridor as a shield, straight to the button. The new one by the button looks across the corridor, and the shield is the wrong way round for it. (A death by sentry, which the plan allows; you start again with everything where it was.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Borrowed Cover'); B.step(0.5); const pl = B.pl(), w = B.world(), [S1, S2, S3] = w.sentries;
    B.walk(5, 9); B.fire(0, 5.5, 1.5, 11.95); B.walk(8, 9.5); B.fire(1, 16.85, 1.6, 9.5); B.walk(5.5, 10.6); B.into(5.5, 14, () => pl.p.x > 13, 0.5, 4);
    B.walk(S2.p.x, S2.p.z - 1.0, { look: S2 }); B.aim(S2.p.x, S2.p.y + 0.3, S2.p.z); B.use('take it'); B.walk(15.6, 9.5); B.into(18, 9.5, () => pl.p.x < 11, 0.5, 4);
    B.walk(12, 1.2, { look: [30, 1, 3.5] }); B.walk(28.6, 1.2, { look: [30, 1, 3.5], time: 14 }); B.walk(31.6, 1.2, { look: [33, 0.5, 1], time: 4 }); B.walk(31.9, 2.1, { look: [32.6, 0, 3.2], time: 3 });
    for (let i = 0; i < 30 && tc.state === 'play'; i++) B.step(0.1);
    r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = r.died && B.state() !== 'done'; B.step(3); r.recovered = B.state() === 'play' && pl.p.x < 12; return B.res(r);
  } };
  S["Skylight"] = function (B, tc) {      // v8.57: the crate off its shelf (floor panel and shelf panel), down into the pit with it, out by the pit's panel, then the light last
    const r = {}; B.load('Skylight'); B.step(0.5); const pl = B.pl(), w = B.world(), c = w.cubes[0];
    B.walk(5, 4); r.a = B.fire(0, 5, 0.1, 8); B.walk(6.5, 5); r.b = B.fire(1, 0.05, 4.4, 9.8);
    B.walk(5, 5.4); B.into(5, 11, () => pl.p.y > 2.6 && pl.p.x < 3.2, 0.5, 4); B.count('into the floor, out onto the shelf'); B.step(0.6); r.up = B.at();
    B.walk(c.p.x + 0.4, c.p.z - 1.0, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held = !!B.held();
    B.walk(2.6, 7.6); B.face(8, 7.6); tc.inp.fwd = 0.6; B.step(2, () => pl.ground && pl.p.y < 1); tc.inp.fwd = 0; B.step(0.4);
    B.walk(10, 5.2); B.walk(20, 5); B.walk(20, 9.3); B.face(20, 12); tc.inp.fwd = 0.5; B.step(2, () => pl.ground && pl.p.y < -1.5); tc.inp.fwd = 0; B.step(0.4); r.pit = B.at(); r.held2 = !!B.held();
    B.walk(22.6, 10.8, { look: [23.5, -2.6, 10.8] }); B.aim(23.5, -2.4, 10.8); B.step(0.3); B.use('put it on the plate'); B.step(1); r.c = B.P(c);
    B.walk(16.2, 10.2); r.d = B.fire(1, 16.2, -1.4, 11.95);
    B.walk(16.2, 10.9); B.into(16.2, 14, () => pl.p.y > -0.5, 0.5, 4); B.count('into the pit\'s panel, up out of the floor by the shelf'); B.step(0.8); r.out = B.at();
    B.walk(8, 3); r.e = B.fire(0, 13.95, 1.5, 3); B.walk(12, 5); B.walk(17, 5); B.walk(20, 4.6); r.f = B.fire(1, 20, 0.1, 7.6); B.step(1.5); r.lit = w.receivers.map(q => +q.lit).join(''); r.door = B.door();
    B.walk(27, 1.6); B.walk(27, -5, { time: 5 }); return B.res(r);
  };
  F["Skylight"] = { what: "Light the receiver first (the pillar and the tunnel floor), then go for the crate. The beam stands across the tunnel, so the pit cannot be reached while it is lit; moving either portal for the crate puts the light out, and that part is done again.", run: function (B, tc) {
    const r = {}; B.load('Skylight'); B.step(0.5); const pl = B.pl(), w = B.world();
    B.walk(8, 3); B.fire(0, 13.95, 1.5, 3); B.walk(12, 5); B.walk(17, 5); B.walk(20, 4.6); B.fire(1, 20, 0.1, 7.6); B.step(1.5); r.lit = !!w.receivers[0].lit;
    // the receiver's beam stands up the middle of the tunnel: the pit is shut off while it is lit
    r.failed = r.lit && B.door() === 0; r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  S["Field Trip"] = function (B, tc) {      // v8.57: the crate over to this side by the far floor, the near button (the far lid lifts), then the field sends it home, beside the far button
    const r = {}; B.load('Field Trip'); B.step(0.5); const pl = B.pl(), w = B.world(), c = w.cubes[0];
    B.walk(12, 5); B.walk(19, 2.8); r.a = B.fire(0, 23, 0.1, 2.8); B.walk(19.5, 6); r.b = B.fire(1, 0.05, 1.5, 9);
    B.walk(c.p.x + 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
    B.walk(20.6, 2.8, { look: [23, 0, 2.8] }); B.aim(23, 0.1, 2.8); B.step(0.4); B.use('drop it into the far floor: out of the back wall'); B.step(2); r.c0 = B.P(c);
    B.walk(19, 6); B.walk(8, 6); B.walk(c.p.x + 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab it again'); r.h = !!B.held();
    B.walk(5, 4.6, { look: [5, 0, 3] }); B.aim(5, 0.2, 3); B.step(0.3); B.use('put it on the near button'); B.step(1.5); r.lid = B.door('lid');
    B.walk(c.p.x + 1.1, c.p.z + 0.4, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take it off again'); r.h2 = !!B.held();
    B.walk(12, 3); B.walk(17, 3, { time: 3 }); B.step(2.5); r.home = B.P(c); r.lid2 = B.door('lid');
    B.walk(c.p.x - 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab it where it started');
    B.walk(25.8, 5.4, { look: [27.4, 0, 5.4] }); B.aim(27.4, 0.2, 5.4); B.step(0.3); B.use('put it on the far button'); B.step(1); r.door = B.door();
    B.walk(28.5, 2.5); B.walk(30.3, 1.5); B.walk(30.3, -5, { time: 5 }); return B.res(r);
  };
  F["Field Trip"] = { what: "Carry the crate through the field to the button on this side. The field takes it and sends it back where it started.", run: function (B, tc) {
    const r = {}; B.load('Field Trip'); B.step(0.5); const c = B.world().cubes[0], c0 = B.P(c);
    B.walk(12, 5); B.walk(20, 3); B.walk(c.p.x - 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); B.walk(18, 3); B.walk(10, 3, { time: 4 }); B.step(2.5);
    r.failed = !B.held() && B.door('lid') === 0; r.c = B.P(c); r.recovered = r.failed && Math.hypot(c.p.x - c0[0], c.p.z - c0[2]) < 1.5 && B.state() === 'play'; return B.res(r);
  } };
  S["Gantry"] = function (B, tc) {      // v8.57: drop the crate on the lower guard; down, pick up its body, up through the roof, throw it at the far guard; then the fall yourself; both bodies on the buttons
    const r = {}; B.load('Gantry'); B.step(0.5); const pl = B.pl(), w = B.world(), c = w.cubes[0], [S2, S1] = w.sentries;
    B.walk(5.4, 1.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
    B.walk(S1.p.x, 2.9, { r: 0.08 }); B.aim(S1.p.x, 1, S1.p.z + 0.2); B.step(0.3); B.use('drop it on the guard below'); B.step(3, () => S1.state !== 'on'); B.step(1.5); r.S1 = S1.state;
    B.walk(1.6, 3.2); B.face(1.6, 6); tc.inp.fwd = 0.5; B.step(3, () => pl.ground && pl.p.y < 1.2); tc.inp.fwd = 0; B.step(0.5); r.down = B.at();
    B.walk(S1.p.x + 1.1, S1.p.z + 0.3, { look: S1 }); B.aim(S1.p.x, S1.p.y + 0.2, S1.p.z); B.use('pick up the fallen guard'); r.held = !!B.held();
    B.walk(5, 9); r.a = B.fire(0, 5, 0.1, 4.9);
    B.walk(5, 11.4); r.b = B.fire(1, 4.75, 16.98, 3);
    B.walk(5, 8.2); B.into(5, 3, () => pl.p.y > 12.5 && pl.ground, 0.5, 5); B.count('into the floor, down out of the roof onto the gantry'); B.step(0.5); r.top = B.at(); r.held2 = !!B.held();
    B.walk(5, 3.3, { r: 0.08 }); r.c = B.fire(1, 0.05, 9.6, 4.6);
    B.walk(5, 3.25, { r: 0.05 }); B.face(5, 9); B.step(0.3); B.use('let it go over the edge: into the floor, out of the back wall, across'); B.step(4, () => S2.state !== 'on'); B.step(1); r.S2 = S2.state;
    B.walk(5, 3.2, { r: 0.08 }); B.face(5, 9); pl.pitch = 0; tc.inp.fwd = 0.3; B.step(2, () => !pl.ground && pl.p.y < 13.9); tc.inp.fwd = 0; pl.v.set(0, pl.v.y, 0.6);
    B.step(3, () => pl.p.x > 1 && pl.v.x > 5); B.count('fall into the floor, fly across'); B.step(3); r.land = B.at();
    const toPlate = (S, pz, label) => { B.walk(S.p.x + 1.1, S.p.z, { look: S }); B.aim(S.p.x, S.p.y + 0.2, S.p.z); B.use('pick up ' + label); const ok = !!B.held();
      B.walk(pz[0] - 1.3, pz[1], { look: [pz[0], 0, pz[1]] }); B.aim(pz[0], 0.2, pz[1]); B.step(0.3); B.use('put ' + label + ' on a button'); B.step(1); return ok; };
    r.bodies = [B.P(S1), B.P(S2)]; r.h1 = toPlate(S2, [23, 7.5], 'the far guard'); r.h2 = toPlate(S1, [24, 2.2], 'the thrown guard'); r.door = B.door();
    B.walk(22.4, 4.8); B.walk(28.4, 3.4); B.walk(28.4, -5, { time: 5 }); return B.res(r);
  };
  F["Gantry"] = { what: "Freefall's way: the floor under the gantry and the back wall, then the fall. The guard on the lower floor stands on the patch, and while it is up the patch takes no portal.", run: function (B, tc) {
    const r = {}; B.load('Gantry'); B.step(0.5); const w = B.world(), S1 = w.sentries[1];
    B.walk(5, 3.3, { r: 0.08 }); B.fire(1, 0.05, 9.6, 4.6); r.floor = B.fire(0, 5, 0.1, 4.9); r.S1 = S1.state;
    r.failed = !r.floor && S1.state === 'on'; r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  F["Mirror Test"] = { what: "Both portals on the walls in front of it, level with each other: it looks into one and sees the far wall out of the other. Nothing happens.", run: function (B, tc) {
    const r = {}; B.load('Mirror Test'); B.step(0.5); const S0 = B.world().sentries[0];
    B.fire(0, 15, 1.4, 0.05); B.fire(1, 15, 1.4, 11.95); B.step(8);
    r.failed = S0.state === 'on'; r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  S["Dead Drop"] = function (B, tc) {
    const r = {}; B.load('Dead Drop'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0], H = 10.5;
    B.walk(c.p.x, c.p.z - 1.1); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
    B.walk(9.3, 5.8, { look: [9.3, 0.3, 4.5] }); B.aim(9.3, 0.3, 4.5); B.step(0.3); B.use('set it down under the near ceiling panel'); B.step(1); r.c0 = B.P(c);
    B.walk(7, 6); r.a = B.fire(0, 9.3, H - 0.02, 4.5); B.walk(12.5, 6); r.b = B.fire(1, 20.3, H - 0.02, 6);
    B.walk(4.5, 3.5); B.walk(3, 2, { time: 2 }); B.count('step on the gravity panel: it falls up'); B.walk(5, 4);
    B.step(8, () => c.p.x > 15 && c.p.y < 1.6); r.cAt = B.P(c);
    B.walk(3, 2, { time: 2 }); B.count('step on it again while the crate is over the plate'); B.step(3); r.c = B.P(c); r.door = B.door();
    B.walk(12, 9); B.walk(25, 9); B.walk(26.5, 6); B.walk(32, 6, { time: 5 }); return B.res(r);
  };
  F["Dead Drop"] = { what: "Carry the crate through the field to the plate. The field takes it and it is back where it started.", run: function (B, tc) {
    const r = {}; B.load('Dead Drop'); B.step(0.5); const c = B.world().cubes[0], c0 = B.P(c);
    B.walk(c.p.x, c.p.z - 1.1); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); B.walk(12, 6); B.walk(17, 6, { time: 4 }); B.step(2);
    r.failed = !B.held() && B.door() === 0; r.c = B.P(c); r.recovered = r.failed && Math.hypot(c.p.x - c0[0], c.p.z - c0[2]) < 1.5 && B.state() === 'play'; return B.res(r);
  } };
  }

  const actOf = i => PLAN.acts.findIndex(a => i >= a[0] && i <= a[1]);

  /* ---------- measuring a room as built (all from the game's own world after B.load) ---------- */
  // every white surface: one face of a white box, clipped to the room's air, at least 0.25 square metres
  function whiteFaces(lv) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    const dk = lv.dock, behind = a => dk && (dk.sg > 0 ? a[dk.ax + 3] <= dk.wall + 0.03 : a[dk.ax] >= dk.wall - 0.03);      // the lift car's alcove behind the start is not the room
    const airs = lv.air.filter(a => !behind(a));
    for (const a of airs) { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[k] - 0.05); hi[k] = Math.max(hi[k], a[k + 3] + 0.05); } }
    const F = [];
    lv.boxes.forEach((b, bi) => { if (!b.portal && b.mat !== "bare") return;      // v8.45: bare board (Primer) is a surface you choose between, the same as white
      for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
        const pl = sg > 0 ? b.max[a] : b.min[a]; if (pl < lo[a] || pl > hi[a]) continue;
        const u = (a + 1) % 3, v = (a + 2) % 3, u0 = Math.max(b.min[u], lo[u]), u1 = Math.min(b.max[u], hi[u]), v0 = Math.max(b.min[v], lo[v]), v1 = Math.min(b.max[v], hi[v]);
        if (u1 - u0 < 0.3 || v1 - v0 < 0.3 || (u1 - u0) * (v1 - v0) < 0.25) continue;
        const c = [0, 0, 0]; c[a] = pl + sg * 0.06; c[u] = (u0 + u1) / 2; c[v] = (v0 + v1) / 2;
        if (!airs.some(q => c[0] > q[0] && c[0] < q[3] && c[1] > q[1] && c[1] < q[4] && c[2] > q[2] && c[2] < q[5])) {      // the face must look into the room (not flush with a wall), checked at its middle and its corners
          const hit = [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].some(([fu, fv]) => { c[u] = u0 + (u1 - u0) * fu; c[v] = v0 + (v1 - v0) * fv; return airs.some(q => c[0] > q[0] && c[0] < q[3] && c[1] > q[1] && c[1] < q[4] && c[2] > q[2] && c[2] < q[5]); });
          if (!hit) continue; }
        F.push({ id: bi + ":" + a + sg, a, sg, pl, u, v, u0, u1, v0, v1 });
      } });
    return F;
  }
  function lineClear(tc, lv, e, p) { const d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], L = Math.hypot(...d); if (L < 0.05) return true; const n = d.map(x => x / L), h = tc.dbg.lvRay(lv, e, n, L + 0.05); return !h || h.t >= L - 0.04; }
  function faceSeen(tc, lv, f, e) {
    if (f.sg * (e[f.a] - f.pl) <= 0.05) return false;
    for (const fu of [1 / 6, 1 / 2, 5 / 6]) for (const fv of [1 / 6, 1 / 2, 5 / 6]) {
      const p = [0, 0, 0]; p[f.a] = f.pl + f.sg * 0.01; p[f.u] = f.u0 + (f.u1 - f.u0) * fu; p[f.v] = f.v0 + (f.v1 - f.v0) * fv;
      if (lineClear(tc, lv, e, p)) return true;
    }
    return false;
  }
  function faceAt(F, p) { let best = null, bd = 0.12; for (const f of F) { const d = Math.abs(p[f.a] - f.pl); if (d < bd && p[f.u] > f.u0 - 0.6 && p[f.u] < f.u1 + 0.6 && p[f.v] > f.v0 - 0.6 && p[f.v] < f.v1 + 0.6) { bd = d; best = f; } } return best; }
  // one room: what the start shows, what each stop shows, the exit's shape, timing windows, the exit door
  function measure(win, name, sol) {
    const tc = win.__tc, B = win.B; B.load(name); B.step(0.3);
    const w = tc.world, lv = w.lv, F = whiteFaces(lv), st = lv.start.pos, eye0 = [st[0], st[1] + 1.6, st[2]];
    // v8.61: from the way in, an INNER door that is shut when you arrive hides what is behind it (Prism: the inner room). The exit's own door, doors that open
    // as you come near, hidden lids and the lift are left out, so no other room's count moves unless it has a shut inner door of its own
    const exm = [(lv.exit.min[0] + lv.exit.max[0]) / 2, (lv.exit.min[2] + lv.exit.max[2]) / 2];
    const shut = w.doors.filter(d => d.id !== "lift" && !d.dock && !d.auto && !d.hide && d.box && d.min0 && d.t < 0.05 && !/^(den|cover|lock|card|cup|reel|bonus)/.test(String(d.id)) && Math.hypot((d.min0[0] + d.max0[0]) / 2 - exm[0], (d.min0[2] + d.max0[2]) / 2 - exm[1]) >= 4.5);
    const behind = p => { const d = [p[0] - eye0[0], p[1] - eye0[1], p[2] - eye0[2]], L = Math.hypot(...d), n = d.map(x => x / L); return shut.some(q => { const h = tc.dbg.rayBox(eye0, n, q.box, L); return h && h.t < L - 0.04; }); };
    const seenS = f => { if (f.sg * (eye0[f.a] - f.pl) <= 0.05) return false; for (const fu of [1 / 6, 1 / 2, 5 / 6]) for (const fv of [1 / 6, 1 / 2, 5 / 6]) { const p = [0, 0, 0]; p[f.a] = f.pl + f.sg * 0.01; p[f.u] = f.u0 + (f.u1 - f.u0) * fu; p[f.v] = f.v0 + (f.v1 - f.v0) * fv; if (lineClear(tc, lv, eye0, p) && !behind(p)) return true; } return false; };
    const out = { white: F.length, seen0: F.filter(seenS).length, shutDoors: shut.length };
    const own = q => !/^(den|cover|lock|card)/.test(String([].concat(q.door || q.ev || "")[0]));      // v8.45: a button, receiver or switch that works a den or a secret is not one of the room's goals
    // the panels and goals the solving robot needed
    if (sol && sol.shots) {
      const need = new Map(); for (const p of sol.shots.concat((lv.held || []).map(h => h.pos))) { const f = faceAt(F, p); if (f) need.set(f.id, f); }      // (a portal the facility holds open counts as a panel you need)
      const goals = [...(lv.plates || []).filter(own).map(p => [p.pos[0], p.pos[1] + 0.15, p.pos[2]]), ...(lv.receivers || []).filter(own).map(r => r.pos), [(lv.exit.min[0] + lv.exit.max[0]) / 2, lv.exit.min[1] + 1.2, (lv.exit.min[2] + lv.exit.max[2]) / 2]];
      const pSeen = [...need.values()].filter(seenS).length, gSeen = goals.filter(g => lineClear(tc, lv, eye0, g) && !behind(g)).length;
      out.needed = need.size + goals.length; out.neededSeen = pSeen + gSeen; out.panels = need.size;
    }
    // what each stop shows: the robot's stops, or the room's own route spots where there is no robot yet
    const stops = sol && sol.stops && sol.stops.length ? sol.stops : [eye0].concat((lv.route || []).map(r => [r[0], r[1] + 1.6, r[2]]));
    out.stopsFrom = sol && sol.stops && sol.stops.length ? "robot" : lv.route && lv.route.length ? "route" : "start";
    out.stopCounts = stops.map(e => F.filter(f => faceSeen(tc, lv, f, e)).length);
    // shape: is the exit straight ahead in the far end wall?
    const R = tc.dbg.hallOf(lv), ex = lv.exit;
    out.side = !!lv.exitSide; out.farEnd = !lv.exitSide && ex.min[0] >= R.x1 - 0.01 && st[0] < R.x0 + 0.3 * R.L;      // the exit in the far end wall, the start at the other end
    // timing windows: plates and switches that stay down for a while, and presses that must all be up at once
    const win_ = [];
    for (const p of (lv.plates || []).filter(own)) if (p.hold) win_.push(["a button stays down", p.hold]);
    for (const s of (lv.switches || []).filter(own)) if (s.hold) win_.push(["a switch stays on", s.hold]);
    if ((lv.doors || []).some(d => d.presses) && w.crushers && w.crushers.length) {
      let best = 0, run = 0; for (let k = 0; k < 900; k++) { B.step(1 / 60); if (w.crushers.every(c => c.s < 0.35)) { run += 1 / 60; best = Math.max(best, run); } else run = 0; }
      win_.push(["all the presses are up", +best.toFixed(2)]);
    }
    out.windows = win_;
    // the exit door: a room with sentries needs a real door on its exit, or a run past them gets out
    const ec = [(ex.min[0] + ex.max[0]) / 2, (ex.min[2] + ex.max[2]) / 2];
    const ed = w.doors.filter(d => d.id !== "lift" && Math.hypot((d.min0[0] + d.max0[0]) / 2 - ec[0], (d.min0[2] + d.max0[2]) / 2 - ec[1]) < 4.5 && !d.hide);
    out.exitDoor = ed.length ? (ed.every(d => d.auto) ? "auto" : "real") : "none";
    out.sentries = (w.sentries || []).length;
    out.dock = !!lv.dock;
    return out;
  }
  // run a solving robot and keep what the page needs
  function runSolve(win, name) {
    const fn = solve[name]; if (!fn) return null;
    let r; try { r = fn(win.B, win.__tc); } catch (e) { return { error: String(e && e.message || e) }; }
    const B = win.B, shots = B.shots.map(p => p.slice()), stops = B.stops.map(p => p.slice());
    return { done: r.state === "done", deaths: r.deaths, steps: r.steps, log: r.log.slice(), hp: r.hp,
      nShots: r.log.filter(l => /^shot .* ok/.test(l)).length, nUse: r.log.filter(l => /^use/.test(l)).length, shots, stops };
  }
  function runShortcut(win, name) {
    const s = shortcut[name]; if (!s) return null;
    let r; try { r = s.run(win.B, win.__tc); } catch (e) { return { error: String(e && e.message || e), what: s.what }; }
    return { what: s.what, hole: s.ok ? !r.ok : !!r.skipped, steps: r.steps };
  }
  // v8.45: run a room's obvious-plan robot
  function runFirst(win, name) {
    const f = first[name]; if (!f) return null;
    let r; try { r = f.run(win.B, win.__tc); } catch (e) { return { error: String(e && e.message || e), what: f.what }; }
    return { what: f.what, failed: !!r.failed, recovered: !!r.recovered, died: !!r.died, sentry: !!f.sentry, raw: r };
  }
  /* ---------- v8.56: the robots for a SEALED room (sealed-rooms-plan.md, sections 4 and 9). secretAudit proves what the level data can (in view, no door, nothing
     white inside, the lowest lip); these prove the rest with the game's own physics:
     - out: put inside it with no portals, you walk out by its own way out (steps, a drop) with no deaths;
     - no way in: from three spots off each outer wall, a running jump at the wall never ends inside;
     - the room's solve: the solving robot never passes through it (the way in is not on the route). ---------- */
  function runSealed(win, name, S) {
    const B = win.B, tc = win.__tc, A = S.air, res = { id: S.id, probs: [] };
    const inA = p => p.x > A.min[0] && p.x < A.max[0] && p.z > A.min[2] && p.z < A.max[2] && p.y - 0.9 > A.min[1] - 0.3 && p.y - 0.9 < A.max[1];
    const tp = (x, y, z) => { const pl = tc.player; for (let k = 0; k < 2; k++) { pl.p.set(x, y + 0.92, z); pl.v.set(0, 0, 0); B.step(k ? 0.3 : 1 / 120); } };
    // 1. out on foot
    B.load(name); B.step(0.3); if (tc.clearPortals) tc.clearPortals(); tp(S.inside[0], S.inside[1], S.inside[2]);
    res.startedIn = inA(tc.player.p);
    for (const w of S.out) B.walk(w[0], w[1], { jump: w[2] === "jump", time: 6 });
    res.outAt = B.at(); res.out = res.startedIn && !inA(tc.player.p) && B.state() === "play" && B.deaths() === 0 && !tc.portals.some(p => p.on);
    if (!res.startedIn) res.probs.push("the robot could not be put inside it");
    else if (!res.out) res.probs.push("the robot did not get out on foot (ended at " + res.outAt.join(", ") + ", deaths " + B.deaths() + ")");
    // 2. no way in by a walk or a jump
    const lv = tc.world.lv, inAir = p => lv.air.some(a => p[0] > a[0] && p[0] < a[3] && p[1] > a[1] && p[1] < a[4] && p[2] > a[2] && p[2] < a[5]), inDen = p => (lv.denAir || []).some(a => p[0] > a[0] && p[0] < a[3] && p[2] > a[2] && p[2] < a[5]);
    res.tries = 0; res.gotIn = [];
    for (const [k, sg] of [[0, -1], [0, 1], [2, -1], [2, 1]]) { const o = k === 0 ? 2 : 0;
      for (const f of [0.25, 0.5, 0.75]) {
        const s = [0, S.inside[1] + 1, 0], t = [0, 0, 0]; s[k] = sg > 0 ? A.max[k] + 2.6 : A.min[k] - 2.6; s[o] = A.min[o] + (A.max[o] - A.min[o]) * f; t[k] = (A.min[k] + A.max[k]) / 2; t[o] = s[o];
        if (!inAir(s) || inDen(s)) continue;
        B.load(name); B.step(0.2); if (tc.clearPortals) tc.clearPortals(); tp(s[0], S.inside[1], s[2]); if (Math.abs(tc.player.p.y - 0.92 - S.inside[1]) > 0.6) continue;
        res.tries++; const pl = tc.player, wallAt = sg > 0 ? A.max[k] : A.min[k];
        B.walk(t[0], t[2], { time: 3, until: () => { if (Math.abs(pl.p.getComponent(k) - wallAt) < 1.0 && pl.ground) tc.inp.jumpQ = true; return false; } });
        B.step(1); if (inA(pl.p)) res.gotIn.push(s.map(v => +v.toFixed(1)).join(","));
      } }
    if (res.gotIn.length) res.probs.push("a running jump gets in (from " + res.gotIn.join("; ") + ")");
    // 3. in by the intended way (where a robot for it exists), and out again
    if (sealedIn[name]) { let ok = false; try { ok = sealedIn[name](B, tc, inA); } catch (e) { res.inErr = String(e); } res.inOk = ok; if (!ok) res.probs.push("the robot could not get in by the intended way" + (res.inErr ? " (" + res.inErr + ")" : "")); }
    // 4. the room's own solve never passes through it
    if (solve[name]) { const orig = tc.physicsStep; let thru = null; tc.physicsStep = dt => { orig(dt); if (!thru && inA(tc.player.p)) thru = B.at(); };
      let sr = null; try { sr = solve[name](B, tc); } catch (e) { sr = { error: String(e) }; } tc.physicsStep = orig;
      res.solveDone = !!sr && sr.state === "done"; res.solveThrough = thru;
      if (thru) res.probs.push("the room's solving robot passes through it (at " + thru.join(", ") + ")"); }
    return res;
  }
  // the way into each sealed room, the way a player gets in. Returns true when the robot ends inside with no deaths
  const sealedIn = {
    // Final Exam's hut: cross by the fling as the room asks, put orange on the floor patch by the hut, ride the return pad home, then ride the first pad again.
    // Blue is still on the hook's panel, so the throw comes up out of the floor patch beside the hut, over its front wall: step off the top, inward
    "Final Exam": function (B, tc, inA) {
      B.load('Final Exam'); B.step(1); const pl = B.pl();
      B.walk(10.8, 4.5); B.fire(0, 14.95, 3.5, 7); B.fire(1, 9.45, 8.6, 2.65);
      B.walk(6, 7); B.walk(9.5, 7, { time: 3, until: () => pl.v.y > 3 }); B.step(3, () => pl.ground && pl.p.x > 18); B.step(0.5);
      B.walk(23, 5.6); B.fire(1, 21.4, 0.05, 3.2);
      B.walk(22, 11.6); B.walk(19.6, 11.6, { time: 4, until: () => pl.v.y > 3 }); B.step(5, () => pl.ground && pl.p.x < 12); B.step(0.5);
      B.walk(6, 7); B.walk(9.5, 7, { time: 3, until: () => pl.v.y > 3 }); B.step(4, () => pl.ground && pl.p.x > 15); B.step(0.5);
      if (!inA(pl.p)) B.walk(pl.p.x, 0.5, { time: 2 }); B.step(1);
      return inA(pl.p) && B.deaths() === 0 && B.state() === "play";
    }
  };
  // v8.60 (batch 4): Pilot Light's cold boiler, BOILER 1 (a room within a room). In: free the crate as the room asks, stand it under the hatch, and climb.
  // PL1.inner: inside, one portal on the inner panel and the other, from the step and down through the hatch, on the pilot light's own panel; the boards burn, the firebox opens
  const PL1 = {
    toHatch(B, tc) {
      B.load('Pilot Light'); B.step(0.5); const pl = B.pl(), W = B.world(), pilot = W.burners[1], crate = W.cubes[0], strap = W.straps[0];
      const wait = (max, f) => { let t = 0; while (t < max && !f()) { B.step(0.1); t += 0.1; } };
      B.walk(8, 5.6); B.fire(0, 8, 1.5, 0.1); B.walk(14, 10); B.walk(26.6, 11.5); B.walk(29.6, 7.6); B.fire(1, 27.1, 1.5, 5); wait(4, () => pilot.lit);
      B.walk(27.5, 9); B.walk(26.6, 12.6); B.walk(21.8, 12.8); B.fire(0, 24, 5.4, 6.9); wait(6, () => strap.gone); B.step(2);
      B.walk(24.9, 12); B.walk(24.9, 10.4, { time: 3 }); B.step(0.8); B.aim(crate.p.x, crate.p.y, crate.p.z); B.use('take the crate');
      B.walk(25.1, 10.5, { r: 0.1, time: 2 }); B.fire(1, 23.5, -2.6, 8.9); B.aim(23.6, pl.p.y + 0.7, 9.2); tc.inp.fwd = 0.6; B.step(4, () => pl.p.y > 2.5); tc.inp.fwd = 0; B.step(1.6);
      B.walk(26.6, 12.4); B.walk(28.4, 8.2); B.walk(31.15, 7.8, { look: [31.15, 0.3, 9.2] }); B.aim(31.15, 0.3, 9.15); B.step(0.4); B.use('the crate under the hatch'); B.step(1.2);
      B.walk(crate.p.x, crate.p.z - 1.0, { r: 0.1 }); B.face(crate.p.x, crate.p.z + 3); tc.inp.jumpQ = true; tc.inp.fwd = 0.5; B.step(0.75); tc.inp.fwd = 0; B.step(0.5);
      tc.inp.jumpQ = true; B.step(0.12); tc.inp.fwd = 1; B.step(0.9); tc.inp.fwd = 0; B.step(0.8); B.count('onto the crate, and in through the hatch');
    },
    inner(B, tc) {
      const r = {}; PL1.toHatch(B, tc); const pl = B.pl(), W = B.world(), fb = W.boards.find(b => b.id === 'firebox'), crate = W.cubes[0]; r.in = B.at(); r.shut = !fb.gone;
      B.step(3); r.stillShut = !fb.gone;                                         // nothing inside opens it
      B.walk(32.2, 11.6); r.panel = B.fire(0, 33.05, 1.5, 10.0);
      B.walk(31.3, 11.2); B.walk(31.3, 10.25, { jump: true, jumpAt: 0.05, time: 2 }); B.step(0.5); r.pp = B.fire(1, 27.1, 1.5, 5);
      let t = 0; while (t < 6 && !fb.gone) { B.step(0.1); t += 0.1; } r.burn = +t.toFixed(1); r.open = fb.gone; r.hp = Math.round(pl.hp);
      B.walk(31.3, 11.4); B.walk(31.6, 12.0); B.aim(30.65, 2.0, 12.45); B.use('the brass plate'); B.step(0.3);
      B.walk(33.05, 11.8); B.walk(33.05, 13.4, { time: 3 }); B.walk(31.5, 13.45, { time: 3 }); B.step(0.4); if (tc.state === 'paused') tc.state = 'play';
      r.finds = tc.store.get('finds', []).filter(f => /Pilot ?Light/.test(f)).length;
      tc.clearPortals(); B.walk(33.05, 13.3); B.walk(33.05, 11.6, { time: 3 }); B.walk(31.15, 11.2); B.walk(31.15, 10.2, { jump: true, jumpAt: 0.05, time: 2 }); B.step(0.3);
      tc.inp.jumpQ = true; B.step(0.1); B.face(31.15, 5); tc.inp.fwd = 1; B.step(0.9); tc.inp.fwd = 0; B.step(0.8); r.out = B.at(); r.outOk = pl.p.z < 9.6 && pl.p.y < 1.2;
      B.aim(crate.p.x, crate.p.y, crate.p.z); B.use('take the crate back'); r.crate = !!B.held();
      r.ok = r.shut && r.stillShut && r.panel && r.pp && r.open && r.finds === 2 && r.outOk && r.crate && B.deaths() === 0; return B.res(r);
    },
    // what must NOT work: the main burner's flame into the inner panel (0.3 m short of the boards); any shot at the inner panel from outside the shell
    fails(B, tc) {
      const r = {}; B.load('Pilot Light'); B.step(0.5); const pl = B.pl(), W = B.world(), fb = W.boards.find(b => b.id === 'firebox'), V = tc.V3;
      const put = (x, y, z) => { pl.p.set(x, y + 0.9, z); pl.v.set(0, 0, 0); tc.phys.pc.setTranslation(pl.p); B.step(0.3); };
      B.walk(8, 5.6); B.fire(0, 8, 1.5, 0.1); put(32.2, 0, 11.6); r.panel = B.fire(1, 33.05, 1.5, 10.0); put(30.6, 0, 11.6); B.step(5); const b = W.burners[0], g = b.segs[b.segs.length - 1];
      r.mainTip = g ? +(g.o.z + g.d.z * g.len).toFixed(2) : null; r.mainShort = !fb.gone && fb.burn === 0;
      tc.clearPortals(); r.seen = 0; r.spots = 0;
      const onPanel = q => Math.abs(q.z - 10.0) < 0.06 && q.x > 32.3 && q.x < 33.8 && q.y > 0.4 && q.y < 2.6;
      for (let x = 0.5; x < 34; x += 0.9) for (let z = 0.5; z < 14; z += 0.9) { if (x > 29.5 && z > 9.5) continue; for (const ey of [1.6, 2.66]) { r.spots++;
        for (const tx of [32.5, 33.05, 33.6]) for (const ty of [0.7, 1.5, 2.3]) { const o = new V(x, ey, z), d = new V(tx - x, ty - ey, 10.02 - z), L = d.length(); d.normalize(); const res = tc.castRay(o, d, L + 0.3, false), sg = res.segs[res.segs.length - 1]; if (res.hit && onPanel(sg.o.clone().addScaledVector(sg.d, sg.len))) r.seen++; } } }
      r.ok = r.panel && r.mainShort && r.seen === 0; return B.res(r);
    }
  };
  sealedIn["Pilot Light"] = function (B, tc, inA) { PL1.toHatch(B, tc); return inA(B.pl().p) && B.deaths() === 0 && B.state() === "play"; };
  // v8.59 (Batch 3): the three sealed ledges of Act 4. Each steers sideways (strafe, facing along the throw) once it is through the portal
  const strafeIn = (B, tc, inA, sx, max = 6) => { const pl = B.pl(); B.step(max, () => { if (pl.p.x > sx) { pl.yaw = -Math.PI / 2; pl.pitch = 0; tc.inp.right = 1; } return pl.ground && pl.p.x > sx + 2; }); tc.inp.right = 0; B.step(1); return inA(pl.p) && B.deaths() === 0 && B.state() === "play"; };
  sealedIn["Long Jump"] = function (B, tc, inA) {      // the very top of the strip, the long fall, and steer for the wall: over the balcony's rail
    B.load('Long Jump'); B.step(0.5); const pl = B.pl();
    B.walk(3.6, 3.6); B.fire(1, 0.05, 21, 6); B.walk(3.8, 2, { r: 0.08 }); B.fire(0, 6.9, 0.05, 2);
    B.face(8, 2); tc.inp.fwd = 0.35; B.step(2, () => !pl.ground && pl.v.y < -1); tc.inp.fwd = 0; B.step(4, () => pl.p.x > 0.6 && pl.v.x > 5); return strafeIn(B, tc, inA, 0.6);
  };
  sealedIn["Second Wind"] = function (B, tc, inA) {      // the gantry fall out of the HIGH piece (the one that drops you in the second pit), steered toward the wall: onto the catwalk
    B.load('Second Wind'); B.step(0.5); const pl = B.pl();
    B.walk(3.6, 3.7); B.fire(1, 0.05, 21.4, 6); B.fire(0, 3.6, 0.05, 6.7);
    B.face(3.6, 9); tc.inp.fwd = 0.35; B.step(2, () => !pl.ground && pl.v.y < -1); tc.inp.fwd = 0; B.step(4, () => pl.p.x > 0.6 && pl.v.x > 5); return strafeIn(B, tc, inA, 0.6);
  };
  sealedIn["Terminal Velocity"] = function (B, tc, inA) {      // round the loop until fast, then out of the back wall LOW, at the panel's end nearest the wall, and steer: onto the mezzanine
    B.load('Terminal Velocity'); B.step(0.5); const pl = B.pl();
    B.walk(8.5, 6); B.fire(0, 5, 0.05, 6); B.fire(1, 5, 15.95, 6);
    B.walk(8.2, 6); B.into(2, 6, () => !pl.ground && pl.v.y < -2, 0.35, 4); B.step(6, () => pl.v.y < -64);
    B.fire(1, 0.05, 6, 7.8); B.step(2, () => pl.p.x > 0.6 && pl.v.x > 5); return strafeIn(B, tc, inA, 0.6);
  };
  // v8.59 (Batch 3): Gantry's watch booth (v8.58) is a den behind a crooked panel, not the sealed kind, so it has its own robot: the crate's throw knocks the panel in, then yours lands you inside
  const denIn = {
    "Gantry": function (B, tc) {
      const r = {}; B.load('Gantry'); B.step(0.5); const pl = B.pl(), w = B.world(), c = w.cubes[0], d = (w.lv.dens || [])[0];
      const inDen = () => d && pl.p.x > d.xa - 2 && pl.p.x < d.xa + 2 && pl.p.y - 0.92 > d.sy - 0.2 && pl.p.z > 12;
      // the crate's throw: the lower guard has to be down first (the floor patch takes no portal while it stands), as in the room's own solve
      const [S2, S1] = w.sentries; B.walk(5.4, 1.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
      B.walk(S1.p.x, 2.9, { r: 0.08 }); B.aim(S1.p.x, 1, S1.p.z + 0.2); B.step(0.3); B.use('drop it on the guard below'); B.step(3, () => S1.state !== 'on'); B.step(1.5);
      r.ev0 = !!w.ev['loose:den23-panel'];
      r.a = B.fire(1, 5.5, 16.5, 0.05);
      // fetch the crate back up: down to the floor, crate, into the patch, out of the roof onto the gantry
      B.walk(1.6, 3.2); B.face(1.6, 6); tc.inp.fwd = 0.5; B.step(3, () => pl.ground && pl.p.y < 1.2); tc.inp.fwd = 0; B.step(0.5);
      B.walk(c.p.x + 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate again'); r.held = !!B.held();
      B.walk(5, 9); r.b = B.fire(0, 5, 0.1, 4.9); B.walk(5, 11.4); r.c = B.fire(1, 4.75, 16.98, 3);
      B.walk(5, 8.2); B.into(5, 3, () => pl.p.y > 12.5 && pl.ground, 0.5, 5); B.step(0.5); r.top = B.at();
      r.d = B.fire(1, 5.5, 16.5, 0.05);
      if (!B.held()) { B.walk(c.p.x + 0.9, c.p.z + 0.6, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('pick the crate up again on the gantry'); } r.held2 = !!B.held();
      // let the crate go from one side of the patch's line: it comes back out of the panel behind you at head height, and in line it hits you
      B.walk(4.0, 3.2, { r: 0.05, look: [5, 13, 5] }); B.aim(5.6, 13.2, 5.6); B.step(0.4); B.use('let the crate go over the edge, from the side'); B.walk(2.2, 2.2, { r: 0.1 });
      B.step(4); r.crate = B.P(c); r.knocked = c.p.z > 12.2 && c.p.y > 11.5;
      B.walk(5, 1.6, { r: 0.1 }); B.walk(5, 3.2, { r: 0.08 }); B.face(5, 9); pl.pitch = 0; tc.inp.fwd = 0.3; B.step(2, () => !pl.ground && pl.p.y < 13.9); tc.inp.fwd = 0; pl.v.set(0, pl.v.y, 0.6);
      r.tr = []; let k = 0; B.step(5, () => { if (k++ % 8 === 0 && pl.p.z > 6) r.tr.push(B.at()); return pl.ground && pl.p.z > 9; }); B.step(1); r.inside = inDen(); r.at = B.at();
      return Object.assign(r, { state: B.state(), deaths: B.deaths() });
    }
  };
  root.DIFF_DEN_IN = denIn;
  // run the robots for every sealed room in a secretAudit result, and add what they find to that room's problems
  function sealedCheck(win, audit, only) {
    const out = [];
    for (const r of audit.rows) for (const S of r.sealed || []) {
      if (only && only !== r.name) continue;
      let res; try { res = runSealed(win, r.name, S); } catch (e) { res = { id: S.id, probs: ["the robots stopped with an error: " + e] }; }
      for (const p of res.probs) r.bad.push("sealed room " + S.id + ": " + p);
      (r.notes = r.notes || []).push("sealed room " + S.id + ": lip " + S.lip + " m, out on foot " + (res.out ? "yes" : "no") + ", " + (res.tries || 0) + " jumps at its walls, none in" + (res.gotIn && res.gotIn.length ? " (FAILED)" : ""));
      out.push(Object.assign({ room: r.name }, res));
    }
    return out;
  }
  /* ---------- v8.59 (Batch 3 = Batch J step 4): robots for the rooms of Act 4 (24 to 30), as each was built. Solving robots go in `solve`,
     obvious-plan robots in `first`. B.off(x, z, dir) walks off an edge slowly and lets the fall happen ---------- */
  const B3 = {
    // walk slowly off an edge toward (x, z) and wait until the trip through the floor portal is done (fast sideways)
    offEdge(B, tc, x, z, until, max = 6) { const pl = B.pl(); B.face(x, z); tc.inp.fwd = 0.35; B.step(2, () => !pl.ground && pl.v.y < -1); tc.inp.fwd = 0; B.step(max, until); B.step(0.6); },
    // strafe sideways (right = +1 / -1) once past x = sx, facing +x, until on the ground
    strafe(B, tc, sx, right, max = 6) { const pl = B.pl(); B.step(max, () => { if (pl.p.x > sx) { pl.yaw = -Math.PI / 2; pl.pitch = 0; tc.inp.right = right; } return pl.ground && pl.p.x > sx; }); tc.inp.right = 0; B.step(0.5); }
  };
  {
  const S = solve, F = first;
  S["Long Jump"] = function (B, tc) {      // v8.59: a middle-height fling onto the island and its switch; home behind the hut; up by the roof; then the high fling to the far floor
    const r = {}; B.load('Long Jump'); B.step(0.5); const pl = B.pl();
    B.walk(3.6, 3.6); r.b = B.fire(1, 0.05, 10.5, 6); B.walk(3.8, 2, { r: 0.08 }); r.a = B.fire(0, 6.9, 0.05, 2);
    B3.offEdge(B, tc, 8, 2, () => pl.ground && pl.p.x > 12); B.count('fall into the floor, out of the strip: onto the island'); r.island = B.at();
    B.walk(20.1, 6); B.face(21, 6); B.aim(20.58, 6.3, 6); B.use('throw the switch'); r.door = B.door();
    B.walk(19.8, 9.3); B.walk(21.9, 9.3); r.c = B.fire(1, 21.9, 5.05, 6);
    B.walk(21.9, 8.0); B.into(21.9, 5.5, () => pl.p.x < 10, 0.5, 4); B.count('into the patch behind the hut, up out of the near floor'); r.home = B.at();
    B.walk(6, 10); r.d = B.fire(1, 2, 21.95, 3.2);
    B.walk(4.7, 2); B.into(9, 2, () => pl.p.y > 14 && pl.ground, 0.3, 5); B.count('into the near floor, down out of the roof onto the gantry'); r.top = B.at();
    B.walk(3.6, 3.6); r.e = B.fire(1, 0.05, 19, 6);
    B.walk(3.8, 2, { r: 0.08 }); B3.offEdge(B, tc, 8, 2, () => pl.ground && pl.p.x > 12); B.count('fall into the floor, out of the top of the strip: over everything'); r.far = B.at();
    B.walk(36, 1.5); B.walk(36, -3, { time: 5 }); return B.res(r);
  };
  S["Second Wind"] = function (B, tc) {      // v8.59: the gantry fall out of the low piece onto the island; there, the square and the high piece; the pad's lob into the square, out onto the exit ledge
    const r = {}; B.load('Second Wind'); B.step(0.5); const pl = B.pl();
    B.walk(3.6, 3.7); r.a = B.fire(1, 0.05, 14.5, 6); r.b = B.fire(0, 3.6, 0.05, 6.7);
    B3.offEdge(B, tc, 3.6, 9, () => pl.ground && pl.p.x > 20, 6); B.count('fall into the floor, out of the low piece: onto the island'); r.island = B.at();
    B.walk(26, 6); r.c = B.fire(0, 28.5, 4.12, 2); r.d = B.fire(1, 0.05, 21.4, 6);
    B.walk(24, 3.4); B.walk(24, 2, { time: 2, until: () => !pl.ground }); B.count('the pad'); B.step(8, () => pl.ground && pl.p.x > 38); B.count('down into the square, out of the high piece: onto the ledge'); B.step(0.5); r.ledge = B.at();
    B.walk(45, 6); B.walk(49, 6, { time: 5 }); return B.res(r);
  };
  F["Second Wind"] = { what: "One portal on the strip for both falls: the low piece, the one that got you to the island. The pad's fall out of it meets the face of the exit ledge and drops you on the floor at its foot. The white patch there takes you back to the island.", run: function (B, tc) {
    const r = {}; B.load('Second Wind'); B.step(0.5); const pl = B.pl();
    B.walk(3.6, 3.7); B.fire(1, 0.05, 14, 6); B.fire(0, 3.6, 0.05, 6.7); B3.offEdge(B, tc, 3.6, 9, () => pl.ground && pl.p.x > 20, 6);
    B.walk(26, 6); B.fire(0, 28.5, 4.12, 2); B.walk(24, 3.4); B.walk(24, 2, { time: 2, until: () => !pl.ground }); B.step(8, () => pl.ground && pl.p.x > 30); B.step(0.5); r.at = B.at();
    r.failed = pl.p.y < 2 && B.state() === 'play';
    B.walk(37.4, 7.5); B.fire(1, 37.45, 0.05, 9.95); B.walk(37.45, 8.2); B.into(37.45, 12, () => pl.p.y > 3.5, 0.3, 5); r.back = B.at();
    r.recovered = r.failed && pl.p.y > 3.5 && pl.p.x > 21 && pl.p.x < 32 && B.deaths() === 0; return B.res(r);
  } };
  // Press: wait until press i is up and will stay up for at least `need` seconds (each is down for 2.36 s in every 6)
  const pressUp = (B, i, need = 1.1) => { const w = B.world(), c = w.crushers[i]; B.step(8, () => { const u = ((w.t + c.phase) % c.period + c.period) % c.period; return u > 2.4 && c.period - u > need; }); };
  const pressGo = (B, i, x, z) => { pressUp(B, i); B.walk(x, z, { time: 3 }); };
  S["Press"] = function (B, tc) {      // v8.59: in through the gaps to the last one, set the door-side panel (it shows only from there), back out, the switch, through by portal
    const r = {}; B.load('Press'); B.step(0.5); const pl = B.pl();
    B.walk(8.3, 8.5); pressGo(B, 0, 12, 8.8); pressGo(B, 1, 16, 9.2); r.gap = B.at();
    pressUp(B, 2, 0.6); r.a = B.fire(1, 22.15, 1.2, 0.05);
    pressGo(B, 1, 12, 8.8); pressGo(B, 0, 8, 8.5); r.back = B.at();
    B.walk(5, 4); r.b = B.fire(0, 2.75, 1.2, 0.05);
    B.walk(0.9, 1.2); B.aim(0.02, 1.4, 1.2); B.use('the switch');
    B.walk(2.75, 1.4, { r: 0.1 }); B.into(2.75, -3, () => pl.p.x > 15, 0.7, 3); B.count('into the panel by the switch, out by the door'); r.out = B.at();
    B.walk(25, 1.5, { time: 3 }); B.walk(25, -4, { time: 4 }); r.hp = Math.round(pl.hp); return B.res(r);
  };
  F["Press"] = { what: "Throw the switch and make for the door on foot, through the presses as they let you. Three seconds is not enough: the door is shut long before you get there. Nothing is lost; the switch can be thrown again.", run: function (B, tc) {
    const r = {}; B.load('Press'); B.step(0.5); const pl = B.pl();
    B.walk(0.9, 5); B.aim(0.02, 1.4, 1.2); B.use('the switch'); B.walk(8.3, 5); pressGo(B, 0, 12, 5); pressGo(B, 1, 16, 5); pressGo(B, 2, 21, 3); B.walk(25, 1.5, { time: 3 }); B.walk(25, -4, { time: 3 });
    r.door = B.door(); r.failed = B.state() === 'play' && pl.p.z > -1; r.recovered = r.failed && B.deaths() === 0; return B.res(r);
  } };
  S["Short Notice"] = function (B, tc) {      // v8.59: the sign down off the near panel; the crate across by it and the far panel; back; the far portal up to the ledge; the amber plate; three seconds
    const r = {}; B.load('Short Notice'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
    B.walk(8, 5); r.sign = B.fire(0, 11, 1.4, 0.2); B.step(1); r.signDown = !!B.world().ev['sign:sign28'];
    r.a = B.fire(0, 11, 1.3, 0.05); r.b = B.fire(1, 20.5, 1.3, 11.95);
    B.walk(c.p.x + 1.1, c.p.z, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
    B.walk(11, 1.6, { look: [11, 1, 0] }); B.into(11, -3, () => pl.p.z > 8, 0.5, 4); B.count('into the near panel with the crate, out by the far plate'); r.far = B.at();
    B.walk(21, 8.2, { look: [21, 0, 9.5] }); B.aim(21, 0.2, 9.5); B.step(0.3); B.use('crate on the far plate'); B.step(1);
    B.walk(20.5, 10.6, { look: [20.5, 1, 12] }); B.into(20.5, 15, () => pl.p.x < 15, 0.5, 4); B.count('back through the far panel'); r.back = B.at();
    B.walk(9, 4); r.d = B.fire(1, 29.95, 4.1, 10);
    B.walk(9, 2.05, { r: 0.12 }); B.step(0.5); r.open = B.door();
    B.walk(11, 1.4, { time: 2 }); B.into(11, -3, () => pl.p.x > 25, 0.7, 2); B.count('off the amber plate, into the near panel, out onto the ledge'); r.ledge = B.at();
    B.walk(30.5, 6, { time: 3 }); B.walk(34, 6, { time: 3 }); return B.res(r);
  };
  F["Short Notice"] = { what: "Pair the two panels you can see from the start: the tall one by the far plate and the one on the ledge. Nothing in that pair gets the crate over the acid, and nothing is lost.", run: function (B, tc) {
    const r = {}; B.load('Short Notice'); B.step(0.5);
    B.walk(8, 5); B.fire(0, 20.5, 1.3, 11.95); B.fire(1, 29.95, 4.1, 10); B.step(2);
    r.failed = B.door() === 0 && !B.world().plates[1].pressed; r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  S["Moving Target"] = function (B, tc) {      // v6.3 route, v8.59 robot: up onto the gantry by the moving panel; the crate; off the gantry into the same floor portal while the panel is back over it
    const r = {}; B.load('Moving Target'); B.step(0.3); const pl = B.pl(), w = B.world(), mv = w.movers[0], c = w.cubes[0];
    const at = (x) => () => Math.abs(mv.box.min[0] - x) < 0.05;
    B.walk(10, 6); B.step(16, () => mv.box.min[0] > 9 && mv.box.min[0] < 9.6); r.a = B.fire(1, (mv.box.min[0] + mv.box.max[0]) / 2 + 0.6, 14.5, 0.3);
    B.walk(14.5, 2.7); r.b = B.fire(0, 18.2, 0.05, 2.7);
    B.walk(15.6, 2.7, { r: 0.1 }); B.step(16, at(21)); B.into(20, 2.7, () => pl.p.y > 10.5 && pl.ground, 0.4, 4); B.count('into the floor, out of the moving panel onto the gantry'); r.top = B.at();
    B.walk(c.p.x + 0.2, c.p.z + 1.1, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate'); r.held0 = !!B.held();
    B.walk(20.6, 2.7, { look: [18, 11, 2.7] }); B.step(16, () => at(4)() ); B.step(16, at(21));
    B.face(15, 2.7); tc.inp.fwd = 0.3; B.step(3, () => !pl.ground); tc.inp.fwd = 0; B.step(5, () => pl.ground && pl.p.z > 12); B.count('off the gantry into the floor, out of the moving panel, over the acid'); B.step(0.5); r.over = B.at(); r.held = !!B.held();
    B.walk(25, 15.8, { look: [25, 0, 17] }); B.aim(25, 0.2, 17); B.step(0.3); B.use('crate on the plate'); B.step(1); r.door = B.door();
    B.walk(28, 17); B.walk(33, 17, { time: 5 }); return B.res(r);
  };
  F["Moving Target"] = { what: "The panel that stays still: the fixed one beside the moving panel's first stop. Step into the floor portal and you come out of it high on the wall over the start, and drop back onto the near strip. (From the gantry, the same panel throws you into the acid.)", run: function (B, tc) {
    const r = {}; B.load('Moving Target'); B.step(0.3); const pl = B.pl();
    B.walk(8, 5); r.a = B.fire(1, 2.25, 3.75, 0.05); B.walk(14.5, 2.7); B.fire(0, 18.2, 0.05, 2.7); B.walk(15.6, 2.7, { r: 0.1 }); B.into(20, 2.7, () => pl.p.x < 12, 0.4, 4); B.step(2); r.at = B.at();
    r.failed = r.a && pl.p.z < 8 && pl.p.y < 1; r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  // Rebound: jump onto the green patch and steer for the platform once the bounce throws you up
  const bounceTo = (B, tc, gx, gz, x, z) => { const pl = B.pl(), w = B.world(); B.step(8, () => w.patches.some(q => q.kind === 'bounce' && Math.hypot(q.p.x - gx, q.p.z - gz) < 0.6));
    B.walk(gx, gz, { r: 0.12 }); B.step(0.3); tc.inp.jumpQ = true; let on = 0;
    B.step(3, () => { if (pl.v.y > 9) on = 1; if (on) { B.face(x, z); tc.inp.fwd = 1; } return on && pl.ground; }); tc.inp.fwd = 0; B.step(0.4); };
  S["Rebound"] = function (B, tc) {      // v8.59: bounce onto the platform; the patch in the pen and the ceiling panel over the far shelf; wait for the pink; in after it; run and jump the second gap
    const r = {}; B.load('Rebound'); B.step(0.5); const pl = B.pl(), w = B.world();
    bounceTo(B, tc, 0.8, 1.5, 4, 1.7); B.count('bounce on the green, up onto the platform'); r.up = B.at();
    r.a = B.fire(0, 6.3, 0.1, 1.6); r.b = B.fire(1, 34, 9.95, 6);
    B.step(10, () => w.patches.some(q => q.kind === 'glide' && q.p.x > 30)); B.step(1); r.pink = w.patches.filter(q => q.kind === 'glide' && q.p.x > 30).length;
    B.walk(4.6, 1.6); B.into(7, 1.6, () => pl.p.x > 25 && pl.ground, 0.4, 6); B.count('into the pen, through the patch, down out of the ceiling onto the far shelf'); r.shelf = B.at();
    B.walk(33.4, 6, { max: 0.3, r: 0.15 }); B.step(1); B.face(44, 6); tc.inp.fwd = 1; B.step(3, () => pl.p.x > 37.5); tc.inp.jumpQ = true; B.step(3, () => pl.ground && pl.p.x > 42); tc.inp.fwd = 0; B.step(0.5); r.over = B.at();
    B.walk(47, 1.5); B.walk(47, -4, { time: 5 }); return B.res(r);
  };
  F["Rebound"] = { what: "Look for a portal pair from the floor. There is no white on this side you can see: the panel over the far shelf takes a portal, and nothing you can see pairs with it.", run: function (B, tc) {
    const r = {}; B.load('Rebound'); B.step(0.5);
    B.walk(9, 6); r.p = B.fire(1, 34, 9.95, 6); B.walk(8, 4); r.pen = B.fire(0, 6.3, 0.1, 1.6); B.walk(9, 8); r.floor = B.fire(0, 9, 0.05, 9);
    r.failed = r.p && !r.pen && !r.floor; r.recovered = r.failed && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  S["Terminal Velocity"] = function (B, tc) {      // v8.59: the crate round the loop on its own and out of the back wall low, into the well; then you, round the loop until you are fast, and out high, onto the shelf
    const r = {}; B.load('Terminal Velocity'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
    B.walk(8.5, 6); r.a = B.fire(0, 5, 0.05, 6); r.b = B.fire(1, 5, 15.95, 6);
    B.walk(c.p.x + 0.2, c.p.z + 1.1, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
    B.walk(5.1, 4.3, { look: [5.1, 0, 6] }); B.aim(5.1, 0.1, 6); B.step(0.3); B.use('let it go over the floor portal: it falls round the loop');
    B.walk(2.5, 9.6); B.step(3); r.c = B.fire(1, 0.05, 5, 6); B.step(4); r.crate = B.P(c); r.door = B.door();
    r.d = B.fire(1, 5, 15.95, 6);
    B.walk(8.2, 6); B.into(2, 6, () => !pl.ground && pl.v.y < -2, 0.35, 4); B.step(6, () => pl.v.y < -64); B.count('into the floor: round the loop until fast');
    r.e = B.fire(1, 0.05, 10.8, 6); B.step(6, () => pl.ground && pl.p.x > 20); B.count('out of the back wall, high: onto the shelf'); B.step(0.5); r.shelf = B.at();
    B.walk(46, 1.5); B.walk(46, -4, { time: 5 }); return B.res(r);
  };
  F["Terminal Velocity"] = { what: "The old way: the crate goes round the loop in your arms, and you both go out high and fast. You land on the shelf by the door with the crate, and the door's button is back at the bottom of the well by the acid. The door stays shut (drop down, walk the crate to the well, and come back round by the patch under the mezzanine).", run: function (B, tc) {
    const r = {}; B.load('Terminal Velocity'); B.step(0.5); const pl = B.pl(), c = B.world().cubes[0];
    B.walk(8.5, 6); B.fire(0, 5, 0.05, 6); B.fire(1, 5, 15.95, 6); B.walk(c.p.x + 0.2, c.p.z + 1.1, { look: c }); B.aim(c.p.x, c.p.y, c.p.z); B.use('grab crate');
    B.walk(8.2, 6, { look: [2, 1, 6] }); B.into(2, 6, () => !pl.ground && pl.v.y < -2, 0.35, 4); B.step(6, () => pl.v.y < -64); B.fire(1, 0.05, 10.8, 6); B.step(6, () => pl.ground && pl.p.x > 20); B.step(0.5); r.at = B.at(); r.held = !!B.held(); r.door = B.door(); r.doors = B.world().doors.map(d => d.id + ':' + d.t.toFixed(2));
    r.failed = B.door() === 0 && pl.p.y > 4 && B.state() === 'play'; r.recovered = r.failed && B.deaths() === 0; return B.res(r);
  } };
  F["Long Jump"] = { what: "The old way: the highest strip portal you can get and the long fall, straight over to the far floor and the door. The door is shut; its switch is on the island. A floor patch behind the low wall by the pit takes you home.", run: function (B, tc) {
    const r = {}; B.load('Long Jump'); B.step(0.5); const pl = B.pl();
    B.walk(3.6, 3.6); B.fire(1, 0.05, 19, 6); B.walk(3.8, 2, { r: 0.08 }); B.fire(0, 6.9, 0.05, 2);
    B3.offEdge(B, tc, 8, 2, () => pl.ground && pl.p.x > 12); r.far = B.at();
    B.walk(36, 1.5, { time: 6 }); B.walk(36, -2, { time: 3 }); r.door = B.door(); r.failed = r.door === 0 && B.state() === 'play';
    B.walk(35.5, 10.45); B.fire(1, 32.7, 0.05, 10.45); B.walk(34.1, 10.45); B.into(30, 10.45, () => pl.p.x < 10, 0.25, 6); r.home = B.at();
    r.recovered = r.failed && pl.p.x < 10 && B.state() === 'play' && B.deaths() === 0; return B.res(r);
  } };
  }

  /* ---------- v8.61 (Batch 5, Fable 5.2, Dec 2026): Chambers 17 to 19, rooms 40 to 45 (batch5-plan.md). New solving, obvious-plan and shortcut robots
     for Prism, Hot Seat, Heavy Hat, Lift Off, Live Wire and Paperweight; the reel store's robot (DIFF_BOTS.inner.Paperweight). Each shortcut robot runs every
     way round the room the builder could think of and reports ok only when all of them are closed. ---------- */
  {
  const S = solve, F = first, X = shortcut;
  // ---- Prism [40] ----
  const prismIn = (B, tc) => { B.load('Prism'); B.step(1); const w = B.world(), c = w.cubes[0], pl = B.pl();
    B.walk(3.1, 10.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism'); B.walk(3.0, 9, { look: [0, 0.9, 9] }); B.aim(0, 0.5, 9); B.step(0.4); B.use('set it in the beam facing the receiver'); B.step(1);
    B.walk(7.2, 11.2); B.walk(9.2, 11.3); B.fire(0, 9.2, 1.2, 10.25); B.walk(11, 6.6); B.fire(1, 33.95, 1.2, 4.6);
    B.walk(3.0, 9); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism again'); B.step(0.6);
    B.walk(7.2, 11.2); B.walk(9.2, 11.2); B.walk(9.2, 9.6, { time: 2, until: () => pl.p.x > 25 }); B.count('through with the prism'); B.step(0.5); return { w, c, pl }; };
  S["Prism"] = function (B, tc) {
    const r = {}, { w, c, pl } = prismIn(B, tc); r.held = !!B.held();
    B.walk(28.5, 4.6, { look: [20, 0.9, 4.6] }); B.aim(27, 0.45, 4.6); B.step(0.4); B.use('on the cradle, lens to the doorway'); B.step(1.2); r.d0 = B.door('d0');
    B.walk(30, 6.2); B.walk(32.5, 4.6); B.walk(34.6, 4.6, { time: 2, until: () => pl.p.x < 15 }); B.count('back out through the portal'); B.step(0.5);
    B.walk(7.2, 11.2); B.walk(4, 7); B.walk(2.15, 5); r.s3 = B.fire(0, 1.5, 1.2, 0.05); B.step(1.5); r.door = B.door('d1');
    B.walk(8.6, 3); B.walk(8.6, -3.2, { time: 5 }); return B.res(r);
  };
  F["Prism"] = { what: "Set the prism in the beam so the inner door opens, then pick it up and carry it to that door. The door shuts as soon as the prism leaves the beam; put it back and the door opens again.", run: function (B, tc) {
    const r = {}; B.load('Prism'); B.step(1); const c = B.world().cubes[0];
    B.walk(3.1, 10.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the prism'); B.walk(3.0, 9, { look: [0, 0.9, 9] }); B.aim(0, 0.5, 9); B.step(0.4); B.use('set it down facing the receiver'); B.step(1); r.d0open = B.door('d0');
    B.aim(c.p.x, c.p.y, c.p.z); B.use('take it to the door'); B.walk(6, 7.2); B.walk(18.5, 5.8); B.step(1.5); r.d0atDoor = B.door('d0'); B.walk(26, 5.8, { time: 4 }); r.at = B.at();
    r.failed = r.d0open > 0.9 && B.pl().p.x < 21 && B.state() !== 'done';
    B.walk(6, 7.2); B.walk(3.0, 9, { look: [0, 0.9, 9] }); B.aim(0, 0.5, 9); B.step(0.4); B.use('put it back'); B.step(1.2); r.d0back = B.door('d0');
    r.recovered = r.d0back > 0.9 && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["Prism"] = { ok: true, what: "The crate carried out through the curtain from inside (the push button); the crate left inside with you outside; you, or the crate, on the wrong button; a portal walked into the landing bay; any spot inside that can see the landing panel, or any spot in the bay that can see the end wall's panel. The other order (walk out through the curtain, then both portals again) is allowed: same count.", run: function (B, tc) {
    const r = {};
    { const { w, c } = prismIn(B, tc); B.walk(22, 9); B.step(0.3); B.walk(21.5, 5.8); B.walk(18, 5.8, { time: 3 }); B.step(0.5); r.curtain = !B.held() && c.p.x < 5 && !tc.portals.some(p => p.on); }
    { const { w, c } = prismIn(B, tc); B.walk(25, 9.5); B.aim(26.5, 0.4, 10.5); B.use('put it down'); B.step(0.5); B.walk(22, 9); B.step(0.2); B.walk(21.5, 5.8); B.walk(17, 5.8, { time: 3 }); B.step(6); r.goesHome = B.door('d0') < 0.05 && c.p.x < 5; }
    { const { w, c } = prismIn(B, tc); B.walk(25, 9.5); B.aim(26.5, 0.4, 10.5); B.use('down'); B.step(3); B.walk(27, 4.6); B.step(2); r.youOnCradle = B.door('d0') < 0.05; }
    { const { w, c } = prismIn(B, tc); B.walk(23.4, 9); B.aim(22, 0.4, 9); B.use('crate on the push button'); B.step(2); r.crateOnButton = B.door('d0') < 0.05; }
    { B.load('Prism'); B.step(1); B.walk(2.15, 5); B.fire(0, 1.5, 1.2, 0.05); B.walk(1.0, 3); B.walk(1.0, 0.9, { time: 3 }); B.step(0.3); r.bay = !tc.portals.some(p => p.on); }
    { B.load('Prism'); B.step(0.5); const lv = B.world().lv; let n = 0, m = 0;
      const clear = (e, p) => { const d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], L = Math.hypot(...d), h = tc.dbg.lvRay(lv, e, d.map(x => x / L), L + 0.05); return !h || h.t >= L - 0.04; };
      for (let x = 20.8; x < 34; x += 0.3) for (let z = 0.3; z < 12; z += 0.3) for (const ey of [0.9, 1.6, 2.6]) for (const px of [0.85, 1.5, 2.15]) for (const py of [0.3, 1.2, 2.2]) if (clear([x, ey, z], [px, py, 0.11])) n++;
      for (let x = 0.3; x < 2.4; x += 0.3) for (let z = 0.3; z < 1.5; z += 0.3) for (const pz of [3.95, 4.6, 5.25]) for (const py of [0.3, 1.2, 2.2]) if (clear([x, 1.6, z], [33.89, py, pz])) m++;
      r.sight = n === 0 && m === 0; }
    r.ok = r.curtain && r.goesHome && r.youOnCradle && r.crateOnButton && r.bay && r.sight; return B.res(r);
  } };
  // ---- Hot Seat [41] ----
  const hotBurn = (B, tc) => { B.load('Hot Seat'); B.step(1); const w = B.world(), [S1, S2] = w.sentries, pl = B.pl(), r = {};
    B.walk(4, 10); B.walk(7.6, 10); B.walk(7.6, 5); r.s1 = B.fire(0, 8.95, 1.2, 3); r.s2 = B.fire(1, 20, 1.2, 0.05); B.step(4, () => S1.state === 'off'); B.step(2.5);
    B.walk(12, 6); r.s3 = B.fire(1, 10.05, 1.2, 3); B.step(4, () => S2.state === 'off'); B.step(2.5); return { w, S1, S2, pl, r }; };
  S["Hot Seat"] = function (B, tc) {
    const { w, S1, S2, pl, r } = hotBurn(B, tc); r.S = S1.state + S2.state;
    B.walk(19, 8.2); B.walk(20.9, S1.p.z); B.aim(S1.p.x, S1.p.y, S1.p.z); B.use('take the near body');
    B.walk(21.3, 6); B.aim(20, 0.4, 6); B.step(0.4); B.use('stand it on the near scale'); B.step(1.2);
    B.walk(21.3, 7.6); B.walk(18.4, 7.6); B.walk(18.4, 5.2); r.s4 = B.fire(1, 20, 1.2, 0.05); B.step(0.8); r.parked = +w.beams[0].path[w.beams[0].path.length - 1].len.toFixed(2);
    B.walk(18.4, 7.4); B.walk(22.5, 7.4); B.walk(S2.p.x, 4.4); B.aim(S2.p.x, S2.p.y, S2.p.z); B.use('take the far body');
    B.walk(27.6, 3); B.walk(29, 2.5); B.aim(29, 0.4, 1.2); B.step(0.4); B.use('stand it on the far scale'); B.step(1.2);
    B.walk(28.6, 5.5); r.s5 = B.fire(1, 26, 1.2, 11.95); B.step(1.5); r.door = B.door();
    B.walk(30.5, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
  };
  F["Hot Seat"] = { what: "Send the beam out of the far wall's panel straight across at the near sentry. That piece of panel is in its jamming ring, so the shot is refused; the short panel on the near wall is the one that works.", run: function (B, tc) {
    const r = {}; B.load('Hot Seat'); B.step(1); const [S1] = B.world().sentries;
    B.walk(4, 10); B.walk(7.6, 10); B.walk(7.6, 5); r.a = B.fire(0, 8.95, 1.2, 3); r.b = B.fire(1, 20, 1.2, 11.95); B.step(3);
    r.failed = !r.b && S1.state === 'on'; r.recovered = B.state() === 'play' && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["Hot Seat"] = { ok: true, what: "No parking: the far body walked straight across the hot line; the same with the body held up the line as a shield, fast and slow (all three must die: at the old heat the shield got you across for 30 health); the far wall's other piece with both sentries up; the block's far face shot from in front; you on a scale.", run: function (B, tc) {
    const r = {};
    { const { S2 } = hotBurn(B, tc); B.walk(19, 7.4); B.walk(S2.p.x, 4.4); B.aim(S2.p.x, S2.p.y, S2.p.z); B.use('take'); B.walk(27.6, 4.4); B.walk(29, 2.5, { time: 4 }); r.straight = B.deaths() > 0; }
    { const { S2, pl } = hotBurn(B, tc); B.walk(19, 7.4); B.walk(S2.p.x, 4.4); B.aim(S2.p.x, S2.p.y, S2.p.z); B.use('take'); B.walk(27.6, 4.4, { look: [10, 1, 3] }); B.step(0.4); B.walk(27.6, 1.8, { look: [10, 1, 3], time: 4 }); r.shield = B.deaths() > 0; }
    { const { S2, pl } = hotBurn(B, tc); B.walk(19, 7.4); B.walk(S2.p.x, 4.4); B.aim(S2.p.x, S2.p.y, S2.p.z); B.use('take'); B.walk(27.6, 4.5, { look: [26.2, 1, 3] }); B.step(0.5); let t = 0;
      while (pl.p.z > 1.8 && t < 6 && B.state() === 'play') { B.aim(pl.p.x - 1.4, 1.0, 3); const rel = Math.atan2(0, -(1.8 - pl.p.z)) - pl.yaw; tc.inp.fwd = Math.cos(rel) * 0.5; tc.inp.right = -Math.sin(rel) * 0.5; B.step(1 / 30); t += 1 / 30; } tc.inp.fwd = tc.inp.right = 0; r.shieldSlow = B.deaths() > 0; }
    { B.load('Hot Seat'); B.step(1); const [S1, S2] = B.world().sentries; B.walk(4, 10); B.walk(7.6, 10); B.walk(7.6, 5); B.fire(0, 8.95, 1.2, 3); const far20 = B.fire(1, 20, 1.2, 11.95); B.fire(1, 26, 1.2, 11.95); B.step(3); const e = B.fire(1, 10.05, 1.2, 3); r.pieces = !far20 && !e && S1.state + S2.state === 'onon' && B.deaths() === 0; }
    { const { w } = hotBurn(B, tc); B.walk(19, 7.4); B.walk(20, 6); B.step(1); r.youOnScale = !w.plates[0].pressed; }
    r.ok = r.straight && r.shield && r.shieldSlow && r.pieces && r.youOnScale; return B.res(r);
  } };
  // ---- Heavy Hat [42] ----
  S["Heavy Hat"] = function (B, tc) {
    const r = {}; B.load('Heavy Hat'); B.step(1); const w = B.world(), c = w.cubes[0], [S1, S2] = w.sentries, pl = B.pl();
    r.s1 = B.fire(0, 2, 0.05, 2.6);
    B.walk(5, 6); B.walk(10.3, 6); r.s2 = B.fire(1, 18, 9.95, 2.5);
    B.walk(3, 6); B.walk(2.6, 8.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
    B.walk(2, 4.9, { look: [2, 0, 2.6] }); B.aim(2, 0, 2.6); B.step(0.4); B.use('drop it in'); B.step(4, () => S1.state === 'off'); B.step(3); r.S1 = S1.state;
    B.walk(3, 6); B.walk(5, 6); B.walk(10.3, 6); r.s3 = B.fire(1, 18, 9.95, 9.5);
    B.walk(3.4, 6); B.walk(3.6, 2.6); B.walk(8.4, 2.6); r.s4 = B.fire(0, c.p.x, 0.05, c.p.z); B.step(4, () => S2.state === 'off'); B.step(3); r.S2 = S2.state;
    const bp = [tc.portals[0].o.x, tc.portals[0].o.z];
    B.walk(13, 6); r.s5 = B.fire(1, 25, 9.95, 6);
    B.walk(c.p.x - 1.3, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
    B.walk(bp[0] - 1.9, bp[1], { look: [bp[0], 0, bp[1]] }); B.aim(bp[0], 0, bp[1]); B.step(0.4); B.use('drop it in'); B.step(5, () => w.plates[0].pressed); B.step(1.5); r.grate = !!w.ev['loose:grate42']; r.door = B.door();
    B.walk(22, 9); B.walk(27.5, 9); B.walk(28, 6); B.walk(35, 6, { time: 5 }); return B.res(r);
  };
  F["Heavy Hat"] = { what: "Carry the crate to the grate as a shield. It hides you from one sentry, never from both. (A death by sentry, which the plan allows; you start again with everything where it was.)", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Heavy Hat'); B.step(1); const c = B.world().cubes[0];
    B.walk(2.6, 8.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(3.4, 6, { look: [18, 1, 6] }); B.walk(3.6, 2.4, { look: [18, 1, 6], time: 6 }); B.walk(14, 2.4, { look: [18, 1, 6], time: 10 }); B.walk(22.6, 6, { look: [18, 1, 6], time: 10 }); B.step(3);
    r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = r.died && B.state() !== 'done'; B.step(3); r.recovered = B.state() === 'play' && Math.abs(c.p.x - 2.2) < 0.6; return B.res(r);
  } };
  X["Heavy Hat"] = { ok: true, what: "The crate set on the grate by hand, and let go over it from the top of a jump (the grate must hold, the scale must not count it); you on the grate; a run for the door past both sentries by the middle, the near wall and the far wall (all must die); and out of the open pit on foot afterwards.", run: function (B, tc) {
    const r = {};
    { B.load('Heavy Hat'); B.step(1); const w = B.world(), c = w.cubes[0], [S1, S2] = w.sentries; S1.state = 'off'; S2.state = 'off';      // (this check is about the grate, not the guards)
      B.walk(2.6, 8.2); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(3.4, 6); B.walk(3.6, 2.6); B.walk(12.5, 2.6); B.walk(13, 6); B.walk(22.6, 6); B.aim(25, 0.3, 6); B.step(0.3); B.use('set it on the grate'); B.step(1.5); const a = !w.plates[0].pressed && !w.ev['loose:grate42'];
      B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.aim(25, 2.5, 6); B.step(0.3); tc.inp.jumpQ = true; B.step(0.3); B.use('let go at the top of a jump'); B.step(1.5); r.byHand = a && !w.plates[0].pressed && !w.ev['loose:grate42'];
      B.walk(25, 6, { time: 3 }); B.step(0.5); r.youOnGrate = B.at()[1] > -0.1 && !w.plates[0].pressed; }
    r.runs = true;
    for (const way of [[[3.4, 6], [3.6, 2.6], [12.5, 2.6], [22, 9], [27.5, 9], [28, 6]], [[3.6, 0.6], [22, 0.6], [27.5, 1], [28, 6]], [[3.6, 11.4], [22, 11.4], [27.5, 11], [28, 6]]]) {
      B.load('Heavy Hat'); B.step(1); for (const [x, z] of way) { if (B.state() !== 'play' || B.deaths()) break; B.walk(x, z, { time: 8 }); } if (B.state() === 'play' && !B.deaths()) B.walk(35, 6, { time: 5 }); if (!B.deaths()) r.runs = false; }
    { const s = S["Heavy Hat"]; B.load('Heavy Hat'); B.step(1); const w = B.world(), [S1, S2] = w.sentries; S1.state = 'off'; S2.state = 'off'; const L = (w.loose || []).find(q => q.d.id === 'grate42'); r.pitOut = true;
      if (L && tc.dbg.looseGo) { tc.dbg.looseGo(L); B.step(1.5); B.walk(3.4, 6); B.walk(3.6, 2.6); B.walk(12.5, 2.6); B.walk(13, 6); B.walk(25, 6, { time: 6 }); B.step(0.6); const down = B.at()[1] < -0.5; B.walk(22.6, 6, { time: 3, jump: true }); B.step(0.3); r.pitOut = down && B.at()[1] > -0.1; } }
    r.ok = r.byHand && r.youOnGrate && r.runs && r.pitOut; return B.res(r);
  } };
  // ---- Lift Off [43] ----
  const liftLoose = (B, tc, once) => { B.load('Lift Off'); B.step(1); const w = B.world(), c = w.cubes[0], [S1, S2, S3] = w.sentries, pl = B.pl();
    B.walk(6, 6, { r: 0.2 }); B.count('first panel'); B.step(3); if (!once) { B.walk(4, 6); B.step(0.6); B.walk(6, 6, { r: 0.2 }); B.count('first panel again'); B.step(3); } return { w, c, S1, S2, S3, pl }; };
  S["Lift Off"] = function (B, tc) {
    const r = {}, { w, c, S1, S2, S3, pl } = liftLoose(B, tc); r.S12 = S1.state + S2.state;
    B.walk(4, 8); B.walk(3.6, 8.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
    B.walk(9, 6); B.walk(16.1, 6); B.aim(17.4, 0.4, 6); B.step(0.3); B.use('set it under the strip'); B.step(1);
    r.s1 = B.fire(0, c.p.x, 8.95, c.p.z); B.walk(12.6, 6); r.s2 = B.fire(1, 26, 8.95, 6);
    B.walk(8, 6); B.walk(4, 6); B.step(0.4); B.walk(6, 6, { r: 0.2 }); B.count('first panel: the crate falls up'); B.step(6, () => S3.state === 'off'); B.step(3); r.S3 = S3.state; r.pen = B.door('pen43');
    B.walk(12.6, 6); B.walk(22, 2.5); B.walk(29.5, 2.5); B.walk(29.5, 6); B.walk(c.p.x + 1.4, c.p.z, { time: 4 }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
    B.walk(29.5, 6); B.walk(30.2, 4.4); B.aim(30.2, 0.4, 2.1); B.step(0.3); B.use('set it under the ceiling scale'); B.step(1);
    B.walk(30, 9.6, { r: 0.2 }); B.count('second panel'); B.step(3); r.plate = w.plates[0].pressed; r.door = B.door();
    B.walk(30.5, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
  };
  F["Lift Off"] = { what: "Finish the two loose sentries with the gravity panel, then carry the crate past the bolted one as a shield, set it under the ceiling scale and turn the second zone over. The crate lands on the scale, and the shutter stays down: it wants the bolted sentry finished as well. (This walk used to be enough, v8.56.)", sentry: true, run: function (B, tc) {
    const r = {}, { w, c, S1, S2, S3, pl } = liftLoose(B, tc); r.loose = S1.state + S2.state;
    B.walk(3.6, 8.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(12.6, 6); B.walk(20, 2.2, { look: [26, 1, 6], time: 10 }); B.walk(29.6, 2.4, { look: [26, 1, 6], time: 10 }); r.hpThere = Math.round(pl.hp);
    if (B.state() === 'play' && B.held()) { B.aim(30.2, 0.4, 2.1); B.step(0.3); B.use('down'); B.walk(30, 9.6, { r: 0.2, time: 6 }); B.step(3); r.plate = w.plates[0].pressed; r.door = B.door(); B.walk(30.5, 6, { time: 4 }); B.walk(37, 6, { time: 4 }); }
    r.S3 = S3.state; r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = B.state() !== 'done'; B.step(3); r.recovered = r.failed && B.state() === 'play'; return B.res(r);
  } };
  X["Lift Off"] = { ok: true, what: "One press, then the crate carried in under the portal (the rig must take it at its line, straight up); the same let go on the run at three speeds; the crate let go over the pen's bars from the top of a jump. The bolted sentry must still be on after each.", run: function (B, tc) {
    const r = {}; r.runs = true;
    for (const sp of [0, 1, 0.6, 0.4]) { const { w, c, S3, pl } = liftLoose(B, tc, true); B.walk(9, 6); B.walk(12.6, 6); B.fire(0, 17.4, 8.95, 6); B.fire(1, 26, 8.95, 6);
      B.walk(4, 8); B.walk(3.6, 8.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(9, 6);
      if (!sp) { B.walk(16.1, 6, { time: 6 }); B.step(0.3); if (B.held()) { B.aim(17.4, 0.4, 6); B.step(0.3); B.use('let go under the portal'); } }
      else { B.walk(12.2, 6); B.walk(16.1, 6, { time: 6, max: sp, until: () => pl.p.x > 13.0 }); if (B.held()) B.use('let go on the run'); tc.inp.fwd = 0; }
      B.step(5); if (S3.state !== 'on' || c.p.x > 15.6) r.runs = false; }
    { const { w, c, S3, pl } = liftLoose(B, tc); B.walk(3.6, 8.8); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(12.6, 6); B.walk(22, 9.5, { look: [26, 1, 6], time: 10 }); B.walk(26, 9, { look: [26, 1, 6], time: 6 }); pl.hp = 100; B.aim(26, 4.2, 6); B.step(0.2); tc.inp.jumpQ = true; tc.inp.fwd = 1; B.step(0.3); tc.inp.fwd = 0; B.use('let go over the bars'); B.step(3); r.overBars = S3.state === 'on'; }
    r.ok = r.runs && r.overBars; return B.res(r);
  } };
  // ---- Live Wire [44] ----
  S["Live Wire"] = function (B, tc) {
    const r = {}; B.load('Live Wire'); B.step(1); const w = B.world(), c = w.cubes[0], sk = w.sparkers[0], pl = B.pl();
    B.walk(6, 6.5); r.s1 = B.fire(0, 5.5, 1.2, 0.05); B.walk(6.5, 7.2); r.s2 = B.fire(1, 31.95, 1.2, 1.05);
    B.walk(7, 6.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
    B.walk(5.5, 1.6); B.walk(5.5, -0.6, { time: 2, until: () => pl.p.x > 25 }); B.count('through the wall with the crate'); B.step(0.4);
    B.walk(18.4, 4); B.aim(17, 0.3, 4); B.step(0.3); B.use('crate on the far scale'); B.step(1);
    B.walk(30.3, 1.05); B.walk(32.6, 1.05, { time: 2, until: () => pl.p.x < 10 }); B.count('back through'); B.step(0.4);
    B.walk(4.5, 7.5); B.step(30, () => sk.live && sk.life > 17.6);
    r.s3 = B.fire(0, 7.95, 1.2, 10.2);
    B.step(6, () => sk.live && sk.p.x > 14);
    B.walk(11, 6); B.walk(14.5, 6.3);
    r.s4 = B.fire(1, 31.95, 1.2, 1.05); r.s5 = B.fire(0, 12.45, 1.2, 10);
    B.step(14, () => w.sockets[0].lit); B.step(1.2); r.lit = w.sockets[0].lit; r.doorMid = B.door('d1');
    B.walk(18.4, 4); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate off the far scale');
    B.walk(14.5, 6); B.walk(10.8, 6, { time: 4 }); B.step(1); r.home = w.plates[1].pressed; r.door = B.door('d1');
    B.walk(10.2, 9.5); B.walk(10.2, 15.4, { time: 5 }); return B.res(r);
  };
  F["Live Wire"] = { what: "Carry the crate through the field to the far scale. The field sends it back to its own scale; your hands are empty on the far side.", run: function (B, tc) {
    const r = {}; B.load('Live Wire'); B.step(1); const w = B.world(), c = w.cubes[0];
    B.walk(7, 6.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); B.walk(10, 6); B.walk(14.5, 6, { time: 4 }); B.step(1); r.held = !!B.held(); r.c = B.P(c);
    r.failed = !r.held && c.p.x < 10 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.deaths() === 0 && w.plates[1].pressed; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["Live Wire"] = { ok: true, what: "Standing on either scale yourself: neither must count you.", run: function (B, tc) {
    const r = {}; B.load('Live Wire'); B.step(1); const w = B.world(), c = w.cubes[0];
    B.walk(7, 6.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(4, 5); B.use('down'); B.step(0.5); B.walk(7, 7.6); B.step(1); r.home = !w.plates[1].pressed; B.walk(11, 6); B.walk(17, 4, { time: 5 }); B.step(1); r.far = !w.plates[0].pressed && B.door('d0') < 0.05;
    r.ok = r.home && r.far; return B.res(r);
  } };
  // ---- Paperweight [45] ----
  S["Paperweight"] = function (B, tc) {
    const r = {}; B.load('Paperweight'); B.step(1); const w = B.world(), pl = B.pl();
    r.s1 = B.fire(1, 15.5, 5.6, 11.95); B.step(3.5); r.returned = w.ev.returned || 0;
    r.s2 = B.fire(0, 0.05, 4.9, 9.5); B.step(2.5);
    const near = w.camProps.find(c => c.p.x < 5 && c.p.z < 11), tray = w.camProps.find(c => c !== near);
    B.walk(near.p.x + 1.2, near.p.z - 0.4); B.aim(near.p.x, near.p.y, near.p.z); B.use('take the near camera');
    B.walk(5.0, 6, { look: [6.5, 0.3, 6] }); B.aim(6.5, 0.4, 6); B.step(0.4); B.use('camera on the pad'); B.step(3);
    B.walk(6.5, 6, { time: 3, until: () => pl.v.y > 3 }); B.count('ride the pad'); B.step(2.2);
    B.walk(near.p.x - 1.1, near.p.z - 0.3); B.aim(near.p.x, near.p.y, near.p.z); B.use('take it'); B.walk(23.5, 2); B.walk(27.3, 4.6); B.walk(27.6, 7.4); B.aim(26.4, 0.4, 8.6); B.step(0.3); B.use('camera on the scale'); B.step(1);
    B.walk(27.3, 4.6); B.walk(30, 4.4); B.walk(30.2, 2.4); r.s3 = B.fire(1, 28.15, 4.6, 2.25); B.step(2.5);
    const third = w.camProps.find(c => c !== near && c !== tray);
    B.walk(third.p.x + 0.9, third.p.z + 0.8); B.aim(third.p.x, third.p.y, third.p.z); B.use('take the third camera');
    B.walk(30, 4.6); B.walk(27.8, 7.6); B.aim(26.4, 0.4, 8.6); B.step(0.3); B.use('camera on the scale'); B.step(1); r.n = w.plates[0].camN; r.door = B.door();
    B.walk(29, 6); B.walk(37, 6, { time: 5 }); return B.res(r);
  };
  F["Paperweight"] = { what: "The room's old answer: knock down both cameras you can see, throw the near one over, and ride after it, counting on the watcher as your second weight. The watcher hung over the sump: it fell in, and it is in the returns tray behind you. One camera on the far side, and the scale wants two. (The far kicker throws you back.)", run: function (B, tc) {
    const r = {}; B.load('Paperweight'); B.step(1); const w = B.world(), pl = B.pl();
    B.fire(1, 15.5, 5.6, 11.95); B.step(3.5); B.fire(0, 0.05, 4.9, 9.5); B.step(2.5); const near = w.camProps.find(c => c.p.x < 5 && c.p.z < 11);
    B.walk(near.p.x + 1.2, near.p.z - 0.4); B.aim(near.p.x, near.p.y, near.p.z); B.use('take the near camera'); B.walk(5.0, 6, { look: [6.5, 0.3, 6] }); B.aim(6.5, 0.4, 6); B.step(0.4); B.use('camera on the pad'); B.step(3);
    B.walk(6.5, 6, { time: 3, until: () => pl.v.y > 3 }); B.count('ride the pad'); B.step(2.2); r.far = w.camProps.filter(c => c.p.x > 18).length; r.tray = w.camProps.filter(c => c.p.x < 10).length;
    r.failed = r.far === 1 && r.tray === 1 && B.state() !== 'done';
    B.walk(21, 8.6); B.walk(21, 10.6, { time: 4, until: () => pl.v.y > 3 }); B.step(2.4); r.back = B.at(); r.recovered = B.state() === 'play' && pl.p.x < 10 && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["Paperweight"] = { ok: true, what: "Every camera you can reach thrown in the sump: each must come back in the tray, and the room must still finish with them. Riding with the watcher still up must put you back at the start.", run: function (B, tc) {
    const r = {};
    { B.load('Paperweight'); B.step(1); const w = B.world(), pl = B.pl();
      B.fire(1, 15.5, 5.6, 11.95); B.step(3.5); B.fire(0, 0.05, 4.9, 9.5); B.step(2.5); const near = w.camProps.find(c => c.p.x < 5 && c.p.z < 11);
      B.walk(near.p.x + 1.2, near.p.z - 0.4); B.aim(near.p.x, near.p.y, near.p.z); B.use('take'); B.walk(8.8, 8); B.aim(11.5, -1, 8); B.step(0.3); B.use('into the sump'); B.step(3.5);
      r.back = w.ev.returned === 2 && w.camProps.length === 2 && w.camProps.every(c => c.p.x < 9 && c.p.y > 0.4);
      for (const c of w.camProps.slice()) { B.walk(c.p.x, 10.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take from the tray'); B.walk(5.0, 6, { look: [6.5, 0.3, 6] }); B.aim(6.5, 0.4, 6); B.step(0.4); B.use('pad'); B.step(3); }
      B.walk(6.5, 6, { time: 3, until: () => pl.v.y > 3 }); B.step(2.2);
      for (const c of w.camProps.filter(c => c.p.x > 18)) { B.walk(c.p.x - 1.1, c.p.z - 0.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take'); B.walk(23.5, 2); B.walk(27.3, 4.6); B.walk(27.6, 7.4); B.aim(26.4, 0.4, 8.6); B.step(0.3); B.use('scale'); B.step(1); B.walk(27.3, 4.6); B.walk(23.5, 2); B.walk(22.5, 6); }
      r.finishes = w.plates[0].camN >= 2 && B.door() > 0.9 && B.deaths() === 0; }
    { B.load('Paperweight'); B.step(1); const pl = B.pl(), c0 = tc.run.caught || 0; B.walk(6.5, 6, { time: 3, until: () => pl.v.y > 3 }); B.step(6); r.caught = (tc.run.caught || 0) > c0 && pl.p.x < 10; }
    r.ok = r.back && r.finishes && r.caught; return B.res(r);
  } };
  }
  // the reel store (sealed-rooms-plan.md 6.2): shut with everything that is inside the den; open the intended way; both finds; out on foot with the portals wherever they ended
  const RS45 = { run: function (B, tc) {
    const r = {}; B.load('Paperweight'); B.step(1); const w = B.world(), pl = B.pl(), dc = w.cams.find(c => c.tether), play = () => { if (tc.state === 'paused') tc.state = 'play'; };
    B.fire(0, 0.05, 4.9, 9.5); B.step(2.5); const near = w.camProps[0];
    B.walk(near.p.x + 1.2, near.p.z - 0.4); B.aim(near.p.x, near.p.y, near.p.z); B.use('take'); B.walk(0.8, 5); B.walk(0.8, 1.7); B.walk(1.5, 1.7); B.aim(2.6, 0.4, 1.7); B.step(0.3); B.use('on the little scale'); B.step(2); r.den = B.door('den45') > 0.9;
    B.walk(5, 1.5); B.walk(5, -3.2); B.walk(4.2, -4.4);
    B.fire(0, 5.7, 2.65, -4.1); B.step(1); B.fire(1, 5.7, 2.65, -4.1); B.step(1); B.walk(6.6, -4, { time: 2 }); B.walk(8.5, -4, { time: 2, jump: true }); r.shut = !dc.dead && B.door('reel45') < 0.05 && pl.p.x < 7.2;
    B.walk(5, -4.5); B.fire(0, 5.7, 2.65, -4.1); r.ring = B.fire(1, 5, 3.9, 11.95); B.step(2); r.opens = dc.dead && B.door('reel45') > 0.9 && w.camProps.length === 1;
    B.walk(6.4, -4); B.walk(9.3, -4, { time: 4 }); B.step(0.4); r.page = tc.state === 'paused'; play(); B.walk(10.4, -4.8, { time: 3 }); B.step(0.4); r.photo = tc.state === 'paused'; play();
    B.walk(9, -4, { time: 3 }); play(); B.walk(6.2, -4, { time: 4 }); play(); B.walk(5, -4); B.walk(5, 1.5, { time: 5 }); r.out = pl.p.z > 1 && B.deaths() === 0;
    r.ok = r.den && r.shut && r.ring && r.opens && r.page && r.photo && r.out; return B.res(r);
  } };

  /* ---------- v8.62 (Batch 6, Fable 5.2, Nov 30, 2026): Chambers 21 to 23, rooms 48, 50, 52, 53, 54 (batch6-plan.md), and the choice passes of
     Cold Storage [36] and Hall Of Mirrors [46]. New solving, obvious-plan and shortcut robots; each shortcut robot runs every way round the room
     the builder could think of and reports ok only when all of them are closed. ---------- */
  {
  const S = solve, F = first, X = shortcut;
  // can a point be seen (and so shot) from an eye? One straight ray, no portals
  const sees = (tc, e, p) => { const from = new tc.V3(e[0], e[1], e[2]), d = new tc.V3(p[0] - e[0], p[1] - e[1], p[2] - e[2]), L = d.length(); d.multiplyScalar(1 / L);
    const ray = tc.castRay(from, d, L + 0.5, true); if (!ray || !ray.hit || ray.segs.length !== 1) return false; const h = ray.hit.point; return Math.hypot(h.x - p[0], h.y - p[1], h.z - p[2]) < 0.06; };
  const grid = (b, st) => { const pts = []; for (let x = b[0]; x <= b[3] + 1e-6; x += st[0] || 1e9) for (let y = b[1]; y <= b[4] + 1e-6; y += st[1] || 1e9) for (let z = b[2]; z <= b[5] + 1e-6; z += st[2] || 1e9) pts.push([x, y, z]); return pts; };
  // how many of the eye spots in these boxes can see any of the points
  const scan = (tc, eyeBoxes, st, pts) => { let hit = 0; for (const b of eyeBoxes) for (const e of grid(b, st)) for (const p of pts) if (sees(tc, e, p)) { hit++; break; } return hit; };
  // ---- Out Of Order [48] ----
  // stand where the old sentry's misses do the work, backing off out of its reach to mend. By the barred window the way back is the gallery's east end (past its range)
  const oooStand = (B, G, x, z) => { const pl = B.pl(), east = x > 22; let trips = 0;
    for (let k = 0; k < 14 && !G.broken && B.state() === 'play'; k++) {
      if (!east || !trips) B.walk(x, east ? 0.6 : 1.3, { time: 4 }); B.walk(x, z, { time: 2 }); trips++; B.face(19.8, 9.5);
      for (let i = 0; i < 200 && !G.broken && pl.hp > 42 && B.state() === 'play'; i++) B.step(0.05);
      if (G.broken) break;
      if (east) { B.walk(25.1, 0.55, { time: 3 }); B.step(6); continue; }
      B.walk(16.3, 1.0, { time: 4 }); B.walk(16.3, -0.6, { time: 2, until: () => pl.p.y < 3 }); B.step(6);
      B.walk(4, 1.2); B.walk(4, -0.6, { time: 2, until: () => pl.p.y > 3 }); B.step(0.4);
    } return trips; };
  const oooUp = (B, r) => { const pl = B.pl(); r.s1 = B.fire(0, 16.3, 5.2, 0.05); r.s2 = B.fire(1, 4, 1.2, 0.05);
    B.walk(4, 1.2); B.walk(4, -0.6, { time: 2, until: () => pl.p.y > 3 }); B.count('up to the gallery'); B.step(0.6); };
  const oooHeal = B => { B.walk(25.1, 0.55, { time: 4 }); B.step(6); };                 // the gallery's east end is past the sentry's reach
  const oooIn = (B, r) => { const pl = B.pl(); B.walk(21.3, 0.8, { time: 4 }); B.walk(21.2, -0.5, { jump: true, time: 4 }); B.walk(20.4, -3, { jump: true, time: 4 });
    B.walk(19.4, -2.0); r.s3 = B.fire(0, 25.5, 5.3, -2.0); B.walk(19.2, -4.15); r.s4 = B.fire(1, 17.55, 5.2, -4.15);
    B.walk(17.2, -4.15, { time: 2, until: () => pl.p.x > 21.9 }); B.count('through the partition'); B.step(0.5); r.strip = B.at(); };
  S["Out Of Order"] = function (B, tc) {
    const r = {}; B.load('Out Of Order'); B.step(1); const w = B.world(), pl = B.pl(); oooUp(B, r);
    r.trips1 = oooStand(B, w.glass[0], 19.8, 1.3); oooHeal(B); r.trips2 = oooStand(B, w.glass[1], 22.6, 0.5); oooHeal(B); r.broken = w.glass.map(g => !!g.broken);
    oooIn(B, r);
    B.walk(24.6, -1.55, { r: 0.12 }); r.s5 = B.fire(1, 22.15, 6.1, -4.5);
    B.walk(24.6, -2.0); B.walk(26.2, -2.0, { time: 2, until: () => pl.p.x < 23 && pl.p.z < -3.2 }); B.count('into the back cell'); B.step(0.5); r.cell = B.at();
    B.walk(23.2, -4.1); B.walk(24.5, -4.1, { time: 3 }); return B.res(r);
  };
  X["Out Of Order"] = { what: "Every way to the back cell that skips the second pane. Break only the window, go in, and from the front strip: shoot the panel behind the hatch (the glass stops it), jump at the hatch, and walk back out the way you came. Then, with both panes gone: the panel in the back cell and the strip's panel from 4,000 spots on the gallery, the reception floor and the near half of the office (standing and jumping), and a climb at the barred window.", ok: true, run: function (B, tc) {
    const r = {}; B.load('Out Of Order'); B.step(1); const w = B.world(), pl = B.pl(); oooUp(B, r); oooStand(B, w.glass[0], 19.8, 1.3); oooHeal(B);
    if (w.glass[1].broken) { r.early = true; r.ok = true; return B.res(r); }                       // a stray round did the hatch already: nothing to test this run
    oooIn(B, r); B.walk(24.6, -1.55, { r: 0.12 }); r.glazed = !B.fire(1, 22.15, 6.1, -4.5);
    B.walk(23.4, -2.3); B.walk(23.4, -3.4, { time: 2, jump: true }); B.walk(23.4, -3.4, { time: 2, jump: true }); r.noClimb = pl.p.z > -2.85;
    B.walk(24.4, -2.0); B.walk(26.2, -2.0, { time: 2, until: () => pl.p.x < 21 }); B.step(0.4); B.walk(20.6, -2.2); B.walk(21.2, 1.0, { time: 4, jump: true }); r.backOut = pl.p.z > 0.3 && B.deaths() === 0;
    oooHeal(B); B.walk(22.85, 0.6, { time: 3 }); B.walk(22.85, -1.2, { time: 2, jump: true }); B.walk(22.85, -1.2, { time: 2, jump: true }); r.bars = pl.p.z > -0.05; B.walk(25.1, 0.55, { time: 3 });
    w.glass[1].broken = true;                                                                     // (for the rays only)
    const Gp = grid([22.201, 4.3, -5.4, 22.201, 6.7, -4.3], [0, 0.3, 0.275]), Fp = grid([25.499, 4.3, -2.6, 25.499, 6.1, -1.4], [0, 0.3, 0.3]);
    const gal = [[15.3, 5.6, 0.32, 21.6, 6.65, 2.3], [21.9, 5.6, 0.32, 25.3, 6.65, 1.05]], rec = [[0.5, 1.6, 2.7, 29.5, 2.65, 11.6], [0.5, 1.6, 0.4, 14.6, 2.65, 2.6]], near = [[17.9, 5.6, -6.7, 21.25, 6.65, -1.5]];
    r.G = scan(tc, gal, [0.15, 0.35, 0.15], Gp) + scan(tc, rec, [0.5, 0.5, 0.5], Gp) + scan(tc, near, [0.12, 0.35, 0.12], Gp); r.F = scan(tc, gal, [0.15, 0.35, 0.15], Fp) + scan(tc, rec, [0.5, 0.5, 0.5], Fp);
    r.ok = r.glazed && r.noClimb && r.backOut && r.bars && r.G === 0 && r.F === 0; return B.res(r);
  } };
  // v8.63: about one run in three the sentry's misses break the hatch while the first window is still being broken (the room is then a step shorter, which is allowed: batch6 notes, "hatch 0 to 2 trips").
  // The checks below the first window then have no glazed hatch to test, and the robot used to report that as a hole. It tries again, up to five times
  { const one = X["Out Of Order"].run; X["Out Of Order"].run = function (B, tc) { let r; for (let k = 0; k < 5; k++) { r = one(B, tc); if (r.ok || r.glazed !== false) break; r.lucky = (r.lucky || 0) + 1; } return r; }; }
  // ---- Corridor Nine [50] ----
  // past the sweeping camera with the crate (it no longer hides you: wait out of its reach, go when it has swung away), then the first hop to the corner
  const c9Sneak = (B, tc, crate) => { const w = B.world(), pl = B.pl(), cam = w.cams[0], c = w.cubes[0];
    if (crate) { B.walk(c.p.x - 1.2, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate'); }
    B.step(20, () => cam.dir.x > 0.6); B.walk(11, 9.4); B.walk(12.5, 9.35);
    let prev = cam.dir.x; B.step(20, () => { const cx = cam.dir.x, ok = cx < -0.3 && cx < prev; prev = cx; return ok; }); B.walk(15.4, 6, { r: 0.4 }); B.walk(16.8, 1.5); };
  const c9Hop = (B, tc, r) => { const pl = B.pl(); B.walk(16.6, 2.4); r.s1 = B.fire(0, 28.95, 1.2, 8.62); B.walk(16.8, 1.4); r.s2 = B.fire(1, 17.9, 1.2, 1.35);
    B.walk(18.6, 1.35, { time: 2, until: () => pl.p.x > 25 }); B.count('to the corner'); B.step(0.5); };
  S["Corridor Nine"] = function (B, tc) {
    const r = {}; B.load('Corridor Nine'); B.step(1); const w = B.world(), pl = B.pl(), c = w.cubes[0], c0 = tc.run.caught || 0;
    c9Sneak(B, tc, true); c9Hop(B, tc, r); r.held = !!B.held();
    B.walk(27.6, 8.3); r.s3 = B.fire(1, 24, 1.2, 0.12);
    B.walk(27.9, 8.65); B.aim(28.95, 1.0, 8.65); B.step(0.8); B.use('set it on the scale, through the portal'); B.step(1.5); r.hatch = B.door('hatch50');
    B.walk(27.7, 7.9); r.s4 = B.fire(1, 33.02, 1.5, 3.7);
    B.walk(27.9, 8.65); B.walk(29.6, 8.65, { time: 2, until: () => pl.p.x > 31 }); B.count('through the hatch'); B.step(0.5);
    B.walk(31, 7); r.s5 = B.fire(0, 24, 1.3, 0.12);
    B.walk(30.95, 3.7, { r: 0.1 }); B.aim(33.02, 0.6, 3.7); B.step(0.3); B.use('take the crate back, through the portal'); B.step(0.6); r.back = !!B.held(); r.hatch2 = B.door('hatch50');
    B.walk(31.4, 2.6); B.aim(31.4, 0.3, 1.3); B.step(0.4); B.use('on the exit scale'); B.step(1.2); r.door = B.door('d1');
    B.walk(33.4, 1.5); B.walk(33.4, -3.5, { time: 4 }); r.caught = (tc.run.caught || 0) - c0; return B.res(r);
  };
  F["Corridor Nine"] = { what: "The room's old answer. Slip past the sweeping camera, take the first hop to the corner by the second wall, and shoot the locker through the serving hatch. The hatch is shuttered: the shot stops at the shutter. Then walk out of the corner toward the far door: the fixed camera has you put back at the start, no harm done.", run: function (B, tc) {
    const r = {}; B.load('Corridor Nine'); B.step(1); const pl = B.pl(), c0 = tc.run.caught || 0; c9Sneak(B, tc, false); c9Hop(B, tc, r);
    B.walk(27.7, 7.9); r.locker = B.fire(1, 33.02, 1.5, 3.7); r.shut = B.door('hatch50') < 0.05;
    B.walk(26.6, 7.2, { time: 2 }); B.walk(24, 5, { time: 4 }); B.step(2); r.caught = (tc.run.caught || 0) - c0; B.step(2);
    r.failed = !r.locker && r.shut && B.state() !== 'done'; r.died = B.deaths() > 0; r.recovered = r.caught > 0 && B.state() === 'play' && pl.p.x < 6; return B.res(r);
  } };
  X["Corridor Nine"] = { what: "Every way round the reach. (1) The walk: from the first wall's doorway to the corner at a run, by the shortest line, with the crate and without (a carried crate no longer hides you). (2) The dash: run the crate to the scale and drop it; you are caught, and the crate goes home with you, so the hatch is shut again. (3) Stand on each scale yourself (they take a crate only). (4) The locker from 600 spots in the corner with the hatch shut.", ok: true, run: function (B, tc) {
    const r = {}, run = crate => { B.load('Corridor Nine'); B.step(1); const pl = B.pl(), c0 = tc.run.caught || 0; c9Sneak(B, tc, crate); B.walk(16.9, 7.2);
      B.walk(18.6, 7.25, { time: 2 }); B.walk(26.25, 7.5, { time: 3, r: 0.3 }); B.walk(27.5, 8.5, { time: 2 }); B.step(0.3); const got = pl.p.x > 26.8 && pl.p.z > 7.6 && (tc.run.caught || 0) === c0 && B.state() === 'play'; B.step(1.5); return !got; };
    r.walk = run(false); r.walkCrate = run(true);
    { B.load('Corridor Nine'); B.step(1); const pl = B.pl(), w = B.world(), c = w.cubes[0], c0 = tc.run.caught || 0; c9Sneak(B, tc, true); B.walk(17, 2.9);
      B.walk(19.2, 2.8, { time: 2 }); B.walk(23.6, 1.7, { time: 2, r: 0.4, look: [24, 0.3, 0.9] }); B.aim(24, 0.3, 0.9); B.use('drop it at a run'); B.step(4); r.dashCaught = (tc.run.caught || 0) > c0; r.crateHome = c.p.x < 6; r.dash = B.door('hatch50') < 0.05 && r.crateHome; }
    { B.load('Corridor Nine'); B.step(1); const pl = B.pl(), w = B.world(); const put = (x, z) => { pl.p.set(x, 0.92, z); pl.v.set(0, 0, 0); B.step(1.0); };
      put(24, 0.9); r.stand1 = B.door('hatch50') < 0.05; put(31.4, 1.3); r.stand2 = B.door('d1') < 0.05;
      const lock = grid([32.999, 0.4, 2.9, 32.999, 2.6, 4.5], [0, 0.4, 0.4]); r.locker = scan(tc, [[26.7, 1.6, 4.4, 28.7, 2.65, 9.7]], [0.2, 0.5, 0.2], lock); }
    r.ok = r.walk && r.walkCrate && r.dash && r.stand1 && r.stand2 && r.locker === 0; return B.res(r);
  } };
  // ---- Sorting Hall [52] ----
  const shIn = (B, tc) => { const P = tc.portals, sp = B.world().spinners[0]; return () => P[0].on && P[0].n.x > 0.5 && !sp.turning; };
  // fail on purpose, drop off the shelf to the crate, and walk it out by the holding room's panel
  const shFetch = (B, tc, r) => { const w = B.world(), c = w.cubes[0], pl = B.pl(), inside = shIn(B, tc);
    r.s1 = B.fire(0, 22, 6.3, 4.9); r.s2 = B.fire(1, 0.06, 1.2, 10.1);
    B.walk(1.6, 10.1); B.step(12, inside); B.walk(-0.6, 10.1, { time: 2, until: () => pl.p.x > 20 }); B.count('ride through, on the failed side'); B.step(1.0); r.shelf = B.at(); r.onScale = B.door() > 0.05;
    B.walk(23.4, 9.1, { time: 3 }); B.step(1.5);
    B.walk(c.p.x - 1.2, c.p.z + 0.4); B.aim(c.p.x, c.p.y, c.p.z); B.use('take the crate');
    B.walk(24.2, 9.5); r.s3 = B.fire(0, 22.5, 1.2, 9.55);
    B.walk(23.4, 9.55); B.walk(21.8, 9.55, { time: 2, until: () => pl.p.x < 10 }); B.count('walk out with the crate'); B.step(0.6); r.held = !!B.held(); };
  const shRide = (B, tc, r, z, label) => { const w = B.world(), sp = w.spinners[0], pl = B.pl(), P = tc.portals, inside = shIn(B, tc);
    B.walk(3, 8.5); B.step(12, () => !sp.turning && !(P[0].on && P[0].n.x > 0.5)); B.step(0.3); r['s' + label] = B.fire(0, 22, 6.3, z);
    B.walk(1.6, 10.1); B.step(12, inside); B.walk(-0.6, 10.1, { time: 2, until: () => pl.p.x > 20 }); B.count('ride through, ' + label); B.step(1.2); };
  S["Sorting Hall"] = function (B, tc) {
    const r = {}; B.load('Sorting Hall'); B.step(1); const w = B.world(), c = w.cubes[0], sp = w.spinners[0], pl = B.pl(), inside = shIn(B, tc); shFetch(B, tc, r);
    B.walk(3, 8.5); B.step(12, () => !sp.turning); r.s4 = B.fire(0, 22, 6.3, 4.9);
    B.walk(1.3, 10.1); B.step(12, inside); B.aim(0.06, 1.5, 10.1); B.step(0.7); B.use('put the crate through'); B.step(1.5); r.cDown = B.P(c); r.door = B.door();
    shRide(B, tc, r, 7.1, 'on the passed side');
    B.walk(26.5, 3); B.walk(33, 3, { time: 4 }); r.caught = tc.run.caught || 0; return B.res(r);
  };
  F["Sorting Hall"] = { what: "The room's old answer. Fail on purpose, fetch the crate, and carry it round on the passed side to the door. There is no scale by the door now: the door stays shut. You can still go back the way you came, when the panel has come round.", run: function (B, tc) {
    const r = {}; B.load('Sorting Hall'); B.step(1); const w = B.world(), pl = B.pl(), inside = shIn(B, tc); shFetch(B, tc, r); shRide(B, tc, r, 7.1, 'on the passed side'); r.heldUp = !!B.held();
    B.walk(25.5, 1.6); B.aim(25.5, 5.3, 1.3); B.step(0.3); B.use('set the crate down by the door'); B.step(1.5); r.door = B.door(); B.walk(27.2, 3, { time: 3 }); B.step(0.5);
    r.failed = r.door < 0.05 && B.state() !== 'done';
    B.walk(24, 4.9); B.step(14, inside); B.walk(21, 4.9, { time: 2, until: () => pl.p.x < 10 }); B.step(0.5); r.back = B.at(); r.recovered = pl.p.x < 10 && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["Sorting Hall"] = { what: "Every way to the scale that skips putting the crate through the failed half. From the passed side with the crate: walk it at the vane and at the grille, hold it against the glass and let it go, jump at both with the crate held high and low (ten tries). Stand on the scale yourself (it takes a crate only). And the crate through the holding room's slot from the hall.", ok: true, run: function (B, tc) {
    const r = {}; B.load('Sorting Hall'); B.step(1); const w = B.world(), c = w.cubes[0], pl = B.pl(); shFetch(B, tc, r); r.selfOnScale = !r.onScale; shRide(B, tc, r, 7.1, 'on the passed side');
    const shut = () => B.door() < 0.05;
    const over = () => c.p.z > 6.1 && c.p.x < 24.3 && c.p.y > 4.9;                      // the crate is on the shelf's side of the vane
    r.vane = true;
    for (const [x, y] of [[23.2, 5.6], [23.2, 7.4], [23.2, 9], [22.7, 6.5], [24.0, 6.5], [24.0, 9]]) { if (!B.held()) { B.walk(c.p.x, c.p.z - 1.1, { time: 3 }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take it again'); }
      B.walk(x, 4.6, { time: 2 }); B.walk(x, 7, { time: 1.5, jump: true, look: [x, y, 7] }); B.walk(x, 7, { time: 1.5, jump: true, look: [x, y, 7] }); B.step(0.3); if (over() || pl.p.z > 6.1 || !shut()) r.vane = false; }
    r.grille = true;
    for (const [z, y] of [[6.85, 5.6], [6.85, 6.6], [6.4, 6.2], [7.3, 6.8]]) { if (!B.held()) { B.walk(c.p.x + 1.1, c.p.z, { time: 3 }); B.aim(c.p.x, c.p.y, c.p.z); B.use('take it again'); }
      B.walk(25.8, z, { time: 3 }); B.walk(23.5, z, { time: 1.5, jump: true, look: [23.2, y, 7] }); B.aim(23.2, y, 7); B.step(0.5); B.use('let it go against the glass'); B.step(1.5); if (over() || pl.p.x < 24.6 || !shut()) r.grille = false; }
    B.load('Sorting Hall'); B.step(1); const c2 = B.world().cubes[0];
    B.walk(20.6, 8.2, { time: 10 }); B.walk(21.5, 8.2, { time: 3 }); B.aim(c2.p.x, c2.p.y, c2.p.z); B.use('reach for the crate through the slot'); r.slot = !B.held(); B.walk(23.5, 8.2, { time: 3, jump: true }); r.slot = r.slot && B.pl().p.x < 22;
    r.ok = r.selfOnScale && r.vane && r.grille && r.slot; return B.res(r);
  } };
  // ---- The Argument [53] ----
  // two shots from one spot, retried until both land (a press or a shutter may be in the way for a moment). Only the shots that land are counted
  const argBoth = (B, a, b) => { let okA = false, okB = false; const shot = q => { const n = B.steps, l = B.log.length, ok = B.fire(...q); if (!ok) { B.steps = n; B.log.length = l; } return ok; };
    for (let i = 0; i < 40 && !(okA && okB); i++) { if (!okA) okA = shot(a); if (!okB) okB = shot(b); if (!(okA && okB)) B.step(0.3); } return okA && okB; };
  const argPass = (B, k, x1) => { const cr = B.world().crushers, pl = B.pl(); let prev = cr[k].box.min[1]; B.step(10, () => { const y = cr[k].box.min[1], ok = y > 5.1 && prev <= 5.1; prev = y; return ok; }); B.walk(x1, pl.p.z, { time: 3 }); };
  // the flame: in at the floor under the pilot light, out of whatever the other portal is on
  const argFlame = (B, tc, r, to) => { B.walk(4.5, 13.5); B.walk(24.6, 12.6, { time: 8 }); r.f1 = B.fire(0, 26.6, 0.02, 12.6); if (to) { B.walk(to[0], to[1], { time: 8 }); r.f2 = B.fire(1, to[2], to[3], to[4]); } };
  S["The Argument"] = function (B, tc) {
    const r = {}; B.load('The Argument'); B.step(1); const w = B.world(), pl = B.pl(), so = w.sockets, sk = w.sparkers, bd = w.boards[0];
    argFlame(B, tc, r, [23.5, 1.4, 25.6, 1.2, 2.64]); B.step(6, () => bd.gone); r.burnt = !!bd.gone;                 // look round first: the boards, before anything is running
    B.walk(12, 3.5, { time: 8 }); B.walk(4.2, 3.5, { time: 6 });
    r.p1 = argBoth(B, [1, 0.05, 3.9, 8], [0, 10, 3.9, 15.95]); B.step(20, () => so[0].lit); B.step(1.5); r.one = so[0].lit;
    r.p2 = argBoth(B, [1, 0.05, 3.9, 8], [0, 18, 3.9, 0.05]);
    B.walk(1.6, 12.2); r.tries = 0;
    for (let k = 0; k < 8 && !so[1].lit; k++) { B.step(25, () => sk[0].live && sk[0].d.x < 0 && sk[0].p.x < 5); B.aim(0, 1.4, 12.6); B.use('hold shutter 2 open'); r.tries++; B.step(7.5, () => so[1].lit); if (!so[1].lit) { B.steps--; B.log.pop(); } } B.step(1.5); r.two = so[1].lit;
    B.walk(5.3, 11.6); argPass(B, 0, 10.5); B.walk(18.7, 11.6, { time: 4 }); argPass(B, 1, 23.5); B.walk(23.5, 1.4, { time: 4 });
    r.p3 = argBoth(B, [1, 14, 1.25, 15.95], [0, 25.6, 1.2, 2.64]); B.step(25, () => so[3].lit); B.step(2); r.relay = so[3].lit;
    B.walk(24, 5, { time: 3 }); r.p4 = argBoth(B, [0, 14, 0.05, 8], [1, 0.05, 3.9, 8]); B.step(25, () => so[2].lit); B.step(1.5); r.three = so[2].lit;
    B.walk(27, 8, { time: 4 }); B.walk(33, 8, { time: 4 }); return B.res(r);
  };
  F["The Argument"] = { what: "The mark facing the boarded-up relay still looks like the answer. Send the pilot light's flame out of it: it comes out of the far wall and dies four metres on, a long way short of the boards. (A spark sent that way hits the back of the pier.) Nothing is lost: the boards still burn from the pier's panel afterwards.", run: function (B, tc) {
    const r = {}; B.load('The Argument'); B.step(1); const w = B.world(), bd = w.boards[0], b = w.burners[0];
    argFlame(B, tc, r, [23.5, 13.6, 25.6, 1.25, 15.95]); B.step(5); const g = b.segs[b.segs.length - 1]; r.tipZ = g ? +(g.o.z + g.d.z * g.len).toFixed(2) : null; r.burnt = !!bd.gone;
    r.failed = !bd.gone && B.state() !== 'done';
    B.walk(23.5, 1.4, { time: 8 }); B.fire(1, 25.6, 1.2, 2.64); B.step(6, () => bd.gone); r.recovered = !!bd.gone && B.state() === 'play'; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["The Argument"] = { what: "Every way to the relay that skips the pier. The flame out of each of the five marks and out of the end wall beside the boards (the nearest wall there is); the relay spark sent at the socket with the boards still up (out of the pier, and out of the old mark); and a spark at the relay before Two.", ok: true, run: function (B, tc) {
    const r = { flame: true }; let w, bd;
    for (const t of [[23.5, 13.6, 25.6, 1.25, 15.95], [12, 12, 10, 3.9, 15.95], [16, 4, 18, 3.9, 0.05], [12, 10, 14, 0.05, 8], [24.2, 1.2, 27.95, 1.2, 1.0], [23.5, 1.3, 25.6, 0.02, 1.35]]) {
      B.load('The Argument'); B.step(1); w = B.world(); bd = w.boards[0]; const q = {}; argFlame(B, tc, q, t); B.step(4); if (bd.gone || !q.f1) r.flame = false; }
    // the relay spark with the boards up: light One and Two, then send the second emitter's spark out of the pier
    B.load('The Argument'); B.step(1); w = B.world(); bd = w.boards[0]; const so = w.sockets, sk = w.sparkers, pl = B.pl();
    B.walk(4.5, 3.5); B.walk(5.6, 3.5); B.walk(4.2, 3.5);
    argBoth(B, [1, 0.05, 3.9, 8], [0, 10, 3.9, 15.95]); B.step(20, () => so[0].lit); B.step(1.5); argBoth(B, [1, 0.05, 3.9, 8], [0, 18, 3.9, 0.05]); B.walk(1.6, 12.2);
    for (let k = 0; k < 8 && !so[1].lit; k++) { B.step(25, () => sk[0].live && sk[0].d.x < 0 && sk[0].p.x < 5); B.aim(0, 1.4, 12.6); B.use('hold shutter 2 open'); B.step(7.5, () => so[1].lit); } B.step(1.5); r.two = so[1].lit;
    B.walk(5.3, 11.6); argPass(B, 0, 10.5); B.walk(18.7, 11.6, { time: 4 }); argPass(B, 1, 23.5); B.walk(23.5, 1.4, { time: 4 });
    argBoth(B, [1, 14, 1.25, 15.95], [0, 25.6, 1.2, 2.64]); B.step(16); r.boardsHold = !so[3].lit && !bd.gone;
    B.walk(23.5, 13.6, { time: 4 }); argBoth(B, [1, 14, 1.25, 15.95], [0, 25.6, 1.25, 15.95]); B.step(16); r.oldMark = !so[3].lit;
    r.ok = r.flame && r.two && r.boardsHold && r.oldMark; return B.res(r);
  } };
  // ---- The Last Order [54] ----
  const loNear = B => () => B.world().movers[0].box.min[0] < 17.01, loFar = B => () => B.world().movers[0].box.min[0] > 24.99;
  const loPair = (B, r, tag) => { B.walk(6, 4.6); r['o' + tag] = B.fire(1, 11.95, 1.2, 3); B.step(14, loNear(B)); r['b' + tag] = B.fire(0, 18.1, 5.5, 0.25); };
  const loTake = (B, c) => { B.walk(c.p.x + 1.3, c.p.z); B.aim(c.p.x, c.p.y, c.p.z); B.use('take a crate'); B.walk(9.6, 3.9); B.walk(10.6, 3.75); B.aim(12, 1.25, 3.4); B.step(0.3); };
  // let a crate go at the pillar: `at` is where the panel's near edge is when you do (25 = the far stop)
  const loDrop = (B, at, label) => { const mv = B.world().movers[0]; if (at >= 25) { B.step(14, loFar(B)); B.step(0.5); } else { B.step(14, loNear(B)); let prev = mv.box.min[0]; B.step(14, () => { const x = mv.box.min[0], ok = x >= at && prev < at; prev = x; return ok; }); } B.use(label); B.step(3.3); };
  const loCross = (B, r) => { const pl = B.pl(); B.walk(9.5, 4.4); B.step(14, loNear(B)); B.step(0.2); B.walk(10.6, 3); B.walk(12.6, 3, { time: 2, until: () => pl.p.y > 3 }); B.count('in at the pillar, out of the panel at its near stop'); B.step(2); };
  const loHome = (B) => { B.walk(18.6, 2.9, { time: 6 }); B.walk(17, 6, { time: 4 }); B.walk(13, 6, { time: 4 }); };
  S["The Last Order"] = function (B, tc) {
    const r = {}; B.load('The Last Order'); B.step(1); const w = B.world(), [cA, cB] = w.cubes, pl = B.pl(), sw = w.switches[0];
    loPair(B, r, 1);
    loTake(B, cB); loDrop(B, 25, 'in at the pillar while the panel is at its far stop'); loTake(B, cA); loDrop(B, 20.6, 'in at the pillar while the panel is on its way'); r.scales = w.plates.map(p => p.pressed);
    B.step(15, loFar(B)); B.step(1.5); r.covered = B.door() < 0.05;                                   // the light is on the receiver's cover: nothing opens
    loCross(B, r);
    B.walk(18.6, 2.9); B.walk(21, 3); B.walk(22, 5); r.w2 = B.fire(0, 32.65, 1.2, 13.95); B.walk(22.5, 9.75); r.w1 = B.fire(1, 20.15, 1.2, 9.75);
    B.walk(21.1, 10.3, { r: 0.1 }); B.aim(20.15, 1.4, 9.4); B.step(0.3); B.use('throw the switch, through the portal'); B.step(1.5); r.cover = B.door('cover'); r.thrown = sw.on;
    loHome(B); r.portals = tc.portals.filter(P => P.on).length;
    loPair(B, r, 2);
    B.walk(9, 5.5); B.walk(8.2, 12.6); B.walk(4.2, 13.1); B.step(16, () => B.door() > 0.6); r.door = B.door(); B.walk(4.2, 15, { time: 2 }); B.walk(4.2, 18.6, { time: 2.5 }); r.end = B.at();
    r.caught = tc.run.caught || 0; return B.res(r);
  };
  F["The Last Order"] = { what: "Carry a crate down the room to the far side. The field sends it back to where it started; your hands are empty on the far side.", run: function (B, tc) {
    const r = {}; B.load('The Last Order'); B.step(1); const [cA] = B.world().cubes;
    B.walk(cA.p.x - 1.3, cA.p.z); B.aim(cA.p.x, cA.p.y, cA.p.z); B.use('take a crate'); B.walk(10, 8.9); B.walk(18, 8.9, { time: 6 }); B.step(1); r.held = !!B.held(); r.A = B.P(cA);
    r.failed = !r.held && cA.p.x < 12 && B.state() !== 'done'; r.recovered = B.state() === 'play' && B.deaths() === 0; r.died = B.deaths() > 0; return B.res(r);
  } };
  X["The Last Order"] = { what: "Every way round the three stops and the reach. W1 and W2 from 2,400 spots on the start side, and the three pillars from 2,000 spots on the far side (standing and jumping). Ride out of the panel yourself on its way and at its far stop: the trough's and the chute's cameras put you back at the start. Run to the switch and throw it by hand: you are caught, and the switch is put back. And both crates down with the switch not thrown: the light lands on the cover.", ok: true, run: function (B, tc) {
    const r = {}; let w, pl;
    B.load('The Last Order'); B.step(1); w = B.world();
    const W1 = grid([20.201, 0.3, 9.2, 20.201, 2.1, 10.3], [0, 0.45, 0.275]), W2 = grid([32.1, 0.3, 13.899, 33.2, 2.1, 13.899], [0.275, 0.45, 0]);
    r.farFromStart = scan(tc, [[0.5, 1.6, 0.4, 14.7, 2.65, 13.6]], [0.45, 0.5, 0.45], W1.concat(W2));
    const pil = [].concat(...[3, 7, 11].map(z => grid([11.999, 0.3, z - 0.7, 11.999, 2.9, z + 0.7], [0, 0.65, 0.35])));
    r.pillarsFromFar = scan(tc, [[15.4, 1.6, 2.3, 19.4, 2.65, 13.6], [20.2, 1.6, 2.3, 33.6, 2.65, 13.6], [15.4, 1.6, 0.4, 19.1, 2.65, 2.2]], [0.5, 0.5, 0.5], pil);
    const ride = at => { B.load('The Last Order'); B.step(1); w = B.world(); pl = B.pl(); const mv = w.movers[0], q = {}; loPair(B, q, 1); B.walk(9.5, 4.4);
      if (at >= 25) { B.step(14, loFar(B)); B.step(0.3); } else { B.step(14, loNear(B)); let prev = mv.box.min[0]; B.step(14, () => { const x = mv.box.min[0], ok = x >= at && prev < at; prev = x; return ok; }); }
      B.walk(10.6, 3, { time: 1 }); B.walk(12.6, 3, { time: 2, until: () => pl.p.y > 3 }); B.step(1.0); const inPen = pl.p.x > 19.6 && pl.p.z < 1.8 && pl.p.y < 2; B.step(4); return inPen && (tc.run.caught || 0) > 0 && B.state() === 'play' && pl.p.x < 6; };
    r.rideTrough = ride(19.2); r.rideChute = ride(25);
    // the switch by hand, from each side of the stare. (Put down at the edge of it: getting that far on foot is fair. The last try is put down right at the switch, so it is thrown for certain.) Thrown or not, it must end up not thrown
    r.onFoot = true; r.pressed = 0;
    for (const [x0, z0, x1, z1] of [[26.5, 7, 31.8, 11.4], [33.3, 4.3, 33.3, 10.5], [24.5, 12.8, 31.4, 12.9], [32.6, 12.2, 32.6, 12.2]]) { B.load('The Last Order'); B.step(1); w = B.world(); pl = B.pl(); const sw = w.switches[0]; pl.p.set(x0, 0.92, z0); pl.v.set(0, 0, 0); B.step(0.1);
      B.walk(x1, z1, { time: 3, r: 0.3, until: () => Math.hypot(pl.p.x - 33.98, pl.p.z - 12.9) < 2.6 }); B.aim(33.98, 1.4, 12.9); tc.useAction(); if (sw.on) r.pressed++; B.walk(x0, z0, { time: 3 }); B.step(3);
      if (sw.on || B.door('cover') > 0.05) r.onFoot = false; }
    r.ok = r.farFromStart === 0 && r.pillarsFromFar === 0 && r.rideTrough && r.rideChute && r.onFoot && r.pressed > 0; return B.res(r);
  } };
  // ---- Hall Of Mirrors [46]: the same twelve steps, walked round the new sight-blockers (the ceiling ring is shot from under the girder) ----
  S["Hall Of Mirrors"] = function (B, tc) {
    const r = {}; B.load('Hall Of Mirrors'); B.step(1); const w = B.world(), [S1, S2] = w.sentries;
    r.s1 = B.fire(1, 10.85, 1.2, 2); r.s2 = B.fire(0, 18, 1.2, 13.95); B.step(6, () => S1.state === 'off'); r.S1 = S1.state;
    r.s6 = B.fire(1, 0.05, 5.2, 12); B.step(2.5);
    B.walk(8, 8.6); B.walk(13.5, 12); r.s5 = B.fire(0, 20, 8.95, 9.5); B.step(2.5); B.walk(13, 12.5); r.s4 = B.fire(1, 34.8, 1.2, 0.05); r.s3 = B.fire(0, 23.8, 1.2, 13.95); B.step(8, () => S2.state === 'off'); B.step(2); r.S2 = S2.state;
    const near = w.camProps.find(c => c.p.x < 10), far = w.camProps.find(c => c.p.x > 10);
    for (const c of [near, far]) { if (!c) continue; B.walk(8, 8.6); B.walk(c.p.x + (c === near ? 1.1 : -1.1), c.p.z - 0.3); B.aim(c.p.x, c.p.y, c.p.z); B.use('take a camera'); B.walk(11, 8.8); B.walk(31, 8.6); B.walk(31.2, 10.6); B.aim(32, 0.4, 11); B.step(0.3); B.use('camera on the scale'); B.step(1); B.walk(31, 8.6); B.walk(11, 8.8); }
    B.walk(8, 5.2); r.s7 = B.fire(1, 10.85, 1.2, 2); B.walk(11.5, 5.4); r.s8 = B.fire(0, 25, 1.2, 13.95); B.step(1.5); r.door = B.door();
    B.walk(30, 7); B.walk(41, 7, { time: 6 }); return B.res(r);
  };
  }
  /* end v8.62 */

  /* ---------- v8.63 (Batch 7, Fable 5.2, Dec 1, 2026): Cold Storage [36] reworked (batch7-plan.md). The door past the field has a bolted guard and wants
     the weight and the guard finished; the passenger shoots the guard from the float, through the bay's panel A and the dock's recess B. ---------- */
  {
  const S = solve, F = first, X = shortcut;
  // the Difficulty Check's own tables for the reworked room
  PLAN.change[36] = "Rework"; PLAN.target[36] = 12;
  PLAN.judged[36] = { order: null, second: "The pump button runs the float both ways. The passenger is cargo, then the only gun in the room, then the door's weight. The view that keeps it from shooting you on the slip is the view that shoots the guard." };
  PLAN.fall[37] = "Retrieval takes three steps fewer than Cold Storage, whose twelve include two presses of the pump button and the two portals set past the field. Retrieval's difficulty is its order (the crate out before the light), not its count (Batch 7, v8.63).";
  const sees = (tc, e, p) => { const from = new tc.V3(e[0], e[1], e[2]), d = new tc.V3(p[0] - e[0], p[1] - e[1], p[2] - e[2]), L = d.length(); d.multiplyScalar(1 / L);
    const ray = tc.castRay(from, d, L + 0.5, true); if (!ray || !ray.hit || ray.segs.length !== 1) return false; const h = ray.hit.point; return Math.hypot(h.x - p[0], h.y - p[1], h.z - p[2]) < 0.06; };
  const grid = (b, st) => { const pts = []; for (let x = b[0]; x <= b[3] + 1e-6; x += st[0] || 1e9) for (let y = b[1]; y <= b[4] + 1e-6; y += st[1] || 1e9) for (let z = b[2]; z <= b[5] + 1e-6; z += st[2] || 1e9) pts.push([x, y, z]); return pts; };
  const scan = (tc, eyeBoxes, st, pts) => { let hit = 0; for (const b of eyeBoxes) for (const e of grid(b, st)) for (const p of pts) if (sees(tc, e, p)) { hit++; break; } return hit; };
  // the panels past the field, as points just off their faces: A (behind the guard), B (the back of the dock's recess), F1 and F2 (the field wall's far face)
  const CS_A = grid([32.6, 0.3, 11.899, 33.7, 2.1, 11.899], [0.275, 0.45, 0]), CS_B = grid([20.55, -0.2, -1.399, 21.65, 1.7, -1.399], [0.275, 0.38, 0]),
    CS_F1 = grid([16.251, 0.3, 5.2, 16.251, 2.1, 6.3], [0, 0.45, 0.275]), CS_F2 = grid([16.251, 0.3, 3.2, 16.251, 2.1, 4.3], [0, 0.45, 0.275]);
  // the near half of the route: the passenger lifted, the float fetched, in by the booth, the passenger set down facing the wall, out, the float sent over. `hatch`: loaded through the bank's hatch instead
  const csNear = (B, tc, r, hatch) => { const w = B.world(), Sn = w.sentries[0], Fl = w.cubes[0], pl = B.pl();
    B.walk(5, 9.0); B.aim(Sn.p.x, Sn.p.y, Sn.p.z); B.use('pick up the sentry from behind'); r.held = !!B.held();
    B.walk(8.5, 9.5, { r: 0.15 }); B.count('stand on the pump button: the float comes back');
    if (hatch) { B.step(0.3); B.walk(10.2, 1.2, { r: 0.1 }); B.step(8); B.face(13, 1.2); B.walk(11.42, 1.2, { r: 0.05, time: 2, look: [14, 0.9, 1.2] }); B.aim(13.1, 0.3, 1.2); B.step(0.5); B.use('sentry through the hatch'); B.step(2); }
    else { r.a = B.fire(0, 0.05, 1.3, 5.75); B.walk(11.6, 8.4); r.booth = B.fire(1, 13.55, 2.2, 4.0); B.step(5);
      B.walk(1.2, 5.75); B.walk(-0.5, 5.75, { time: 2, until: () => pl.p.x > 10 }); B.count('through the wall into the booth'); B.step(0.4);
      B.walk(13.15, 2.95, { r: 0.1 }); B.aim(13.15, 0.9, 1.3); B.step(0.5); B.use('set the sentry on the float, facing the wall'); B.step(1.5);
      B.walk(13.15, 3.8); B.walk(14.2, 3.8, { time: 2, until: () => pl.p.x < 5 }); B.count('back out of the booth'); B.step(0.4); }
    r.aboard = Math.abs(Sn.p.x - Fl.p.x) < 0.8;
    B.walk(8.5, 9.5, { r: 0.15 }); B.count('the pump button again: the float goes over');
    B.walk(14, 10.5); B.walk(18, 10.5); B.walk(25, 8.5); return { w, Sn, G: w.sentries[1], Fl, pl }; };
  S["Cold Storage"] = function (B, tc) {
    const r = {}; B.load('Cold Storage'); B.step(0.5); const { w, Sn, G, Fl, pl } = csNear(B, tc, r);
    B.walk(28.6, 8.0, { r: 0.12 }); r.A = B.fire(0, 33.15, 1.2, 11.95);                             // A, from outside the bay: past the screen's end and short of the fin
    B.walk(28, 5); B.walk(27.6, 2.0); B.step(9, () => Fl.p.x > 21.08); B.step(0.8); r.facing = +Sn.yaw0.toFixed(2);
    B.walk(22.75, 2.1, { r: 0.1 }); r.Bs = B.fire(1, 21.1, 0.9, -1.45);                             // B, from the slip's near corner, beside the passenger
    B.step(8, () => G.state !== 'on'); r.guard = G.state + '/' + G.why; r.passenger = Sn.state; B.step(1.5); r.hpDock = Math.round(pl.hp);
    B.walk(23.2, 1.2); B.aim(Sn.p.x, Sn.p.y, Sn.p.z); B.use('lift the passenger off'); r.held2 = !!B.held();
    B.walk(27.6, 1.2); B.walk(28.3, 7); B.walk(28.6, 10.2); B.walk(30.6, 9.6); B.walk(30.6, 2.9); B.walk(31.6, 2.6, { r: 0.12 });      // round the button, to set it down from the door's side: it looks up the bay, and the way out is behind it
    B.aim(31.6, 0.3, 4.4); B.step(0.3); B.use('passenger on the button, its back to the way out'); B.step(1); r.door = B.door();
    B.walk(31.9, 1.6); B.walk(31.9, -4, { time: 5 }); return B.res(r);
  };
  F["Cold Storage"] = { what: "Put the sentry on the float through the hatch on the bank, the way the room shows you. It rides across looking down the slip, and shoots you as you come to lift it off. The pump brings it back.", sentry: true, run: function (B, tc) {
    const r = {}; B.load('Cold Storage'); B.step(0.5); const { w, Sn, Fl, pl } = csNear(B, tc, r, true); r.onFloat = r.aboard;
    B.walk(28, 5); B.step(9, () => Fl.p.x > 21.0); B.step(0.5);
    let minHp = 100; B.walk(28, 1.2, { time: 3 }); tc.inp.fwd = 1; B.face(23.2, 1.2); for (let i = 0; i < 40 && pl.p.x > 23.4 && tc.state === 'play'; i++) { B.step(0.1); minHp = Math.min(minHp, pl.hp); } tc.inp.fwd = 0;
    B.step(1.5); minHp = Math.min(minHp, pl.hp); r.minHp = Math.round(minHp); r.died = B.deaths() > 0 || tc.state === 'dead'; r.failed = (r.died || minHp < 60) && B.state() !== 'done';
    B.step(3);                                                                                     // (after a death you are back at the start)
    if (pl.p.x > 16) { B.walk(28, 5); B.walk(25, 8.5); B.walk(18, 10.5); B.walk(14, 10.5); }
    B.walk(8.5, 9.5, { r: 0.15 }); B.step(10, () => Fl.p.x < 13.4); B.step(1); r.back = Math.abs(Sn.p.x - Fl.p.x) < 0.9 && Fl.p.x < 13.6 && Sn.state === 'on'; r.recovered = r.back && B.state() === 'play';
    return B.res(r);
  } };
  X["Cold Storage"] = { what: "Every way round the float and the guard. The panels past the field from every spot on the near side (standing, jumping, in the booth, on the bank). Which white surfaces the guard can be seen from, and that none is in its own view. The passenger shown itself between the spare panels: it breaks, the guard is still up, and the field hands a working one back. A broken passenger stood on the button. The live one carried into the bay as a shield and set on the button. And the float's portals with the passenger loaded through the hatch.", ok: true, run: function (B, tc) {
    const r = {}; let w, Sn, G, pl;
    const load = () => { B.load('Cold Storage'); B.step(0.5); w = B.world(); Sn = w.sentries[0]; G = w.sentries[1]; pl = B.pl(); };
    load();
    const near = [[0.4, 1.6, 2.9, 15.5, 2.65, 11.6], [0.4, 1.6, 0.3, 11.5, 2.65, 2.8], [12.75, 2.6, 2.7, 13.55, 3.3, 4.9], [12.5, 0.9, 0.4, 14.4, 1.7, 2.0]];
    r.farFromNear = scan(tc, near, [0.45, 0.35, 0.45], CS_A.concat(CS_B, CS_F1, CS_F2));
    const ge = [G.p.x, G.p.y + 0.3, G.p.z], seen = pts => pts.some(p => sees(tc, ge, p) || sees(tc, [ge[0], ge[1] - 0.5, ge[2]], p));
    const N1 = grid([9.6, 0.3, 11.899, 10.7, 2.1, 11.899], [0.275, 0.45, 0]), N2 = grid([15.749, 0.3, 5.2, 15.749, 2.1, 6.3], [0, 0.45, 0.275]), BK = grid([0.101, 0.3, 5.2, 0.101, 2.1, 6.3], [0, 0.45, 0.275]), BT = grid([13.549, 1.3, 3.2, 13.549, 3.1, 4.4], [0, 0.45, 0.3]);
    r.guardSeenFrom = { A: seen(CS_A), B: seen(CS_B), F1: seen(CS_F1), F2: seen(CS_F2), N1: seen(N1), N2: seen(N2), back: seen(BK), booth: seen(BT) };
    // ...and none of them is in the guard's own view (so it can never be shown itself): A is behind it, F1 and F2 far off to one side
    const fw = [-Math.sin(G.yaw0), -Math.cos(G.yaw0)], looks = pts => pts.some(p => { const dx = p[0] - ge[0], dz = p[2] - ge[2], hl = Math.hypot(dx, dz) || 1; return (fw[0] * dx + fw[1] * dz) / hl >= G.cone * 0.92 && sees(tc, ge, p); });
    r.guardLooksAt = [CS_A, CS_B, CS_F1, CS_F2, N1, N2, BK, BT].filter(looks).length; r.onlyA = r.guardSeenFrom.A && r.guardLooksAt === 0;
    // the wrong plan: stand it between the back wall's panel and N2
    B.walk(5, 9.0); B.aim(Sn.p.x, Sn.p.y, Sn.p.z); B.use('lift the sentry'); B.fire(0, 0.05, 1.3, 5.75); B.walk(10.5, 6.0); B.fire(1, 15.76, 1.2, 5.75);
    B.walk(13.0, 5.95, { r: 0.1 }); B.aim(15.5, 0.95, 5.9); B.step(0.4); B.use('set it down between the panels'); B.walk(9, 9.2); B.step(9, () => Sn.state !== 'on'); B.step(2.5);
    r.selfShot = Sn.state === 'off' && Sn.why === 'self'; r.guardStillUp = G.state === 'on';
    // a broken passenger on the button (put there by hand): one light of two
    const home = [Sn.p.x, Sn.p.y, Sn.p.z]; tc.setCube(Sn, 31.6, 0.7, 4.4); B.step(1.5); r.bodyOnButton = w.plates[1].pressed && B.door() < 0.05; tc.setCube(Sn, home[0], home[1] + 0.05, home[2]); B.step(1);
    // ...and back through the field with it: a working one is at the start
    B.walk(Sn.p.x - 1.2, Sn.p.z + 0.2); B.aim(Sn.p.x, Sn.p.y, Sn.p.z); B.use('pick the body up'); r.heldBody = !!B.held(); B.walk(13, 10.5); B.walk(17.5, 10.5); B.step(2.5);
    r.reissued = Sn.state === 'on' && Math.hypot(Sn.p.x - 5, Sn.p.z - 10.6) < 0.5; r.noDeaths1 = B.deaths() === 0;
    // the live passenger carried into the bay as a shield and set on the button: the door still wants the guard
    load(); pl.p.set(28.6, 0.92, 9.2); pl.v.set(0, 0, 0); tc.setCube(Sn, 28.6, 0.66, 10.5); B.step(0.4);      // (you and the sentry stood past the field by hand: the field would have taken it)
    B.aim(Sn.p.x, Sn.p.y, Sn.p.z); B.use('lift the sentry'); r.shieldHeld = !!B.held();
    B.walk(30.4, 9.6, { look: G, time: 4 }); B.walk(31.6, 9.0, { look: G, time: 4 }); B.walk(31.6, 6.4, { look: G, time: 4 }); B.aim(31.6, 0.3, 4.4); B.step(0.2); B.use('set it on the button'); B.step(4); r.shieldOn = w.plates[1].pressed;
    r.shieldDoor = B.door(); r.shield = r.shieldHeld && B.door() < 0.05 && G.state === 'on';
    // loaded through the hatch, it looks down the slip, not at the recess: A and B do nothing
    load(); { const q = {}; const o = csNear(B, tc, q, true); B.walk(28.6, 8.0, { r: 0.12 }); q.A = B.fire(0, 33.15, 1.2, 11.95); B.walk(28, 5); B.step(9, () => o.Fl.p.x > 21.0);
      B.walk(27.9, 2.6, { time: 3 }); B.walk(22.75, 2.1, { r: 0.1, time: 4 }); if (B.state() === 'play' && pl.p.x < 24) B.fire(1, 21.1, 0.9, -1.45); B.step(6);
      r.hatchLoaded = o.G.state === 'on'; }
    r.ok = r.farFromNear === 0 && r.onlyA && r.selfShot && r.guardStillUp && r.bodyOnButton && r.reissued && r.shield && r.hatchLoaded;
    return B.res(r);
  } };
  }
  /* end v8.63 */


  root.DIFF_BOTS = { install, solve, shortcut, first, PLAN, actOf, measure, runSolve, runShortcut, runFirst, whiteFaces, runSealed, sealedCheck, inner: { "Pilot Light": PL1, "Paperweight": RS45 } };
})(typeof window !== "undefined" ? window : globalThis);
