// js/renderer.js — 60fps 懷舊夜市木台 × 台北不夜城霓虹街機雙風格渲染引擎

import { BOARD_W, BOARD_H } from './tables.js';
import { PRIZE_MAP } from './store.js';

export class PinballRenderer {
  constructor(canvas, engine, store) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.store = store;
    this.dpr = 1;
    this.time = 0;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    const sx = (rect.width * this.dpr) / BOARD_W;
    const sy = (rect.height * this.dpr) / BOARD_H;
    this.ctx.setTransform(sx, 0, 0, sy, 0, 0);
  }

  render(dt) {
    this.time += dt;
    const ctx = this.ctx;
    const e = this.engine;

    ctx.save();
    // Subtle nudge shake!
    if (e.shakeTimer > 0) {
      const s = e.shakeMag * (e.shakeTimer / 0.22);
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    if (e.mode === 'nightmarket') {
      this._renderNightMarketBoard(ctx, e);
    } else {
      this._renderArcadeBoard(ctx, e);
    }

    // Proudly display redeemed Lucky Prize Mascot in top-left corner of cabinet!
    this._renderCabinetMascot(ctx);

    // Draw Spring Plunger in right shooter lane (shared!)
    this._renderPlunger(ctx, e);

    // Draw Balls (with skins & comet trails!)
    for (const b of e.balls) {
      this._renderBall(ctx, b, this.store.data.skin);
    }

    // Sparks & Floating Popups
    for (const sp of e.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.life * 1.6);
      ctx.fillStyle = sp.col;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const pop of e.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pop.life);
      ctx.font = '800 15px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 8, 18, 0.85)';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================
  // TABLE 1: 🪵 台灣夜市古早味木頭打彈珠台視覺
  // =========================================================
  _renderNightMarketBoard(ctx, e) {
    // Warm lacquered hinoki-wood board gradient
    const wood = ctx.createLinearGradient(0, 0, BOARD_W, BOARD_H);
    wood.addColorStop(0, '#5a3219');
    wood.addColorStop(0.5, '#7c4825');
    wood.addColorStop(1, '#4c2913');
    ctx.fillStyle = wood;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    // Subtle vertical wood grain streaks
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.05)';
    ctx.lineWidth = 3;
    for (let x = 22; x < BOARD_W; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + Math.sin(x) * 6, BOARD_H); ctx.stroke();
    }

    // Nostalgic Painted Emblem in center of wooden board
    ctx.save();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
    ctx.beginPath(); ctx.arc(194, 340, 96, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
    ctx.font = '900 32px system-ui, "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('台灣夜市', 194, 326);
    ctx.font = '800 18px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText('古早味彈珠王', 194, 356);
    ctx.restore();

    // Decorative Glowing Red Lanterns along top arch!
    const lanterns = [[64, 72], [116, 40], [180, 22], [244, 22], [308, 40], [358, 72]];
    for (const [lx, ly] of lanterns) {
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 24);
      glow.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly, 24, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.ellipse(lx, ly, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(lx - 4, ly - 12, 8, 2.5);
      ctx.fillRect(lx - 4, ly + 10, 8, 2.5);
    }

    // 7 Bottom Scoring Lanes with Glowing Lucky Lights!
    for (const l of e.lanes) {
      if (l.lit) {
        const g = ctx.createLinearGradient(l.x1, 595, l.x1, 690);
        if (l.superRed) {
          g.addColorStop(0, 'rgba(239, 68, 68, 0.65)');
          g.addColorStop(1, 'rgba(185, 28, 28, 0.25)');
        } else {
          g.addColorStop(0, 'rgba(250, 204, 21, 0.58)');
          g.addColorStop(1, 'rgba(202, 138, 4, 0.2)');
        }
        ctx.fillStyle = g;
        ctx.fillRect(l.x1 + 2, 598, l.x2 - l.x1 - 4, 90);
      } else {
        ctx.fillStyle = 'rgba(20, 12, 6, 0.38)';
        ctx.fillRect(l.x1 + 2, 598, l.x2 - l.x1 - 4, 90);
      }

      if (l.flash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${l.flash * 0.55})`;
        ctx.fillRect(l.x1 + 2, 598, l.x2 - l.x1 - 4, 90);
      }

      // Bulb lamp indicator inside lane
      ctx.fillStyle = l.lit ? (l.superRed ? '#ff6b6b' : '#fef08a') : '#442817';
      ctx.beginPath(); ctx.arc(l.cx, 622, 7.5, 0, Math.PI * 2); ctx.fill();
      if (l.lit) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.fillStyle = l.lit ? '#fffbeb' : 'rgba(255,255,255,0.38)';
      ctx.font = '800 13px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(l.lit ? `×${l.mult}` : '券+1', l.cx, 650);
    }

    // Wooden Cabinet Walls & Dividers
    this._drawWalls(ctx, e.walls, '#d9a066', 4.5);

    // Golden Brass Nails (黃銅鋼釘!)
    for (const p of e.pins) {
      if (p.flash > 0) {
        ctx.fillStyle = `rgba(254, 240, 138, ${p.flash * 0.65})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 7, 0, Math.PI * 2); ctx.fill();
      }
      const g = ctx.createRadialGradient(p.x - 1.5, p.y - 1.5, 0.8, p.x, p.y, p.r);
      g.addColorStop(0, '#fef9c3');
      g.addColorStop(0.6, '#eab308');
      g.addColorStop(1, '#854d0e');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3 Lucky Wooden-Lantern Bumpers
    for (const bm of e.bumpers) {
      const r = bm.r + bm.flash * 4;
      const halo = ctx.createRadialGradient(bm.x, bm.y, r * 0.3, bm.x, bm.y, r * 1.7);
      halo.addColorStop(0, bm.color + '88');
      halo.addColorStop(1, bm.color + '00');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, r * 1.7, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = bm.flash > 0.2 ? '#fef08a' : bm.color;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();

      ctx.fillStyle = '#fffbeb';
      ctx.font = '900 15px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bm.label, bm.x, bm.y + 1);
      ctx.textBaseline = 'alphabetic';
    }
  }

  // =========================================================
  // TABLE 2: 🌃 台北不夜城・霓虹街機雙撥片彈珠台視覺
  // =========================================================
  _renderArcadeBoard(ctx, e) {
    const fever = e.multiballTimer > 0;
    // Deep Cyber-Taipei Obsidian Backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, BOARD_H);
    bg.addColorStop(0, fever ? '#240b38' : '#0b0e24');
    bg.addColorStop(0.55, '#121638');
    bg.addColorStop(1, '#090b1d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);

    // Subtle Perspective Neon Grid
    ctx.strokeStyle = fever
      ? `rgba(244, 114, 182, ${0.14 + Math.sin(this.time * 10) * 0.06})`
      : 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 372; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 690); ctx.stroke();
    }
    for (let y = 80; y < 680; y += 38) {
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(372, y); ctx.stroke();
    }

    // Subtle Glowing Taipei 101 Silhouette Watermark in Center!
    ctx.save();
    ctx.fillStyle = fever ? 'rgba(250, 204, 21, 0.14)' : 'rgba(56, 189, 248, 0.09)';
    ctx.beginPath();
    ctx.moveTo(194, 340); ctx.lineTo(198, 370); ctx.lineTo(212, 375); ctx.lineTo(208, 415);
    ctx.lineTo(218, 420); ctx.lineTo(212, 465); ctx.lineTo(222, 470); ctx.lineTo(216, 520);
    ctx.lineTo(172, 520); ctx.lineTo(166, 470); ctx.lineTo(176, 465); ctx.lineTo(170, 420);
    ctx.lineTo(180, 415); ctx.lineTo(176, 375); ctx.lineTo(190, 370);
    ctx.closePath();
    ctx.fill();

    // Multi-Ball Fever Banner on table!
    if (fever) {
      ctx.fillStyle = '#fde047';
      ctx.font = '900 18px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🔥 三球狂熱 2× (${Math.ceil(e.multiballTimer)}s)`, 194, 410);
    } else {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
      ctx.font = '800 13px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('點亮左側「台灣夜市」觸發三球狂熱！', 194, 410);
    }
    ctx.restore();

    // Neon Cabinet Walls
    this._drawWalls(ctx, e.walls, fever ? '#f472b6' : '#38bdf8', 4);

    // Neon Pins
    for (const p of e.pins) {
      ctx.fillStyle = p.flash > 0 ? '#ffffff' : '#67e8f9';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }

    // 4 Neon Drop Targets: 「台」「灣」「夜」「市」
    for (const tg of e.targets) {
      const lit = tg.hit || tg.flash > 0;
      if (lit) {
        const g = ctx.createRadialGradient(tg.x, tg.y, 2, tg.x, tg.y, 24);
        g.addColorStop(0, 'rgba(56, 189, 248, 0.75)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(tg.x, tg.y, 24, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = tg.hit ? '#0ea5e9' : '#1e293b';
      ctx.strokeStyle = tg.hit ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = tg.hit ? '#ffffff' : '#94a3b8';
      ctx.font = '900 12px system-ui, "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tg.label, tg.x, tg.y + 1);
      ctx.textBaseline = 'alphabetic';
    }

    // 3 Giant Neon Pop Bumpers
    for (const bm of e.bumpers) {
      const r = bm.r + bm.flash * 5;
      const g = ctx.createRadialGradient(bm.x, bm.y, r * 0.25, bm.x, bm.y, r * 1.9);
      g.addColorStop(0, bm.color + 'aa');
      g.addColorStop(1, bm.color + '00');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, r * 1.9, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = bm.flash > 0.25 ? '#ffffff' : '#0f172a';
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.font = '20px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bm.label, bm.x, bm.y + 1);
      ctx.textBaseline = 'alphabetic';
    }

    // Left & Right Neon Slingshots
    for (const sl of e.slingshots) {
      const [a, b, c] = sl.poly;
      ctx.fillStyle = sl.flash > 0 ? 'rgba(244, 114, 182, 0.72)' : 'rgba(244, 114, 182, 0.22)';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Left & Right Glowing Arcade Flippers!
    this._drawFlipper(ctx, 112, 616, 74, e.leftAngle, '#fb7185');
    this._drawFlipper(ctx, 274, 616, 74, e.rightAngle, '#38bdf8');
  }

  _drawWalls(ctx, walls, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const w of walls) {
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawFlipper(ctx, px, py, len, angle, accent) {
    const tx = px + Math.cos(angle) * len;
    const ty = py + Math.sin(angle) * len;
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  _renderCabinetMascot(ctx) {
    const mascotId = this.store.data.mascot;
    if (!mascotId || !this.store.data.prizes[mascotId]) return;
    const prize = PRIZE_MAP[mascotId];
    if (!prize) return;

    const mx = 42;
    const my = 42;
    const bob = Math.sin(this.time * 2.6) * 2.5;

    ctx.save();
    // Warm golden spotlight aura
    const aura = ctx.createRadialGradient(mx, my + bob, 6, mx, my + bob, 32);
    aura.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
    aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(mx, my + bob, 32, 0, Math.PI * 2); ctx.fill();

    // Medallion glass pedestal
    ctx.fillStyle = 'rgba(18, 13, 32, 0.86)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(mx, my + bob, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Prize Emoji
    ctx.font = '24px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(prize.emoji, mx, my + bob + 1);

    // Tiny "幸運物" tag underneath
    ctx.fillStyle = '#fde047';
    ctx.font = '800 9px system-ui, "Noto Sans TC", sans-serif';
    ctx.fillText('★幸運物', mx, my + bob + 28);
    ctx.restore();
  }

  _renderPlunger(ctx, e) {
    const topY = 648 + e.plungerCharge * 18;
    // Spring coils
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const coils = 6;
    for (let i = 0; i <= coils; i++) {
      const y = topY + 6 + (i / coils) * (692 - topY - 6);
      const x = 390 + (i % 2 === 0 ? -7 : 7);
      if (i === 0) ctx.moveTo(390, topY + 4);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Plunger head plate
    ctx.fillStyle = e.plungerCharge > 0.72 ? '#ef4444' : (e.plungerCharge > 0.35 ? '#facc15' : '#cbd5e1');
    ctx.fillRect(378, topY - 2, 24, 9);

    // Visual power bar on right wall while charging
    if (e.plungerCharge > 0.02) {
      const h = e.plungerCharge * 120;
      const g = ctx.createLinearGradient(0, 640, 0, 520);
      g.addColorStop(0, '#22c55e');
      g.addColorStop(0.55, '#facc15');
      g.addColorStop(1, '#ef4444');
      ctx.fillStyle = g;
      ctx.fillRect(409 - 5, 640 - h, 4, h);
    }
  }

  _renderBall(ctx, b, skin) {
    // Comet trail
    if (b.trail.length > 1) {
      for (let i = 0; i < b.trail.length; i++) {
        const pt = b.trail[i];
        const a = (1 - i / b.trail.length) * (skin === 'neon' ? 0.55 : 0.25);
        ctx.fillStyle = skin === 'neon'
          ? `rgba(192, 132, 252, ${a})`
          : (skin === 'gold' ? `rgba(251, 191, 36, ${a})` : `rgba(224, 242, 254, ${a})`);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, b.r * (1 - i * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    const grad = ctx.createRadialGradient(b.x - 3.5, b.y - 3.5, 1.5, b.x, b.y, b.r);
    if (skin === 'gold') {
      grad.addColorStop(0, '#fffbeb');
      grad.addColorStop(0.45, '#facc15');
      grad.addColorStop(1, '#92400e');
    } else if (skin === 'neon') {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#67e8f9');
      grad.addColorStop(1, '#a855f7');
    } else if (skin === 'chrome') {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#cbd5e1');
      grad.addColorStop(1, '#334155');
    } else {
      // Classic Taiwanese Glass Cat-Eye Marble (透明玻璃貓眼珠!)
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, `hsla(${b.hue}, 85%, 78%, 0.92)`);
      grad.addColorStop(1, `hsla(${(b.hue + 40) % 360}, 75%, 38%, 0.95)`);
    }
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();

    // Inner glass cat-eye swirl ribbon!
    if (skin === 'cateye') {
      ctx.strokeStyle = `hsla(${(b.hue + 140) % 360}, 95%, 60%, 0.85)`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(b.x - 5, b.y + 4);
      ctx.quadraticCurveTo(b.x, b.y - 2, b.x + 5, b.y - 4);
      ctx.stroke();
    }

    // Specular glass highlight
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath(); ctx.arc(b.x - 3.2, b.y - 3.2, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
