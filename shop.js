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
window.addEmeraldBalance = function(delta) {
    const cur = getEmeraldBalance();
    setEmeraldBalance(cur + (Number(delta) || 0));
    return getEmeraldBalance();
  };
  function saveAwardStateData(data) {
    try {
      localStorage.setItem(getAwardStateKey(), JSON.stringify(data));
    } catch (e) {}
  }

  // ホーム画面（ロビー）が表示中かどうかを厳密に判定（ロビー要素が見えている時だけ true）
  function isHomeLobbyVisible() {
    // 1. 明確なバトル中フラグやゲーム画面が出ていたら即 false
    if (window.gameState && (window.gameState.isPlaying || window.gameState.inMatch || window.gameState.started)) {
      return false;
    }
    const gameCanvas = document.getElementById("gameCanvas");
    if (gameCanvas) {
      const cst = window.getComputedStyle(gameCanvas);
      const rect = gameCanvas.getBoundingClientRect();
      // ゲームキャンバスがフルスクリーン近くで表示されていたらバトル中
      if (cst.display !== "none" && cst.visibility !== "hidden" && rect.width > 300 && rect.height > 200) {
        // ただしロビーの背景兼用キャンバスの可能性もあるため、下のロビーボタン確認も行う
      }
    }

    // 2. ロビーにしか存在しない「PLAY !」や「キャラ選択」「バックパック」が画面上に実際に表示されているか確認
    const lobbyAnchors = Array.from(document.querySelectorAll("button, div")).filter((el) => {
      if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn" || el.id === "bsHomeEmeraldBadge") return false;
      const txt = (el.textContent || "").trim();
      if (txt !== "PLAY !" && txt !== "PLAY!" && txt !== "キャラ選択" && txt !== "バックパック") return false;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 20 && r.height > 20 && r.top >= 0 && r.left >= 0;
    });

    // 「PLAY !」や「キャラ選択」が1つでも画面に見えていればロビー中、見えていなければバトル中や別画面！
    return lobbyAnchors.length > 0;
  }

  // プロフィールカードの左側に重ならないように配置したエメラルド表示バッジ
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
      badge.title = "エメラルド所持数（タップでショップを開く）";
      badge.addEventListener("click", () => {
        window.openEmeraldShopModal();
      });
      document.body.appendChild(badge);
    }

    // 右上プロフィールバッジが見つかれば、そのすぐ左隣にぴったり自動配置
    const profCard =
      document.getElementById("bsCustomProfileCornerBadge") ||
      document.getElementById("playerProfileBadge") ||
      Array.from(document.querySelectorAll("div, button")).find((el) => {
        if (!el || el.id === "bsHomeEmeraldBadge" || el.id === "bsHomeShopSideBtn") return false;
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

// バックパックボタンと「サイズ・色・X座標・角丸」を1px単位で完全に揃えて真下に配置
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
      shopBtn.addEventListener("click", () => {
        window.openEmeraldShopModal();
      });
      document.body.appendChild(shopBtn);
    }

    // 「バックパック」ボタンの実寸とスタイルを取得して完全同期
    const backpackBtn =
      document.getElementById("darkAwardBackpackBtn") ||
      document.getElementById("bsBackpackBtn") ||
      Array.from(document.querySelectorAll("button, div")).find((el) => {
        if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn") return false;
        const txt = (el.textContent || "").trim();
        const r = el.getBoundingClientRect();
        return (txt.includes("バックパック") || txt.includes("🎒")) && txt.length <= 20 && r.width >= 50 && r.width <= 130 && r.height >= 50;
      });

    if (backpackBtn) {
      const rect = backpackBtn.getBoundingClientRect();
      const bStyle = window.getComputedStyle(backpackBtn);
      if (rect.width > 0 && rect.height > 0 && rect.top > 0) {
        const rightPx = Math.round(window.innerWidth - rect.right);
        const gapPx = 10;
        shopBtn.style.top = `${Math.round(rect.bottom + gapPx)}px`;
        shopBtn.style.right = `${rightPx}px`;
        shopBtn.style.width = `${Math.round(rect.width)}px`;
        shopBtn.style.height = `${Math.round(rect.height)}px`;
        shopBtn.style.borderRadius = bStyle.borderRadius || "18px";
        shopBtn.style.background = bStyle.backgroundColor && bStyle.backgroundColor !== "rgba(0, 0, 0, 0)"
          ? bStyle.background
          : "linear-gradient(180deg, #1e2433 0%, #141824 100%)";
        shopBtn.style.border = bStyle.border && bStyle.borderWidth !== "0px"
          ? bStyle.border
          : "1.5px solid rgba(148, 163, 184, 0.35)";
        shopBtn.style.boxShadow = bStyle.boxShadow && bStyle.boxShadow !== "none"
          ? bStyle.boxShadow
          : "0 6px 16px rgba(0, 0, 0, 0.55)";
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
      background: radial-gradient(circle at 50% 20%, #1e293b 0%, #090d16 65%, #020617 100%);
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
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:rgba(2,6,23,0.85); border-bottom:2px solid rgba(148,163,184,0.35); flex-shrink:0;">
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
        <div style="font-size:13px; font-weight:900; color:#cbd5e1; margin-bottom:12px; display:flex; align-items:center; gap:6px;">
          <span>✨ 限定アイコンオファー（エメラルドで即開放）</span>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(135px, 1fr)); gap:12px;">
          ${ICON_SHOP_OFFERS.map((offer) => {
            const ic = allIcons.find((item) => item.id === offer.iconId);
            if (!ic) return "";
            const isOwned = unlockedSet.has(offer.iconId);
            const tc = tagColors[offer.tag] || { bg: "#334155", border: "#94a3b8" };

            return `
              <div style="background:linear-gradient(180deg, rgba(30,41,59,0.92) 0%, rgba(15,23,42,0.98) 100%); border:2.5px solid ${isOwned ? "#475569" : tc.border}; border-radius:16px; padding:10px; display:flex; flex-direction:column; align-items:center; gap:8px; box-shadow:0 6px 14px rgba(0,0,0,0.6); opacity:${isOwned ? "0.65" : "1"};">
                <span style="background:${tc.bg}; border:1px solid ${tc.border}; color:#ffffff; font-size:9px; font-weight:900; padding:2px 8px; border-radius:999px; letter-spacing:0.05em;">
                  ${offer.tag}
                </span>

                <div style="width:74px; height:74px; border-radius:14px; background:radial-gradient(circle, #334155 0%, #090d16 100%); border:2px solid #090d16; display:flex; align-items:center; justify-content:center; box-shadow:inset 0 0 12px rgba(255,255,255,0.08);">
                  <canvas class="bs-shop-offer-canvas" data-icon-id="${ic.id}" style="width:62px; height:62px; border-radius:10px;"></canvas>
                </div>

                <button type="button" class="bs-shop-buy-btn" data-icon-id="${ic.id}" data-price="${offer.price}" data-owned="${isOwned ? "1" : "0"}"
                  style="width:100%; padding:7px 8px; border-radius:10px; font-size:12px; font-weight:900; border:2px solid #090d16; box-shadow:0 3px 0 #090d16; cursor:${isOwned ? "default" : "pointer"}; background:${isOwned ? "#334155" : "linear-gradient(180deg, #64748b 0%, #334155 100%)"}; color:#ffffff; display:flex; align-items:center; justify-content:center; gap:4px;">
                  ${isOwned ? "✔ 購入済み" : `<span>💎</span><span>${offer.price}</span>`}
                </button>
              </div>
            `;
          }).join("")}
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

  setTimeout(syncShopHomeVisibility, 400);
  setInterval(syncShopHomeVisibility, 900);
})();
