// ============================================================================
// special_skills.js - 9キャラ対応（ブレイズオート追尾/専用エイム線・レアーン5発化＆5Wayエイム線追加版）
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
      maxCharges: 1,
      aimable: false,
      color: "#f97316",
      glow: "rgba(249, 115, 22, 0.75)",
      icon: "🔥",
      desc: "5秒間、専用エイム線を表示しリロードを徐々に消費しながら火炎弾を連続発射する。エイム操作中はその方向へ、操作しなければ自動で最寄りの敵を追尾する。（CT: 26秒）"
    },
    viper: {
      id: "viper_venom_stealth",
      charId: "viper",
      charName: "ヴァイパー",
      name: "ヴェノム・ステルス",
      cost: 1000,
      durationSec: 3,
      cooldownSec: 27,
      maxCharges: 1,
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
      maxCharges: 1,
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
      maxCharges: 1,
      aimable: false,
      color: "#ec4899",
      glow: "rgba(236, 72, 153, 0.75)",
      icon: "📖",
      desc: "発動後の通常攻撃で魔導書（HP4000・最大3体）を召喚。魔導書は自律的に動き回り、緑色の小さな玉で味方を500ずつ回復させ続ける。（CT: 24秒）"
    },
    eric: {
      id: "eric_cross_tempest",
      charId: "eric",
      charName: "エリック",
      name: "クロス・テンペスト",
      cost: 1000,
      durationSec: 0.75,
      cooldownSec: 30,
      maxCharges: 1,
      aimable: true,
      color: "#10b981",
      glow: "rgba(16, 185, 129, 0.8)",
      icon: "⚔️",
      desc: "遠さと方向を指定可能（2つの長方形X軌道）。発動中は体力無限になり、左上→右下・右上へワープ→左下へ斬り抜け1撃1000ダメージ＋ノックバック。（CT: 30秒）"
    },
    frost: {
      id: "frost_absolute_zero",
      charId: "frost",
      charName: "フロスト",
      name: "アブソリュート・ゼロ",
      cost: 1000,
      durationSec: 0.35,
      cooldownSec: 16,
      maxCharges: 1,
      aimable: false,
      color: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.85)",
      icon: "❄️",
      desc: "通常攻撃の範囲内にいる敵全員を3秒間凍らせ、移動も攻撃も一切できなくさせる。（CT: 16秒）"
    },
    pom: {
      id: "pom_spirit_charge",
      charId: "pom",
      charName: "ポム＆リル",
      name: "スピリット・チャージ",
      cost: 1000,
      durationSec: 0.25,
      cooldownSec: 42,
      maxCharges: 1,
      aimable: false,
      color: "#fbbf24",
      glow: "rgba(251, 191, 36, 0.85)",
      icon: "🐾",
      desc: "ガジェットを発動すると、ウルトゲージを20%チャージする。（CT: 42秒）"
    },
    centaur: {
      id: "centaur_gallop_rush",
      charId: "centaur",
      charName: "ケンタウロス",
      name: "ギャロップ・ラッシュ",
      cost: 1000,
      durationSec: 1.875,
      cooldownSec: 29,
      maxCharges: 2,
      aimable: false,
      color: "#f59e0b",
      glow: "rgba(245, 158, 11, 0.85)",
      icon: "🐎",
      desc: "最大2回まで使用可能。毎秒8mの速度で約15m高速ダッシュする。（2回使用後 CT: 29秒）"
    },
    rearn: {
      id: "rearn_prism_barrage",
      charId: "rearn",
      charName: "レアーン",
      name: "プリズム・バラージ",
      cost: 1000,
      durationSec: 5,
      cooldownSec: 22,
      maxCharges: 1,
      aimable: false,
      color: "#06b6d4",
      glow: "rgba(6, 182, 212, 0.85)",
      icon: "💠",
      desc: "5秒間、エイム線が5Wayプリズムラインに変化し、通常攻撃で発射する玉が2つから5つに増加する。（CT: 22秒）"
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
    if (s.includes("pom") || s.includes("ポム") || s.includes("リル")) return "pom";
    if (s.includes("centaur") || s.includes("ケンタウロス")) return "centaur";
    if (s.includes("rearn") || s.includes("リアーン") || s.includes("レアーン")) return "rearn";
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
      ["rearn", "REARN"], ["rearn", "リアーン"], ["rearn", "レアーン"],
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
  // 緑文字（回復）・赤文字（ダメージ）フローティングポップアップシステム
  // ==========================================================================
  const floatingTexts = [];

  function spawnFloatingCombatText(wx, wy, text, type = "damage") {
    const colorMap = {
      heal: "#4ade80",
      damage: "#f87171",
      freeze: "#38bdf8",
      info: "#facc15"
    };
    floatingTexts.push({
      x: wx + (Math.random() - 0.5) * 14,
      y: wy - 36,
      text: String(text),
      color: colorMap[type] || colorMap.damage,
      vy: -42,
      life: 0.95,
      maxLife: 0.95
    });
  }

  function updateFloatingCombatTexts(dt) {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
      }
    }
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
            CT ${skill.cooldownSec}秒${skill.maxCharges > 1 ? ` ・ ${skill.maxCharges}回` : ""}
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
  // 専用オーバーレイキャンバス＆位置ズレ完全解消 worldToScreenPos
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
    const p = getBattlePlayerEntity();
    const mainCanvas = document.querySelector("canvas:not(#bsSpecialSkillOverlayCanvas)");
    const cam = (gs && (gs.camera || gs.cam)) || null;

    if (mainCanvas) {
      const rect = mainCanvas.getBoundingClientRect();
      const cw = rect.width || window.innerWidth;
      const ch = rect.height || window.innerHeight;
      const zoom = (cam && typeof cam.zoom === "number") ? cam.zoom : 1;

      if (cam && typeof cam.x === "number" && typeof cam.y === "number") {
        const isCenterCam = p && Math.hypot(cam.x - p.x, cam.y - p.y) < Math.max(cw, ch) * 0.48;
        if (isCenterCam) {
          return {
            x: rect.left + cw * 0.5 + (wx - cam.x) * zoom,
            y: rect.top + ch * 0.5 + (wy - cam.y) * zoom,
            zoom
          };
        } else {
          return {
            x: rect.left + (wx - cam.x) * zoom,
            y: rect.top + (wy - cam.y) * zoom,
            zoom
          };
        }
      }

      if (p && typeof p.x === "number" && typeof p.y === "number") {
        return {
          x: rect.left + cw * 0.5 + (wx - p.x) * zoom,
          y: rect.top + ch * 0.5 + (wy - p.y) * zoom,
          zoom
        };
      }
    }

    return { x: wx, y: wy, zoom: 1 };
  }

  // ==========================================================================
  // 高精細 16x16 ドット絵「魔導書」スプライト
  // ==========================================================================
  let cachedGrimoireSprite = null;
  function getGrimoirePixelSprite() {
    if (cachedGrimoireSprite) return cachedGrimoireSprite;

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
    const pxSize = 3;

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
    hasMoved: false,
    aimAngle: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    justReleasedShot: false
  };

  window.addEventListener("pointerdown", (e) => {
    if (e.target && e.target.id === "bsBattleSpecialSkillBtn") return;
    if (e.clientX > window.innerWidth * 0.5 && e.clientY > window.innerHeight * 0.45) {
      aimStickState.isAiming = true;
      aimStickState.hasMoved = false;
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
        aimStickState.hasMoved = true;
        aimStickState.aimAngle = Math.atan2(dy, dx);
      }
    }
  }, true);

  window.addEventListener("pointerup", (e) => {
    if (e.pointerId === aimStickState.pointerId) {
      aimStickState.isAiming = false;
      aimStickState.hasMoved = false;
      aimStickState.pointerId = null;
      aimStickState.justReleasedShot = true;
    }
  }, true);

  window.addEventListener("pointercancel", (e) => {
    if (e.pointerId === aimStickState.pointerId) {
      aimStickState.isAiming = false;
      aimStickState.hasMoved = false;
      aimStickState.pointerId = null;
    }
  }, true);

  // ==========================================================================
  // ブレイズの現在ターゲット角度計算（エイム動かしていればその方向、動かさなければオートで最寄りの敵を追尾）
  // ==========================================================================
  function getBlazeActiveAimAngle(p) {
    if (!p) return 0;

    // 1. スティックを動かしてエイム線を出している場合は、その出した方向へ撃つ
    if (aimStickState.isAiming && aimStickState.hasMoved && typeof aimStickState.aimAngle === "number") {
      p.facingAngle = aimStickState.aimAngle;
      return aimStickState.aimAngle;
    }

    // 2. スティックを動かしていない場合はオートで一番近い敵を追尾する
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

    if (nearestEnemy) {
      const autoAng = Math.atan2(nearestEnemy.y - p.y, nearestEnemy.x - p.x);
      p.facingAngle = autoAng;
      return autoAng;
    }

    return (typeof p.facingAngle === "number") ? p.facingAngle : 0;
  }

  // ==========================================================================
  // レアーン（プリズム・バラージ）：スペスキ発動中の通常攻撃で弾が2発→5発に増加
  // ==========================================================================
  const rearnSeenProjectiles = new WeakSet();

  function processRearnPrismBarrage(p, isRearnActive) {
    const projs = getBattleProjectilesArray();
    if (!p || !Array.isArray(projs)) return;

    const currentLen = projs.length;
    for (let i = 0; i < currentLen; i++) {
      const pr = projs[i];
      if (!pr || pr.dead || rearnSeenProjectiles.has(pr)) continue;
      rearnSeenProjectiles.add(pr);

      if (!isRearnActive || pr.ownerId !== p.id || pr.isRearnExtraShot) continue;

      // 元の2発から合計5発になるよう、扇状に3発の追加プリズム弾を生成
      const baseAngle = Math.atan2(pr.vy || 0, pr.vx || 1);
      const speed = Math.hypot(pr.vx || 0, pr.vy || 0) || 740;
      const extraOffsets = [-0.24, 0, 0.24];

      for (let k = 0; k < extraOffsets.length; k++) {
        const ang = baseAngle + extraOffsets[k];
        const cloned = Object.assign({}, pr, {
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          color: k === 1 ? "#22d3ee" : "#a855f7",
          isRearnExtraShot: true
        });
        rearnSeenProjectiles.add(cloned);
        projs.push(cloned);
      }
    }
  }

  // ==========================================================================
  // サイタルの「魔導書」：自律移動 ＋ 緑色の小さな玉で味方を500回復
  // ==========================================================================
  const saitalGrimoires = [];
  const saitalGreenHealOrbs = [];
  let saitalNextAttackSummons = false;

  function spawnSaitalGrimoire(p, angle) {
    if (!p) return;
    while (saitalGrimoires.length >= 3) {
      saitalGrimoires.shift();
    }
    const spawnDist = 52;
    const gx = p.x + Math.cos(angle) * spawnDist;
    const gy = p.y + Math.sin(angle) * spawnDist;
    const rndAngle = Math.random() * Math.PI * 2;

    saitalGrimoires.push({
      id: `grimoire_${Date.now()}_${Math.random()}`,
      ownerId: p.id,
      team: p.team,
      x: gx,
      y: gy,
      vx: Math.cos(rndAngle) * 145,
      vy: Math.sin(rndAngle) * 145,
      wanderTimer: 0.8 + Math.random() * 1.2,
      hp: 4000,
      maxHp: 4000,
      orbShootTimer: 0.4,
      pulsePhase: 0
    });
  }

  function updateSaitalGrimoires(dt) {
    const entities = getBattleAllEntities();
    const projs = getBattleProjectilesArray();

    for (let i = saitalGreenHealOrbs.length - 1; i >= 0; i--) {
      const orb = saitalGreenHealOrbs[i];
      orb.life -= dt;
      if (orb.life <= 0) {
        saitalGreenHealOrbs.splice(i, 1);
        continue;
      }

      const target = entities.find((e) => e && e.id === orb.targetId && !e.dead);
      if (target) {
        const dx = target.x - orb.x;
        const dy = target.y - orb.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 22) {
          if (typeof target.hp === "number" && typeof target.maxHp === "number") {
            const actualHeal = Math.min(orb.healAmount, Math.max(0, target.maxHp - target.hp));
            target.hp = Math.min(target.maxHp, target.hp + orb.healAmount);
            spawnFloatingCombatText(target.x, target.y, `+${actualHeal > 0 ? actualHeal : 500}`, "heal");
          }
          saitalGreenHealOrbs.splice(i, 1);
          continue;
        }
        const speed = 380;
        orb.vx = (dx / dist) * speed;
        orb.vy = (dy / dist) * speed;
      }

      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
    }

    if (saitalGrimoires.length === 0) return;

    for (let i = saitalGrimoires.length - 1; i >= 0; i--) {
      const book = saitalGrimoires[i];
      book.pulsePhase += dt * 5;

      if (Array.isArray(projs)) {
        for (let j = projs.length - 1; j >= 0; j--) {
          const pr = projs[j];
          if (!pr || pr.team === book.team || pr.dead) continue;
          const hitDist = Math.hypot((pr.x || 0) - book.x, (pr.y || 0) - book.y);
          if (hitDist <= 24 + (pr.radius || 8)) {
            const dmg = Number(pr.damage) || 300;
            book.hp -= dmg;
            spawnFloatingCombatText(book.x, book.y, `-${Math.round(dmg)}`, "damage");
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

      book.wanderTimer -= dt;
      if (book.wanderTimer <= 0) {
        book.wanderTimer = 0.7 + Math.random() * 1.3;
        const owner = entities.find((e) => e && e.id === book.ownerId && !e.dead);
        let moveAngle = Math.random() * Math.PI * 2;
        if (owner) {
          const distFromOwner = Math.hypot(owner.x - book.x, owner.y - book.y);
          if (distFromOwner > 360) {
            moveAngle = Math.atan2(owner.y - book.y, owner.x - book.x) + (Math.random() - 0.5) * 0.8;
          }
        }
        const spd = 150 + Math.random() * 70;
        book.vx = Math.cos(moveAngle) * spd;
        book.vy = Math.sin(moveAngle) * spd;
      }
      book.x += book.vx * dt;
      book.y += book.vy * dt;

      book.orbShootTimer -= dt;
      if (book.orbShootTimer <= 0) {
        book.orbShootTimer = 0.9;

        let bestAlly = null;
        let bestScore = Infinity;
        for (let k = 0; k < entities.length; k++) {
          const ally = entities[k];
          if (!ally || ally.dead || ally.team !== book.team) continue;
          const d = Math.hypot(ally.x - book.x, ally.y - book.y);
          if (d > 420) continue;
          const missingHp = (ally.maxHp || 5000) - (ally.hp || 0);
          const score = missingHp > 0 ? d * 0.3 : d + 500;
          if (score < bestScore) {
            bestScore = score;
            bestAlly = ally;
          }
        }

        if (bestAlly) {
          const ang = Math.atan2(bestAlly.y - book.y, bestAlly.x - book.x);
          saitalGreenHealOrbs.push({
            x: book.x,
            y: book.y,
            vx: Math.cos(ang) * 380,
            vy: Math.sin(ang) * 380,
            targetId: bestAlly.id,
            team: book.team,
            healAmount: 500,
            life: 2.2
          });
        }
      }
    }
  }

  // ==========================================================================
  // フロスト（アブソリュート・ゼロ）：通常攻撃範囲内の敵を3秒間凍結
  // ==========================================================================
  const frozenEnemiesMap = new Map();
  const frostNovaWaves = [];

  function triggerFrostAbsoluteZero(p) {
    if (!p) return;
    const freezeRange = Number(p.range) || 340;
    const entities = getBattleAllEntities();
    let hitCount = 0;

    frostNovaWaves.push({
      x: p.x,
      y: p.y,
      maxRadius: freezeRange,
      life: 0.55,
      maxLife: 0.55
    });

    for (let i = 0; i < entities.length; i++) {
      const enemy = entities[i];
      if (!enemy || enemy.dead || enemy.id === p.id || enemy.team === p.team) continue;

      const dist = Math.hypot((enemy.x || 0) - p.x, (enemy.y || 0) - p.y);
      if (dist <= freezeRange + (enemy.radius || 18)) {
        hitCount++;
        frozenEnemiesMap.set(enemy.id, {
          remainSec: 3.0,
          lockX: enemy.x,
          lockY: enemy.y
        });
        spawnFloatingCombatText(enemy.x, enemy.y - 16, "❄️ 凍結 3.0s!", "freeze");
      }
    }

    if (hitCount === 0) {
      spawnFloatingCombatText(p.x, p.y - 16, "❄️ アブソリュート・ゼロ", "freeze");
    }
  }

  function updateFrozenEnemies(dt) {
    for (let i = frostNovaWaves.length - 1; i >= 0; i--) {
      frostNovaWaves[i].life -= dt;
      if (frostNovaWaves[i].life <= 0) {
        frostNovaWaves.splice(i, 1);
      }
    }

    if (frozenEnemiesMap.size === 0) return;
    const entities = getBattleAllEntities();

    for (const [enemyId, fState] of frozenEnemiesMap.entries()) {
      fState.remainSec -= dt;
      const enemy = entities.find((e) => e && e.id === enemyId && !e.dead);

      if (!enemy || fState.remainSec <= 0) {
        if (enemy) {
          enemy.isFrozen = false;
          enemy.stunTimer = 0;
        }
        frozenEnemiesMap.delete(enemyId);
        continue;
      }

      enemy.x = fState.lockX;
      enemy.y = fState.lockY;
      if (typeof enemy.vx === "number") enemy.vx = 0;
      if (typeof enemy.vy === "number") enemy.vy = 0;

      enemy.isFrozen = true;
      enemy.stunTimer = Math.max(enemy.stunTimer || 0, 0.2);
      enemy.freezeTimer = Math.max(enemy.freezeTimer || 0, 0.2);
      enemy.attackCooldown = Math.max(enemy.attackCooldown || 0, 0.35);
      enemy.isAttacking = false;
      enemy.isAiming = false;
    }
  }

  // ==========================================================================
  // ポム＆リル（スピリット・チャージ）：ウルトを20%チャージ（CT42秒）
  // ==========================================================================
  function triggerPomUltPartialCharge(p) {
    if (!p) return;
    const gs = getGameStateObj();
    const addPercent = 20;

    if (typeof p.ultCharge === "number") {
      const maxU = (typeof p.maxUltCharge === "number" && p.maxUltCharge > 0) ? p.maxUltCharge : 100;
      p.ultCharge = Math.min(maxU, p.ultCharge + (maxU * (addPercent / 100)));
    }
    if (typeof p.superCharge === "number") {
      p.superCharge = Math.min(100, p.superCharge + addPercent);
    }
    if (typeof p.ult === "number") {
      const maxU = (typeof p.maxUlt === "number" && p.maxUlt > 0) ? p.maxUlt : 100;
      p.ult = Math.min(maxU, p.ult + (maxU * (addPercent / 100)));
    }
    if (typeof p.super === "number") {
      p.super = Math.min(100, p.super + addPercent);
    }
    if (typeof p.ultGauge === "number") {
      p.ultGauge = Math.min(100, p.ultGauge + addPercent);
    }

    if (gs) {
      if (typeof gs.ultCharge === "number") gs.ultCharge = Math.min(100, gs.ultCharge + addPercent);
      if (typeof gs.superCharge === "number") gs.superCharge = Math.min(100, gs.superCharge + addPercent);
    }

    spawnFloatingCombatText(p.x, p.y - 12, "🐾 ウルト +20% チャージ！", "info");
  }

  // ==========================================================================
  // ケンタウロス（ギャロップ・ラッシュ）：最大2回・毎秒8mで約15m高速ダッシュ
  // ==========================================================================
  const centaurDashState = {
    active: false,
    remainDist: 0,
    speedPxPerSec: 240,
    dirX: 1,
    dirY: 0,
    prevX: null,
    prevY: null,
    trailAcc: 0
  };
  const centaurDashTrails = [];

  function startCentaurGallopDash(p) {
    if (!p) return;
    let angle = (typeof p.facingAngle === "number") ? p.facingAngle : 0;

    if (centaurDashState.prevX !== null && centaurDashState.prevY !== null) {
      const mdx = p.x - centaurDashState.prevX;
      const mdy = p.y - centaurDashState.prevY;
      if (Math.hypot(mdx, mdy) > 0.5) {
        angle = Math.atan2(mdy, mdx);
      }
    } else if (typeof p.vx === "number" && typeof p.vy === "number" && Math.hypot(p.vx, p.vy) > 1) {
      angle = Math.atan2(p.vy, p.vx);
    }

    p.facingAngle = angle;
    centaurDashState.active = true;
    centaurDashState.remainDist = 450;
    centaurDashState.speedPxPerSec = 240;
    centaurDashState.dirX = Math.cos(angle);
    centaurDashState.dirY = Math.sin(angle);
    centaurDashState.trailAcc = 0;

    spawnFloatingCombatText(p.x, p.y - 12, "🐎 ギャロップ・ラッシュ！", "info");
  }

  function updateCentaurGallopDash(dt) {
    const p = getBattlePlayerEntity();
    if (p && !p.dead) {
      centaurDashState.prevX = p.x;
      centaurDashState.prevY = p.y;
    }

    for (let i = centaurDashTrails.length - 1; i >= 0; i--) {
      centaurDashTrails[i].life -= dt;
      if (centaurDashTrails[i].life <= 0) {
        centaurDashTrails.splice(i, 1);
      }
    }

    if (!centaurDashState.active) return;
    if (!p || p.dead) {
      centaurDashState.active = false;
      return;
    }

    const stepDist = Math.min(centaurDashState.remainDist, centaurDashState.speedPxPerSec * dt);
    p.x += centaurDashState.dirX * stepDist;
    p.y += centaurDashState.dirY * stepDist;
    centaurDashState.remainDist -= stepDist;

    centaurDashState.trailAcc += dt;
    if (centaurDashState.trailAcc >= 0.05) {
      centaurDashState.trailAcc = 0;
      centaurDashTrails.push({
        x: p.x,
        y: p.y,
        life: 0.35,
        maxLife: 0.35
      });
    }

    if (centaurDashState.remainDist <= 0) {
      centaurDashState.active = false;
    }
  }

  // ==========================================================================
  // エリック（クロス・テンペスト）：適正サイズの2つの長方形X軌道・遠さ指定
  // ==========================================================================
  const ERIC_SCALE = 2.0;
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
  const ericSlashTrails = [];
  const ericTrailParticles = [];

  function computeEricCrossRects(cx, cy, baseAngle) {
    const halfLen = 110 * ERIC_SCALE * 0.5;
    const halfWidth = 22 * ERIC_SCALE * 0.5;

    const buildRect = (angle) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const px = -sin;
      const py = cos;

      const start = { x: cx - cos * halfLen, y: cy - sin * halfLen };
      const end = { x: cx + cos * halfLen, y: cy + sin * halfLen };

      const corners = [
        { x: start.x + px * halfWidth, y: start.y + py * halfWidth },
        { x: end.x + px * halfWidth, y: end.y + py * halfWidth },
        { x: end.x - px * halfWidth, y: end.y - py * halfWidth },
        { x: start.x - px * halfWidth, y: start.y - py * halfWidth }
      ];

      return { start, end, angle, halfLen, halfWidth, corners };
    };

    const rect1 = buildRect(baseAngle + Math.PI * 0.25);
    const rect2 = buildRect(baseAngle + Math.PI * 0.75);
    return { rect1, rect2 };
  }

  function startEricCrossTempest(p, aimAngle, targetDistance) {
    if (!p) return;
    ericCrossState.active = true;
    ericCrossState.timer = 0;
    ericCrossState.savedHp = p.hp;
    ericCrossState.baseAngle = aimAngle;
    const dist = Math.max(60, Math.min(340, Number(targetDistance) || 160));
    ericCrossState.centerX = p.x + Math.cos(aimAngle) * dist;
    ericCrossState.centerY = p.y + Math.sin(aimAngle) * dist;
    ericCrossState.slash1Done = false;
    ericCrossState.warpDone = false;
    ericCrossState.slash2Done = false;
  }

  function spawnRectTrailParticles(rectObj, colorA, colorB) {
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const cx = rectObj.start.x + (rectObj.end.x - rectObj.start.x) * t;
      const cy = rectObj.start.y + (rectObj.end.y - rectObj.start.y) * t;
      const perpAngle = rectObj.angle + Math.PI * 0.5;
      const lateral = (Math.random() - 0.5) * rectObj.halfWidth * 1.6;
      ericTrailParticles.push({
        x: cx + Math.cos(perpAngle) * lateral,
        y: cy + Math.sin(perpAngle) * lateral,
        vx: (Math.random() - 0.5) * 60,
        vy: (Math.random() - 0.5) * 60,
        size: 4 + Math.random() * 4,
        color: i % 2 === 0 ? colorA : colorB,
        life: 0.8 + Math.random() * 0.3,
        maxLife: 1.1
      });
    }
  }

  function executeEricRectSlash(p, rectObj, centerPt) {
    p.x = rectObj.end.x;
    p.y = rectObj.end.y;
    p.facingAngle = rectObj.angle;

    ericSlashTrails.push({
      rect: rectObj,
      x1: rectObj.start.x,
      y1: rectObj.start.y,
      x2: rectObj.end.x,
      y2: rectObj.end.y,
      life: 0.9,
      maxLife: 0.9,
      isWarp: false
    });
    spawnRectTrailParticles(rectObj, "#34d399", "#fef08a");

    const entities = getBattleAllEntities();
    for (let i = 0; i < entities.length; i++) {
      const enemy = entities[i];
      if (!enemy || enemy.dead || enemy.id === p.id || enemy.team === p.team) continue;

      const distToLine = pointToSegmentDistance(
        enemy.x,
        enemy.y,
        rectObj.start.x,
        rectObj.start.y,
        rectObj.end.x,
        rectObj.end.y
      );
      if (distToLine <= rectObj.halfWidth + (enemy.radius || 18)) {
        if (typeof enemy.hp === "number") {
          enemy.hp = Math.max(0, enemy.hp - 1000);
          spawnFloatingCombatText(enemy.x, enemy.y - 12, "-1000", "damage");
        }
        const kbAngle = Math.atan2(enemy.y - centerPt.y, enemy.x - centerPt.x);
        const kbForce = 560;
        enemy.x += Math.cos(kbAngle) * 60;
        enemy.y += Math.sin(kbAngle) * 60;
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

    p.hp = p.maxHp || Math.max(p.hp, ericCrossState.savedHp, 9999);
    p.invulnerableTimer = 0.25;

    const { rect1, rect2 } = computeEricCrossRects(ericCrossState.centerX, ericCrossState.centerY, ericCrossState.baseAngle);
    const centerPt = { x: ericCrossState.centerX, y: ericCrossState.centerY };

    if (!ericCrossState.slash1Done && ericCrossState.timer >= 0.03) {
      ericCrossState.slash1Done = true;
      p.x = rect1.start.x;
      p.y = rect1.start.y;
      executeEricRectSlash(p, rect1, centerPt);
    }

    if (!ericCrossState.warpDone && ericCrossState.timer >= 0.18) {
      ericCrossState.warpDone = true;
      ericSlashTrails.push({
        rect: null,
        x1: rect1.end.x,
        y1: rect1.end.y,
        x2: rect2.start.x,
        y2: rect2.start.y,
        life: 0.75,
        maxLife: 0.75,
        isWarp: true
      });
      p.x = rect2.start.x;
      p.y = rect2.start.y;
      p.facingAngle = rect2.angle;
    }

    if (!ericCrossState.slash2Done && ericCrossState.timer >= 0.28) {
      ericCrossState.slash2Done = true;
      executeEricRectSlash(p, rect2, centerPt);
    }

    if (ericCrossState.timer >= 0.55) {
      p.hp = ericCrossState.savedHp;
      ericCrossState.active = false;
    }
  }

  // ==========================================================================
  // 専用オーバーレイキャンバスへの描画
  // ==========================================================================
  function drawWorldRectPolygon(ctx, rectObj, fillStyle, strokeStyle, lineWidth) {
    if (!rectObj || !rectObj.corners) return;
    const c0 = worldToScreenPos(rectObj.corners[0].x, rectObj.corners[0].y);
    const c1 = worldToScreenPos(rectObj.corners[1].x, rectObj.corners[1].y);
    const c2 = worldToScreenPos(rectObj.corners[2].x, rectObj.corners[2].y);
    const c3 = worldToScreenPos(rectObj.corners[3].x, rectObj.corners[3].y);

    ctx.beginPath();
    ctx.moveTo(c0.x, c0.y);
    ctx.lineTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.lineTo(c3.x, c3.y);
    ctx.closePath();

    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth || 3;
      ctx.stroke();
    }
  }

  function renderSpecialSkillOverlay(inBattle) {
    const ov = getOrCreateSkillOverlayCanvas();
    const ctx = ov.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (!inBattle) return;

    const p = getBattlePlayerEntity();
    const entities = getBattleAllEntities();
    const sprite = getGrimoirePixelSprite();
    const activeSk = battleSkillRuntime.isActive ? battleSkillRuntime.skill : null;

    // 0. ブレイズ発動中の専用火炎エイム線（手動エイム方向またはオート追尾ターゲット方向）
    if (p && !p.dead && activeSk && activeSk.charId === "blaze") {
      const ang = getBlazeActiveAimAngle(p);
      const range = (Number(p.range) || 380);
      const pScreen = worldToScreenPos(p.x, p.y - 10);
      const tipScreen = worldToScreenPos(p.x + Math.cos(ang) * range, p.y - 10 + Math.sin(ang) * range);

      ctx.save();
      // 扇形の火炎放射予測ゾーン
      const spread = 0.24;
      const leftScreen = worldToScreenPos(p.x + Math.cos(ang - spread) * range, p.y - 10 + Math.sin(ang - spread) * range);
      const rightScreen = worldToScreenPos(p.x + Math.cos(ang + spread) * range, p.y - 10 + Math.sin(ang + spread) * range);

      ctx.beginPath();
      ctx.moveTo(pScreen.x, pScreen.y);
      ctx.lineTo(leftScreen.x, leftScreen.y);
      ctx.lineTo(rightScreen.x, rightScreen.y);
      ctx.closePath();
      ctx.fillStyle = "rgba(249, 115, 22, 0.18)";
      ctx.fill();

      // 中心の火炎エイムレーザー線
      ctx.setLineDash([10, 6]);
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(pScreen.x, pScreen.y);
      ctx.lineTo(tipScreen.x, tipScreen.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // ターゲット先端マーカー
      ctx.beginPath();
      ctx.arc(tipScreen.x, tipScreen.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#f97316";
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 0.2. レアーン発動中の専用5Wayプリズムエイム線（5方向に広がるエイムライン）
    if (p && !p.dead && activeSk && activeSk.charId === "rearn") {
      const baseAng = (aimStickState.isAiming && aimStickState.hasMoved && typeof aimStickState.aimAngle === "number")
        ? aimStickState.aimAngle
        : (typeof p.facingAngle === "number" ? p.facingAngle : 0);
      const range = (Number(p.range) || 420);
      const pScreen = worldToScreenPos(p.x, p.y - 10);
      const offsets = [-0.24, -0.12, 0, 0.12, 0.24];

      ctx.save();
      for (let k = 0; k < offsets.length; k++) {
        const a = baseAng + offsets[k];
        const endSp = worldToScreenPos(p.x + Math.cos(a) * range, p.y - 10 + Math.sin(a) * range);

        ctx.strokeStyle = k % 2 === 0 ? "rgba(34, 211, 238, 0.85)" : "rgba(192, 132, 252, 0.85)";
        ctx.lineWidth = k === 2 ? 3.5 : 2.5;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.moveTo(pScreen.x, pScreen.y);
        ctx.lineTo(endSp.x, endSp.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(endSp.x, endSp.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = k % 2 === 0 ? "#22d3ee" : "#c084fc";
        ctx.fill();
      }
      ctx.restore();
    }

    // 0.4. フロストの氷結波動＆凍結状態の敵氷塊エフェクト描画
    for (let i = 0; i < frostNovaWaves.length; i++) {
      const w = frostNovaWaves[i];
      const progress = 1 - (w.life / w.maxLife);
      const sp = worldToScreenPos(w.x, w.y - 16);
      const curR = w.maxRadius * progress * sp.zoom;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, curR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56, 189, 248, ${0.22 * (1 - progress)})`;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.95 * (1 - progress)})`;
      ctx.stroke();
      ctx.restore();
    }

    for (const [enemyId, fState] of frozenEnemiesMap.entries()) {
      const enemy = entities.find((e) => e && e.id === enemyId && !e.dead);
      if (!enemy) continue;
      const sp = worldToScreenPos(enemy.x, enemy.y - 22);
      const r = 21 * Math.max(0.8, sp.zoom);
      ctx.save();
      ctx.fillStyle = "rgba(125, 211, 252, 0.38)";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(sp.x - r, sp.y - r, r * 2, r * 2, 8);
      ctx.fill();
      ctx.stroke();

      const ratio = Math.max(0, Math.min(1, fState.remainSec / 3.0));
      ctx.fillStyle = "rgba(9, 13, 22, 0.85)";
      ctx.fillRect(sp.x - r, sp.y + r + 4, r * 2, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(sp.x - r + 1, sp.y + r + 5, (r * 2 - 2) * ratio, 3);
      ctx.restore();
    }

    // 0.5. ケンタウロスのダッシュ残像エフェクト描画
    for (let i = 0; i < centaurDashTrails.length; i++) {
      const tr = centaurDashTrails[i];
      const alpha = Math.max(0, tr.life / tr.maxLife) * 0.5;
      const sp = worldToScreenPos(tr.x, tr.y - 14);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 18 * sp.zoom, 0, Math.PI * 2);
      ctx.fillStyle = "#fbbf24";
      ctx.fill();
      ctx.restore();
    }

    // 1. サイタルの自律移動魔導書描画
    for (let i = 0; i < saitalGrimoires.length; i++) {
      const book = saitalGrimoires[i];
      const pos = worldToScreenPos(book.x, book.y - 12);
      const bob = Math.sin(book.pulsePhase) * 4;
      const scale = Math.max(0.75, pos.zoom);

      ctx.save();
      const ringRadius = 26 * scale + Math.sin(book.pulsePhase * 1.5) * 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + bob, ringRadius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(34, 197, 94, 0.16)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(74, 222, 128, 0.85)";
      ctx.stroke();

      ctx.imageSmoothingEnabled = false;
      const drawSize = Math.round(38 * scale);
      ctx.drawImage(
        sprite,
        Math.round(pos.x - drawSize / 2),
        Math.round(pos.y - drawSize / 2 + bob),
        drawSize,
        drawSize
      );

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

    // 1.5. 魔導書が放つ「緑色の小さな回復玉」の描画
    for (let i = 0; i < saitalGreenHealOrbs.length; i++) {
      const orb = saitalGreenHealOrbs[i];
      const sp = worldToScreenPos(orb.x, orb.y - 12);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(34, 197, 94, 0.45)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "#4ade80";
      ctx.shadowColor = "#22c55e";
      ctx.shadowBlur = 10;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sp.x - 1, sp.y - 1, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = "#dcfce7";
      ctx.fill();
      ctx.restore();
    }

    // 2. エリックの適正サイズ・2つの長方形Xエイム線
    if (
      p &&
      !p.dead &&
      battleSkillRuntime.isHoldingBtn &&
      !battleSkillRuntime.isCancellingHold &&
      battleSkillRuntime.skill &&
      battleSkillRuntime.skill.charId === "eric"
    ) {
      const aimAngle = battleSkillRuntime.holdAimAngle;
      const aimDist = battleSkillRuntime.holdAimDistance;
      const centerWx = p.x + Math.cos(aimAngle) * aimDist;
      const centerWy = p.y + Math.sin(aimAngle) * aimDist;
      const { rect1, rect2 } = computeEricCrossRects(centerWx, centerWy, aimAngle);

      const pScreen = worldToScreenPos(p.x, p.y);
      const cScreen = worldToScreenPos(centerWx, centerWy);
      const s1A = worldToScreenPos(rect1.start.x, rect1.start.y);
      const s1B = worldToScreenPos(rect1.end.x, rect1.end.y);
      const s2A = worldToScreenPos(rect2.start.x, rect2.start.y);
      const s2B = worldToScreenPos(rect2.end.x, rect2.end.y);

      ctx.save();
      ctx.setLineDash([8, 5]);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pScreen.x, pScreen.y);
      ctx.lineTo(cScreen.x, cScreen.y);
      ctx.stroke();
      ctx.setLineDash([]);

      drawWorldRectPolygon(ctx, rect1, "rgba(16, 185, 129, 0.22)", "rgba(52, 211, 153, 0.95)", 2.5);
      drawWorldRectPolygon(ctx, rect2, "rgba(52, 211, 153, 0.22)", "rgba(110, 231, 183, 0.95)", 2.5);

      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s1A.x, s1A.y);
      ctx.lineTo(s1B.x, s1B.y);
      ctx.stroke();

      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(192, 132, 252, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s1B.x, s1B.y);
      ctx.lineTo(s2A.x, s2A.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s2A.x, s2A.y);
      ctx.lineTo(s2B.x, s2B.y);
      ctx.stroke();
      ctx.restore();
    }

    // 2.5. フロストのスキルボタンホールド中は凍結範囲を水色リングでプレビュー表示
    if (
      p &&
      !p.dead &&
      battleSkillRuntime.isHoldingBtn &&
      !battleSkillRuntime.isCancellingHold &&
      battleSkillRuntime.skill &&
      battleSkillRuntime.skill.charId === "frost"
    ) {
      const sp = worldToScreenPos(p.x, p.y - 16);
      const r = (Number(p.range) || 340) * sp.zoom;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
      ctx.fill();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.9)";
      ctx.stroke();
      ctx.restore();
    }

    // 3. エリックの軌道上に残る長方形斬撃エフェクト＆パーティクル
    for (let i = 0; i < ericSlashTrails.length; i++) {
      const tr = ericSlashTrails[i];
      const alpha = Math.max(0, tr.life / tr.maxLife);
      const a = worldToScreenPos(tr.x1, tr.y1);
      const b = worldToScreenPos(tr.x2, tr.y2);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (tr.isWarp) {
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
        if (tr.rect) {
          drawWorldRectPolygon(ctx, tr.rect, "rgba(16, 185, 129, 0.30)", "rgba(110, 231, 183, 0.95)", 3);
        }
        ctx.strokeStyle = "#10b981";
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 18;
        ctx.lineWidth = 14 * alpha + 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5 * alpha + 2;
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
      ctx.fillRect(
        Math.round(sp.x - pt.size / 2),
        Math.round(sp.y - pt.size / 2),
        Math.round(pt.size),
        Math.round(pt.size)
      );
      ctx.restore();
    }

    // 4. 緑文字（回復）・赤文字（ダメージ）フローティングテキスト描画
    for (let i = 0; i < floatingTexts.length; i++) {
      const ft = floatingTexts[i];
      const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.65)));
      const sp = worldToScreenPos(ft.x, ft.y);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "900 15px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#090d16";
      ctx.strokeText(ft.text, sp.x, sp.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, sp.x, sp.y);
      ctx.restore();
    }
  }

  // ==========================================================================
  // バトル中の秒数制・回数制スペシャルスキル発動エンジン
  // ==========================================================================
  const battleSkillRuntime = {
    activeCharId: null,
    skill: null,
    isActive: false,
    activeRemainSec: 0,
    cooldownRemainSec: 0,
    chargesLeft: 1,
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
    holdAimDistance: 160,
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
    knockbackImmune: false,
    rearnPrismActive: false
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
    battleSkillRuntime.chargesLeft = battleSkillRuntime.skill ? (battleSkillRuntime.skill.maxCharges || 1) : 1;
    battleSkillRuntime.flameTickAcc = 0;
    battleSkillRuntime.titanLastHp = null;
    battleSkillRuntime.saitalPrevAmmo = null;
    battleSkillRuntime.isHoldingBtn = false;
    battleSkillRuntime.isCancellingHold = false;
    saitalNextAttackSummons = false;
    saitalGrimoires.length = 0;
    saitalGreenHealOrbs.length = 0;
    frozenEnemiesMap.clear();
    frostNovaWaves.length = 0;
    floatingTexts.length = 0;
    centaurDashState.active = false;
    centaurDashTrails.length = 0;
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
    eff.rearnPrismActive = !!(sk && sk.charId === "rearn");

    eff.damageReductionRatio = eff.titanArmorActive ? 0.60 : 0;
    eff.reflectRatio = eff.titanArmorActive ? 0.30 : 0;
    eff.knockbackImmune = eff.titanArmorActive;
  }

  function spawnBlazeAimedFlame(p) {
    const projs = getBattleProjectilesArray();
    if (!p || !projs || p.dead) return;

    // 徐々にリロードを消費（1発あたり 0.08 ゲージ消費）
    const ammoCostPerFlame = 0.08;
    if (typeof p.ammo === "number" && p.ammo < ammoCostPerFlame) {
      return;
    }

    const angle = getBlazeActiveAimAngle(p);

    if (typeof p.ammo === "number") {
      p.ammo = Math.max(0, p.ammo - ammoCostPerFlame);
    }
    p.outOfCombatTimer = 0;
    p.revealedTimer = 1.5;

    const spread = (Math.random() - 0.5) * 0.16;
    const shotAngle = angle + spread;
    const speed = 740;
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
    const isRearnActive = !!(battleSkillRuntime.isActive && skill && skill.charId === "rearn");
    processRearnPrismBarrage(p, isRearnActive);

    if (!battleSkillRuntime.isActive || !skill) return;

    // 1. ブレイズ：エイム線を出している間はその方向へ、動かさなければオートで最寄りの敵を追尾しながらリロードを徐々に消費して発射
    if (skill.charId === "blaze") {
      p.attackCooldown = 0.14;
      battleSkillRuntime.flameTickAcc += dt;
      while (battleSkillRuntime.flameTickAcc >= 0.085) {
        battleSkillRuntime.flameTickAcc -= 0.085;
        spawnBlazeAimedFlame(p);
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
          if (healBack > 0) {
            spawnFloatingCombatText(p.x, p.y - 12, `+${healBack}`, "heal");
          }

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
              spawnFloatingCombatText(nearestEnemy.x, nearestEnemy.y - 12, `-${reflectDmg}`, "damage");
            }
          }
        }
        battleSkillRuntime.titanLastHp = p.hp;
      }
    }

    // 4. サイタル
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

  function triggerSpecialSkillActivation(releasedAimAngle, releasedAimDist) {
    if (!battleSkillRuntime.skill) return;
    if (battleSkillRuntime.cooldownRemainSec > 0) return;

    const skill = battleSkillRuntime.skill;
    const maxCharges = skill.maxCharges || 1;
    if (maxCharges <= 1 && battleSkillRuntime.isActive) return;
    if (battleSkillRuntime.chargesLeft <= 0) return;

    const p = getBattlePlayerEntity();

    battleSkillRuntime.chargesLeft = Math.max(0, battleSkillRuntime.chargesLeft - 1);
    battleSkillRuntime.isActive = true;
    battleSkillRuntime.activeRemainSec = skill.durationSec;
    battleSkillRuntime.flameTickAcc = 0.085;
    battleSkillRuntime.titanLastHp = (p && typeof p.hp === "number") ? p.hp : null;
    battleSkillRuntime.saitalPrevAmmo = (p && typeof p.ammo === "number") ? p.ammo : null;
    aimStickState.justReleasedShot = false;

    if (skill.charId === "saital") {
      saitalNextAttackSummons = true;
    } else if (skill.charId === "eric") {
      const finalAngle = (typeof releasedAimAngle === "number") ? releasedAimAngle : (p ? (p.facingAngle || 0) : 0);
      startEricCrossTempest(p, finalAngle, releasedAimDist);
    } else if (skill.charId === "frost") {
      triggerFrostAbsoluteZero(p);
    } else if (skill.charId === "pom") {
      triggerPomUltPartialCharge(p);
    } else if (skill.charId === "centaur") {
      startCentaurGallopDash(p);
    } else if (skill.charId === "rearn" && p) {
      spawnFloatingCombatText(p.x, p.y - 12, "💠 プリズム5連射！", "info");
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
      if (
        battleSkillRuntime.isActive ||
        battleSkillRuntime.cooldownRemainSec > 0 ||
        saitalGrimoires.length > 0 ||
        ericSlashTrails.length > 0 ||
        frozenEnemiesMap.size > 0 ||
        centaurDashState.active
      ) {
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
        if (battleSkillRuntime.cooldownRemainSec > 0) return;
        const maxC = battleSkillRuntime.skill ? (battleSkillRuntime.skill.maxCharges || 1) : 1;
        if (maxC <= 1 && battleSkillRuntime.isActive) return;
        if (battleSkillRuntime.chargesLeft <= 0) return;

        const p = getBattlePlayerEntity();
        battleSkillRuntime.isHoldingBtn = true;
        battleSkillRuntime.holdPointerId = e.pointerId;
        battleSkillRuntime.holdStartX = e.clientX;
        battleSkillRuntime.holdStartY = e.clientY;
        battleSkillRuntime.holdAimAngle = p ? (p.facingAngle || 0) : 0;
        battleSkillRuntime.holdAimDistance = 160;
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
          if (dist < 12) {
            battleSkillRuntime.isCancellingHold = true;
          } else {
            battleSkillRuntime.isCancellingHold = false;
            battleSkillRuntime.holdAimAngle = Math.atan2(dy, dx);
            const ratio = Math.min(1, Math.max(0, (dist - 12) / 128));
            battleSkillRuntime.holdAimDistance = Math.round(60 + ratio * 280);
            const p = getBattlePlayerEntity();
            if (p) p.facingAngle = battleSkillRuntime.holdAimAngle;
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
        const aimDist = battleSkillRuntime.holdAimDistance;
        battleSkillRuntime.isHoldingBtn = false;
        battleSkillRuntime.holdPointerId = null;
        battleSkillRuntime.isCancellingHold = false;
        try { hudBtn.releasePointerCapture(e.pointerId); } catch (err) {}

        if (!wasCancelled) {
          triggerSpecialSkillActivation(aimAngle, aimDist);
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
    updateFrozenEnemies(dt);
    updateCentaurGallopDash(dt);
    updateFloatingCombatTexts(dt);

    const maxCharges = skill.maxCharges || 1;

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
        battleSkillRuntime.titanLastHp = null;
        syncGlobalSkillEffectFlags();

        if (battleSkillRuntime.chargesLeft <= 0) {
          battleSkillRuntime.cooldownRemainSec = skill.cooldownSec;
        }
      }
    } else {
      const p = getBattlePlayerEntity();
      if (p) processRearnPrismBarrage(p, false);
      if (battleSkillRuntime.cooldownRemainSec > 0) {
        battleSkillRuntime.cooldownRemainSec = Math.max(0, battleSkillRuntime.cooldownRemainSec - dt);
        if (battleSkillRuntime.cooldownRemainSec === 0) {
          battleSkillRuntime.chargesLeft = maxCharges;
        }
      }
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
          <span style="font-size:8.5px; font-weight:900; color:#ffffff;">${skill.aimable ? "離して斬撃" : "離して発動"}</span>
        `;
      }
    } else if (battleSkillRuntime.isActive && maxCharges <= 1) {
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
      const subLabel = maxCharges > 1 ? `${battleSkillRuntime.chargesLeft}/${maxCharges}` : "READY";
      hudBtn.innerHTML = `
        <span style="font-size:21px; line-height:1;">${skill.icon}</span>
        <span style="font-size:9px; font-weight:900; color:#fde047;">${subLabel}</span>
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
