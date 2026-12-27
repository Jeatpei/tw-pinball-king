// js/store.js — 台灣夜市彈珠王 v2 存檔、彈珠皮膚、12 款懷舊夜市獎品（含專屬互動與機台幸運物！）

export const STORAGE_KEY = 'tw_pinball_king_v1';

export const MARBLE_SKINS = [
  { id: 'cateye',  name: '經典玻璃貓眼珠', icon: '🔮', cost: 0,   desc: '透明玻璃裡藏著彩虹緞帶，小時候柑仔店最經典！' },
  { id: 'chrome',  name: '街機鏡面鋼珠',   icon: '⚪', cost: 0,   desc: '沉甸甸高反光銀色鋼珠，撞擊音效最清脆！' },
  { id: 'gold',    name: '財神黃金彈珠',   icon: '🟡', cost: 60,  desc: '金光閃閃的招財彈珠，拉桿手感自帶好運氣！' },
  { id: 'neon',    name: '台北霓虹雷射珠', icon: '🟣', cost: 100, desc: '拖出青紫霓虹彗星尾光，不夜城街機模式絕配！' }
];

export const PRIZES = [
  { id: 'ramune',   emoji: '🍾', name: '古早味彈珠汽水',     cost: 15,  rarity: '經典', desc: '用力壓下瓶口玻璃珠「啵！」一聲冒泡，喝完還能拿裡面的彈珠！', interact: '啵！冰涼氣泡直衝腦門，手感瞬間清爽 +100%！' },
  { id: 'sausage',  emoji: '🌭', name: '炭烤大腸包小腸',     cost: 25,  rarity: '經典', desc: '現烤噴香台式香腸配蒜片，打彈珠贏香腸是最高榮譽！', interact: '滋滋滋～炭火香氣撲鼻，配一顆生蒜頭超對味！' },
  { id: 'malt',     emoji: '🍭', name: '手工梅子麥芽糖餅',   cost: 20,  rarity: '經典', desc: '兩片鹹餅乾夾著濃郁拉絲麥芽糖與酸梅，童年的甜蜜滋味。', interact: '咬下去牽絲啦～鹹甜酸梅味讓人回到國小放學後！' },
  { id: 'boba',     emoji: '🧋', name: '黑糖珍珠鮮奶茶',     cost: 30,  rarity: '人氣', desc: '逛夜市手上怎麼可以沒有一杯現煮黑糖珍奶！', interact: '咕嚕咕嚕～溫熱 Q 彈黑糖珍珠，邊喝邊打彈珠太享受！' },
  { id: 'pokebox',  emoji: '📦', name: '柑仔店懷舊戳戳樂',   cost: 45,  rarity: '人氣', desc: '每次戳破薄紙都充滿驚喜，裡面永遠藏著神秘小玩具。', interact: '啪！戳開一格——竟然戳到閃亮亮小貼紙和跳跳糖！' },
  { id: 'goldfish', emoji: '🐠', name: '夜市撈金魚小魚缸',   cost: 55,  rarity: '人氣', desc: '用紙網神手撈起來的幸運小金魚，帶回家陪你一起打彈珠！', interact: '小金魚對你吐了一串幸運泡泡：咕嚕咕嚕～' },
  { id: 'diabolo',  emoji: '🪀', name: '發光夜光扯鈴',       cost: 70,  rarity: '稀有', desc: '國小操場必備神技道具，轉越快彩虹 LED 越亮！', interact: '咻咻咻～神龍擺尾接螞蟻上樹，全場響起熱烈掌聲！' },
  { id: 'bear',     emoji: '🧸', name: '夜市巨無霸泰迪熊',   cost: 110, rarity: '稀有', desc: '掛在攤位最上排、全夜市小朋友眼睛發亮的夢想大獎！', interact: '軟綿綿巨無霸泰迪熊給你一個大大擁抱，路人都好羨慕！' },
  { id: 'maneki',   emoji: '🐱', name: '黃金招財貓公仔',     cost: 140, rarity: '史詩', desc: '擺在彈珠台旁邊一直招手，據說連莊機率會變高！', interact: '招財貓用力招了三下手：下一發進紅燈大獎啦！' },
  { id: 'famicom',  emoji: '🎮', name: '復古紅白機主機',     cost: 200, rarity: '史詩', desc: '傳奇 8-bit 掌中回憶，每個大男孩小時候的終極寶物！', interact: '吹一下卡帶插上去～響起熱血 8-bit 經典開機旋律！' },
  { id: 'lantern',  emoji: '🏮', name: '九份祈福金紅天燈',   cost: 260, rarity: '傳說', desc: '寫滿祝福緩緩升空的星光天燈，象徵夜市彈珠王的無上榮耀！', interact: '暖紅天燈閃耀祈福光芒：平安順心、休假愉快！' },
  { id: 'crown',    emoji: '👑', name: '台灣夜市彈珠王金盃', cost: 400, rarity: '傳說', desc: '制霸「古早味木台」與「台北不夜城街機」的終極傳奇冠軍獎盃！', interact: '全夜市廣播響起：恭喜傳奇彈珠王駕臨！' }
];

export const PRIZE_MAP = Object.fromEntries(PRIZES.map((p) => [p.id, p]));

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
      prizes: {},    // { prizeId: count }
      mascot: null,  // currently displayed lucky prize on pinball machine!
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
    const p = PRIZE_MAP[prizeId];
    if (!p) return { ok: false, reason: '找不到獎品' };
    if (this.data.tickets < p.cost) return { ok: false, reason: `獎品券不足（需要 🎟️ ${p.cost}）` };
    this.data.tickets -= p.cost;
    this.data.prizes[p.id] = (this.data.prizes[p.id] || 0) + 1;
    // Automatically display your newly redeemed prize on the pinball machine as your lucky mascot!
    this.data.mascot = p.id;
    this.save();
    return { ok: true, prize: p, count: this.data.prizes[p.id] };
  }

  setMascot(prizeId) {
    if (!prizeId || !this.data.prizes[prizeId]) return false;
    this.data.mascot = prizeId;
    this.save();
    return true;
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
