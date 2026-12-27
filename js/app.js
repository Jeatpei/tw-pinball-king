// js/app.js — 台灣夜市彈珠王主控制器（雙模式切換、多點觸控撥片、拖曳拉桿、鍵盤控制與夜市獎品櫃）

import { PinballStore, PRIZES, MARBLE_SKINS } from './store.js';
import { PinballAudio } from './sfx.js';
import { PinballEngine, BOARD_W, BOARD_H } from './tables.js';
import { PinballRenderer } from './renderer.js';

const canvas = document.getElementById('pinball-canvas');
const store = new PinballStore();
const sfx = new PinballAudio();
sfx.muted = !!store.data.muted;

const engine = new PinballEngine(store, sfx);
const renderer = new PinballRenderer(canvas, engine, store);

const el = {
  tabNm: document.getElementById('tab-nm'),
  tabArc: document.getElementById('tab-arc'),
  btnPrizes: document.getElementById('btn-prizes'),
  prizeCount: document.getElementById('prize-count'),
  btnMute: document.getElementById('btn-mute'),
  liveBanner: document.getElementById('live-banner'),

  nmStats: document.getElementById('nm-stats'),
  arcStats: document.getElementById('arc-stats'),
  valMarbles: document.getElementById('val-marbles'),
  valTickets: document.getElementById('val-tickets'),
  valStreak: document.getElementById('val-streak'),
  valScore: document.getElementById('val-score'),
  valBalls: document.getElementById('val-balls'),
  valBest: document.getElementById('val-best'),

  nmControls: document.getElementById('nm-controls'),
  arcControls: document.getElementById('arc-controls'),
  betPills: document.getElementById('bet-pills'),
  btnNmLaunch: document.getElementById('btn-nm-launch'),
  btnBurst5: document.getElementById('btn-burst5'),

  btnFlipLeft: document.getElementById('btn-flip-left'),
  btnFlipRight: document.getElementById('btn-flip-right'),
  btnArcLaunch: document.getElementById('btn-arc-launch'),
  btnNudge: document.getElementById('btn-nudge'),
  btnArcRestart: document.getElementById('btn-arc-restart'),
  tipsText: document.getElementById('tips-text'),

  prizeModal: document.getElementById('prize-modal'),
  btnClosePrizes: document.getElementById('btn-close-prizes'),
  modalTickets: document.getElementById('modal-tickets'),
  modalMarbles: document.getElementById('modal-marbles'),
  ptabPrizes: document.getElementById('ptab-prizes'),
  ptabSkins: document.getElementById('ptab-skins'),
  btnFreeRefill: document.getElementById('btn-free-refill'),
  modalStatsNote: document.getElementById('modal-stats-note')
};

function setBanner(msg) {
  el.liveBanner.textContent = msg;
}

engine.onBanner = setBanner;
engine.onStateChange = syncUI;

function syncUI() {
  const isArc = engine.mode === 'arcade';
  document.body.classList.toggle('mode-arcade', isArc);

  el.tabNm.classList.toggle('active', !isArc);
  el.tabArc.classList.toggle('active', isArc);
  el.nmStats.hidden = isArc;
  el.arcStats.hidden = !isArc;
  el.nmControls.hidden = isArc;
  el.arcControls.hidden = !isArc;

  el.valMarbles.textContent = store.data.marbles;
  el.valTickets.textContent = store.data.tickets;
  el.valStreak.textContent = engine.streak;

  el.valScore.textContent = engine.arcadeScore.toLocaleString();
  el.valBalls.textContent = engine.arcadeBallsLeft;
  el.valBest.textContent = store.data.bestArcade.toLocaleString();

  const ownedPrizes = Object.keys(store.data.prizes || {}).length;
  el.prizeCount.textContent = `${ownedPrizes}/${PRIZES.length}`;
  el.btnMute.textContent = sfx.muted ? '🔇' : '🔊';

  el.betPills.querySelectorAll('.bet-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.bet) === engine.bet);
  });

  el.tipsText.innerHTML = isArc
    ? '🌃 <b>台北不夜城街機</b>：用左／右撥片（鍵盤 Z、/ 或方向鍵）猛敲「🧋🗼🏮」霓虹撞柱，點亮左側「台・灣・夜・市」4 個目標立刻觸發<b>🔥 三球狂熱 2× 爆發</b>！每 400 分自動送 1 張夜市獎品券！'
    : '🪵 <b>夜市古早味木台</b>：押注 1~3 顆彈珠，按住「蓄力發射」控制力道，打進亮燈槽就吐珠翻倍＋拿獎品券！按「⚡ 五連發」狂射超爽，快去「🎁 獎品櫃」換彈珠汽水、大香腸跟紅白機！';
}

// Mode Switch Tabs
[el.tabNm, el.tabArc].forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.setMode(btn.dataset.mode);
    setBanner(
      btn.dataset.mode === 'arcade'
        ? '🌃 台北不夜城街機啟動！拉桿發射，點亮「台灣夜市」觸發三球狂熱！'
        : '🪵 歡迎回到古早味夜市木台！按住「蓄力發射」瞄準亮燈倍數槽！'
    );
    syncUI();
  });
});

// Bet Buttons (Night Market)
el.betPills.querySelectorAll('.bet-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.setBet(Number(btn.dataset.bet));
    setBanner(`🪵 已切換押注 ${engine.bet} 顆彈珠，亮燈倍數槽已重新洗牌！`);
    syncUI();
  });
});

// Shared Plunger Charge / Release Helper
function beginCharge(e) {
  if (e) e.preventDefault();
  if (engine.mode === 'arcade' && engine.arcadeOver) {
    engine.startNewArcadeGame();
  }
  engine.plungerHolding = true;
}

function endCharge(e) {
  if (e) e.preventDefault();
  if (!engine.plungerHolding) return;
  engine.plungerHolding = false;
  const p = Math.max(0.45, engine.plungerCharge);
  engine.plungerCharge = 0;
  engine.launchBall(p);
}

// Plunger Buttons (Mouse + Multi-touch safe)
for (const btn of [el.btnNmLaunch, el.btnArcLaunch]) {
  btn.addEventListener('pointerdown', beginCharge);
  btn.addEventListener('pointerup', endCharge);
  btn.addEventListener('pointercancel', endCharge);
  btn.addEventListener('pointerleave', (e) => {
    if (e.buttons === 0 && engine.plungerHolding) endCharge(e);
  });
}

el.btnBurst5.addEventListener('click', () => {
  engine.triggerBurst5();
  setBanner('⚡ 夜市五連發全開！聽那清脆的撞釘聲吧！');
});

// Arcade Flipper Touch/Pointer Controls (Multi-touch independent!)
function bindFlipperBtn(btn, side) {
  const down = (e) => {
    e.preventDefault();
    btn.classList.add('pressed');
    engine.setFlipper(side, true);
  };
  const up = (e) => {
    if (e) e.preventDefault();
    btn.classList.remove('pressed');
    engine.setFlipper(side, false);
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
}
bindFlipperBtn(el.btnFlipLeft, 'left');
bindFlipperBtn(el.btnFlipRight, 'right');

el.btnNudge.addEventListener('click', () => engine.nudgeTable());
el.btnArcRestart.addEventListener('click', () => {
  engine.startNewArcadeGame();
  setBanner('🌃 新的一局開始！按住「🚀 發射」射出第 1 顆鋼珠！');
});

// Direct Canvas Interaction: Drag plunger on right lane OR tap left/right half in Arcade mode!
let canvasDragPlunger = false;
let canvasDragStartY = 0;
let canvasFlipSide = null;

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const bx = ((e.clientX - rect.left) / rect.width) * BOARD_W;
  const by = ((e.clientY - rect.top) / rect.height) * BOARD_H;

  // Touching shooter lane charges plunger directly!
  if (bx >= 362 && by >= 440) {
    canvasDragPlunger = true;
    canvasDragStartY = e.clientY;
    engine.plungerCharge = 0.25;
    return;
  }
  if (engine.mode === 'arcade') {
    canvasFlipSide = bx < BOARD_W * 0.48 ? 'left' : 'right';
    engine.setFlipper(canvasFlipSide, true);
  } else {
    // Tapping wooden board in Night Market mode starts charging plunger smoothly
    beginCharge(e);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!canvasDragPlunger) return;
  const dy = Math.max(0, e.clientY - canvasDragStartY);
  engine.plungerCharge = Math.min(1, 0.2 + dy / 90);
});

window.addEventListener('pointerup', (e) => {
  if (canvasDragPlunger) {
    canvasDragPlunger = false;
    const p = Math.max(0.45, engine.plungerCharge);
    engine.plungerCharge = 0;
    engine.launchBall(p);
  }
  if (canvasFlipSide) {
    engine.setFlipper(canvasFlipSide, false);
    canvasFlipSide = null;
  }
  if (engine.plungerHolding) endCharge(e);
});

// Keyboard Controls (Desktop!)
window.addEventListener('keydown', (e) => {
  if (!el.prizeModal.hidden) return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyZ' || e.code === 'KeyA') {
    engine.setFlipper('left', true);
    el.btnFlipLeft.classList.add('pressed');
  } else if (e.code === 'ArrowRight' || e.code === 'Slash' || e.code === 'KeyD') {
    engine.setFlipper('right', true);
    el.btnFlipRight.classList.add('pressed');
  } else if (e.code === 'Space' || e.code === 'ArrowDown') {
    e.preventDefault();
    if (!engine.plungerHolding) beginCharge();
  } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    engine.nudgeTable();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyZ' || e.code === 'KeyA') {
    engine.setFlipper('left', false);
    el.btnFlipLeft.classList.remove('pressed');
  } else if (e.code === 'ArrowRight' || e.code === 'Slash' || e.code === 'KeyD') {
    engine.setFlipper('right', false);
    el.btnFlipRight.classList.remove('pressed');
  } else if (e.code === 'Space' || e.code === 'ArrowDown') {
    endCharge();
  }
});

el.btnMute.addEventListener('click', () => {
  sfx.muted = !sfx.muted;
  store.data.muted = sfx.muted;
  store.save();
  syncUI();
});

// =========================================================
// Night Market Prize Cabinet & Marble Skins Modal
// =========================================================
let activePrizeTab = 'prizes';

function renderPrizeModal() {
  el.modalTickets.textContent = store.data.tickets;
  el.modalMarbles.textContent = store.data.marbles;
  el.modalStatsNote.textContent = `累計發射 ${store.data.totalShots} 球・中獎 ${store.data.totalWins} 次・最高連莊 ${store.data.bestStreak}`;

  el.ptabPrizes.innerHTML = PRIZES.map((p) => {
    const cnt = (store.data.prizes && store.data.prizes[p.id]) || 0;
    return `
      <div class="prize-card ${cnt > 0 ? 'owned' : ''}">
        <div>
          <div class="pc-top">
            <span class="pc-ico">${p.emoji}</span>
            <div class="pc-name">${p.name}</div>
          </div>
          <p class="pc-desc" style="margin-top:5px;">${p.desc}</p>
        </div>
        <div class="pc-foot">
          <span style="font-size:0.74rem; color:#a7f3d0;">${cnt > 0 ? `已收藏 ×${cnt}` : p.rarity}</span>
          <button class="btn btn-gold btn-sm" data-redeem="${p.id}" type="button">🎟️ ${p.cost} 兌換</button>
        </div>
      </div>
    `;
  }).join('');

  el.ptabPrizes.querySelectorAll('[data-redeem]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = store.redeemPrize(btn.dataset.redeem);
      if (res.ok) {
        sfx.playWinCascade(6);
        setBanner(`🎁 恭喜兌換「${res.prize.emoji} ${res.prize.name}」！已收進夜市獎品櫃！`);
        renderPrizeModal();
        syncUI();
      } else {
        setBanner(res.reason);
      }
    });
  });

  el.ptabSkins.innerHTML = MARBLE_SKINS.map((sk) => {
    const unlocked = !!store.data.unlockedSkins[sk.id];
    const active = store.data.skin === sk.id;
    const btnText = active ? '✅ 使用中' : (unlocked ? '套用外觀' : `🎟️ ${sk.cost} 解鎖`);
    return `
      <div class="prize-card ${active ? 'owned' : ''}">
        <div>
          <div class="pc-top">
            <span class="pc-ico">${sk.icon}</span>
            <div class="pc-name">${sk.name}</div>
          </div>
          <p class="pc-desc" style="margin-top:5px;">${sk.desc}</p>
        </div>
        <div class="pc-foot">
          <span style="font-size:0.74rem; color:#bae6fd;">${unlocked ? '已擁有' : '未解鎖'}</span>
          <button class="btn ${active ? '' : 'btn-gold'} btn-sm" data-skin="${sk.id}" type="button">${btnText}</button>
        </div>
      </div>
    `;
  }).join('');

  el.ptabSkins.querySelectorAll('[data-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = store.selectOrBuySkin(btn.dataset.skin);
      if (res.ok) {
        sfx.playTargetHit(4);
        setBanner(`🔮 已切換彈珠外觀：「${res.skin.name}」！`);
        renderPrizeModal();
        syncUI();
      } else if (res.reason) {
        setBanner(res.reason);
      }
    });
  });
}

document.querySelectorAll('.modal-tab[data-ptab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    activePrizeTab = btn.dataset.ptab;
    document.querySelectorAll('.modal-tab[data-ptab]').forEach((b) => b.classList.toggle('active', b === btn));
    el.ptabPrizes.hidden = activePrizeTab !== 'prizes';
    el.ptabSkins.hidden = activePrizeTab !== 'skins';
  });
});

el.btnPrizes.addEventListener('click', () => {
  renderPrizeModal();
  el.prizeModal.hidden = false;
});
el.btnClosePrizes.addEventListener('click', () => { el.prizeModal.hidden = true; });
el.prizeModal.addEventListener('click', (e) => {
  if (e.target === el.prizeModal) el.prizeModal.hidden = true;
});

el.btnFreeRefill.addEventListener('click', () => {
  if (store.refillFreeMarbles()) {
    sfx.playWinCascade(5);
    setBanner('🎁 老闆免費補送 25 顆彈珠！繼續挑戰連莊！');
    renderPrizeModal();
    syncUI();
  } else {
    setBanner('🔮 你目前還有 15 顆以上彈珠，用完再來免費領喔！');
  }
});

// =========================================================
// Main 60fps Loop
// =========================================================
let lastNow = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
  lastNow = now;
  engine.update(dt);
  renderer.render(dt);
  requestAnimationFrame(loop);
}

window.addEventListener('resize', () => renderer.resize());
syncUI();
renderer.resize();
requestAnimationFrame(loop);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
