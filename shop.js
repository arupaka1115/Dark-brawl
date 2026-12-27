// ============================================================================
// shop.js - ホーム画面限定「💎 エメラルド表示 ＆ ポム&リルのショップ」
// 毎日 9:00 / 21:00 にアイコン＋コインセットを2個ずつ追加（最大8個）
// 左側にポム&リル、右側に大きく2セット表示（横スクロールで最大8個）
// ============================================================================
(function installEmeraldShopSystem() {
  if (window._emeraldShopSystemInstalled) return;
  window._emeraldShopSystemInstalled = true;

  const EMERALD_STORAGE_KEY = "shadowBrawl_emeraldWallet_v1";
  const AWARD_STORAGE_BASE = "shadowBrawl_darkAwardState_v1";
  const POM_LIL_STORAGE_BASE = "shadowBrawl_pomLilShop_v2";
  const TEST_TIME_KEY = "shadowBrawl_pomLilTestTime_v1";

  const MAX_OFFERS = 8;
  const OFFERS_PER_SLOT = 2;

  // レア度ごとのアイコン定価（エメラルド）
  const RARITY_PRICE = {
    COMMON:     5,
    UNCOMMON:   10,
    RARE:       20,
    EPIC:       25,
    LEGENDARY:  30,
    MYTHIC:     50,
    ULTIMATE:   100,
    NEMESIS:    250
  };

  // レア度表示色
  const TAG_COLORS = {
    COMMON:     { bg: "#475569", border: "#cbd5e1", label: "コモン" },
    UNCOMMON:   { bg: "#15803d", border: "#86efac", label: "アンコモン" },
    RARE:       { bg: "#0369a1", border: "#7dd3fc", label: "レア" },
    EPIC:       { bg: "#7e22ce", border: "#d8b4fe", label: "エピック" },
    LEGENDARY:  { bg: "#ca8a04", border: "#fef08a", label: "レジェンダリー" },
    MYTHIC:     { bg: "#be185d", border: "#f9a8d4", label: "ミシック" },
    ULTIMATE:   { bg: "#0284c7", border: "#38bdf8", label: "アルティメット" },
    NEMESIS:    { bg: "#be123c", border: "#fda4af", label: "ネメシス" }
  };

  // セット候補（コインは 10コイン = 1エメ で定価に加算されます）
  const ICON_SHOP_POOL = [
    { iconId: "px_dark_star",   coins: 500, tag: "NEMESIS" },
    { iconId: "px_nemesis_eye", coins: 400, tag: "NEMESIS" },
    { iconId: "px_galaxy",      coins: 300, tag: "ULTIMATE" },
    { iconId: "px_crown",       coins: 250, tag: "MYTHIC" },
    { iconId: "px_dragon",      coins: 200, tag: "LEGENDARY" },
    { iconId: "px_trophy",      coins: 200, tag: "LEGENDARY" },
    { iconId: "px_ghost",       coins: 150, tag: "EPIC" },
    { iconId: "px_ramen_neon",  coins: 150, tag: "EPIC" },
    { iconId: "px_octopus",     coins: 100, tag: "RARE" },
    { iconId: "px_fuji",        coins: 100, tag: "RARE" },
    { iconId: "px_snork_slime", coins: 80,  tag: "UNCOMMON" },
    { iconId: "px_whale",       coins: 50,  tag: "COMMON" }
  ];

  // --------------------------------------------------------------------------
  // テスト時刻サポート
  // --------------------------------------------------------------------------
  function getNowDate() {
    try {
      const raw = localStorage.getItem(TEST_TIME_KEY);
      if (raw) {
        const d = new Date(raw);
        if (!isNaN(d.getTime())) return d;
      }
    } catch (e) {}
    return new Date();
  }

  window.setPomLilTestTime = function(isoOrNull) {
    try {
      if (!isoOrNull) {
        localStorage.removeItem(TEST_TIME_KEY);
      } else {
        localStorage.setItem(TEST_TIME_KEY, String(isoOrNull));
      }
    } catch (e) {}
    if (document.getElementById("bsEmeraldShopModal")?.style.display === "flex") {
      window.openEmeraldShopModal();
    }
  };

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
  // 価格計算＆割引抽選
  // 0.5%: 無料 / 2%: 90%OFF / 10%: 50%OFF / 20%: 30%OFF / 残り: 定価
  // --------------------------------------------------------------------------
  function rollDiscountAndPrice(tag, coins) {
    const iconPrice = RARITY_PRICE[tag] ?? 20;
    const coinPrice = Math.floor((Number(coins) || 0) / 10); // 10コイン = 1エメ
    const basePrice = iconPrice + coinPrice;

    const r = Math.random() * 100;
    let discountPercent = 0;
    if (r < 0.5) {
      discountPercent = 100; // 無料
    } else if (r < 2.5) {
      discountPercent = 90;  // 2%
    } else if (r < 12.5) {
      discountPercent = 50;  // 10%
    } else if (r < 32.5) {
      discountPercent = 30;  // 20%
    }

    const finalPrice = discountPercent === 100
      ? 0
      : Math.max(1, Math.round(basePrice * (1 - discountPercent / 100)));

    return { basePrice, finalPrice, discountPercent };
  }

  // --------------------------------------------------------------------------
  // ポム&リルのショップ：9:00 / 21:00 更新スロット＆在庫管理
  // --------------------------------------------------------------------------
  function getCurrentSlotId(date = getNowDate()) {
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

  function getNextRefreshDate(now = getNowDate()) {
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

  function formatTimeInputValue(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const h = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${day}T${h}:${min}`;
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
    const currentSlot = getCurrentSlotId(getNowDate());

    // 所持済みアイコンは店頭から除外
    state.offers = state.offers.filter((of) => !unlockedSet.has(of.iconId));

    // 9:00 または 21:00 の新しいスロットになったら2個追加（最大8個）
    if (state.lastSlot !== currentSlot) {
      const listedSet = new Set(state.offers.map((of) => of.iconId));
      let candidates = ICON_SHOP_POOL.filter(
        (item) => !unlockedSet.has(item.iconId) && !listedSet.has(item.iconId)
      );

      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }

      const newOffers = candidates.slice(0, OFFERS_PER_SLOT).map((item) => {
        const pricing = rollDiscountAndPrice(item.tag, item.coins);
        return {
          offerId: `${item.iconId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          iconId: item.iconId,
          coins: item.coins,
          tag: item.tag,
          basePrice: pricing.basePrice,
          price: pricing.finalPrice,
          discountPercent: pricing.discountPercent
        };
      });

      state.offers = [...newOffers, ...state.offers].slice(0, MAX_OFFERS);
      state.lastSlot = currentSlot;
    }

    savePomLilState(state);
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
  // ポム&リルのショップ モーダル描画（左: ポム&リル / 右: 大きく2セット＋横スクロール）
  // --------------------------------------------------------------------------
  window.openEmeraldShopModal = function() {
    const allIcons = (typeof window.getAllPixelIconsList === "function") ? window.getAllPixelIconsList() : [];
    const offers = syncPomLilOffers();
    const balance = getEmeraldBalance();
    const now = getNowDate();
    const remainText = formatCountdown(getNextRefreshDate(now) - now);
    const isTestTime = !!localStorage.getItem(TEST_TIME_KEY);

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
      background: radial-gradient(circle at 20% 50%, #4c1d95 0%, #1e1136 45%, #070914 100%);
      color: #ffffff;
      font-family: inherit;
    `;

    const cardsHtml = offers.length === 0
      ? `<div style="width:100%; display:flex; align-items:center; justify-content:center; padding:40px 16px; color:#e9d5ff; font-weight:900; font-size:18px; text-align:center;">
           店頭のセットはすべてお持ちか、売り切れです！<br>
           <span style="font-size:13px; color:#c4b5fd; font-weight:700;">毎日 9:00・21:00 の入荷をお待ちください</span>
         </div>`
      : offers.map((offer) => {
          const ic = allIcons.find((item) => item.id === offer.iconId);
          if (!ic) return "";
          const tc = TAG_COLORS[offer.tag] || TAG_COLORS.RARE;

          const discountBadge = offer.discountPercent === 100
            ? `<div style="position:absolute; top:12px; right:12px; background:linear-gradient(90deg,#f59e0b,#ef4444); color:#fff; font-size:14px; font-weight:900; padding:4px 12px; border-radius:999px; border:2px solid #fff; box-shadow:0 3px 10px rgba(0,0,0,0.5);">無料!!</div>`
            : offer.discountPercent > 0
              ? `<div style="position:absolute; top:12px; right:12px; background:#e11d48; color:#fff; font-size:13px; font-weight:900; padding:4px 10px; border-radius:999px; border:2px solid #fecdd3; box-shadow:0 3px 10px rgba(0,0,0,0.5);">${offer.discountPercent}% OFF</div>`
              : "";

          const priceHtml = offer.price === 0
            ? `<span style="text-decoration:line-through; color:#cbd5e1; font-size:13px; margin-right:6px;">💎${offer.basePrice}</span><span style="font-size:18px; color:#fef08a;">無料!</span>`
            : offer.discountPercent > 0
              ? `<span style="text-decoration:line-through; color:#d1fae5; font-size:13px; margin-right:6px;">💎${offer.basePrice}</span><span style="font-size:18px;">💎${offer.price}</span>`
              : `<span style="font-size:18px;">💎${offer.price}</span>`;

          return `
            <div style="
              position: relative;
              flex: 0 0 calc(50% - 10px);
              min-width: 260px;
              scroll-snap-align: start;
              background: linear-gradient(170deg, rgba(59,7,100,0.92) 0%, rgba(15,23,42,0.98) 100%);
              border: 3px solid ${tc.border};
              border-radius: 22px;
              padding: 18px;
              box-sizing: border-box;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
              box-shadow: 0 10px 26px rgba(0,0,0,0.65);
            ">
              ${discountBadge}

              <span style="background:${tc.bg}; border:1.5px solid ${tc.border}; color:#ffffff; font-size:12px; font-weight:900; padding:3px 12px; border-radius:999px; letter-spacing:0.05em;">
                ${tc.label}（${offer.tag}）
              </span>

              <div style="width:140px; height:140px; border-radius:20px; background:radial-gradient(circle, #581c87 0%, #090d16 100%); border:3px solid #090d16; display:flex; align-items:center; justify-content:center; box-shadow:inset 0 0 20px rgba(0,0,0,0.6);">
                <canvas class="bs-shop-offer-canvas" data-icon-id="${ic.id}" style="width:118px; height:118px; border-radius:14px;"></canvas>
              </div>

              <div style="font-size:16px; font-weight:900; color:#fde047; background:rgba(250,204,21,0.14); border:1.5px solid rgba(250,204,21,0.5); padding:6px 14px; border-radius:12px; text-align:center;">
                アイコン ＋ 🪙 ${offer.coins} コイン
              </div>

              <button type="button" class="bs-shop-buy-btn" data-offer-id="${offer.offerId}" data-icon-id="${ic.id}" data-price="${offer.price}" data-coins="${offer.coins}"
                style="width:100%; padding:13px 10px; border-radius:14px; font-weight:900; border:2.5px solid #090d16; box-shadow:0 4px 0 #090d16; cursor:pointer; background:${offer.price === 0 ? "linear-gradient(180deg, #f59e0b 0%, #d97706 100%)" : "linear-gradient(180deg, #10b981 0%, #059669 100%)"}; color:#ffffff; display:flex; align-items:center; justify-content:center;">
                ${priceHtml}
              </button>
            </div>
          `;
        }).join("");

    modal.innerHTML = `
      <!-- ヘッダー -->
      <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; background:rgba(2,6,23,0.88); border-bottom:2px solid rgba(192,132,252,0.45); flex-shrink:0;">
        <button id="bsShopCloseBtn" type="button" style="background:linear-gradient(180deg,#475569,#1e293b); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:14px; padding:6px 16px; border-radius:10px; cursor:pointer;">
          ◀
        </button>
        <div style="font-size:18px; font-weight:900; color:#f5d0fe; letter-spacing:0.05em;">
          🏺 ポム&amp;リルのショップ
        </div>
        <div style="display:flex; align-items:center; gap:6px; background:#090d16; border:2px solid #10b981; border-radius:12px; padding:5px 12px; font-size:14px; font-weight:900; color:#6ee7b7;">
          <span>💎</span>
          <span id="bsShopModalBalance">${balance}</span>
        </div>
      </div>

      <!-- メイン2カラム（左：ポム&リル / 右：横スクロールで2セットずつ大きく表示） -->
      <div style="flex:1; display:flex; flex-direction:row; gap:14px; padding:14px; overflow:hidden; box-sizing:border-box;">
        <!-- 左：ポム&リル -->
        <div style="
          flex: 0 0 230px;
          background: linear-gradient(180deg, rgba(88,28,135,0.75) 0%, rgba(15,23,42,0.92) 100%);
          border: 2.5px solid #c084fc;
          border-radius: 20px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          box-sizing: border-box;
          overflow-y: auto;
        ">
          <div style="text-align:center;">
            <div style="font-size:58px; line-height:1.1; filter:drop-shadow(0 6px 12px rgba(0,0,0,0.6));">🐻‍❄️🐰</div>
            <div style="font-size:16px; font-weight:900; color:#f5d0fe; margin-top:6px;">ポム &amp; リル</div>
            <div style="font-size:11px; color:#ddd6fe; margin-top:4px; line-height:1.4;">
              「毎日9時と21時に<br>2セットずつ入荷だよ！<br>たまに無料もあるかも？」
            </div>
          </div>

          <div style="width:100%; background:rgba(2,6,23,0.6); border:1.5px solid rgba(16,185,129,0.5); border-radius:12px; padding:8px; text-align:center;">
            <div style="font-size:10px; color:#a7f3d0; font-weight:700;">次回入荷まで（${offers.length}/${MAX_OFFERS}個表示中）</div>
            <div id="bsPomLilCountdown" style="font-size:14px; font-weight:900; color:#6ee7b7; margin-top:2px;">${remainText}</div>
          </div>

          <!-- テスト用時刻変更パネル -->
          <div style="width:100%; background:rgba(2,6,23,0.7); border:1.5px dashed #a855f7; border-radius:12px; padding:8px; box-sizing:border-box;">
            <div style="font-size:10px; font-weight:900; color:#e9d5ff; margin-bottom:4px;">
              🕒 テスト時刻設定 ${isTestTime ? "(テスト中)" : "(実時刻)"}
            </div>
            <input id="bsPomLilTestTimeInput" type="datetime-local" value="${formatTimeInputValue(now)}"
              style="width:100%; box-sizing:border-box; border-radius:6px; border:1px solid #a855f7; background:#0f172a; color:#fff; font-size:11px; padding:4px; margin-bottom:6px;" />
            <div style="display:flex; gap:4px;">
              <button id="bsPomLilApplyTimeBtn" type="button" style="flex:1; padding:5px 0; border-radius:6px; border:none; background:#7c3aed; color:#fff; font-size:10px; font-weight:900; cursor:pointer;">時刻を適用</button>
              <button id="bsPomLilResetTimeBtn" type="button" style="padding:5px 8px; border-radius:6px; border:none; background:#334155; color:#fff; font-size:10px; font-weight:900; cursor:pointer;">戻す</button>
            </div>
          </div>
        </div>

        <!-- 右：セット一覧（横スクロール・2つ大きく表示） -->
        <div style="
          flex: 1;
          display: flex;
          flex-direction: row;
          gap: 16px;
          overflow-x: auto;
          overflow-y: hidden;
          scroll-snap-type: x mandatory;
          padding-bottom: 6px;
          align-items: stretch;
        ">
          ${cardsHtml}
        </div>
      </div>
    `;

    modal.querySelectorAll(".bs-shop-offer-canvas").forEach((cvs) => {
      if (typeof window.renderPixelIconToCanvas === "function") {
        window.renderPixelIconToCanvas(cvs, cvs.dataset.iconId, 118);
      } else {
        const ic = allIcons.find((x) => x.id === cvs.dataset.iconId);
        if (ic && ic.grid && ic.palette) {
          cvs.width = 120;
          cvs.height = 120;
          const ctx = cvs.getContext("2d");
          const cell = 10;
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

    document.getElementById("bsPomLilApplyTimeBtn")?.addEventListener("click", () => {
      const val = document.getElementById("bsPomLilTestTimeInput")?.value;
      if (val) window.setPomLilTestTime(val);
    });

    document.getElementById("bsPomLilResetTimeBtn")?.addEventListener("click", () => {
      window.setPomLilTestTime(null);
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

        const confirmMsg = price === 0
          ? `無料で「アイコン＋🪙${coins}」を受け取りますか？`
          : `💎${price} を消費して「アイコン＋🪙${coins}」を購入しますか？`;

        if (!confirm(confirmMsg)) return;

        setEmeraldBalance(curBal - price);

        const latestAward = loadAwardStateData();
        if (!latestAward.unlockedIconIds.includes(iconId)) {
          latestAward.unlockedIconIds.push(iconId);
        }
        latestAward.equippedIconId = iconId;
        saveAwardStateData(latestAward);

        addCoinsToPlayer(coins);

        const state = loadPomLilState();
        state.offers = state.offers.filter((of) => of.offerId !== offerId);
        savePomLilState(state);

        alert(`購入完了！アイコンと 🪙${coins} を手に入れました！`);
        window.openEmeraldShopModal();
      });
    });
  };

  setInterval(() => {
    const el = document.getElementById("bsPomLilCountdown");
    if (!el) return;
    const now = getNowDate();
    el.textContent = formatCountdown(getNextRefreshDate(now) - now);
  }, 1000);

  setTimeout(syncShopHomeVisibility, 250);
  setInterval(syncShopHomeVisibility, 250);
})();
