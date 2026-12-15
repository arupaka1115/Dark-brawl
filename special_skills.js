// ============================================================================
// special_skills.js - コイン通貨・キャラ詳細HP上スペスキ・高精細ドット絵魔導書＆エリックX軌道対応版
// ============================================================================
(function installSpecialSkillSystem() {
  if (window._specialSkillSystemInstalled) return;
  window._specialSkillSystemInstalled = true;

  const COIN_STORAGE_KEY = "shadowBrawl_coinWallet_v1";
  const SKILL_STATE_KEY = "shadowBrawl_specialSkillsState_v1";

  const SPECIAL_SKILLS_DB = {
    blaze: {
      id: "blaze_inferno_rush",
      charId: "blaze",
      charName: "ブレイズ",
      name: "インフェルノ・ラッシュ",
      cost: 1000,
      durationSec: 5,
      cooldownSec: 26,
      aimable: false,
      color: "#f97316",
      glow: "rgba(249, 115, 22, 0.75)",
      icon: "🔥",
      desc: "5秒間、通常攻撃のエイム方向にリロードを徐々に消費しながら1発100ダメージの火炎弾を連続発射する。（CT: 26秒）"
    },
    viper: {
      id: "viper_venom_stealth",
      charId: "viper",
      charName: "ヴァイパー",
      name: "ヴェノム・ステルス",
      cost: 1000,
      durationSec: 3,
      cooldownSec: 27,
      aimable: false,
      color: "#a855f7",
      glow: "rgba(168, 85, 247, 0.75)",
      icon: "👻",
      desc: "3秒間透明（ステルス）状態になり、その間攻撃を高速連射（リロード消費）できるようになる。（CT: 27秒）"
    },
    titan: {
      id: "titan_titanic_armor",
      charId: "titan",
      charName: "タイタン",
      name: "タイタニック・アーマー",
      cost: 1000,
      durationSec: 5,
      cooldownSec: 25,
      aimable: false,
      color: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.75)",
      icon: "🛡️",
      desc: "5秒間、受けるダメージを60%軽減し、30%を相手に弾き返す。さらにノックバックを完全に無効化する。（CT: 25秒）"
    },
    saital: {
      id: "saital_arcane_grimoire",
      charId: "saital",
      charName: "サイタル",
      name: "アルカナ・グリモワール",
      cost: 1000,
      durationSec: 8,
      cooldownSec: 24,
      aimable: false,
      color: "#ec4899",
      glow: "rgba(236, 72, 153, 0.75)",
      icon: "📖",
      desc: "発動後の通常攻撃で魔導書（HP4000・最大3体）を召喚。体力3割以下の味方を追尾し毎秒500回復（敵は破壊可能）。（CT: 24秒）"
    },
    eric: {
      id: "eric_cross_tempest",
      charId: "eric",
      charName: "エリック",
      name: "クロス・テンペスト",
      cost: 1000,
      durationSec: 0.75,
      cooldownSec: 30,
      aimable: true,
      color: "#10b981",
      glow: "rgba(16, 185, 129, 0.8)",
      icon: "⚔️",
      desc: "エイム線表示。発動中は体力無限になり、左上→右下へ斬り抜けたあと右上へワープして左下へ斬り抜け、1撃1000ダメージ＋ノックバックを与える。（CT: 30秒）"
    }
  };

  if (!document.getElementById("bsSpecialSkillAnimStyle")) {
    const stTag = document.createElement("style");
    stTag.id = "bsSpecialSkillAnimStyle";
    stTag.textContent = `
      @keyframes bsSkillDenyShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-4px); }
        75% { transform: translateX(4px); }
      }
      .bs-skill-shake {
        animation: bsSkillDenyShake 0.22s ease;
      }
    `;
    document.head.appendChild(stTag);
  }

  function getCurrentUid() {
    if (window.currentUser && window.currentUser.uid) return String(window.currentUser.uid);
    if (window.firebase && firebase.auth && firebase.auth().currentUser) {
      return String(firebase.auth().currentUser.uid);
    }
    return "guest";
  }

  function getCoinKey() {
    return `${COIN_STORAGE_KEY}_${getCurrentUid()}`;
  }

  function getSkillKey() {
    return `${SKILL_STATE_KEY}_${getCurrentUid()}`;
  }

  window.getCoinBalance = function() {
    try {
      const raw = localStorage.getItem(getCoinKey());
      if (raw === null) {
        localStorage.setItem(getCoinKey(), "0");
        return 0;
      }
      const val = parseInt(raw, 10);
      return Number.isFinite(val) ? Math.max(0, val) : 0;
    } catch (e) {
      return 0;
    }
  };

  window.setCoinBalance = function(amount) {
    const safeVal = Math.max(0, Math.floor(Number(amount) || 0));
    try {
      localStorage.setItem(getCoinKey(), String(safeVal));
    } catch (e) {}
    updateCoinHudUI();
  };

  window.addCoinBalance = function(delta) {
    const cur = window.getCoinBalance();
    window.setCoinBalance(cur + (Number(delta) || 0));
    return window.getCoinBalance();
  };

  function loadSkillState() {
    try {
      const raw = localStorage.getItem(getSkillKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            unlocked: parsed.unlocked || {},
            equipped: parsed.equipped || {}
          };
        }
      }
    } catch (e) {}
    return { unlocked: {}, equipped: {} };
  }

  function saveSkillState(st) {
    try {
      localStorage.setItem(getSkillKey(), JSON.stringify(st));
    } catch (e) {}
  }

  function normalizeCharId(rawNameOrId) {
    const s = String(rawNameOrId || "").toLowerCase();
    if (s.includes("blaze") || s.includes("ブレイズ")) return "blaze";
    if (s.includes("viper") || s.includes("ヴァイパー")) return "viper";
    if (s.includes("titan") || s.includes("タイタン")) return "titan";
    if (s.includes("saital") || s.includes("サイタル")) return "saital";
    if (s.includes("eric") || s.includes("エリック")) return "eric";
    if (s.includes("frost") || s.includes("フロスト")) return "frost";
    if (s.includes("pom") || s.includes("ポム")) return "pom";
    if (s.includes("centaur") || s.includes("ケンタウロス")) return "centaur";
    if (s.includes("rearn") || s.includes("リアーン")) return "rearn";
    if (s.includes("forever") || s.includes("フォーエバー")) return "forever";
    if (s.includes("magnarts") || s.includes("マグナーツ")) return "magnarts";
    return s;
  }

  function getGameStateObj() {
    if (typeof gameState !== "undefined" && gameState) return gameState;
    if (window.gameState) return window.gameState;
    return null;
  }

  function getBattlePlayerEntity() {
    const gs = getGameStateObj();
    if (gs) {
      if (gs.player) return gs.player;
      const list = gs.players || gs.brawlers || gs.entities || [];
      if (Array.isArray(list)) {
        const p = list.find((b) => b && b.isPlayer);
        if (p) return p;
      }
    }
    if (window.player) return window.player;
    return null;
  }

  function getBattleAllEntities() {
    const gs = getGameStateObj();
    if (!gs) return [];
    if (Array.isArray(gs.players)) return gs.players;
    if (Array.isArray(gs.brawlers)) return gs.brawlers;
    if (Array.isArray(gs.entities)) return gs.entities;
    return [];
  }

  function getBattleProjectilesArray() {
    const gs = getGameStateObj();
    if (gs && Array.isArray(gs.projectiles)) return gs.projectiles;
    return null;
  }

  function getSelectedCharId() {
    const bp = getBattlePlayerEntity();
    if (bp && bp.role) return normalizeCharId(bp.role);
    if (window.selectedBrawlerId) return normalizeCharId(window.selectedBrawlerId);
    if (window.currentBrawler && window.currentBrawler.id) return normalizeCharId(window.currentBrawler.id);
    const gs = getGameStateObj();
    if (gs && gs.selectedChar) return normalizeCharId(gs.selectedChar);
    const saved = localStorage.getItem("selectedBrawler") || localStorage.getItem("shadowBrawl_selectedChar");
    if (saved) return normalizeCharId(saved);

    const bodyTxt = document.body ? document.body.innerText : "";
    const pairs = [
      ["magnarts", "MAGNARTS"], ["magnarts", "マグナーツ"],
      ["frost", "FROST"], ["frost", "フロスト"],
      ["blaze", "BLAZE"], ["blaze", "ブレイズ"],
      ["viper", "VIPER"], ["viper", "ヴァイパー"],
      ["titan", "TITAN"], ["titan", "タイタン"],
      ["saital", "SAITAL"], ["saital", "サイタル"],
      ["eric", "ERIC"], ["eric", "エリック"],
      ["pom", "POM"], ["pom", "ポム"],
      ["centaur", "CENTAUR"], ["centaur", "ケンタウロス"],
      ["rearn", "REARN"], ["rearn", "リアーン"],
      ["forever", "FOREVER"], ["forever", "フォーエバー"]
    ];
    for (const [cid, kw] of pairs) {
      if (bodyTxt.includes(kw)) return cid;
    }
    return "frost";
  }

  function isHomeLobbyVisible() {
    const gs = getGameStateObj();
    if (gs && (gs.isPlaying || gs.inMatch || gs.running || gs.active)) {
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
      if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn" || el.id === "bsHomeEmeraldBadge" || el.id === "bsHomeCoinBadge") continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (txt.length > 30) continue;
      if (txt.includes("PLAY") || txt.includes("キャラ選択") || txt.includes("バックパック")) {
        const st = window.getComputedStyle(el);
        if (st.display !== "none" && st.visibility !== "hidden" && parseFloat(st.opacity || "1") > 0) {
          const r = el.getBoundingClientRect();
          if (r.width > 20 && r.height > 20) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function isActualGameplayActive() {
    if (isHomeLobbyVisible() || isCharDetailScreenOpen()) return false;

    const gs = getGameStateObj();
    const p = getBattlePlayerEntity();
    if (!gs || !p) return false;

    if (gs.isLobby || gs.isBattleCard || gs.showBattleCard || gs.battleCardTimer > 0 || gs.introTimer > 0) {
      return false;
    }
    if (gs.gameOver || gs.isGameOver || gs.resultShown || gs.matchEnded) {
      return false;
    }

    const checkEls = document.querySelectorAll("div, span, h1, h2");
    for (let i = 0; i < checkEls.length; i++) {
      const el = checkEls[i];
      if (!el || el.id === "bsBattleSpecialSkillBtn") continue;
      if (el.children.length > 2) continue;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity || "1") === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;

      const txt = (el.textContent || "").trim();
      if (
        txt === "VS" ||
        txt.includes("マッチング中") ||
        txt.includes("プレイヤーを検索中") ||
        txt.includes("バトル開始") ||
        txt === "VICTORY" ||
        txt === "DEFEAT" ||
        txt === "DRAW" ||
        txt.includes("ホームへ戻る") ||
        txt.includes("一覧へ戻る")
      ) {
        return false;
      }
    }

    return typeof p.hp === "number" && typeof p.x === "number";
  }

  function ensureCoinHudBadge() {
    let badge = document.getElementById("bsHomeCoinBadge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "bsHomeCoinBadge";
      badge.style.cssText = `
        position: fixed;
        top: 16px;
        right: 356px;
        z-index: 9800;
        display: flex;
        align-items: center;
        gap: 6px;
        background: linear-gradient(180deg, #1e293b 0%, #090d16 100%);
        border: 2px solid #eab308;
        box-shadow: 0 3px 0 #713f12, 0 0 12px rgba(234, 179, 8, 0.45);
        border-radius: 12px;
        padding: 6px 13px;
        color: #ffffff;
        font-weight: 900;
        font-size: 14px;
        user-select: none;
      `;
      document.body.appendChild(badge);
    }

    const emBadge = document.getElementById("bsHomeEmeraldBadge");
    if (emBadge) {
      const er = emBadge.getBoundingClientRect();
      if (er.left > 110 && er.width > 0) {
        badge.style.right = `${Math.round(window.innerWidth - er.left + 10)}px`;
        badge.style.top = `${Math.round(er.top)}px`;
      }
    }

    updateCoinHudUI();
    return badge;
  }

  function updateCoinHudUI() {
    const badge = document.getElementById("bsHomeCoinBadge");
    if (!badge) return;
    badge.innerHTML = `
      <span style="font-size:15px; filter:drop-shadow(0 0 4px rgba(250,204,21,0.85));">🪙</span>
      <span style="color:#fde047; letter-spacing:0.03em;">${window.getCoinBalance()}</span>
    `;
  }

  // ==========================================================================
  // キャラ詳細画面の「体力 (HP)」カードの真上に配置
  // ==========================================================================
  let lastDetailRenderKey = "";

  function isCharDetailScreenOpen() {
    const all = document.querySelectorAll("button, a, div, span");
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (!el || el.id === "bsCharDetailSpecialSkillCard") continue;
      if (el.children.length > 2) continue;
      const txt = (el.textContent || "").trim();
      if (!txt.includes("一覧へ戻る")) continue;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity || "1") === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10 && r.top >= 0 && r.top < 150) {
        return true;
      }
    }
    return false;
  }

  function measureHpBoxRect() {
    const all = document.querySelectorAll("div, section");
    let bestRect = null;
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (!el || el.id === "bsCharDetailSpecialSkillCard") continue;
      const txt = el.textContent || "";
      if (!txt.includes("体力") || !txt.includes("HP")) continue;
      if (txt.includes("通常攻撃") || txt.includes("ウルト")) continue;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.left > window.innerWidth * 0.45 && r.width >= 200 && r.height >= 35 && r.height <= 140) {
        if (!bestRect || r.width > bestRect.width) {
          bestRect = r;
        }
      }
    }
    return bestRect;
  }

  function detectDetailScreenCharId() {
    const all = document.querySelectorAll("button, div, span, h1, h2");
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (el.children.length > 2) continue;
      const txt = (el.textContent || "").trim();
      if (txt.includes("を選択") && txt.length <= 25) {
        const r = el.getBoundingClientRect();
        if (r.width > 20 && r.top >= 0 && r.top < 140) {
          return normalizeCharId(txt);
        }
      }
    }
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (el.children.length > 1) continue;
      const r = el.getBoundingClientRect();
      if (r.top >= 0 && r.top < 120 && r.left > window.innerWidth * 0.3 && r.right < window.innerWidth * 0.7) {
        const cid = normalizeCharId(el.textContent);
        if (["blaze", "viper", "titan", "saital", "eric", "frost", "pom", "centaur", "rearn", "forever", "magnarts"].includes(cid)) {
          return cid;
        }
      }
    }
    return getSelectedCharId();
  }

  function syncCharDetailSpecialSkillCard() {
    const existingCard = document.getElementById("bsCharDetailSpecialSkillCard");

    if (!isCharDetailScreenOpen()) {
      if (existingCard) existingCard.remove();
      lastDetailRenderKey = "";
      return;
    }

    const hpRect = measureHpBoxRect();
    const activeChar = detectDetailScreenCharId();
    const coinBal = window.getCoinBalance();
    const st = loadSkillState();
    const skill = SPECIAL_SKILLS_DB[activeChar];

    let card = existingCard;
    if (!card) {
      card = document.createElement("div");
      card.id = "bsCharDetailSpecialSkillCard";
      document.body.appendChild(card);
    }

    const cardLeft = hpRect ? Math.round(hpRect.left) : Math.round(window.innerWidth * 0.56);
    const cardWidth = hpRect ? Math.round(hpRect.width) : Math.round(window.innerWidth * 0.41);
    const cardTop = hpRect ? Math.max(82, Math.round(hpRect.top - 78)) : 122;

    card.style.cssText = `
      position: fixed;
      left: ${cardLeft}px;
      top: ${cardTop}px;
      width: ${cardWidth}px;
      z-index: 2147483000;
      box-sizing: border-box;
      background: rgba(15, 23, 42, 0.96);
      border: 1.5px solid ${skill && st.unlocked[activeChar] ? skill.color : "rgba(148, 163, 184, 0.38)"};
      border-radius: 14px;
      padding: 8px 13px;
      color: #ffffff;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.7);
      pointer-events: auto;
    `;

    const renderKey = `${activeChar}_${coinBal}_${!!st.unlocked[activeChar]}_${!!st.equipped[activeChar]}`;
    if (lastDetailRenderKey === renderKey) return;
    lastDetailRenderKey = renderKey;

    if (!skill) {
      card.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; align-items:center; gap:7px;">
            <span style="font-size:15px;">⚡</span>
            <span style="font-size:12px; font-weight:900; color:#94a3b8;">スペシャルスキル</span>
          </div>
          <span style="font-size:11px; font-weight:900; color:#64748b; background:rgba(30,41,59,0.9); border:1px solid #334155; padding:3px 10px; border-radius:999px;">
            今後実装予定
          </span>
        </div>
      `;
      return;
    }

    const isUnlocked = !!st.unlocked[activeChar];
    const isEquipped = !!st.equipped[activeChar];
    const canAfford = coinBal >= skill.cost;

    const actionBtnHtml = !isUnlocked
      ? `<button id="bsDetailUnlockSkillBtn" type="button" style="
           background: ${canAfford ? "linear-gradient(180deg, #facc15 0%, #ca8a04 100%)" : "linear-gradient(180deg, #7f1d1d 0%, #450a0a 100%)"};
           border: 1.5px solid ${canAfford ? "#fef08a" : "#ef4444"};
           color: ${canAfford ? "#090d16" : "#fca5a5"};
           font-weight: 900;
           font-size: 11px;
           padding: 4px 11px;
           border-radius: 9px;
           cursor: ${canAfford ? "pointer" : "not-allowed"};
           white-space: nowrap;
           flex-shrink: 0;
         ">
           🪙 ${skill.cost} で解放
         </button>`
      : `<button id="bsDetailEquipSkillBtn" type="button" style="
           background: ${isEquipped ? "linear-gradient(180deg, #22c55e 0%, #15803d 100%)" : "linear-gradient(180deg, #334155 0%, #1e293b 100%)"};
           border: 1.5px solid ${isEquipped ? "#86efac" : "#64748b"};
           color: #ffffff;
           font-weight: 900;
           font-size: 11px;
           padding: 4px 11px;
           border-radius: 9px;
           cursor: pointer;
           white-space: nowrap;
           flex-shrink: 0;
         ">
           ${isEquipped ? "✔ 装備中" : "⚡ 装備する"}
         </button>`;

    card.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:3px;">
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
          <span style="font-size:14px;">${skill.icon}</span>
          <span style="font-size:12px; font-weight:900; color:${skill.color};">${skill.name}</span>
          <span style="font-size:10px; font-weight:800; color:#cbd5e1; background:rgba(255,255,255,0.08); padding:1px 6px; border-radius:999px;">
            CT ${skill.cooldownSec}秒
          </span>
        </div>
        <div style="display:flex; align-items:center; gap:7px;">
          ${!isUnlocked ? `<span style="font-size:11px; font-weight:900; color:${canAfford ? "#fde047" : "#f87171"};">所持 🪙${coinBal}</span>` : ""}
          ${actionBtnHtml}
        </div>
      </div>
      <div style="font-size:10.5px; line-height:1.35; color:#cbd5e1;">
        ${skill.desc}
      </div>
    `;

    const unlockBtn = card.querySelector("#bsDetailUnlockSkillBtn");
    if (unlockBtn) {
      unlockBtn.onclick = (e) => {
        e.stopPropagation();
        const latestCoin = window.getCoinBalance();
        if (latestCoin < skill.cost) {
          unlockBtn.classList.remove("bs-skill-shake");
          void unlockBtn.offsetWidth;
          unlockBtn.classList.add("bs-skill-shake");
          return;
        }
        window.setCoinBalance(latestCoin - skill.cost);
        const latest = loadSkillState();
        latest.unlocked[activeChar] = true;
        latest.equipped[activeChar] = true;
        saveSkillState(latest);
        lastDetailRenderKey = "";
        syncCharDetailSpecialSkillCard();
      };
    }

    const equipBtn = card.querySelector("#bsDetailEquipSkillBtn");
    if (equipBtn) {
      equipBtn.onclick = (e) => {
        e.stopPropagation();
        const latest = loadSkillState();
        latest.equipped[activeChar] = !latest.equipped[activeChar];
        saveSkillState(latest);
        lastDetailRenderKey = "";
        syncCharDetailSpecialSkillCard();
      };
    }
  }

  // ==========================================================================
  // 専用オーバーレイキャンバス（ゲーム本体の描画に消されない最前面レイヤー）
  // ==========================================================================
  function getOrCreateSkillOverlayCanvas() {
    let ov = document.getElementById("bsSpecialSkillOverlayCanvas");
    if (!ov) {
      ov = document.createElement("canvas");
      ov.id = "bsSpecialSkillOverlayCanvas";
      ov.style.cssText = `
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 2147482500;
      `;
      document.body.appendChild(ov);
    }
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(window.innerWidth * dpr);
    const targetH = Math.round(window.innerHeight * dpr);
    if (ov.width !== targetW || ov.height !== targetH) {
      ov.width = targetW;
      ov.height = targetH;
    }
    return ov;
  }

  function worldToScreenPos(wx, wy) {
    const gs = getGameStateObj();
    const mainCanvas = document.querySelector("canvas:not(#bsSpecialSkillOverlayCanvas)");
    const cam = (gs && (gs.camera || gs.cam)) || null;

    if (cam && typeof cam.x === "number" && typeof cam.y === "number" && mainCanvas) {
      const rect = mainCanvas.getBoundingClientRect();
      const scaleX = rect.width / (mainCanvas.width || rect.width || 1);
      const scaleY = rect.height / (mainCanvas.height || rect.height || 1);
      const zoom = cam.zoom || 1;
      const sx = rect.left + ((wx - cam.x) * zoom + (mainCanvas.width * 0.5)) * scaleX;
      const sy = rect.top + ((wy - cam.y) * zoom + (mainCanvas.height * 0.5)) * scaleY;
      return { x: sx, y: sy, zoom: zoom * scaleX };
    }
    return { x: wx, y: wy, zoom: 1 };
  }

  // ==========================================================================
  // 高精細 16x16 ドット絵「魔導書」スプライト生成（オフスクリーンキャッシュ）
  // ==========================================================================
  let cachedGrimoireSprite = null;
  function getGrimoirePixelSprite() {
    if (cachedGrimoireSprite) return cachedGrimoireSprite;

    // 16x16 高精細ドット絵マップ（.:透明, K:黒枠, G:黄金装飾, Y:明金ハイライト, P:濃紫表紙, M:マゼンタ魔法光, W:白ページ, C:水色ルーン）
    const grid = [
      "..KKKKKKKKKKKK..",
      ".KGGGGGGGGGGGGK.",
      "KGPPPPPPPPPPPPGK",
      "KGPWWWWWWWWWWPGK",
      "KGPWCCCCCCCCWPGK",
      "KGPWCYYYYYYCWPGK",
      "KGPWCYMMMMYCWPGK",
      "KGPWCYMCCMYCWPGK",
      "KGPWCYMCCMYCWPGK",
      "KGPWCYMMMMYCWPGK",
      "KGPWCYYYYYYCWPGK",
      "KGPWCCCCCCCCWPGK",
      "KGPWWWWWWWWWWPGK",
      "KGPPPPPPPPPPPPGK",
      ".KGGGGGGGGGGGGK.",
      "..KKKKKKKKKKKK.."
    ];
    const palette = {
      K: "#090d16",
      G: "#d97706",
      Y: "#fef08a",
      P: "#581c87",
      M: "#ec4899",
      W: "#f8fafc",
      C: "#38bdf8"
    };

    const off = document.createElement("canvas");
    off.width = 48;
    off.height = 48;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    const pxSize = 3; // 16 * 3 = 48px のくっきりドット絵

    for (let y = 0; y < 16; y++) {
      const row = grid[y];
      for (let x = 0; x < 16; x++) {
        const ch = row[x];
        if (palette[ch]) {
          octx.fillStyle = palette[ch];
          octx.fillRect(x * pxSize, y * pxSize, pxSize, pxSize);
        }
      }
    }
    cachedGrimoireSprite = off;
    return off;
  }

  // ==========================================================================
  // 通常攻撃スティックのエイム操作監視
  // ==========================================================================
  const aimStickState = {
    isAiming: false,
    aimAngle: null,
    pointerId: null,
    justReleasedShot: false
  };

  window.addEventListener("pointerdown", (e) => {
    if (e.target && e.target.id === "bsBattleSpecialSkillBtn") return;
    if (e.clientX > window.innerWidth * 0.5 && e.clientY > window.innerHeight * 0.45) {
      aimStickState.isAiming = true;
      aimStickState.pointerId = e.pointerId;
      aimStickState.startX = e.clientX;
      aimStickState.startY = e.clientY;
    }
  }, true);

  window.addEventListener("pointermove", (e) => {
    if (aimStickState.isAiming && e.pointerId === aimStickState.pointerId) {
      const dx = e.clientX - aimStickState.startX;
      const dy = e.clientY - aimStickState.startY;
      if (Math.hypot(dx, dy) > 8) {
        aimStickState.aimAngle = Math.atan2(dy, dx);
      }
    }
  }, true);

  window.addEventListener("pointerup", (e) => {
    if (e.pointerId === aimStickState.pointerId) {
      aimStickState.isAiming = false;
      aimStickState.pointerId = null;
      aimStickState.justReleasedShot = true;
    }
  }, true);

  window.addEventListener("pointercancel", (e) => {
    if (e.pointerId === aimStickState.pointerId) {
      aimStickState.isAiming = false;
      aimStickState.pointerId = null;
    }
  }, true);

  // ==========================================================================
  // サイタルの「魔導書」召喚・AI追尾・毎秒500回復・敵弾による破壊エンジン
  // ==========================================================================
  const saitalGrimoires = [];
  let saitalNextAttackSummons = false;

  function spawnSaitalGrimoire(p, angle) {
    if (!p) return;
    while (saitalGrimoires.length >= 3) {
      saitalGrimoires.shift();
    }
    const spawnDist = 52;
    const gx = p.x + Math.cos(angle) * spawnDist;
    const gy = p.y + Math.sin(angle) * spawnDist;

    saitalGrimoires.push({
      id: `grimoire_${Date.now()}_${Math.random()}`,
      ownerId: p.id,
      team: p.team,
      x: gx,
      y: gy,
      hp: 4000,
      maxHp: 4000,
      healAcc: 0,
      pulsePhase: 0
    });
  }

  function updateSaitalGrimoires(dt) {
    if (saitalGrimoires.length === 0) return;

    const entities = getBattleAllEntities();
    const projs = getBattleProjectilesArray();

    for (let i = saitalGrimoires.length - 1; i >= 0; i--) {
      const book = saitalGrimoires[i];
      book.pulsePhase += dt * 4.5;

      // 敵の弾が当たったら魔導書がダメージを受け、HP4000を削られると破壊
      if (Array.isArray(projs)) {
        for (let j = projs.length - 1; j >= 0; j--) {
          const pr = projs[j];
          if (!pr || pr.team === book.team || pr.dead) continue;
          const hitDist = Math.hypot((pr.x || 0) - book.x, (pr.y || 0) - book.y);
          if (hitDist <= 24 + (pr.radius || 8)) {
            const dmg = Number(pr.damage) || 300;
            book.hp -= dmg;
            if (!pr.piercing) {
              projs.splice(j, 1);
            }
            if (book.hp <= 0) break;
          }
        }
      }

      if (book.hp <= 0) {
        saitalGrimoires.splice(i, 1);
        continue;
      }

      // 体力が3割（30%）以下の味方を探す
      let targetAlly = null;
      let lowestRatio = 0.3001;
      for (let k = 0; k < entities.length; k++) {
        const ally = entities[k];
        if (!ally || ally.dead || ally.team !== book.team) continue;
        if (typeof ally.hp !== "number" || typeof ally.maxHp !== "number" || ally.maxHp <= 0) continue;
        const ratio = ally.hp / ally.maxHp;
        if (ratio <= 0.30 && ratio < lowestRatio) {
          lowestRatio = ratio;
          targetAlly = ally;
        }
      }

      // 体力3割以下の味方の後ろについていき、毎秒500回復させる
      if (targetAlly) {
        const facing = typeof targetAlly.facingAngle === "number" ? targetAlly.facingAngle : 0;
        const behindX = targetAlly.x - Math.cos(facing) * 36;
        const behindY = targetAlly.y - Math.sin(facing) * 36;

        const dx = behindX - book.x;
        const dy = behindY - book.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const moveSpeed = 350;
          const step = Math.min(dist, moveSpeed * dt);
          book.x += (dx / dist) * step;
          book.y += (dy / dist) * step;
        }

        book.healAcc += dt;
        if (book.healAcc >= 0.25) {
          const ticks = Math.floor(book.healAcc / 0.25);
          book.healAcc -= ticks * 0.25;
          const healAmount = 125 * ticks; // 0.25秒ごとに125 = 毎秒500回復

          for (let k = 0; k < entities.length; k++) {
            const ally = entities[k];
            if (!ally || ally.dead || ally.team !== book.team) continue;
            if (typeof ally.hp !== "number" || typeof ally.maxHp !== "number") continue;
            if (ally.hp / ally.maxHp <= 0.30) {
              const d = Math.hypot(ally.x - book.x, ally.y - book.y);
              if (d <= 130) {
                ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
              }
            }
          }
        }
      } else {
        // 3割以下の味方がいないときは召喚者の後ろを浮遊追尾
        const owner = entities.find((e) => e && e.id === book.ownerId && !e.dead);
        if (owner) {
          const offsetAngle = (i - 1) * 0.85 + Math.PI;
          const tx = owner.x + Math.cos(offsetAngle) * 44;
          const ty = owner.y + Math.sin(offsetAngle) * 44;
          const dx = tx - book.x;
          const dy = ty - book.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 4) {
            const step = Math.min(dist, 290 * dt);
            book.x += (dx / dist) * step;
            book.y += (dy / dist) * step;
          }
        }
      }
    }
  }

  // ==========================================================================
  // エリック（クロス・テンペスト）：左上→右下、右上へワープ→左下＆軌道エフェクト
  // ==========================================================================
  const ericCrossState = {
    active: false,
    timer: 0,
    savedHp: 0,
    centerX: 0,
    centerY: 0,
    baseAngle: 0,
    slash1Done: false,
    warpDone: false,
    slash2Done: false
  };
  const ericSlashTrails = [];    // 軌道上に残る斬撃ラインエフェクト
  const ericTrailParticles = []; // 軌道上に残る火花・魔法粒子エフェクト

  function computeEricCrossPoints(cx, cy, baseAngle) {
    const halfLen = 120;
    // 1本目：左上 → 右下（baseAngle - 45度 から baseAngle + 45度 方向へ斜め横断）
    const slash1Angle = baseAngle + Math.PI * 0.25;
    const s1Start = {
      x: cx - Math.cos(slash1Angle) * halfLen,
      y: cy - Math.sin(slash1Angle) * halfLen
    };
    const s1End = {
      x: cx + Math.cos(slash1Angle) * halfLen,
      y: cy + Math.sin(slash1Angle) * halfLen
    };

    // 2本目：右上 → 左下（baseAngle + 135度 方向へ斜め横断）
    const slash2Angle = baseAngle + Math.PI * 0.75;
    const s2Start = {
      x: cx - Math.cos(slash2Angle) * halfLen,
      y: cy - Math.sin(slash2Angle) * halfLen
    };
    const s2End = {
      x: cx + Math.cos(slash2Angle) * halfLen,
      y: cy + Math.sin(slash2Angle) * halfLen
    };

    return { s1Start, s1End, slash1Angle, s2Start, s2End, slash2Angle };
  }

  function startEricCrossTempest(p, aimAngle) {
    if (!p) return;
    ericCrossState.active = true;
    ericCrossState.timer = 0;
    ericCrossState.savedHp = p.hp;
    ericCrossState.baseAngle = aimAngle;
    const lungeDist = 115;
    ericCrossState.centerX = p.x + Math.cos(aimAngle) * lungeDist;
    ericCrossState.centerY = p.y + Math.sin(aimAngle) * lungeDist;
    ericCrossState.slash1Done = false;
    ericCrossState.warpDone = false;
    ericCrossState.slash2Done = false;
  }

  function spawnSlashTrailParticles(x1, y1, x2, y2, colorA, colorB) {
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 14;
      const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 14;
      ericTrailParticles.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * 55,
        vy: (Math.random() - 0.5) * 55,
        size: 3 + Math.random() * 4,
        color: i % 2 === 0 ? colorA : colorB,
        life: 0.75 + Math.random() * 0.25,
        maxLife: 1.0
      });
    }
  }

  function executeEricSlashSegment(p, startPt, endPt, slashAngle, centerPt) {
    p.x = endPt.x;
    p.y = endPt.y;
    p.facingAngle = slashAngle;

    // 軌道上に残る太い斬撃トレイル＋粒子を追加
    ericSlashTrails.push({
      x1: startPt.x,
      y1: startPt.y,
      x2: endPt.x,
      y2: endPt.y,
      life: 0.85,
      maxLife: 0.85,
      isWarp: false
    });
    spawnSlashTrailParticles(startPt.x, startPt.y, endPt.x, endPt.y, "#34d399", "#fef08a");

    // 軌道上の敵すべてに1撃1000ダメージ＋ノックバック
    const entities = getBattleAllEntities();
    for (let i = 0; i < entities.length; i++) {
      const enemy = entities[i];
      if (!enemy || enemy.dead || enemy.id === p.id || enemy.team === p.team) continue;

      const distToLine = pointToSegmentDistance(enemy.x, enemy.y, startPt.x, startPt.y, endPt.x, endPt.y);
      if (distToLine <= 48 + (enemy.radius || 18)) {
        if (typeof enemy.hp === "number") {
          enemy.hp = Math.max(0, enemy.hp - 1000);
        }
        const kbAngle = Math.atan2(enemy.y - centerPt.y, enemy.x - centerPt.x);
        const kbForce = 440;
        enemy.x += Math.cos(kbAngle) * 44;
        enemy.y += Math.sin(kbAngle) * 44;
        if (typeof enemy.kbVx === "number") enemy.kbVx = Math.cos(kbAngle) * kbForce;
        if (typeof enemy.kbVy === "number") enemy.kbVy = Math.sin(kbAngle) * kbForce;
      }
    }
  }

  function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function updateEricCrossTempest(dt) {
    // 軌道エフェクトの減衰更新
    for (let i = ericSlashTrails.length - 1; i >= 0; i--) {
      ericSlashTrails[i].life -= dt;
      if (ericSlashTrails[i].life <= 0) {
        ericSlashTrails.splice(i, 1);
      }
    }
    for (let i = ericTrailParticles.length - 1; i >= 0; i--) {
      const pt = ericTrailParticles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) {
        ericTrailParticles.splice(i, 1);
      }
    }

    if (!ericCrossState.active) return;
    const p = getBattlePlayerEntity();
    if (!p || p.dead) {
      ericCrossState.active = false;
      return;
    }

    ericCrossState.timer += dt;

    // 発動中は体力が無限
    p.hp = p.maxHp || Math.max(p.hp, ericCrossState.savedHp, 9999);
    p.invulnerableTimer = 0.25;

    const pts = computeEricCrossPoints(ericCrossState.centerX, ericCrossState.centerY, ericCrossState.baseAngle);
    const centerPt = { x: ericCrossState.centerX, y: ericCrossState.centerY };

    // ステップ1（0.03秒）：左上から右下へ斬り抜け！
    if (!ericCrossState.slash1Done && ericCrossState.timer >= 0.03) {
      ericCrossState.slash1Done = true;
      p.x = pts.s1Start.x;
      p.y = pts.s1Start.y;
      executeEricSlashSegment(p, pts.s1Start, pts.s1End, pts.slash1Angle, centerPt);
    }

    // ステップ2（0.18秒）：右下から右上へ瞬間ワープ！（ワープ残像トレイルを残す）
    if (!ericCrossState.warpDone && ericCrossState.timer >= 0.18) {
      ericCrossState.warpDone = true;
      ericSlashTrails.push({
        x1: pts.s1End.x,
        y1: pts.s1End.y,
        x2: pts.s2Start.x,
        y2: pts.s2Start.y,
        life: 0.55,
        maxLife: 0.55,
        isWarp: true
      });
      spawnSlashTrailParticles(pts.s1End.x, pts.s1End.y, pts.s2Start.x, pts.s2Start.y, "#c084fc", "#38bdf8");
      p.x = pts.s2Start.x;
      p.y = pts.s2Start.y;
      p.facingAngle = pts.slash2Angle;
    }

    // ステップ3（0.28秒）：右上から左下へ斬り抜け！
    if (!ericCrossState.slash2Done && ericCrossState.timer >= 0.28) {
      ericCrossState.slash2Done = true;
      executeEricSlashSegment(p, pts.s2Start, pts.s2End, pts.slash2Angle, centerPt);
    }

    // 終了時に元の体力へ戻す
    if (ericCrossState.timer >= 0.55) {
      p.hp = ericCrossState.savedHp;
      ericCrossState.active = false;
    }
  }

  // ==========================================================================
  // 専用オーバーレイキャンバスへの全エフェクト描画（魔導書・エリックエイム線・斬撃残像）
  // ==========================================================================
  function renderSpecialSkillOverlay(inBattle) {
    const ov = getOrCreateSkillOverlayCanvas();
    const ctx = ov.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (!inBattle) return;

    const p = getBattlePlayerEntity();
    const sprite = getGrimoirePixelSprite();

    // 1. サイタルの魔導書描画（高精細ドット絵＋魔法陣オーラ＋HP4000バー）
    for (let i = 0; i < saitalGrimoires.length; i++) {
      const book = saitalGrimoires[i];
      const pos = worldToScreenPos(book.x, book.y);
      const bob = Math.sin(book.pulsePhase) * 4;
      const scale = Math.max(0.75, pos.zoom);

      ctx.save();
      // 回復フィールド魔法陣（足元リング）
      const ringRadius = 26 * scale + Math.sin(book.pulsePhase * 1.5) * 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + bob, ringRadius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(236, 72, 153, 0.18)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(244, 114, 182, 0.8)";
      ctx.stroke();

      // 高精細ドット絵魔導書の描画
      ctx.imageSmoothingEnabled = false;
      const drawSize = Math.round(38 * scale);
      ctx.drawImage(
        sprite,
        Math.round(pos.x - drawSize / 2),
        Math.round(pos.y - drawSize / 2 + bob),
        drawSize,
        drawSize
      );

      // 魔導書HPバー（最大4000）
      const barW = Math.round(42 * scale);
      const barH = 6;
      const bx = Math.round(pos.x - barW / 2);
      const by = Math.round(pos.y - drawSize / 2 - 11 + bob);
      const hpRatio = Math.max(0, Math.min(1, book.hp / book.maxHp));

      ctx.fillStyle = "rgba(9, 13, 22, 0.9)";
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = hpRatio > 0.35 ? "#f472b6" : "#ef4444";
      ctx.fillRect(bx, by, Math.round(barW * hpRatio), barH);
      ctx.restore();
    }

    // 2. エリックのエイム線（スキルボタンをホールド＆エイム中に出現するX字＋方向照準線）
    if (
      p &&
      !p.dead &&
      battleSkillRuntime.isHoldingBtn &&
      !battleSkillRuntime.isCancellingHold &&
      battleSkillRuntime.skill &&
      battleSkillRuntime.skill.charId === "eric"
    ) {
      const aimAngle = battleSkillRuntime.holdAimAngle;
      const centerWx = p.x + Math.cos(aimAngle) * 115;
      const centerWy = p.y + Math.sin(aimAngle) * 115;
      const pts = computeEricCrossPoints(centerWx, centerWy, aimAngle);

      const pScreen = worldToScreenPos(p.x, p.y);
      const cScreen = worldToScreenPos(centerWx, centerWy);
      const s1A = worldToScreenPos(pts.s1Start.x, pts.s1Start.y);
      const s1B = worldToScreenPos(pts.s1End.x, pts.s1End.y);
      const s2A = worldToScreenPos(pts.s2Start.x, pts.s2Start.y);
      const s2B = worldToScreenPos(pts.s2End.x, pts.s2End.y);

      ctx.save();
      // プレイヤーからのメインエイム線（破線＋発光）
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pScreen.x, pScreen.y);
      ctx.lineTo(cScreen.x, cScreen.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // 1本目：左上 → 右下の予測軌道ライン
      ctx.strokeStyle = "rgba(16, 185, 129, 0.9)";
      ctx.shadowColor = "#10b981";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s1A.x, s1A.y);
      ctx.lineTo(s1B.x, s1B.y);
      ctx.stroke();

      // 右下 → 右上へのワープ予測点線
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(192, 132, 252, 0.75)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s1B.x, s1B.y);
      ctx.lineTo(s2A.x, s2A.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // 2本目：右上 → 左下の予測軌道ライン
      ctx.strokeStyle = "rgba(52, 211, 153, 0.95)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(s2A.x, s2A.y);
      ctx.lineTo(s2B.x, s2B.y);
      ctx.stroke();

      // 始点・終点マーカー
      ctx.fillStyle = "#fef08a";
      for (const mk of [s1A, s1B, s2A, s2B]) {
        ctx.beginPath();
        ctx.arc(mk.x, mk.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. エリックの軌道上に残る斬撃エフェクト＆パーティクル描画
    for (let i = 0; i < ericSlashTrails.length; i++) {
      const tr = ericSlashTrails[i];
      const alpha = Math.max(0, tr.life / tr.maxLife);
      const a = worldToScreenPos(tr.x1, tr.y1);
      const b = worldToScreenPos(tr.x2, tr.y2);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (tr.isWarp) {
        // ワープ軌道（紫〜水色の空間裂け目エフェクト）
        ctx.setLineDash([10, 6]);
        ctx.strokeStyle = "#c084fc";
        ctx.shadowColor = "#a855f7";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      } else {
        // 斬撃軌道（外周エメラルド発光＋中心白閃光）
        ctx.strokeStyle = "#10b981";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 20;
        ctx.lineWidth = 14 * alpha + 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5 * alpha + 1.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = 0; i < ericTrailParticles.length; i++) {
      const pt = ericTrailParticles[i];
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const sp = worldToScreenPos(pt.x, pt.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(sp.x - pt.size / 2), Math.round(sp.y - pt.size / 2), Math.round(pt.size), Math.round(pt.size));
      ctx.restore();
    }
  }

  // ==========================================================================
  // バトル中の秒数制スペシャルスキル発動 ＆ 実戦闘エンジン
  // ==========================================================================
  const battleSkillRuntime = {
    activeCharId: null,
    skill: null,
    isActive: false,
    activeRemainSec: 0,
    cooldownRemainSec: 0,
    flameTickAcc: 0,
    lastTickMs: performance.now(),
    titanLastHp: null,
    viperSavedAlpha: null,
    saitalPrevAmmo: null,
    isHoldingBtn: false,
    holdPointerId: null,
    holdStartX: 0,
    holdStartY: 0,
    holdAimAngle: 0,
    isCancellingHold: false
  };

  window.activeSpecialSkillEffect = {
    isActive: false,
    skillId: null,
    charId: null,
    blazeFlameActive: false,
    blazeFlameDamage: 100,
    viperStealthActive: false,
    viperRapidFire: false,
    titanArmorActive: false,
    damageReductionRatio: 0,
    reflectRatio: 0,
    knockbackImmune: false
  };

  function resetBattleSkillRuntime() {
    const p = getBattlePlayerEntity();
    if (p) {
      if (battleSkillRuntime.viperSavedAlpha !== null) {
        p.alpha = battleSkillRuntime.viperSavedAlpha;
        battleSkillRuntime.viperSavedAlpha = null;
      }
      p.isStealth = false;
      p.stealthTimer = 0;
      p.invisibleTimer = 0;
      p.knockbackImmune = false;
    }
    battleSkillRuntime.isActive = false;
    battleSkillRuntime.activeRemainSec = 0;
    battleSkillRuntime.cooldownRemainSec = 0;
    battleSkillRuntime.flameTickAcc = 0;
    battleSkillRuntime.titanLastHp = null;
    battleSkillRuntime.saitalPrevAmmo = null;
    battleSkillRuntime.isHoldingBtn = false;
    battleSkillRuntime.isCancellingHold = false;
    saitalNextAttackSummons = false;
    saitalGrimoires.length = 0;
    ericCrossState.active = false;
    ericSlashTrails.length = 0;
    ericTrailParticles.length = 0;
    syncGlobalSkillEffectFlags();
  }

  function syncGlobalSkillEffectFlags() {
    const sk = battleSkillRuntime.isActive ? battleSkillRuntime.skill : null;
    const eff = window.activeSpecialSkillEffect;

    eff.isActive = !!sk;
    eff.skillId = sk ? sk.id : null;
    eff.charId = sk ? sk.charId : null;

    eff.blazeFlameActive = !!(sk && sk.charId === "blaze");
    eff.viperStealthActive = !!(sk && sk.charId === "viper");
    eff.viperRapidFire = !!(sk && sk.charId === "viper");
    eff.titanArmorActive = !!(sk && sk.charId === "titan");

    eff.damageReductionRatio = eff.titanArmorActive ? 0.60 : 0;
    eff.reflectRatio = eff.titanArmorActive ? 0.30 : 0;
    eff.knockbackImmune = eff.titanArmorActive;
  }

  function spawnBlazeAimedFlame(p) {
    const projs = getBattleProjectilesArray();
    if (!p || !projs || p.dead) return;

    const ammoCostPerFlame = 0.085;
    if (typeof p.ammo === "number" && p.ammo < ammoCostPerFlame) {
      return;
    }

    const gs = getGameStateObj();
    let angle = (typeof p.facingAngle === "number") ? p.facingAngle : 0;
    if (aimStickState.isAiming && typeof aimStickState.aimAngle === "number") {
      angle = aimStickState.aimAngle;
      p.facingAngle = angle;
    } else if (gs && typeof gs.aimAngle === "number") {
      angle = gs.aimAngle;
      p.facingAngle = angle;
    } else if (typeof p.aimAngle === "number") {
      angle = p.aimAngle;
      p.facingAngle = angle;
    }

    if (typeof p.ammo === "number") {
      p.ammo = Math.max(0, p.ammo - ammoCostPerFlame);
    }
    p.outOfCombatTimer = 0;
    p.revealedTimer = 1.5;

    const spread = (Math.random() - 0.5) * 0.20;
    const shotAngle = angle + spread;
    const speed = 720;
    const range = p.range || 380;
    const life = range / speed;
    const forwardX = Math.cos(shotAngle);
    const forwardY = Math.sin(shotAngle);

    projs.push({
      ownerId: p.id,
      team: p.team,
      type: "blaze_orb",
      x: p.x + forwardX * 26,
      y: p.y + forwardY * 26,
      vx: forwardX * speed,
      vy: forwardY * speed,
      radius: 11,
      damage: 100,
      life: life,
      maxLife: life,
      color: "#f97316",
      isSpecialFlame: true
    });
  }

  function applyRealtimeCombatEffects(dt) {
    const p = getBattlePlayerEntity();
    if (!p || p.dead) return;

    const skill = battleSkillRuntime.skill;
    if (!battleSkillRuntime.isActive || !skill) return;

    // 1. ブレイズ
    if (skill.charId === "blaze") {
      p.attackCooldown = 0.15;
      const isFiringInput = aimStickState.isAiming || !!p.isAiming || !!p.isAttacking;
      if (isFiringInput) {
        battleSkillRuntime.flameTickAcc += dt;
        while (battleSkillRuntime.flameTickAcc >= 0.075) {
          battleSkillRuntime.flameTickAcc -= 0.075;
          spawnBlazeAimedFlame(p);
        }
      } else {
        battleSkillRuntime.flameTickAcc = 0.075;
      }
    }

    // 2. ヴァイパー
    if (skill.charId === "viper") {
      if (battleSkillRuntime.viperSavedAlpha === null) {
        battleSkillRuntime.viperSavedAlpha = (typeof p.alpha === "number") ? p.alpha : 1;
      }
      p.alpha = 0.22;
      p.isStealth = true;
      p.stealthTimer = Math.max(p.stealthTimer || 0, 0.2);
      p.invisibleTimer = Math.max(p.invisibleTimer || 0, 0.2);
      p.revealedTimer = 0;

      if (typeof p.attackCooldown === "number" && p.attackCooldown > 0.07) {
        p.attackCooldown = 0.07;
      }
    }

    // 3. タイタン
    if (skill.charId === "titan") {
      p.knockbackImmune = true;
      if (typeof p.kbVx === "number") p.kbVx = 0;
      if (typeof p.kbVy === "number") p.kbVy = 0;
      if (typeof p.knockbackX === "number") p.knockbackX = 0;
      if (typeof p.knockbackY === "number") p.knockbackY = 0;

      if (typeof p.hp === "number") {
        if (battleSkillRuntime.titanLastHp !== null && p.hp < battleSkillRuntime.titanLastHp) {
          const rawLoss = battleSkillRuntime.titanLastHp - p.hp;
          const healBack = Math.round(rawLoss * 0.60);
          const reflectDmg = Math.round(rawLoss * 0.30);

          p.hp = Math.min(p.maxHp || 99999, p.hp + healBack);

          if (reflectDmg > 0) {
            const entities = getBattleAllEntities();
            let nearestEnemy = null;
            let bestDist = Infinity;
            for (let i = 0; i < entities.length; i++) {
              const ent = entities[i];
              if (!ent || ent.dead || ent.id === p.id || ent.team === p.team) continue;
              const d = Math.hypot((ent.x || 0) - (p.x || 0), (ent.y || 0) - (p.y || 0));
              if (d < bestDist) {
                bestDist = d;
                nearestEnemy = ent;
              }
            }
            if (nearestEnemy && typeof nearestEnemy.hp === "number") {
              nearestEnemy.hp = Math.max(0, nearestEnemy.hp - reflectDmg);
            }
          }
        }
        battleSkillRuntime.titanLastHp = p.hp;
      }
    }

    // 4. サイタル：次の通常攻撃で高精細ドット絵魔導書を召喚！
    if (skill.charId === "saital" && saitalNextAttackSummons) {
      const curAmmo = typeof p.ammo === "number" ? p.ammo : null;
      const ammoSpent = (battleSkillRuntime.saitalPrevAmmo !== null && curAmmo !== null && curAmmo < battleSkillRuntime.saitalPrevAmmo - 0.5);

      if (ammoSpent || aimStickState.justReleasedShot) {
        aimStickState.justReleasedShot = false;
        saitalNextAttackSummons = false;
        const summonAngle = (typeof aimStickState.aimAngle === "number") ? aimStickState.aimAngle : (p.facingAngle || 0);
        spawnSaitalGrimoire(p, summonAngle);

        battleSkillRuntime.isActive = false;
        battleSkillRuntime.activeRemainSec = 0;
        battleSkillRuntime.cooldownRemainSec = skill.cooldownSec;
        syncGlobalSkillEffectFlags();
      }
      battleSkillRuntime.saitalPrevAmmo = curAmmo;
    }
  }

  function triggerSpecialSkillActivation(releasedAimAngle) {
    if (!battleSkillRuntime.skill) return;
    if (battleSkillRuntime.isActive || battleSkillRuntime.cooldownRemainSec > 0) return;

    const p = getBattlePlayerEntity();
    const skill = battleSkillRuntime.skill;

    battleSkillRuntime.isActive = true;
    battleSkillRuntime.activeRemainSec = skill.durationSec;
    battleSkillRuntime.flameTickAcc = 0.075;
    battleSkillRuntime.titanLastHp = (p && typeof p.hp === "number") ? p.hp : null;
    battleSkillRuntime.saitalPrevAmmo = (p && typeof p.ammo === "number") ? p.ammo : null;
    aimStickState.justReleasedShot = false;

    if (skill.charId === "saital") {
      saitalNextAttackSummons = true;
    } else if (skill.charId === "eric") {
      const finalAngle = (typeof releasedAimAngle === "number") ? releasedAimAngle : (p ? (p.facingAngle || 0) : 0);
      startEricCrossTempest(p, finalAngle);
    }

    syncGlobalSkillEffectFlags();
    applyRealtimeCombatEffects(0.016);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(340, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.18);
        g.gain.setValueAtTime(0.22, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.23);
      }
    } catch (e) {}
  }

  function updateBattleSkillHud(inBattle) {
    let hudBtn = document.getElementById("bsBattleSpecialSkillBtn");

    if (!inBattle) {
      if (hudBtn) hudBtn.style.display = "none";
      if (battleSkillRuntime.isActive || battleSkillRuntime.cooldownRemainSec > 0 || saitalGrimoires.length > 0 || ericSlashTrails.length > 0) {
        resetBattleSkillRuntime();
      }
      return;
    }

    const charId = getSelectedCharId();
    const skill = SPECIAL_SKILLS_DB[charId];
    const st = loadSkillState();
    const isReadyToUseInMatch = !!(skill && st.unlocked[charId] && st.equipped[charId]);

    if (!isReadyToUseInMatch) {
      if (hudBtn) hudBtn.style.display = "none";
      battleSkillRuntime.skill = null;
      return;
    }

    if (battleSkillRuntime.activeCharId !== charId) {
      battleSkillRuntime.activeCharId = charId;
      battleSkillRuntime.skill = skill;
      resetBattleSkillRuntime();
    }

    if (!hudBtn) {
      hudBtn = document.createElement("button");
      hudBtn.id = "bsBattleSpecialSkillBtn";
      hudBtn.type = "button";
      hudBtn.style.cssText = `
        position: fixed;
        right: 238px;
        bottom: 48px;
        z-index: 2147483000;
        width: 64px;
        height: 64px;
        border-radius: 999px;
        border: 3px solid #facc15;
        background: radial-gradient(circle, #334155 0%, #090d16 100%);
        box-shadow: 0 0 18px rgba(250, 204, 21, 0.75), 0 4px 0 #090d16;
        color: #ffffff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        user-select: none;
        touch-action: none;
        padding: 0;
        transition: transform 0.1s ease;
      `;

      hudBtn.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (battleSkillRuntime.isActive || battleSkillRuntime.cooldownRemainSec > 0) return;
        const p = getBattlePlayerEntity();
        battleSkillRuntime.isHoldingBtn = true;
        battleSkillRuntime.holdPointerId = e.pointerId;
        battleSkillRuntime.holdStartX = e.clientX;
        battleSkillRuntime.holdStartY = e.clientY;
        battleSkillRuntime.holdAimAngle = p ? (p.facingAngle || 0) : 0;
        battleSkillRuntime.isCancellingHold = false;
        try { hudBtn.setPointerCapture(e.pointerId); } catch (err) {}
      });

      hudBtn.addEventListener("pointermove", (e) => {
        if (!battleSkillRuntime.isHoldingBtn || e.pointerId !== battleSkillRuntime.holdPointerId) return;
        e.stopPropagation();
        const dx = e.clientX - battleSkillRuntime.holdStartX;
        const dy = e.clientY - battleSkillRuntime.holdStartY;
        const dist = Math.hypot(dx, dy);

        if (battleSkillRuntime.skill && battleSkillRuntime.skill.aimable) {
          if (dist > 10) {
            battleSkillRuntime.holdAimAngle = Math.atan2(dy, dx);
            const p = getBattlePlayerEntity();
            if (p) p.facingAngle = battleSkillRuntime.holdAimAngle;
            battleSkillRuntime.isCancellingHold = dist > 125;
          } else {
            battleSkillRuntime.isCancellingHold = false;
          }
        } else {
          battleSkillRuntime.isCancellingHold = dist > 55;
        }
      });

      const finishHold = (e) => {
        if (!battleSkillRuntime.isHoldingBtn || e.pointerId !== battleSkillRuntime.holdPointerId) return;
        e.stopPropagation();
        const wasCancelled = battleSkillRuntime.isCancellingHold;
        const aimAngle = battleSkillRuntime.holdAimAngle;
        battleSkillRuntime.isHoldingBtn = false;
        battleSkillRuntime.holdPointerId = null;
        battleSkillRuntime.isCancellingHold = false;
        try { hudBtn.releasePointerCapture(e.pointerId); } catch (err) {}

        if (!wasCancelled) {
          triggerSpecialSkillActivation(aimAngle);
        }
      };

      hudBtn.addEventListener("pointerup", finishHold);
      hudBtn.addEventListener("pointercancel", () => {
        battleSkillRuntime.isHoldingBtn = false;
        battleSkillRuntime.holdPointerId = null;
        battleSkillRuntime.isCancellingHold = false;
      });

      document.body.appendChild(hudBtn);
    }

    hudBtn.style.display = "flex";

    const nowMs = performance.now();
    const dt = Math.min(0.25, Math.max(0, (nowMs - battleSkillRuntime.lastTickMs) / 1000));
    battleSkillRuntime.lastTickMs = nowMs;

    updateSaitalGrimoires(dt);
    updateEricCrossTempest(dt);

    if (battleSkillRuntime.isActive) {
      battleSkillRuntime.activeRemainSec -= dt;
      applyRealtimeCombatEffects(dt);

      if (battleSkillRuntime.activeRemainSec <= 0) {
        const p = getBattlePlayerEntity();
        if (p && battleSkillRuntime.viperSavedAlpha !== null) {
          p.alpha = battleSkillRuntime.viperSavedAlpha;
          battleSkillRuntime.viperSavedAlpha = null;
        }
        if (p) {
          p.isStealth = false;
          p.knockbackImmune = false;
        }
        saitalNextAttackSummons = false;
        battleSkillRuntime.isActive = false;
        battleSkillRuntime.activeRemainSec = 0;
        battleSkillRuntime.cooldownRemainSec = skill.cooldownSec;
        battleSkillRuntime.titanLastHp = null;
        syncGlobalSkillEffectFlags();
      }
    } else if (battleSkillRuntime.cooldownRemainSec > 0) {
      battleSkillRuntime.cooldownRemainSec = Math.max(0, battleSkillRuntime.cooldownRemainSec - dt);
    }

    if (battleSkillRuntime.isHoldingBtn) {
      if (battleSkillRuntime.isCancellingHold) {
        hudBtn.style.transform = "scale(0.92)";
        hudBtn.style.borderColor = "#ef4444";
        hudBtn.style.boxShadow = "0 0 22px rgba(239, 68, 68, 0.85), 0 4px 0 #090d16";
        hudBtn.style.background = "radial-gradient(circle, #7f1d1d 0%, #090d16 90%)";
        hudBtn.innerHTML = `
          <span style="font-size:18px; line-height:1; color:#fca5a5;">✕</span>
          <span style="font-size:9px; font-weight:900; color:#fca5a5;">CANCEL</span>
        `;
      } else {
        hudBtn.style.transform = "scale(1.12)";
        hudBtn.style.borderColor = "#fef08a";
        hudBtn.style.boxShadow = `0 0 28px ${skill.glow}, 0 4px 0 #090d16`;
        hudBtn.style.background = `radial-gradient(circle, ${skill.color} 0%, #090d16 90%)`;
        hudBtn.innerHTML = `
          <span style="font-size:20px; line-height:1;">${skill.icon}</span>
          <span style="font-size:8.5px; font-weight:900; color:#ffffff;">${skill.aimable ? "エイム中" : "離して発動"}</span>
        `;
      }
    } else if (battleSkillRuntime.isActive) {
      hudBtn.style.transform = "scale(1)";
      hudBtn.style.borderColor = skill.color;
      hudBtn.style.boxShadow = `0 0 24px ${skill.glow}, 0 4px 0 #090d16`;
      hudBtn.style.background = `radial-gradient(circle, ${skill.color} 0%, #090d16 85%)`;
      hudBtn.innerHTML = `
        <span style="font-size:17px; line-height:1;">${skill.icon}</span>
        <span style="font-size:11px; font-weight:900; color:#ffffff;">${skill.charId === "saital" ? "通常で召喚" : `${battleSkillRuntime.activeRemainSec.toFixed(1)}s`}</span>
      `;
    } else if (battleSkillRuntime.cooldownRemainSec > 0) {
      hudBtn.style.transform = "scale(1)";
      hudBtn.style.borderColor = "#475569";
      hudBtn.style.boxShadow = "0 4px 0 #090d16";
      hudBtn.style.background = "rgba(15, 23, 42, 0.85)";
      hudBtn.innerHTML = `
        <span style="font-size:9px; font-weight:800; color:#94a3b8;">CT</span>
        <span style="font-size:14px; font-weight:900; color:#cbd5e1;">${Math.ceil(battleSkillRuntime.cooldownRemainSec)}s</span>
      `;
    } else {
      hudBtn.style.transform = "scale(1)";
      hudBtn.style.borderColor = skill.color;
      hudBtn.style.boxShadow = `0 0 20px ${skill.glow}, 0 4px 0 #090d16`;
      hudBtn.style.background = "radial-gradient(circle, #1e293b 0%, #090d16 100%)";
      hudBtn.innerHTML = `
        <span style="font-size:21px; line-height:1;">${skill.icon}</span>
        <span style="font-size:9px; font-weight:900; color:#fde047;">READY</span>
      `;
    }
  }

  function frameLoop() {
    const inLobby = isHomeLobbyVisible();
    const inBattle = isActualGameplayActive();
    const coinBadge = ensureCoinHudBadge();
    coinBadge.style.display = inLobby ? "flex" : "none";
    if (inLobby) {
      updateCoinHudUI();
    }
    syncCharDetailSpecialSkillCard();
    updateBattleSkillHud(inBattle);
    renderSpecialSkillOverlay(inBattle);
    requestAnimationFrame(frameLoop);
  }

  requestAnimationFrame(frameLoop);
})();
