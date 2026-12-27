// js/app.js — 台灣夜市彈珠王 v2 主控制器（雙模式＋主畫面戰利品架＋機台幸運物＋獎品開箱互動特寫！）

import { PinballStore, PRIZES, PRIZE_MAP, MARBLE_SKINS } from './store.js';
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

  trophyShelf: document.getElementById('trophy-shelf'),
  tipsText: document.getElementById('tips-text'),

  prizeModal: document.getElementById('prize-modal'),
  btnClosePrizes: document.getElementById('btn-close-prizes'),
  modalTickets: document.getElementById('modal-tickets'),
  modalMarbles: document.getElementById('modal-marbles'),
  ownedTabCount: document.getElementById('owned-tab-count'),
  ptabPrizes: document.getElementById('ptab-prizes'),
  ptabOwned: document.getElementById('ptab-owned'),
  ptabSkins: document.getElementById('ptab-skins'),
  btnFreeRefill: document.getElementById('btn-free-refill'),
  modalStatsNote: document.getElementById('modal-stats-note'),

  unboxModal: document.getElementById('unbox-modal'),
  btnCloseUnbox: document.getElementById('btn-close-unbox'),
  unboxTitle: document.getElementById('unbox-title'),
  unboxStage: document.getElementById('unbox-stage'),
  unboxRarity: document.getElementById('unbox-rarity'),
  unboxName: document.getElementById('unbox-name'),
  unboxDesc: document.getElementById('unbox-desc'),
  unboxInteractMsg: document.getElementById('unbox-interact-msg'),
  btnUnboxPlay: document.getElementById('btn-unbox-play'),
  btnUnboxMascot: document.getElementById('btn-unbox-mascot')
};

function setBanner(msg) {
  el.liveBanner.textContent = msg;
}

engine.onBanner = setBanner;
engine.onStateChange = syncUI;

// Render always-visible main-screen Trophy Showcase Shelf!
function renderTrophyShelf() {
  const owned = PRIZES.filter((p) => (store.data.prizes[p.id] || 0) > 0);
  if (owned.length === 0) {
    el.trophyShelf.innerHTML = `<span class="shelf-empty">還沒換獎品喔～點右上角「🎁 獎品櫃」用獎品券兌換，就會直接擺在這裡跟彈珠台左上角！</span>`;
    return;
  }
  el.trophyShelf.innerHTML = owned.map((p) => {
    const cnt = store.data.prizes[p.id];
    const isMascot = store.data.mascot === p.id;
    return `
      <button class="trophy-chip ${isMascot ? 'is-mascot' : ''}" data-inspect-prize="${p.id}" type="button" title="點擊鑑賞把玩「${p.name}」">
        <span>${p.emoji}</span>
        <span>${p.name.slice(0, 4)}</span>
        <span style="opacity:0.8;">×${cnt}</span>
        ${isMascot ? '<span>⭐</span>' : ''}
      </button>
    `;
  }).join('');

  el.trophyShelf.querySelectorAll('[data-inspect-prize]').forEach((btn) => {
    btn.addEventListener('click', () => openUnboxModal(btn.dataset.inspectPrize, false));
  });
}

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
  el.ownedTabCount.textContent = ownedPrizes;
  el.btnMute.textContent = sfx.muted ? '🔇' : '🔊';

  el.betPills.querySelectorAll('.bet-btn').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.bet) === engine.bet);
  });

  renderTrophyShelf();

  el.tipsText.innerHTML = isArc
    ? '🌃 <b>台北不夜城街機</b>：用左／右撥片（鍵盤 Z、/ 或方向鍵）猛敲「🧋🗼🏮」霓虹撞柱，點亮左側「台・灣・夜・市」觸發<b>🔥 三球狂熱 2×</b>！換到的戰利品會直接亮在左上角陪你衝分！'
    : '🪵 <b>夜市古早味木台</b>：押注 1~3 顆彈珠，按住「蓄力發射」瞄準亮燈槽！換到的獎品會立刻出現在「🏆 我的夜市戰利品架」與彈珠台左上角，點它還能把玩互動喔！';
}

// =========================================================
// Prize Unbox & Interactive Spotlight Modal
// =========================================================
let currentUnboxPrizeId = null;

function openUnboxModal(prizeId, isFreshRedeem = false) {
  const prize = PRIZE_MAP[prizeId];
  if (!prize) return;
  currentUnboxPrizeId = prizeId;
  const cnt = store.data.prizes[prizeId] || 1;
  const isMascot = store.data.mascot === prizeId;

  el.unboxTitle.textContent = isFreshRedeem ? '🎉 兌換成功！恭喜帶回家！' : '🏆 夜市戰利品特寫鑑賞';
  el.unboxStage.textContent = prize.emoji;
  el.unboxRarity.textContent = `${prize.rarity}・已收藏 ×${cnt}`;
  el.unboxName.textContent = prize.name;
  el.unboxDesc.textContent = prize.desc;
  el.unboxInteractMsg.hidden = !isFreshRedeem;
  el.unboxInteractMsg.textContent = isFreshRedeem ? `⭐ 已自動擺上彈珠台左上角當你的幸運守護神！\n${prize.interact}` : '';
  el.btnUnboxMascot.textContent = isMascot ? '⭐ 目前正擺在彈珠台上！' : '⭐ 擺上彈珠台當幸運物';
  el.unboxModal.hidden = false;

  // Trigger joyful bounce
  el.unboxStage.classList.remove('bounce');
  void el.unboxStage.offsetWidth;
  el.unboxStage.classList.add('bounce');
  setTimeout(() => el.unboxStage.classList.remove('bounce'), 260);
}

el.btnUnboxPlay.addEventListener('click', () => {
  const prize = PRIZE_MAP[currentUnboxPrizeId];
  if (!prize) return;
  sfx.playPopBumper(5);
  el.unboxInteractMsg.textContent = `${prize.emoji} ${prize.interact}`;
  el.unboxInteractMsg.hidden = false;
  el.unboxStage.classList.add('bounce');
  setTimeout(() => el.unboxStage.classList.remove('bounce'), 220);
});

el.btnUnboxMascot.addEventListener('click', () => {
  if (!currentUnboxPrizeId) return;
  store.setMascot(currentUnboxPrizeId);
  const prize = PRIZE_MAP[currentUnboxPrizeId];
  sfx.playTargetHit(4);
  el.btnUnboxMascot.textContent = '⭐ 目前正擺在彈珠台上！';
  setBanner(`⭐ 已把「${prize.emoji} ${prize.name}」擺在彈珠台左上角陪你打珠！`);
  syncUI();
  if (!el.prizeModal.hidden) renderPrizeModal();
});

el.btnCloseUnbox.addEventListener('click', () => { el.unboxModal.hidden = true; });
el.unboxModal.addEventListener('click', (e) => {
  if (e.target === el.unboxModal) el.unboxModal.hidden = true;
});

// =========================================================
// Mode Switch & Controls
// =========================================================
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

el.betPills.querySelectorAll('.bet-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.setBet(Number(btn.dataset.bet));
    setBanner(`🪵 已切換押注 ${engine.bet} 顆彈珠，亮燈倍數槽已重新洗牌！`);
    syncUI();
  });
});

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

// Direct Canvas Interaction: Click top-left Lucky Mascot to play with it, drag plunger, or tap flippers!
let canvasDragPlunger = false;
let canvasDragStartY = 0;
let canvasFlipSide = null;

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const bx = ((e.clientX - rect.left) / rect.width) * BOARD_W;
  const by = ((e.clientY - rect.top) / rect.height) * BOARD_H;

  // Clicking the glowing Lucky Mascot on the top-left corner opens its interactive spotlight!
  if (store.data.mascot && store.data.prizes[store.data.mascot] && Math.hypot(bx - 42, by - 42) <= 28) {
    openUnboxModal(store.data.mascot, false);
    return;
  }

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

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (!el.prizeModal.hidden || !el.unboxModal.hidden) return;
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
// Night Market Prize Cabinet & My Collection Shelf Modal
// =========================================================
let activePrizeTab = 'prizes';

function renderPrizeModal() {
  el.modalTickets.textContent = store.data.tickets;
  el.modalMarbles.textContent = store.data.marbles;
  el.modalStatsNote.textContent = `累計發射 ${store.data.totalShots} 球・中獎 ${store.data.totalWins} 次・最高連莊 ${store.data.bestStreak}`;

  // Tab 1: Redeem Shop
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
          <div style="display:flex; gap:5px;">
            ${cnt > 0 ? `<button class="btn btn-sm" data-view-prize="${p.id}" type="button">👀 鑑賞</button>` : ''}
            <button class="btn btn-gold btn-sm" data-redeem="${p.id}" type="button">🎟️ ${p.cost} 兌換</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  el.ptabPrizes.querySelectorAll('[data-redeem]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = store.redeemPrize(btn.dataset.redeem);
      if (res.ok) {
        sfx.playWinCascade(6);
        setBanner(`🎁 恭喜兌換「${res.prize.emoji} ${res.prize.name}」！已擺上主畫面戰利品架與彈珠台！`);
        renderPrizeModal();
        syncUI();
        // Immediately pop celebratory Unbox Spotlight so user clearly sees & plays with their new prize!
        openUnboxModal(res.prize.id, true);
      } else {
        setBanner(res.reason);
      }
    });
  });

  el.ptabPrizes.querySelectorAll('[data-view-prize]').forEach((btn) => {
    btn.addEventListener('click', () => openUnboxModal(btn.dataset.viewPrize, false));
  });

  // Tab 2: My Collected Trophy Showcase!
  const ownedList = PRIZES.filter((p) => (store.data.prizes[p.id] || 0) > 0);
  if (ownedList.length === 0) {
    el.ptabOwned.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:24px 10px; color:#cbd5e1; font-size:0.88rem;">還沒有收藏任何戰利品喔！快切換到「🛒 兌換夜市獎品」用獎品券換第一個禮物吧！</div>`;
  } else {
    el.ptabOwned.innerHTML = ownedList.map((p) => {
      const cnt = store.data.prizes[p.id];
      const isMascot = store.data.mascot === p.id;
      return `
        <div class="prize-card owned">
          <div>
            <div class="pc-top">
              <span class="pc-ico">${p.emoji}</span>
              <div class="pc-name">${p.name} <small style="color:#fde047;">×${cnt}</small></div>
            </div>
            <p class="pc-desc" style="margin-top:5px;">${p.desc}</p>
          </div>
          <div class="pc-foot">
            <button class="btn btn-sm" data-view-owned="${p.id}" type="button">✨ 把玩鑑賞</button>
            <button class="btn ${isMascot ? '' : 'btn-gold'} btn-sm" data-pin-mascot="${p.id}" type="button">
              ${isMascot ? '⭐ 已擺機台' : '⭐ 擺上彈珠台'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    el.ptabOwned.querySelectorAll('[data-view-owned]').forEach((btn) => {
      btn.addEventListener('click', () => openUnboxModal(btn.dataset.viewOwned, false));
    });
    el.ptabOwned.querySelectorAll('[data-pin-mascot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setMascot(btn.dataset.pinMascot);
        const p = PRIZE_MAP[btn.dataset.pinMascot];
        sfx.playTargetHit(4);
        setBanner(`⭐ 已將「${p.emoji} ${p.name}」擺在彈珠台左上角當幸運物！`);
        renderPrizeModal();
        syncUI();
      });
    });
  }

  // Tab 3: Marble Skins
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
    el.ptabOwned.hidden = activePrizeTab !== 'owned';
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
