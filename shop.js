// ============================================================================
// shop.js - ホーム画面限定「💎 エメラルド表示 ＆ ポム&リルのショップ」
// 毎日 9:00 / 21:00 にアイコン＋資源セットを2個ずつ追加（最大8個）
// ============================================================================
(function installEmeraldShopSystem() {
  if (window._emeraldShopSystemInstalled) return;
  window._emeraldShopSystemInstalled = true;

  const EMERALD_STORAGE_KEY = "shadowBrawl_emeraldWallet_v1";
  const AWARD_STORAGE_BASE = "shadowBrawl_darkAwardState_v1";
  const POM_LIL_STORAGE_BASE = "shadowBrawl_pomLilShop_v1";

  const MAX_OFFERS = 8;
  const OFFERS_PER_SLOT = 2;

  // セット候補（アイコンID・価格・タグ・付属コイン）
  const ICON_SHOP_POOL = [
    { iconId: "px_dark_star",   price: 90, coins: 2000, tag: "NEMESIS" },
    { iconId: "px_nemesis_eye", price: 85, coins: 1800, tag: "NEMESIS" },
    { iconId: "px_galaxy",      price: 70, coins: 1500, tag: "ULTIMATE" },
    { iconId: "px_crown",       price: 55, coins: 1200, tag: "LEGENDARY" },
    { iconId: "px_dragon",      price: 55, coins: 1200, tag: "LEGENDARY" },
    { iconId: "px_trophy",      price: 50, coins: 1000, tag: "LEGENDARY" },
    { iconId: "px_ghost",       price: 35, coins: 800,  tag: "EPIC" },
    { iconId: "px_ramen_neon",  price: 35, coins: 800,  tag: "EPIC" },
    { iconId: "px_octopus",     price: 30, coins: 700,  tag: "EPIC" },
    { iconId: "px_fuji",        price: 25, coins: 500,  tag: "RARE" },
    { iconId: "px_snork_slime", price: 25, coins: 500,  tag: "RARE" },
    { iconId: "px_whale",       price: 20, coins: 400,  tag: "RARE" }
  ];

  function getCurrentUid() {
    if (window.currentUser && window.currentUser.uid) return String(window.currentUser.uid);
    if (window.firebase && firebase.auth && firebase.auth().currentUser) {
      return String(firebase.auth().currentUser.uid);
    }
    return "guest";
  }

  function getEmeraldKey() {
    return `${EMERALD_STORAGE_KEY}_${getCurrentUid()}`;
  }

  function getAwardStateKey() {
    const uid = getCurrentUid();
    return uid === "guest" ? AWARD_STORAGE_BASE : `${AWARD_STORAGE_BASE}_${uid}`;
  }

  function getPomLilKey() {
    return `${POM_LIL_STORAGE_BASE}_${getCurrentUid()}`;
  }

  function getEmeraldBalance() {
    try {
      const raw = localStorage.getItem(getEmeraldKey());
      if (raw === null) {
        localStorage.setItem(getEmeraldKey(), "150");
        return 150;
      }
      const val = parseInt(raw, 10);
      return Number.isFinite(val) ? Math.max(0, val) : 150;
    } catch (e) {
      return 150;
    }
  }

  function setEmeraldBalance(amount) {
    const safeVal = Math.max(0, Math.floor(Number(amount) || 0));
    try {
      localStorage.setItem(getEmeraldKey(), String(safeVal));
    } catch (e) {}
    updateEmeraldBadgeUI();
  }

  window.addEmeraldBalance = function(delta) {
    const cur = getEmeraldBalance();
    setEmeraldBalance(cur + (Number(delta) || 0));
    return getEmeraldBalance();
  };

  function addCoinsToPlayer(amount) {
    const add = Math.max(0, Math.floor(Number(amount) || 0));
    if (add <= 0) return;
    if (typeof window.addCoins === "function") {
      window.addCoins(add);
      return;
    }
    if (window.playerStats && typeof window.playerStats.coins === "number") {
      window.playerStats.coins += add;
    } else if (typeof playerStats !== "undefined" && typeof playerStats.coins === "number") {
      playerStats.coins += add;
    } else {
      // コイン用の共通保存先がない場合はローカルに記録
      const k = `shadowBrawl_coins_${getCurrentUid()}`;
      const cur = parseInt(localStorage.getItem(k) || "0", 10) || 0;
      localStorage.setItem(k, String(cur + add));
    }
  }

  function loadAwardStateData() {
    try {
      const raw = localStorage.getItem(getAwardStateKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (!Array.isArray(parsed.unlockedIconIds)) parsed.unlockedIconIds = [];
          return parsed;
        }
      }
    } catch (e) {}
    return { pendingAwards: 0, peakMilestones: {}, unlockedIconIds: [], equippedIconId: "" };
  }

  function saveAwardStateData(data) {
    try {
      localStorage.setItem(getAwardStateKey(), JSON.stringify(data));
    } catch (e) {}
  }

  // --------------------------------------------------------------------------
  // ポム&リルのショップ：9:00 / 21:00 更新スロット＆在庫管理
  // --------------------------------------------------------------------------
  function getCurrentSlotId(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const h = date.getHours();

    if (h >= 21) return `${y}-${m}-${d}_21`;
    if (h >= 9)  return `${y}-${m}-${d}_09`;

    const prev = new Date(date);
    prev.setDate(prev.getDate() - 1);
    const py = prev.getFullYear();
    const pm = String(prev.getMonth() + 1).padStart(2, "0");
    const pd = String(prev.getDate()).padStart(2, "0");
    return `${py}-${pm}-${pd}_21`;
  }

  function getNextRefreshDate(now = new Date()) {
    const next = new Date(now);
    next.setSeconds(0, 0);
    const h = now.getHours();
    if (h < 9) {
      next.setHours(9, 0, 0, 0);
    } else if (h < 21) {
      next.setHours(21, 0, 0, 0);
    } else {
      next.setDate(next.getDate() + 1);
      next.setHours(9, 0, 0, 0);
    }
    return next;
  }

  function formatCountdown(ms) {
    if (ms <= 0) return "まもなく更新";
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h}時間${String(m).padStart(2, "0")}分${String(s).padStart(2, "0")}秒`;
  }

  function loadPomLilState() {
    try {
      const raw = localStorage.getItem(getPomLilKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (!Array.isArray(parsed.offers)) parsed.offers = [];
          return parsed;
        }
      }
    } catch (e) {}
    return { lastSlot: null, offers: [] };
  }

  function savePomLilState(state) {
    try {
      localStorage.setItem(getPomLilKey(), JSON.stringify(state));
    } catch (e) {}
  }

  function syncPomLilOffers() {
    const awardData = loadAwardStateData();
    const unlockedSet = new Set(awardData.unlockedIconIds || []);
    const state = loadPomLilState();
    const currentSlot = getCurrentSlotId();

    // 所持済みアイコンは店頭から除外
    state.offers = state.offers.filter((of) => !unlockedSet.has(of.iconId));

    // 9:00 または 21:00 の新しいスロットになったら2個追加（最大8個）
    if (state.lastSlot !== currentSlot) {
      const listedSet = new Set(state.offers.map((of) => of.iconId));
      let candidates = ICON_SHOP_POOL.filter(
        (item) => !unlockedSet.has(item.iconId) && !listedSet.has(item.iconId)
      );

      // シャッフル
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }

      const newOffers = candidates.slice(0, OFFERS_PER_SLOT).map((item) => ({
        offerId: `${item.iconId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        iconId: item.iconId,
        price: item.price,
        coins: item.coins,
        tag: item.tag
      }));

      state.offers = [...newOffers, ...state.offers].slice(0, MAX_OFFERS);
      state.lastSlot = currentSlot;
      savePomLilState(state);
    } else {
      savePomLilState(state);
    }

    return state.offers;
  }

  // --------------------------------------------------------------------------
  // ホーム画面（ロビー）の表示判定とHUD配置
  // --------------------------------------------------------------------------
  function isHomeLobbyVisible() {
    if (window.gameState && (window.gameState.isPlaying || window.gameState.inMatch)) {
      return false;
    }
    const gameScreen = document.getElementById("gameScreen") || document.getElementById("battleScreen");
    if (gameScreen) {
      const gst = window.getComputedStyle(gameScreen);
      if (gst.display !== "none" && gst.visibility !== "hidden") {
        return false;
      }
    }

    const allButtons = document.querySelectorAll("button, div");
    for (let i = 0; i < allButtons.length; i++) {
      const el = allButtons[i];
      if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn" || el.id === "bsHomeEmeraldBadge") continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (txt.length > 30) continue;
      if (txt.includes("PLAY") || txt.includes("キャラ選択") || txt.includes("バックパック")) {
        const st = window.getComputedStyle(el);
        if (st.display !== "none" && st.visibility !== "hidden" && parseFloat(st.opacity || "1") > 0) {
          const r = el.getBoundingClientRect();
          if (r.width > 20 && r.height > 20) return true;
        }
      }
    }
    return false;
  }

  function findBackpackButton() {
    return (
      document.getElementById("darkAwardBackpackBtn") ||
      document.getElementById("bsBackpackBtn") ||
      Array.from(document.querySelectorAll("button, div")).find((el) => {
        if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn") return false;
        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        const r = el.getBoundingClientRect();
        return (txt.includes("バックパック") || txt.includes("🎒")) && txt.length <= 24 && r.width >= 50 && r.width <= 140 && r.height >= 50;
      })
    );
  }

  function ensureEmeraldHudBadge() {
    let badge = document.getElementById("bsHomeEmeraldBadge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "bsHomeEmeraldBadge";
      badge.style.cssText = `
        position: fixed;
        top: 16px;
        right: 268px;
        z-index: 9800;
        display: flex;
        align-items: center;
        gap: 6px;
        background: linear-gradient(180deg, #1e293b 0%, #090d16 100%);
        border: 2px solid #10b981;
        box-shadow: 0 3px 0 #064e3b, 0 0 12px rgba(16, 185, 129, 0.45);
        border-radius: 12px;
        padding: 6px 13px;
        color: #ffffff;
        font-weight: 900;
        font-size: 14px;
        user-select: none;
        pointer-events: auto;
        cursor: pointer;
      `;
      badge.addEventListener("click", () => window.openEmeraldShopModal());
      document.body.appendChild(badge);
    }

    const profCard =
      document.getElementById("bsCustomProfileCornerBadge") ||
      document.getElementById("playerProfileBadge") ||
      Array.from(document.querySelectorAll("div, button")).find((el) => {
        if (!el || el.id === "bsHomeEmeraldBadge" || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn") return false;
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.top < 40 && r.right > window.innerWidth - 40 && r.width > 120 && r.width < 280;
      });

    if (profCard) {
      const pr = profCard.getBoundingClientRect();
      if (pr.left > 120) {
        badge.style.right = `${Math.round(window.innerWidth - pr.left + 12)}px`;
        badge.style.top = `${Math.max(12, Math.round(pr.top + (pr.height - 34) / 2))}px`;
      }
    }

    updateEmeraldBadgeUI();
    return badge;
  }

  function updateEmeraldBadgeUI() {
    const badge = document.getElementById("bsHomeEmeraldBadge");
    if (!badge) return;
    const bal = getEmeraldBalance();
    badge.innerHTML = `
      <span style="font-size:15px; filter:drop-shadow(0 0 5px rgba(52,211,153,0.9));">💎</span>
      <span style="color:#6ee7b7; letter-spacing:0.03em;">${bal}</span>
    `;
  }

  function ensureShopButtonUnderBackpack() {
    let shopBtn = document.getElementById("bsHomeShopSideBtn");
    if (!shopBtn) {
      shopBtn = document.createElement("button");
      shopBtn.id = "bsHomeShopSideBtn";
      shopBtn.type = "button";
      shopBtn.style.cssText = `
        position: fixed;
        right: 16px;
        top: 395px;
        z-index: 9500;
        width: 82px;
        height: 76px;
        border-radius: 18px;
        background: linear-gradient(180deg, #1e2433 0%, #141824 100%);
        border: 1.5px solid rgba(148, 163, 184, 0.35);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.55);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        color: #f1f5f9;
        cursor: pointer;
        box-sizing: border-box;
        padding: 0;
        margin: 0;
        transition: transform 0.1s ease;
      `;
      shopBtn.innerHTML = `
        <span style="font-size:24px; line-height:1;">💎</span>
        <span style="font-size:11px; font-weight:900; color:#e2e8f0; letter-spacing:0.02em;">ショップ</span>
      `;
      shopBtn.addEventListener("pointerdown", () => { shopBtn.style.transform = "scale(0.93)"; });
      shopBtn.addEventListener("pointerup", () => { shopBtn.style.transform = "scale(1)"; });
      shopBtn.addEventListener("pointerleave", () => { shopBtn.style.transform = "scale(1)"; });
      shopBtn.addEventListener("click", () => window.openEmeraldShopModal());
      document.body.appendChild(shopBtn);
    }

    const backpackBtn = findBackpackButton();
    if (backpackBtn) {
      const rect = backpackBtn.getBoundingClientRect();
      const bStyle = window.getComputedStyle(backpackBtn);
      if (rect.width > 0 && rect.height > 0 && rect.top > 0) {
        const rightPx = Math.round(window.innerWidth - rect.right);
        shopBtn.style.top = `${Math.round(rect.bottom + 10)}px`;
        shopBtn.style.right = `${rightPx}px`;
        shopBtn.style.width = `${Math.round(rect.width)}px`;
        shopBtn.style.height = `${Math.round(rect.height)}px`;
        shopBtn.style.borderRadius = bStyle.borderRadius || "18px";
        if (bStyle.backgroundColor && bStyle.backgroundColor !== "rgba(0, 0, 0, 0)") {
          shopBtn.style.background = bStyle.background;
        }
        if (bStyle.border && bStyle.borderWidth !== "0px") {
          shopBtn.style.border = bStyle.border;
        }
      }
    }

    return shopBtn;
  }

  function syncShopHomeVisibility() {
    const visible = isHomeLobbyVisible();
    const badge = ensureEmeraldHudBadge();
    const shopBtn = ensureShopButtonUnderBackpack();

    badge.style.display = visible ? "flex" : "none";
    shopBtn.style.display = visible ? "flex" : "none";
    if (visible) updateEmeraldBadgeUI();
  }

  // --------------------------------------------------------------------------
  // ポム&リルのショップ モーダル描画
  // --------------------------------------------------------------------------
  window.openEmeraldShopModal = function() {
    const allIcons = (typeof window.getAllPixelIconsList === "function") ? window.getAllPixelIconsList() : [];
    const offers = syncPomLilOffers();
    const balance = getEmeraldBalance();
    const remainText = formatCountdown(getNextRefreshDate() - Date.now());

    let modal = document.getElementById("bsEmeraldShopModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "bsEmeraldShopModal";
      document.body.appendChild(modal);
    }

    modal.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 10095;
      display: flex;
      flex-direction: column;
      background: radial-gradient(circle at 50% 15%, #3b0764 0%, #140f24 55%, #020617 100%);
      color: #ffffff;
      font-family: inherit;
    `;

    const tagColors = {
      NEMESIS:   { bg: "#be123c", border: "#fda4af" },
      ULTIMATE:  { bg: "#0284c7", border: "#7dd3fc" },
      LEGENDARY: { bg: "#ca8a04", border: "#fef08a" },
      EPIC:      { bg: "#7e22ce", border: "#d8b4fe" },
      RARE:      { bg: "#0369a1", border: "#bae6fd" }
    };

    const gridHtml = offers.length === 0
      ? `<div style="grid-column:1/-1; text-align:center; padding:40px 16px; color:#e9d5ff; font-weight:800;">
           店頭のセットはすべてお持ちか、売り切れです！<br>
           <span style="font-size:12px; color:#c4b5fd; font-weight:600;">毎日 9:00・21:00 の入荷をお待ちください</span>
         </div>`
      : offers.map((offer) => {
          const ic = allIcons.find((item) => item.id === offer.iconId);
          if (!ic) return "";
          const tc = tagColors[offer.tag] || { bg: "#334155", border: "#94a3b8" };

          return `
            <div style="background:linear-gradient(180deg, rgba(46,26,71,0.95) 0%, rgba(15,23,42,0.98) 100%); border:2.5px solid ${tc.border}; border-radius:16px; padding:10px; display:flex; flex-direction:column; align-items:center; gap:7px; box-shadow:0 6px 14px rgba(0,0,0,0.6);">
              <span style="background:${tc.bg}; border:1px solid ${tc.border}; color:#ffffff; font-size:9px; font-weight:900; padding:2px 8px; border-radius:999px; letter-spacing:0.05em;">
                ${offer.tag}
              </span>

              <div style="width:74px; height:74px; border-radius:14px; background:radial-gradient(circle, #4c1d95 0%, #090d16 100%); border:2px solid #090d16; display:flex; align-items:center; justify-content:center;">
                <canvas class="bs-shop-offer-canvas" data-icon-id="${ic.id}" style="width:62px; height:62px; border-radius:10px;"></canvas>
              </div>

              <div style="font-size:11px; font-weight:900; color:#fde047; background:rgba(250,204,21,0.14); border:1px solid rgba(250,204,21,0.45); padding:2px 8px; border-radius:999px;">
                アイコン ＋ 🪙${offer.coins}
              </div>

              <button type="button" class="bs-shop-buy-btn" data-offer-id="${offer.offerId}" data-icon-id="${ic.id}" data-price="${offer.price}" data-coins="${offer.coins}"
                style="width:100%; padding:7px 8px; border-radius:10px; font-size:12px; font-weight:900; border:2px solid #090d16; box-shadow:0 3px 0 #090d16; cursor:pointer; background:linear-gradient(180deg, #10b981 0%, #059669 100%); color:#ffffff; display:flex; align-items:center; justify-content:center; gap:4px;">
                <span>💎</span><span>${offer.price}</span>
              </button>
            </div>
          `;
        }).join("");

    modal.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:rgba(2,6,23,0.85); border-bottom:2px solid rgba(192,132,252,0.4); flex-shrink:0;">
        <button id="bsShopCloseBtn" type="button" style="background:linear-gradient(180deg,#475569,#1e293b); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:14px; padding:6px 14px; border-radius:10px; cursor:pointer;">
          ◀
        </button>
        <div style="font-size:18px; font-weight:900; color:#f5d0fe; letter-spacing:0.04em; text-shadow:0 3px 0 #090d16;">
          🏺 ポム&amp;リルのショップ
        </div>
        <div style="display:flex; align-items:center; gap:6px; background:#090d16; border:2px solid #10b981; border-radius:12px; padding:5px 12px; font-size:13px; font-weight:900; color:#6ee7b7;">
          <span>💎</span>
          <span id="bsShopModalBalance">${balance}</span>
        </div>
      </div>

      <div style="flex:1; overflow-y:auto; padding:16px; max-width:860px; width:100%; margin:0 auto; box-sizing:border-box;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; background:rgba(59,7,100,0.45); border:1.5px solid rgba(192,132,252,0.4); border-radius:12px; padding:10px 14px; margin-bottom:14px;">
          <div style="font-size:12px; font-weight:800; color:#e9d5ff;">
            毎日 9:00・21:00 に2個ずつ入荷（最大8個）
          </div>
          <div style="font-size:12px; font-weight:900; color:#6ee7b7;">
            次回更新まで: <span id="bsPomLilCountdown">${remainText}</span>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(145px, 1fr)); gap:12px;">
          ${gridHtml}
        </div>
      </div>
    `;

    modal.querySelectorAll(".bs-shop-offer-canvas").forEach((cvs) => {
      if (typeof window.renderPixelIconToCanvas === "function") {
        window.renderPixelIconToCanvas(cvs, cvs.dataset.iconId, 62);
      } else {
        const ic = allIcons.find((x) => x.id === cvs.dataset.iconId);
        if (ic && ic.grid && ic.palette) {
          cvs.width = 60;
          cvs.height = 60;
          const ctx = cvs.getContext("2d");
          const cell = 5;
          for (let r = 0; r < 12; r++) {
            for (let c = 0; c < 12; c++) {
              const ch = ic.grid[r][c];
              if (ch !== "." && ic.palette[ch]) {
                ctx.fillStyle = ic.palette[ch];
                ctx.fillRect(c * cell, r * cell, cell, cell);
              }
            }
          }
        }
      }
    });

    document.getElementById("bsShopCloseBtn").addEventListener("click", () => {
      modal.style.display = "none";
    });

    modal.querySelectorAll(".bs-shop-buy-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const offerId = btn.dataset.offerId;
        const iconId = btn.dataset.iconId;
        const price = parseInt(btn.dataset.price, 10) || 0;
        const coins = parseInt(btn.dataset.coins, 10) || 0;
        const curBal = getEmeraldBalance();

        if (curBal < price) {
          alert(`エメラルドが足りません！（必要: 💎${price} / 所持: 💎${curBal}）`);
          return;
        }

        if (!confirm(`💎${price} を消費して「アイコン＋🪙${coins}」を購入しますか？`)) {
          return;
        }

        setEmeraldBalance(curBal - price);

        // アイコン解放・装備
        const latestAward = loadAwardStateData();
        if (!latestAward.unlockedIconIds.includes(iconId)) {
          latestAward.unlockedIconIds.push(iconId);
        }
        latestAward.equippedIconId = iconId;
        saveAwardStateData(latestAward);

        // コイン付与
        addCoinsToPlayer(coins);

        // 購入したセットを店頭から削除
        const state = loadPomLilState();
        state.offers = state.offers.filter((of) => of.offerId !== offerId);
        savePomLilState(state);

        alert(`購入完了！アイコンと 🪙${coins} を手に入れました！`);
        window.openEmeraldShopModal();
      });
    });
  };

  // カウントダウン更新（1秒ごと）
  setInterval(() => {
    const el = document.getElementById("bsPomLilCountdown");
    if (!el) return;
    el.textContent = formatCountdown(getNextRefreshDate() - Date.now());
  }, 1000);

  setTimeout(syncShopHomeVisibility, 250);
  setInterval(syncShopHomeVisibility, 250);
})();
