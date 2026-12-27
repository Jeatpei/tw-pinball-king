// js/store.js — 台灣夜市彈珠王存檔、彈珠皮膚與 12 款懷舊夜市獎品櫃

export const STORAGE_KEY = 'tw_pinball_king_v1';

export const MARBLE_SKINS = [
  { id: 'cateye',  name: '經典玻璃貓眼珠', icon: '🔮', cost: 0,   desc: '透明玻璃裡藏著彩虹緞帶，小時候柑仔店最經典！' },
  { id: 'chrome',  name: '街機鏡面鋼珠',   icon: '⚪', cost: 0,   desc: '沉甸甸高反光銀色鋼珠，撞擊音效最清脆！' },
  { id: 'gold',    name: '財神黃金彈珠',   icon: '🟡', cost: 60,  desc: '金光閃閃的招財彈珠，拉桿手感自帶好運氣！' },
  { id: 'neon',    name: '台北霓虹雷射珠', icon: '🟣', cost: 100, desc: '拖出青紫霓虹彗星尾光，不夜城街機模式絕配！' }
];

export const PRIZES = [
  { id: 'ramune',   emoji: '🍾', name: '古早味彈珠汽水',     cost: 15,  rarity: '經典', desc: '用力壓下瓶口玻璃珠「啵！」一聲冒泡，喝完還能拿裡面的彈珠！' },
  { id: 'sausage',  emoji: '🌭', name: '炭烤大腸包小腸',     cost: 25,  rarity: '經典', desc: '現烤噴香台式香腸配蒜片，打彈珠贏香腸是最高榮譽！' },
  { id: 'malt',     emoji: '🍭', name: '手工梅子麥芽糖餅',   cost: 20,  rarity: '經典', desc: '兩片鹹餅乾夾著濃郁拉絲麥芽糖與酸梅，童年的甜蜜滋味。' },
  { id: 'boba',     emoji: '🧋', name: '黑糖珍珠鮮奶茶',     cost: 30,  rarity: '人氣', desc: '逛夜市手上怎麼可以沒有一杯現煮黑糖珍奶！' },
  { id: 'pokebox',  emoji: '📦', name: '柑仔店懷舊戳戳樂',   cost: 45,  rarity: '人氣', desc: '每次戳破薄紙都充滿驚喜，裡面永遠藏著神秘小玩具。' },
  { id: 'goldfish', emoji: '🐠', name: '夜市撈金魚小魚缸',   cost: 55,  rarity: '人氣', desc: '用紙網神手撈起來的幸運小金魚，帶回家陪你一起打彈珠！' },
  { id: 'diabolo',  emoji: '🪀', name: '發光夜光扯鈴',       cost: 70,  rarity: '稀有', desc: '國小操場必備神技道具，轉越快彩虹 LED 越亮！' },
  { id: 'bear',     emoji: '🧸', name: '夜市巨無霸泰迪熊',   cost: 110, rarity: '稀有', desc: '掛在攤位最上排、全夜市小朋友眼睛發亮的夢想大獎！' },
  { id: 'maneki',   emoji: '🐱', name: '黃金招財貓公仔',     cost: 140, rarity: '史詩', desc: '擺在彈珠台旁邊一直招手，據說連莊機率會變高（心理作用也開心）！' },
  { id: 'famicom',  emoji: '🎮', name: '復古紅白機主機',     cost: 200, rarity: '史詩', desc: '傳奇 8-bit 掌中回憶，每個大男孩小時候的終極寶物！' },
  { id: 'lantern',  emoji: '🏮', name: '九份祈福金紅天燈',   cost: 260, rarity: '傳說', desc: '寫滿祝福緩緩升空的星光天燈，象徵夜市彈珠王的無上榮耀！' },
  { id: 'crown',    emoji: '👑', name: '台灣夜市彈珠王金盃', cost: 400, rarity: '傳說', desc: '制霸「古早味木台」與「台北不夜城街機」的終極傳奇冠軍獎盃！' }
];

export class PinballStore {
  constructor() {
    this.data = this._load();
  }

  _default() {
    return {
      marbles: 30,
      tickets: 25,
      bestArcade: 0,
      bestStreak: 0,
      totalShots: 0,
      totalWins: 0,
      skin: 'cateye',
      unlockedSkins: { cateye: true, chrome: true },
      prizes: {}, // { prizeId: count }
      muted: false
    };
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this._default();
      const d = JSON.parse(raw);
      return {
        ...this._default(),
        ...d,
        unlockedSkins: { cateye: true, chrome: true, ...(d.unlockedSkins || {}) },
        prizes: d.prizes || {}
      };
    } catch {
      return this._default();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {}
  }

  refillFreeMarbles() {
    if (this.data.marbles < 15) {
      this.data.marbles = 25;
      this.save();
      return true;
    }
    return false;
  }

  redeemPrize(prizeId) {
    const p = PRIZES.find((x) => x.id === prizeId);
    if (!p) return { ok: false, reason: '找不到獎品' };
    if (this.data.tickets < p.cost) return { ok: false, reason: `獎品券不足（需要 🎟️ ${p.cost}）` };
    this.data.tickets -= p.cost;
    this.data.prizes[p.id] = (this.data.prizes[p.id] || 0) + 1;
    this.save();
    return { ok: true, prize: p };
  }

  selectOrBuySkin(skinId) {
    const sk = MARBLE_SKINS.find((x) => x.id === skinId);
    if (!sk) return { ok: false };
    if (this.data.unlockedSkins[skinId]) {
      this.data.skin = skinId;
      this.save();
      return { ok: true, equipped: true, skin: sk };
    }
    if (this.data.tickets < sk.cost) return { ok: false, reason: `獎品券不足（需要 🎟️ ${sk.cost}）` };
    this.data.tickets -= sk.cost;
    this.data.unlockedSkins[skinId] = true;
    this.data.skin = skinId;
    this.save();
    return { ok: true, bought: true, skin: sk };
  }
}
