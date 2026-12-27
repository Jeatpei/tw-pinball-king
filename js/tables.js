// js/tables.js — 防穿牆 8-Substep 剛體物理引擎 × 雙桌台（台灣夜市木台＋台北不夜城霓虹街機雙撥片）

export const BOARD_W = 420;
export const BOARD_H = 700;
const BALL_R = 10;
const GRAVITY = 880;
const SUBSTEPS = 8;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Closest point on segment AB to point P
function closestPointOnSeg(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const lenSq = abx * abx + aby * aby || 1;
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return { x: ax + abx * t, y: ay + aby * t, t };
}

export class PinballEngine {
  constructor(store, sfx) {
    this.store = store;
    this.sfx = sfx;

    this.mode = 'nightmarket'; // 'nightmarket' | 'arcade'
    this.balls = [];
    this.sparks = [];
    this.popups = [];

    // Shared plunger state
    this.plungerCharge = 0; // 0..1
    this.plungerHolding = false;

    // Night Market specific state
    this.bet = 1; // 1 | 2 | 3
    this.lanes = [];
    this.streak = 0;
    this.burstQueue = 0;
    this._burstTimer = 0;

    // Arcade specific state
    this.arcadeScore = 0;
    this.arcadeBallsLeft = 3;
    this.arcadeOver = false;
    this.arcadeCombo = 0;
    this._comboTimer = 0;
    this.multiballTimer = 0;
    this.leftFlip = false;
    this.rightFlip = false;
    this.leftAngle = 0.44;
    this.rightAngle = Math.PI - 0.44;
    this.leftOmega = 0;
    this.rightOmega = 0;
    this.nudgeCd = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;

    // Geometry containers
    this.walls = [];
    this.pins = [];
    this.bumpers = [];
    this.targets = [];
    this.slingshots = [];

    // Callbacks
    this.onStateChange = null;
    this.onBanner = null;

    this.setMode('nightmarket');
  }

  setMode(mode) {
    this.mode = mode === 'arcade' ? 'arcade' : 'nightmarket';
    this.balls = [];
    this.sparks = [];
    this.popups = [];
    this.plungerCharge = 0;
    this.plungerHolding = false;
    this.burstQueue = 0;
    this.leftFlip = false;
    this.rightFlip = false;
    this.leftAngle = 0.44;
    this.rightAngle = Math.PI - 0.44;

    if (this.mode === 'nightmarket') {
      this._buildNightMarketGeometry();
      this._rollLuckyLanes();
      this._spawnReadyBall();
    } else {
      this._buildArcadeGeometry();
      this.startNewArcadeGame();
    }
    this._notify();
  }

  _notify() {
    if (this.onStateChange) this.onStateChange();
  }

  _emitBanner(text) {
    if (this.onBanner) this.onBanner(text);
  }

  // Smooth top arch wall segments shared by both cabinets!
  _buildOuterCabinetWalls(includeBottomSlopes = false) {
    const walls = [];
    const cx = 212, cy = 172, r = 196;
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a1 = Math.PI + (i / segs) * Math.PI;
      const a2 = Math.PI + ((i + 1) / segs) * Math.PI;
      walls.push({
        x1: cx + Math.cos(a1) * r,
        y1: cy + Math.sin(a1) * r,
        x2: cx + Math.cos(a2) * r,
        y2: cy + Math.sin(a2) * r,
        rest: 0.72
      });
    }
    // Outer left wall & right shooter outer wall
    walls.push({ x1: 16, y1: 172, x2: 16, y2: 690, rest: 0.65 });
    walls.push({ x1: 408, y1: 172, x2: 408, y2: 690, rest: 0.65 });
    // Shooter lane inner divider wall
    walls.push({ x1: 372, y1: 148, x2: 372, y2: 690, rest: 0.65 });
    // Shooter lane bottom floor
    walls.push({ x1: 372, y1: 656, x2: 408, y2: 656, rest: 0.35 });

    if (includeBottomSlopes) {
      // Classic pinball angled apron slopes guiding ball cleanly to Left & Right Flippers!
      walls.push({ x1: 16,  y1: 540, x2: 110, y2: 616, rest: 0.55 });
      walls.push({ x1: 372, y1: 540, x2: 276, y2: 616, rest: 0.55 });
      // Side guide rails into inlanes
      walls.push({ x1: 44,  y1: 486, x2: 44,  y2: 536, rest: 0.6 });
      walls.push({ x1: 344, y1: 486, x2: 344, y2: 536, rest: 0.6 });
    }
    return walls;
  }

  // =========================================================
  // TABLE 1: 🪵 台灣夜市古早味木頭打彈珠台
  // =========================================================
  _buildNightMarketGeometry() {
    this.walls = this._buildOuterCabinetWalls(false);
    this.pins = [];
    this.bumpers = [];
    this.targets = [];
    this.slingshots = [];

    // Curved entry guide near top-left so slow shots still fall into lattice
    this.walls.push({ x1: 16, y1: 245, x2: 42, y2: 278, rest: 0.75 });
    this.walls.push({ x1: 372, y1: 245, x2: 346, y2: 278, rest: 0.75 });

    // Staggered Taiwanese brass nail lattice (8 classic rows!)
    const startY = 195;
    const rowGap = 48;
    for (let row = 0; row < 8; row++) {
      const y = startY + row * rowGap;
      const even = row % 2 === 0;
      const cols = even ? 7 : 6;
      const span = 304;
      const left = even ? 42 : 66;
      const step = cols > 1 ? (even ? span / (cols - 1) : (span - 48) / (cols - 1)) : 0;
      for (let c = 0; c < cols; c++) {
        const x = left + c * step;
        // Skip center spot occupied by lucky red-gold bumpers
        if (Math.hypot(x - 194, y - 286) < 34) continue;
        if (Math.hypot(x - 122, y - 384) < 32) continue;
        if (Math.hypot(x - 266, y - 384) < 32) continue;
        this.pins.push({ x, y, r: 4.5, flash: 0 });
      }
    }

    // 3 Lucky Wooden-Lantern Mini Bumpers ("發財碰碰釘"!)
    this.bumpers = [
      { x: 194, y: 286, r: 19, label: '發', color: '#ef4444', kick: 360, flash: 0, pts: 1 },
      { x: 122, y: 384, r: 17, label: '旺', color: '#f59e0b', kick: 340, flash: 0, pts: 1 },
      { x: 266, y: 384, r: 17, label: '財', color: '#f59e0b', kick: 340, flash: 0, pts: 1 }
    ];

    // 7 Bottom Scoring Lanes (x: 16 .. 372 => each slot ~50.8px wide)
    const laneCount = 7;
    const laneW = (372 - 16) / laneCount;
    this.lanes = [];
    for (let i = 0; i < laneCount; i++) {
      const x1 = 16 + i * laneW;
      const x2 = x1 + laneW;
      this.lanes.push({
        idx: i,
        x1,
        x2,
        cx: (x1 + x2) / 2,
        lit: false,
        superRed: false,
        mult: 2,
        flash: 0
      });
      if (i > 0) {
        // Brass slot divider wall + rounded pin cap on top
        this.walls.push({ x1, y1: 598, x2: x1, y2: 690, rest: 0.45 });
        this.pins.push({ x: x1, y: 596, r: 4.5, flash: 0 });
      }
    }
  }

  _rollLuckyLanes() {
    // Light 3 lucky lanes (2 standard x2 gold + 1 super x3/x4 red!), or 4 lanes on bet 3!
    const count = this.bet >= 3 ? 4 : 3;
    const indices = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5).slice(0, count);
    const superIdx = indices[0];
    for (const l of this.lanes) {
      l.lit = indices.includes(l.idx);
      l.superRed = l.idx === superIdx;
      l.mult = l.superRed ? (this.bet >= 2 ? 4 : 3) : 2;
    }
  }

  setBet(b) {
    this.bet = clamp(Number(b) || 1, 1, 3);
    if (this.mode === 'nightmarket') {
      this._rollLuckyLanes();
      this._notify();
    }
  }

  triggerBurst5() {
    if (this.mode !== 'nightmarket') return;
    if (this.store.data.marbles < 5) {
      this.store.refillFreeMarbles();
      this._emitBanner('🎁 老闆免費招待 25 顆彈珠，馬上五連發！');
    }
    this.burstQueue = 5;
    this._burstTimer = 0;
  }

  // =========================================================
  // TABLE 2: 🌃 台北不夜城・霓虹街機雙撥片彈珠台
  // =========================================================
  _buildArcadeGeometry() {
    this.walls = this._buildOuterCabinetWalls(true);
    this.pins = [];

    // 3 Giant Glowing Neon Pop Bumpers!
    this.bumpers = [
      { x: 146, y: 232, r: 24, label: '🧋', color: '#38bdf8', kick: 520, flash: 0, pts: 150 },
      { x: 244, y: 218, r: 24, label: '🗼', color: '#f472b6', kick: 520, flash: 0, pts: 150 },
      { x: 196, y: 312, r: 25, label: '🏮', color: '#fbbf24', kick: 550, flash: 0, pts: 200 }
    ];

    // 4 Neon Drop Targets: 「台」「灣」「夜」「市」 -> Hit all 4 for 3-BALL MULTI-BALL FEVER!
    const chars = ['台', '灣', '夜', '市'];
    this.targets = chars.map((ch, i) => ({
      id: i,
      label: ch,
      x: 36 + i * 11,
      y: 230 + i * 38,
      r: 13,
      hit: false,
      flash: 0
    }));

    // Top rollover lanes pins
    for (let i = 0; i < 3; i++) {
      this.pins.push({ x: 132 + i * 62, y: 120, r: 6, flash: 0 });
    }
    // Right orbit guide pins
    this.pins.push({ x: 332, y: 270, r: 7, flash: 0 });
    this.pins.push({ x: 336, y: 345, r: 7, flash: 0 });

    // Left & Right Neon Slingshots (Triangular kickers above flippers!)
    this.slingshots = [
      // Left triangle
      { x1: 66,  y1: 480, x2: 116, y2: 556, kick: 470, flash: 0, poly: [[66, 480], [116, 556], [64, 548]] },
      // Right triangle
      { x1: 322, y1: 480, x2: 272, y2: 556, kick: 470, flash: 0, poly: [[322, 480], [272, 556], [324, 548]] }
    ];
    // Back edges of slingshot triangles as passive walls
    for (const s of this.slingshots) {
      const [a, b, c] = s.poly;
      this.walls.push({ x1: b[0], y1: b[1], x2: c[0], y2: c[1], rest: 0.7 });
      this.walls.push({ x1: c[0], y1: c[1], x2: a[0], y2: a[1], rest: 0.7 });
    }
  }

  startNewArcadeGame() {
    this.balls = [];
    this.arcadeScore = 0;
    this.arcadeBallsLeft = 3;
    this.arcadeOver = false;
    this.arcadeCombo = 0;
    this.multiballTimer = 0;
    for (const t of this.targets) { t.hit = false; t.flash = 0; }
    this._spawnReadyBall();
    this._notify();
  }

  _spawnReadyBall() {
    // Only spawn in shooter lane if no ball is already resting in shooter lane
    if (this.balls.some((b) => b.inShooter)) return;
    this.balls.push({
      x: 390,
      y: 636,
      vx: 0,
      vy: 0,
      r: BALL_R,
      inShooter: true,
      enteredField: false,
      trail: [],
      hue: Math.floor(Math.random() * 360),
      bet: this.bet
    });
  }

  launchBall(power = 0.78, customBall = null) {
    const ball = customBall || this.balls.find((b) => b.inShooter);
    if (!ball) return false;

    if (this.mode === 'nightmarket') {
      const cost = this.bet;
      if (this.store.data.marbles < cost) {
        this.store.refillFreeMarbles();
        this._emitBanner('🎁 彈珠用完囉！老闆免費補送 25 顆彈珠！');
      }
      this.store.data.marbles = Math.max(0, this.store.data.marbles - cost);
      this.store.data.totalShots += 1;
      this.store.save();
      ball.bet = cost;
    }

    const p = clamp(power, 0.45, 1.0);
    // Calibrated for GRAVITY=880 over 550px shooter lane so every pull arcs cleanly over the top arch!
    ball.vy = -(1160 + p * 360 + (Math.random() - 0.5) * 28);
    ball.vx = (Math.random() - 0.5) * 8;
    ball.inShooter = false;
    this.sfx.playPlungerRelease(p);
    this._notify();
    return true;
  }

  nudgeTable() {
    if (this.nudgeCd > 0) return false;
    this.nudgeCd = 1.4;
    this.shakeTimer = 0.22;
    this.shakeMag = 6;
    for (const b of this.balls) {
      if (b.inShooter) continue;
      b.vx += (Math.random() - 0.5) * 190;
      b.vy -= 115;
    }
    this.sfx.playFlipperClack();
    this._emitBanner('📳 輕輕搖台！（防卡球小技巧）');
    return true;
  }

  setFlipper(side, down) {
    if (side === 'left') {
      if (down && !this.leftFlip) this.sfx.playFlipperClack();
      this.leftFlip = down;
    } else {
      if (down && !this.rightFlip) this.sfx.playFlipperClack();
      this.rightFlip = down;
    }
  }

  _spawnSparks(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      this.sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        col: color,
        r: 2 + Math.random() * 2.5,
        life: 0.45 + Math.random() * 0.25
      });
    }
  }

  _addPopup(x, y, text, color = '#fef08a') {
    this.popups.push({ x, y, text, color, life: 1.15 });
  }

  _triggerMultiball() {
    this.multiballTimer = 20;
    this.sfx.playMultiBallFanfare();
    this.store.data.tickets += 15;
    this.store.save();
    this._emitBanner('🔥 集滿「台灣夜市」！三球狂熱大爆發（2x 倍數＋15 獎品券！）');
    this._spawnSparks(195, 250, '#f472b6', 32);

    // Launch 2 extra glowing steel balls straight into top center!
    for (let i = 0; i < 2; i++) {
      this.balls.push({
        x: 175 + i * 45,
        y: 120,
        vx: (i === 0 ? -150 : 150),
        vy: 80,
        r: BALL_R,
        inShooter: false,
        enteredField: true,
        trail: [],
        hue: i === 0 ? 190 : 320,
        bet: 1
      });
    }
    // Reset targets for next Multi-Ball loop
    for (const t of this.targets) { t.hit = false; t.flash = 1.0; }
    this._notify();
  }

  // =========================================================
  // MAIN 60FPS PHYSICS LOOP (8 SUBSTEPS — ZERO TUNNELING!)
  // =========================================================
  update(dt) {
    const stepDt = Math.min(0.032, dt);

    if (this.nudgeCd > 0) this.nudgeCd = Math.max(0, this.nudgeCd - stepDt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - stepDt);
    if (this.multiballTimer > 0) this.multiballTimer = Math.max(0, this.multiballTimer - stepDt);
    if (this._comboTimer > 0) {
      this._comboTimer -= stepDt;
      if (this._comboTimer <= 0) this.arcadeCombo = 0;
    }

    // Charge plunger while holding
    if (this.plungerHolding) {
      this.plungerCharge = Math.min(1, this.plungerCharge + stepDt * 1.35);
    }

    // Night Market 5-ball burst dispenser
    if (this.mode === 'nightmarket' && this.burstQueue > 0) {
      this._burstTimer -= stepDt;
      if (this._burstTimer <= 0) {
        this._burstTimer = 0.32;
        this.burstQueue -= 1;
        // Spawn a ball directly in shooter & fire!
        const b = {
          x: 390, y: 636, vx: 0, vy: 0, r: BALL_R,
          inShooter: true, enteredField: false, trail: [],
          hue: Math.floor(Math.random() * 360), bet: 1
        };
        this.balls.push(b);
        this.launchBall(0.58 + Math.random() * 0.4, b);
      }
    }

    // Decay flash animations
    for (const p of this.pins) if (p.flash > 0) p.flash = Math.max(0, p.flash - stepDt * 4);
    for (const b of this.bumpers) if (b.flash > 0) b.flash = Math.max(0, b.flash - stepDt * 4);
    for (const t of this.targets) if (t.flash > 0) t.flash = Math.max(0, t.flash - stepDt * 3);
    for (const s of this.slingshots) if (s.flash > 0) s.flash = Math.max(0, s.flash - stepDt * 5);
    for (const l of this.lanes) if (l.flash > 0) l.flash = Math.max(0, l.flash - stepDt * 2.2);

    // Sub-stepped rigid-body physics
    const subDt = stepDt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      this._stepFlippers(subDt);
      this._stepBalls(subDt);
    }

    // Record short trails for fast-moving balls
    for (const b of this.balls) {
      if (!b.inShooter) {
        b.trail.unshift({ x: b.x, y: b.y });
        if (b.trail.length > 9) b.trail.pop();
      }
    }

    // Check scoring / drain!
    this._resolveBottomEvents();

    // Update Sparks & Popups
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * stepDt;
      sp.y += sp.vy * stepDt;
      sp.vy += 320 * stepDt;
      sp.life -= stepDt;
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= stepDt * 38;
      pop.life -= stepDt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _stepFlippers(dt) {
    if (this.mode !== 'arcade') return;
    const speed = 22; // fast arcade solenoid snap!
    const targetL = this.leftFlip ? -0.50 : 0.44;
    const targetR = this.rightFlip ? Math.PI + 0.50 : Math.PI - 0.44;

    const prevL = this.leftAngle;
    const prevR = this.rightAngle;

    const dl = targetL - this.leftAngle;
    this.leftAngle += clamp(dl, -speed * dt, speed * dt);
    this.leftOmega = (this.leftAngle - prevL) / dt;

    const dr = targetR - this.rightAngle;
    this.rightAngle += clamp(dr, -speed * dt, speed * dt);
    this.rightOmega = (this.rightAngle - prevR) / dt;
  }

  _stepBalls(dt) {
    for (const b of this.balls) {
      if (b.inShooter) {
        b.x = 390;
        b.y = 636 + this.plungerCharge * 18;
        continue;
      }

      b.vy += GRAVITY * dt;
      // Subtle air drag
      b.vx *= 1 - 0.04 * dt;
      b.vy *= 1 - 0.04 * dt;

      // Speed cap to keep physics crisp while letting full-power launches clear the top arch
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 1580) {
        b.vx = (b.vx / spd) * 1580;
        b.vy = (b.vy / spd) * 1580;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Auto-reseat ball on plunger if it ever rolls back down the shooter lane before entering playfield
      if (!b.enteredField && b.x > 372 && b.y >= 634 && b.vy > 0) {
        b.inShooter = true;
        b.vx = 0;
        b.vy = 0;
        b.x = 390;
        b.y = 636;
        continue;
      }

      // Mark ball once it enters main playfield past the top arch
      if (b.x < 362) b.enteredField = true;

      // One-way flap gate at top of shooter lane so balls never fall back into shooter!
      if (b.enteredField && b.x + b.r > 372 && b.y < 160) {
        b.x = 372 - b.r;
        if (b.vx > 0) b.vx = -Math.abs(b.vx) * 0.7;
      }

      // 1. Walls
      for (const w of this.walls) {
        this._collideSegment(b, w.x1, w.y1, w.x2, w.y2, w.rest);
      }

      // 2. Brass Pins (with anti-balance micro-nudge!)
      for (const p of this.pins) {
        const dx = b.x - p.x, dy = b.y - p.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + p.r;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist, ny = dy / dist;
          b.x = p.x + nx * minD;
          b.y = p.y + ny * minD;
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            const rest = 0.72;
            b.vx -= (1 + rest) * vn * nx;
            b.vy -= (1 + rest) * vn * ny;
            // Prevent dead-center balancing on pin crown
            if (Math.abs(nx) < 0.08 && ny < -0.9) b.vx += (Math.random() < 0.5 ? -36 : 36);
            p.flash = 1.0;
            this.sfx.playPinClink(Math.abs(vn));
          }
        }
      }

      // 3. Pop Bumpers (both Night Market lucky bumpers & Arcade Neon Pop Bumpers!)
      for (const bm of this.bumpers) {
        const dx = b.x - bm.x, dy = b.y - bm.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + bm.r;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist, ny = dy / dist;
          b.x = bm.x + nx * minD;
          b.y = bm.y + ny * minD;
          const kickSpd = Math.max(bm.kick, Math.hypot(b.vx, b.vy) * 1.05);
          b.vx = nx * kickSpd;
          b.vy = ny * kickSpd;
          bm.flash = 1.0;
          this._spawnSparks(bm.x + nx * bm.r, bm.y + ny * bm.r, bm.color, 10);

          if (this.mode === 'arcade') {
            this.arcadeCombo += 1;
            this._comboTimer = 2.6;
            const mult = this.multiballTimer > 0 ? 2 : 1;
            const pts = bm.pts * mult;
            this._addArcadeScore(pts);
            this._addPopup(bm.x, bm.y - 24, `+${pts}`, bm.color);
            this.sfx.playPopBumper(this.arcadeCombo);
          } else {
            this.store.data.tickets += bm.pts;
            this._addPopup(bm.x, bm.y - 22, `+🎟️${bm.pts}`, '#fde047');
            this.sfx.playPopBumper(3);
            this._notify();
          }
        }
      }

      // 4. Arcade Targets (「台」「灣」「夜」「市」)
      for (const tg of this.targets) {
        const dx = b.x - tg.x, dy = b.y - tg.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + tg.r;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist, ny = dy / dist;
          b.x = tg.x + nx * minD;
          b.y = tg.y + ny * minD;
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= 1.85 * vn * nx;
            b.vy -= 1.85 * vn * ny;
          }
          tg.flash = 1.0;
          this._spawnSparks(tg.x, tg.y, '#38bdf8', 12);
          if (!tg.hit) {
            tg.hit = true;
            const hitCount = this.targets.filter((x) => x.hit).length;
            this._addArcadeScore(300 * (this.multiballTimer > 0 ? 2 : 1));
            this._addPopup(tg.x + 18, tg.y, `「${tg.label}」點亮！`, '#67e8f9');
            this.sfx.playTargetHit(hitCount);
            if (hitCount === this.targets.length) {
              this._triggerMultiball();
            }
          } else {
            this._addArcadeScore(100);
            this.sfx.playPinClink(350);
          }
        }
      }

      // 5. Arcade Slingshots
      for (const sl of this.slingshots) {
        const hit = this._collideSegment(b, sl.x1, sl.y1, sl.x2, sl.y2, 0.9, sl.kick);
        if (hit) {
          sl.flash = 1.0;
          this._addArcadeScore(80);
          this._spawnSparks(b.x, b.y, '#f472b6', 8);
          this.sfx.playPopBumper(2);
        }
      }

      // 6. Arcade Swept Flippers (True rotational kick impulse!)
      if (this.mode === 'arcade') {
        this._collideFlipper(b, 112, 616, 74, this.leftAngle, this.leftOmega);
        this._collideFlipper(b, 274, 616, 74, this.rightAngle, this.rightOmega);
      }

      // 7. Ball-to-Ball elastic collision (for Burst & Multi-Ball Fever!)
      for (const other of this.balls) {
        if (other === b || other.inShooter) continue;
        const dx = b.x - other.x, dy = b.y - other.y;
        const dist = Math.hypot(dx, dy);
        const minD = b.r + other.r;
        if (dist < minD && dist > 0.001) {
          const nx = dx / dist, ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          b.x += nx * overlap; b.y += ny * overlap;
          other.x -= nx * overlap; other.y -= ny * overlap;
          const rvx = b.vx - other.vx, rvy = b.vy - other.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const j = -0.88 * vn;
            b.vx += j * nx; b.vy += j * ny;
            other.vx -= j * nx; other.vy -= j * ny;
            this.sfx.playPinClink(Math.abs(vn));
          }
        }
      }
    }
  }

  _collideSegment(b, ax, ay, bx, by, rest = 0.7, minKick = 0) {
    const cp = closestPointOnSeg(b.x, b.y, ax, ay, bx, by);
    const dx = b.x - cp.x, dy = b.y - cp.y;
    const dist = Math.hypot(dx, dy);
    if (dist < b.r && dist > 0.0001) {
      const nx = dx / dist, ny = dy / dist;
      b.x = cp.x + nx * b.r;
      b.y = cp.y + ny * b.r;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= (1 + rest) * vn * nx;
        b.vy -= (1 + rest) * vn * ny;
        if (minKick > 0) {
          b.vx += nx * minKick * 0.55;
          b.vy += ny * minKick * 0.55;
        }
        return true;
      }
    }
    return false;
  }

  _collideFlipper(b, px, py, len, angle, omega) {
    const tx = px + Math.cos(angle) * len;
    const ty = py + Math.sin(angle) * len;
    const flipR = 7.5;
    const cp = closestPointOnSeg(b.x, b.y, px, py, tx, ty);
    const dx = b.x - cp.x, dy = b.y - cp.y;
    const dist = Math.hypot(dx, dy);
    const minD = b.r + flipR;

    if (dist < minD && dist > 0.0001) {
      const nx = dx / dist, ny = dy / dist;
      b.x = cp.x + nx * minD;
      b.y = cp.y + ny * minD;

      // Rotational surface velocity at contact point: v = omega x r
      const rx = cp.x - px, ry = cp.y - py;
      const surfVx = -omega * ry;
      const surfVy = omega * rx;

      const rvx = b.vx - surfVx;
      const rvy = b.vy - surfVy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const rest = Math.abs(omega) > 2 ? 0.82 : 0.42;
        b.vx -= (1 + rest) * vn * nx;
        b.vy -= (1 + rest) * vn * ny;
        // Crisp upward arcade solenoid impulse when actively flipping up!
        if (Math.abs(omega) > 2 && ny < 0) {
          b.vx += surfVx * 0.42;
          b.vy += surfVy * 0.55 - 120;
        }
      }
    }
  }

  _addArcadeScore(pts) {
    const prevBucket = Math.floor(this.arcadeScore / 400);
    this.arcadeScore += pts;
    const nextBucket = Math.floor(this.arcadeScore / 400);
    if (nextBucket > prevBucket) {
      this.store.data.tickets += (nextBucket - prevBucket);
    }
    if (this.arcadeScore > this.store.data.bestArcade) {
      this.store.data.bestArcade = this.arcadeScore;
    }
    this._notify();
  }

  _resolveBottomEvents() {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.inShooter) continue;

      if (this.mode === 'nightmarket' && b.y > 642 && b.x < 372) {
        // Scored in one of the 7 Night Market slots!
        const lane = this.lanes.find((l) => b.x >= l.x1 && b.x <= l.x2) || this.lanes[3];
        lane.flash = 1.0;
        this.balls.splice(i, 1);

        if (lane.lit) {
          const wonMarbles = (b.bet || 1) * lane.mult;
          const wonTickets = lane.superRed ? 6 * (b.bet || 1) : 3 * (b.bet || 1);
          this.streak += 1;
          if (this.streak > this.store.data.bestStreak) this.store.data.bestStreak = this.streak;
          this.store.data.marbles += wonMarbles;
          this.store.data.tickets += wonTickets;
          this.store.data.totalWins += 1;
          this.store.save();

          this._spawnSparks(lane.cx, 628, lane.superRed ? '#ef4444' : '#fde047', 24);
          this._addPopup(lane.cx, 600, `🎉 中獎！+${wonMarbles}珠 +🎟️${wonTickets}`, '#fef08a');
          this.sfx.playWinCascade(wonMarbles);
          this._emitBanner(
            lane.superRed
              ? `🔥 超級紅燈 ${lane.mult}倍大獎！連莊 ${this.streak} 次（+${wonMarbles} 珠 / +${wonTickets} 券）`
              : `🎉 命中亮燈槽！吐出 ${wonMarbles} 顆彈珠＋${wonTickets} 獎品券（連莊 ${this.streak}！）`
          );
        } else {
          this.streak = 0;
          this.store.data.tickets += 1;
          this.store.save();
          this._addPopup(lane.cx, 608, '+🎟️1 參加獎', '#cbd5e1');
          this.sfx.playDrain();
        }

        // Only reroll lights & reload when no active balls remain in flight
        if (this.balls.length === 0 && this.burstQueue === 0) {
          this._rollLuckyLanes();
          this._spawnReadyBall();
        }
        this._notify();
      } else if (this.mode === 'arcade' && b.y > BOARD_H + 14) {
        // Ball drained in Arcade Mode
        this.balls.splice(i, 1);
        this.sfx.playDrain();
        if (this.balls.length === 0) {
          this.arcadeBallsLeft -= 1;
          if (this.arcadeBallsLeft > 0) {
            this._spawnReadyBall();
            this._emitBanner(`⚪ 剩餘 ${this.arcadeBallsLeft} 顆鋼珠！準備發射！`);
          } else {
            this.arcadeOver = true;
            this.store.save();
            this._emitBanner(`🏆 本局結算 ${this.arcadeScore.toLocaleString()} 分！按「再玩一局」繼續破紀錄！`);
          }
        }
        this._notify();
      }
    }

    // Ensure Night Market always has a ready ball when idle
    if (this.mode === 'nightmarket' && this.balls.length === 0 && this.burstQueue === 0) {
      this._spawnReadyBall();
    }
  }
}
