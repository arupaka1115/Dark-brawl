// ============================================================================
// shop.js - ホーム画面限定「💎 エメラルド表示 ＆ ショップ（アイコンオファー）」
// ============================================================================
(function installEmeraldShopSystem() {
  if (window._emeraldShopSystemInstalled) return;
  window._emeraldShopSystemInstalled = true;

  const EMERALD_STORAGE_KEY = "shadowBrawl_emeraldWallet_v1";
  const AWARD_STORAGE_BASE = "shadowBrawl_darkAwardState_v1";

  // ショップに並ぶアイコンオファー一覧（icons.jsのIDと連動）
  const ICON_SHOP_OFFERS = [
    { iconId: "px_dark_star",   price: 90, tag: "NEMESIS",   featured: true },
    { iconId: "px_nemesis_eye", price: 85, tag: "NEMESIS",   featured: true },
    { iconId: "px_galaxy",      price: 70, tag: "ULTIMATE",  featured: true },
    { iconId: "px_crown",       price: 55, tag: "LEGENDARY", featured: false },
    { iconId: "px_dragon",      price: 55, tag: "LEGENDARY", featured: false },
    { iconId: "px_trophy",      price: 50, tag: "LEGENDARY", featured: false },
    { iconId: "px_ghost",       price: 35, tag: "EPIC",      featured: false },
    { iconId: "px_ramen_neon",  price: 35, tag: "EPIC",      featured: false },
    { iconId: "px_octopus",     price: 30, tag: "EPIC",      featured: false },
    { iconId: "px_fuji",        price: 25, tag: "RARE",      featured: false },
    { iconId: "px_snork_slime", price: 25, tag: "RARE",      featured: false },
    { iconId: "px_whale",       price: 20, tag: "RARE",      featured: false }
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

  // エメラルド所持数の読み込み（初回は150個スタート、入手手段なし）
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

  // social.js のダークアワード（開放済みアイコン）データと直接同期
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

  // ホーム画面（ロビー）が表示中かどうかを判定
  function isHomeLobbyVisible() {
    const lobby = document.getElementById("lobbyScreen") || document.getElementById("mainLobby") || document.getElementById("homeScreen");
    if (lobby) {
      const st = window.getComputedStyle(lobby);
      if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") {
        return false;
      }
    }
    // バトル画面やゲームキャンバスがアクティブなら非表示
    const gameScreen = document.getElementById("gameScreen") || document.getElementById("battleScreen");
    if (gameScreen) {
      const gst = window.getComputedStyle(gameScreen);
      if (gst.display !== "none" && gst.visibility !== "hidden") {
        return false;
      }
    }
    if (window.gameState && window.gameState.isPlaying) {
      return false;
    }
    return true;
  }

  // 右上から少し左にずらした位置のエメラルド表示バッジを生成
  function ensureEmeraldHudBadge() {
    let badge = document.getElementById("bsHomeEmeraldBadge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "bsHomeEmeraldBadge";
      badge.style.cssText = `
        position: fixed;
        top: 12px;
        right: 122px;
        z-index: 9500;
        display: flex;
        align-items: center;
        gap: 6px;
        background: linear-gradient(180deg, #0f172a 0%, #020617 100%);
        border: 2px solid #10b981;
        box-shadow: 0 3px 0 #064e3b, 0 0 12px rgba(16, 185, 129, 0.45);
        border-radius: 12px;
        padding: 5px 12px;
        color: #ffffff;
        font-weight: 900;
        font-size: 13px;
        user-select: none;
        pointer-events: auto;
        cursor: pointer;
      `;
      badge.title = "エメラルド所持数（タップでショップを開く）";
      badge.addEventListener("click", () => {
        window.openEmeraldShopModal();
      });
      document.body.appendChild(badge);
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

  // バックパックボタンのすぐ下に「ショップ」ボタンを配置
  function ensureShopButtonUnderBackpack() {
    let shopBtn = document.getElementById("bsHomeShopSideBtn");
    if (!shopBtn) {
      shopBtn = document.createElement("button");
      shopBtn.id = "bsHomeShopSideBtn";
      shopBtn.type = "button";
      shopBtn.style.cssText = `
        position: fixed;
        right: 14px;
        top: 235px;
        z-index: 9500;
        width: 58px;
        height: 58px;
        border-radius: 16px;
        background: linear-gradient(180deg, #10b981 0%, #047857 100%);
        border: 2.5px solid #090d16;
        box-shadow: 0 4px 0 #090d16, 0 0 14px rgba(16, 185, 129, 0.55);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        color: #ffffff;
        cursor: pointer;
        transition: transform 0.1s ease;
      `;
      shopBtn.innerHTML = `
        <span style="font-size:22px; line-height:1; filter:drop-shadow(0 2px 2px rgba(0,0,0,0.6));">💎</span>
        <span style="font-size:9px; font-weight:900; letter-spacing:0.02em; text-shadow:0 1.5px 0 #090d16;">ショップ</span>
      `;
      shopBtn.addEventListener("pointerdown", () => { shopBtn.style.transform = "scale(0.93)"; });
      shopBtn.addEventListener("pointerup", () => { shopBtn.style.transform = "scale(1)"; });
      shopBtn.addEventListener("pointerleave", () => { shopBtn.style.transform = "scale(1)"; });
      shopBtn.addEventListener("click", () => {
        window.openEmeraldShopModal();
      });
      document.body.appendChild(shopBtn);
    }

    // バックパックボタンが見つかれば、その真下の座標に自動整列させる
    const backpackBtn =
      document.getElementById("darkAwardBackpackBtn") ||
      document.getElementById("bsBackpackBtn") ||
      Array.from(document.querySelectorAll("button, div")).find((el) => {
        if (!el || el.id === "bsHomeShopSideBtn") return false;
        const txt = (el.textContent || "").trim();
        return (txt.includes("🎒") && txt.length <= 16 && el.getBoundingClientRect().width > 30);
      });

    if (backpackBtn) {
      const rect = backpackBtn.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.top > 0) {
        shopBtn.style.top = `${Math.round(rect.bottom + 10)}px`;
        shopBtn.style.right = `${Math.max(10, Math.round(window.innerWidth - rect.right))}px`;
        shopBtn.style.width = `${Math.round(rect.width)}px`;
        shopBtn.style.height = `${Math.round(rect.height)}px`;
      }
    }

    return shopBtn;
  }

  // ホーム画面判定に応じて表示・非表示を自動切り替え
  function syncShopHomeVisibility() {
    const visible = isHomeLobbyVisible();
    const badge = ensureEmeraldHudBadge();
    const shopBtn = ensureShopButtonUnderBackpack();

    badge.style.display = visible ? "flex" : "none";
    shopBtn.style.display = visible ? "flex" : "none";
    if (visible) updateEmeraldBadgeUI();
  }

  // ショップモーダルを開く（アイコンオファー購入）
  window.openEmeraldShopModal = function() {
    const allIcons = (typeof window.getAllPixelIconsList === "function") ? window.getAllPixelIconsList() : [];
    const awardData = loadAwardStateData();
    const unlockedSet = new Set(awardData.unlockedIconIds || []);
    const balance = getEmeraldBalance();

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
      background: radial-gradient(circle at 50% 20%, #064e3b 0%, #090d16 65%, #020617 100%);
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

    modal.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:rgba(2,6,23,0.82); border-bottom:2px solid rgba(16,185,129,0.45); flex-shrink:0;">
        <button id="bsShopCloseBtn" type="button" style="background:linear-gradient(180deg,#475569,#1e293b); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:14px; padding:6px 14px; border-radius:10px; cursor:pointer;">
          ◀
        </button>
        <div style="font-size:19px; font-weight:900; color:#ffffff; letter-spacing:0.06em; text-shadow:0 3px 0 #090d16;">
          💎 ITEM SHOP
        </div>
        <div style="display:flex; align-items:center; gap:6px; background:#090d16; border:2px solid #10b981; border-radius:12px; padding:5px 12px; font-size:13px; font-weight:900; color:#6ee7b7;">
          <span>💎</span>
          <span id="bsShopModalBalance">${balance}</span>
        </div>
      </div>

      <div style="flex:1; overflow-y:auto; padding:16px; max-width:860px; width:100%; margin:0 auto; box-sizing:border-box;">
        <div style="font-size:13px; font-weight:900; color:#6ee7b7; margin-bottom:12px; display:flex; align-items:center; gap:6px;">
          <span>✨ 限定アイコンオファー（エメラルドで即開放）</span>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(135px, 1fr)); gap:12px;">
          ${ICON_SHOP_OFFERS.map((offer) => {
            const ic = allIcons.find((item) => item.id === offer.iconId);
            if (!ic) return "";
            const isOwned = unlockedSet.has(offer.iconId);
            const tc = tagColors[offer.tag] || { bg: "#334155", border: "#94a3b8" };

            return `
              <div style="background:linear-gradient(180deg, rgba(15,23,42,0.95) 0%, rgba(9,13,22,0.98) 100%); border:2.5px solid ${isOwned ? "#475569" : tc.border}; border-radius:16px; padding:10px; display:flex; flex-direction:column; align-items:center; gap:8px; box-shadow:0 6px 14px rgba(0,0,0,0.6); opacity:${isOwned ? "0.65" : "1"};">
                <span style="background:${tc.bg}; border:1px solid ${tc.border}; color:#ffffff; font-size:9px; font-weight:900; padding:2px 8px; border-radius:999px; letter-spacing:0.05em;">
                  ${offer.tag}
                </span>

                <div style="width:74px; height:74px; border-radius:14px; background:radial-gradient(circle, #1e293b 0%, #090d16 100%); border:2px solid #090d16; display:flex; align-items:center; justify-content:center; box-shadow:inset 0 0 12px rgba(255,255,255,0.08);">
                  <canvas class="bs-shop-offer-canvas" data-icon-id="${ic.id}" style="width:62px; height:62px; border-radius:10px;"></canvas>
                </div>

                <button type="button" class="bs-shop-buy-btn" data-icon-id="${ic.id}" data-price="${offer.price}" data-owned="${isOwned ? "1" : "0"}"
                  style="width:100%; padding:7px 8px; border-radius:10px; font-size:12px; font-weight:900; border:2px solid #090d16; box-shadow:0 3px 0 #090d16; cursor:${isOwned ? "default" : "pointer"}; background:${isOwned ? "#334155" : "linear-gradient(180deg, #10b981 0%, #059669 100%)"}; color:#ffffff; display:flex; align-items:center; justify-content:center; gap:4px;">
                  ${isOwned ? "✔ 購入済み" : `<span>💎</span><span>${offer.price}</span>`}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    // icons.js / social.js のキャンバス描画関数を使ってアイコンを描画
    modal.querySelectorAll(".bs-shop-offer-canvas").forEach((cvs) => {
      if (typeof window.renderPixelIconToCanvas === "function") {
        window.renderPixelIconToCanvas(cvs, cvs.dataset.iconId, 62);
      } else {
        // 念のためフォールバック描画（icons.jsのgridから直接描画）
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
        if (btn.dataset.owned === "1") return;
        const iconId = btn.dataset.iconId;
        const price = parseInt(btn.dataset.price, 10) || 0;
        const curBal = getEmeraldBalance();

        if (curBal < price) {
          alert(`エメラルドが足りません！（必要: 💎${price} / 所持: 💎${curBal}）`);
          return;
        }

        if (!confirm(`💎${price} を消費してこのアイコンを購入しますか？`)) {
          return;
        }

        // エメラルド消費＆アイコン開放保存
        setEmeraldBalance(curBal - price);
        const latestAward = loadAwardStateData();
        if (!latestAward.unlockedIconIds.includes(iconId)) {
          latestAward.unlockedIconIds.push(iconId);
        }
        latestAward.equippedIconId = iconId;
        saveAwardStateData(latestAward);

        alert("アイコンを購入して装備しました！");
        window.openEmeraldShopModal();
      });
    });
  };

  // 起動時および画面遷移時にホーム画面表示を自動チェック
  setTimeout(syncShopHomeVisibility, 400);
  setInterval(syncShopHomeVisibility, 900);
})();
