// ============================================================================
// special_skills.js - コイン通貨・キャラ選択画面スペスキ解放/装備・バトル中秒数スキル
// ============================================================================
(function installSpecialSkillSystem() {
  if (window._specialSkillSystemInstalled) return;
  window._specialSkillSystemInstalled = true;

  const COIN_STORAGE_KEY = "shadowBrawl_coinWallet_v1";
  const SKILL_STATE_KEY = "shadowBrawl_specialSkillsState_v1";

  // 実装済み3キャラのスペシャルスキル定義（他8キャラは今後実装予定）
  const SPECIAL_SKILLS_DB = {
    blaze: {
      id: "blaze_inferno_rush",
      charId: "blaze",
      charName: "ブレイズ",
      name: "インフェルノ・ラッシュ",
      cost: 1000,
      durationSec: 5,
      cooldownSec: 26,
      color: "#f97316",
      glow: "rgba(249, 115, 22, 0.75)",
      icon: "🔥",
      desc: "5秒間、弾が徐々に消費される火炎放射式に変化し、1発100ダメージの火炎弾を大量に連続発射する。（CT: 26秒）"
    },
    viper: {
      id: "viper_venom_stealth",
      charId: "viper",
      charName: "ヴァイパー",
      name: "ヴェノム・ステルス",
      cost: 1000,
      durationSec: 3,
      cooldownSec: 27,
      color: "#a855f7",
      glow: "rgba(168, 85, 247, 0.75)",
      icon: "👻",
      desc: "3秒間透明（ステルス）状態になり、その間攻撃を高速連射できるようになる。（CT: 27秒）"
    },
    titan: {
      id: "titan_titanic_armor",
      charId: "titan",
      charName: "タイタン",
      name: "タイタニック・アーマー",
      cost: 1000,
      durationSec: 5,
      cooldownSec: 25,
      color: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.75)",
      icon: "🛡️",
      desc: "5秒間、受けるダメージを60%軽減し、30%を相手に弾き返す。さらにノックバックを完全に無効化する。（CT: 25秒）"
    }
  };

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

  // コイン所持数管理（初期値0、ダークアワードから100/500/1000コイン獲得）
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

  function getSelectedCharId() {
    if (window.selectedBrawlerId) return normalizeCharId(window.selectedBrawlerId);
    if (window.currentBrawler && window.currentBrawler.id) return normalizeCharId(window.currentBrawler.id);
    if (window.gameState && window.gameState.selectedChar) return normalizeCharId(window.gameState.selectedChar);
    const saved = localStorage.getItem("selectedBrawler") || localStorage.getItem("shadowBrawl_selectedChar");
    if (saved) return normalizeCharId(saved);

    // 画面上のキャラ名表示から推測
    const bodyTxt = document.body ? document.body.innerText : "";
    if (bodyTxt.includes("BLAZE") || bodyTxt.includes("ブレイズ")) return "blaze";
    if (bodyTxt.includes("VIPER") || bodyTxt.includes("ヴァイパー")) return "viper";
    if (bodyTxt.includes("TITAN") || bodyTxt.includes("タイタン")) return "titan";
    return "frost";
  }

  // ホーム画面（ロビー）表示中か判定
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

  // ロビー上部（エメラルド表示の左隣）に 🪙 コイン表示を追加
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
      badge.title = "コイン所持数（ダークアワードで獲得・スペスキ解放に使用）";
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
  // キャラ選択画面への「⚡ スペシャルスキル解放・装備」パネル自動組み込み
  // ==========================================================================
  let lastInjectedCharKey = "";

  function injectSpecialSkillIntoCharSelect() {
    // キャラ選択画面（モーダルまたはオーバーレイ）が開いているか探す
    const modals = Array.from(document.querySelectorAll("div")).filter((el) => {
      if (!el || el.id === "bsEmeraldShopModal" || el.id === "bsGameSettingsModal") return false;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden") return false;
      const r = el.getBoundingClientRect();
      if (r.width < window.innerWidth * 0.65 || r.height < window.innerHeight * 0.65) return false;
      const txt = el.innerText || "";
      return (txt.includes("キャラ選択") || txt.includes("BRAWLERS") || txt.includes("選択中")) &&
             (txt.includes("ブレイズ") || txt.includes("ヴァイパー") || txt.includes("タイタン") || txt.includes("フロスト"));
    });

    if (modals.length === 0) {
      lastInjectedCharKey = "";
      return;
    }

    const targetModal = modals[modals.length - 1];
    const modalTxt = targetModal.innerText || "";

    // 現在キャラ選択画面でフォーカスされているキャラを特定
    let activeChar = getSelectedCharId();
    const charKeywords = [
      ["blaze", "ブレイズ"],
      ["viper", "ヴァイパー"],
      ["titan", "タイタン"],
      ["saital", "サイタル"],
      ["eric", "エリック"],
      ["frost", "フロスト"],
      ["pom", "ポム"],
      ["centaur", "ケンタウロス"],
      ["rearn", "リアーン"],
      ["forever", "フォーエバー"],
      ["magnarts", "マグナーツ"]
    ];
    for (const [cid, jp] of charKeywords) {
      if (modalTxt.includes(`選択中：${jp}`) || modalTxt.includes(`${jp} を選択`) || modalTxt.includes(`★ ${jp}`)) {
        activeChar = cid;
        break;
      }
    }

    const coinBal = window.getCoinBalance();
    const st = loadSkillState();
    const skill = SPECIAL_SKILLS_DB[activeChar];
    const renderKey = `${activeChar}_${coinBal}_${!!st.unlocked[activeChar]}_${!!st.equipped[activeChar]}`;

    let box = targetModal.querySelector("#bsCharSelectSpecialSkillBox");
    if (box && lastInjectedCharKey === renderKey) return;
    lastInjectedCharKey = renderKey;

    if (!box) {
      box = document.createElement("div");
      box.id = "bsCharSelectSpecialSkillBox";
      box.style.cssText = `
        margin: 12px auto;
        max-width: 560px;
        width: calc(100% - 24px);
        background: linear-gradient(180deg, rgba(30,41,59,0.96) 0%, rgba(15,23,42,0.98) 100%);
        border: 2px solid #eab308;
        border-radius: 16px;
        padding: 12px 14px;
        box-shadow: 0 6px 18px rgba(0,0,0,0.65);
        color: #ffffff;
        box-sizing: border-box;
        z-index: 50;
      `;
      targetModal.appendChild(box);
    }

    if (!skill) {
      box.style.borderColor = "#475569";
      box.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:20px;">⚡</span>
            <div>
              <div style="font-size:13px; font-weight:900; color:#94a3b8;">スペシャルスキル（COMING SOON）</div>
              <div style="font-size:11px; color:#64748b;">このキャラクターのスペスキは今後実装予定です</div>
            </div>
          </div>
          <span style="font-size:11px; font-weight:900; background:#1e293b; border:1px solid #475569; color:#94a3b8; padding:4px 10px; border-radius:999px;">
            今後実装
          </span>
        </div>
      `;
      return;
    }

    const isUnlocked = !!st.unlocked[activeChar];
    const isEquipped = !!st.equipped[activeChar];
    box.style.borderColor = skill.color;

    box.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
        <div style="flex:1; min-width:210px;">
          <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
            <span style="font-size:18px;">${skill.icon}</span>
            <span style="font-size:14px; font-weight:900; color:${skill.color};">${skill.name}</span>
            <span style="font-size:10px; font-weight:900; background:rgba(255,255,255,0.1); padding:2px 7px; border-radius:999px; color:#e2e8f0;">
              効果 ${skill.durationSec}秒 / CT ${skill.cooldownSec}秒
            </span>
          </div>
          <div style="font-size:11px; line-height:1.45; color:#cbd5e1;">
            ${skill.desc}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
          <div style="font-size:11px; font-weight:900; color:#fde047;">所持: 🪙 ${coinBal}</div>
          ${
            !isUnlocked
              ? `<button id="bsUnlockSpecialSkillBtn" type="button" style="background:linear-gradient(180deg,#facc15,#ca8a04); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#090d16; font-weight:900; font-size:12px; padding:7px 14px; border-radius:10px; cursor:pointer; white-space:nowrap;">
                   🪙 ${skill.cost} で解放
                 </button>`
              : `<button id="bsEquipSpecialSkillBtn" type="button" style="background:${isEquipped ? "linear-gradient(180deg,#22c55e,#15803d)" : "linear-gradient(180deg,#475569,#334155)"}; border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:12px; padding:7px 14px; border-radius:10px; cursor:pointer; white-space:nowrap;">
                   ${isEquipped ? "✅ 装備中（タップで外す）" : "⚡ 装備する"}
                 </button>`
          }
        </div>
      </div>
    `;

    const unlockBtn = box.querySelector("#bsUnlockSpecialSkillBtn");
    if (unlockBtn) {
      unlockBtn.onclick = (e) => {
        e.stopPropagation();
        const curCoin = window.getCoinBalance();
        if (curCoin < skill.cost) {
          alert(`コインが足りません！（必要: 🪙${skill.cost} / 所持: 🪙${curCoin}）\nダークアワードからコインを集めよう！`);
          return;
        }
        if (!confirm(`🪙${skill.cost} を消費して「${skill.name}」を解放しますか？`)) return;
        window.setCoinBalance(curCoin - skill.cost);
        const latest = loadSkillState();
        latest.unlocked[activeChar] = true;
        latest.equipped[activeChar] = true;
        saveSkillState(latest);
        lastInjectedCharKey = "";
        injectSpecialSkillIntoCharSelect();
        alert(`「${skill.name}」を解放して装備しました！`);
      };
    }

    const equipBtn = box.querySelector("#bsEquipSpecialSkillBtn");
    if (equipBtn) {
      equipBtn.onclick = (e) => {
        e.stopPropagation();
        const latest = loadSkillState();
        latest.equipped[activeChar] = !latest.equipped[activeChar];
        saveSkillState(latest);
        lastInjectedCharKey = "";
        injectSpecialSkillIntoCharSelect();
      };
    }
  }

  // ==========================================================================
  // バトル中の秒数制スペシャルスキル発動 ＆ 効果エンジン
  // ==========================================================================
  const battleSkillRuntime = {
    activeCharId: null,
    skill: null,
    isActive: false,
    activeRemainSec: 0,
    cooldownRemainSec: 0,
    flameTickAcc: 0,
    lastTickMs: performance.now()
  };

  // ゲーム本体から参照できる現在のスペスキ状態フラグ
  window.activeSpecialSkillEffect = {
    isActive: false,
    skillId: null,
    charId: null,
    // ブレイズ：アンバー風火炎放射（1発100ダメージ高速連射）
    blazeFlameActive: false,
    blazeFlameDamage: 100,
    // ヴァイパー：3秒間透明＋連射可能
    viperStealthActive: false,
    viperRapidFire: false,
    // タイタン：5秒間60%軽減＋30%弾き返し＋ノックバック無効
    titanArmorActive: false,
    damageReductionRatio: 0,
    reflectRatio: 0,
    knockbackImmune: false
  };

  function resetBattleSkillRuntime() {
    battleSkillRuntime.isActive = false;
    battleSkillRuntime.activeRemainSec = 0;
    battleSkillRuntime.cooldownRemainSec = 0;
    battleSkillRuntime.flameTickAcc = 0;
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

    // プレイヤーオブジェクトがグローバルに存在する場合の直接ステータス連動
    const p = window.player || (window.gameState && window.gameState.player);
    if (p) {
      p.isStealth = eff.viperStealthActive;
      p.knockbackImmune = eff.knockbackImmune;
      p.damageReduction = eff.damageReductionRatio;
      p.damageReflect = eff.reflectRatio;
      if (eff.viperRapidFire) {
        p.ammo = p.maxAmmo || 3;
        p.reloadTimer = 0;
      }
      if (eff.blazeFlameActive) {
        p.ammo = p.maxAmmo || 3;
        p.reloadTimer = 0;
      }
    }
  }

  // タイタンの60%軽減＆30%反射ダメージ計算ヘルパー（ゲーム本体から呼べる＆フック連動）
  window.applySpecialSkillIncomingDamage = function(rawDamage, attackerObj, targetObj) {
    let dmg = Number(rawDamage) || 0;
    if (window.activeSpecialSkillEffect.titanArmorActive) {
      const reflected = Math.round(dmg * 0.30);
      dmg = Math.round(dmg * 0.40); // 60%軽減 → 受けるのは40%
      if (attackerObj && typeof attackerObj.hp === "number" && reflected > 0) {
        attackerObj.hp = Math.max(0, attackerObj.hp - reflected);
      }
    }
    return dmg;
  };

  function triggerSpecialSkillActivation() {
    if (!battleSkillRuntime.skill) return;
    if (battleSkillRuntime.isActive || battleSkillRuntime.cooldownRemainSec > 0) return;

    battleSkillRuntime.isActive = true;
    battleSkillRuntime.activeRemainSec = battleSkillRuntime.skill.durationSec;
    battleSkillRuntime.flameTickAcc = 0;
    syncGlobalSkillEffectFlags();

    // 発動SE（軽快なパワーアップ音）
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

  // バトル画面右下に丸型の「⚡」スペスキボタンを表示・更新
  function updateBattleSkillHud(inBattle) {
    let hudBtn = document.getElementById("bsBattleSpecialSkillBtn");

    if (!inBattle) {
      if (hudBtn) hudBtn.style.display = "none";
      if (battleSkillRuntime.isActive || battleSkillRuntime.cooldownRemainSec > 0) {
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
        right: 175px;
        bottom: 118px;
        z-index: 9600;
        width: 68px;
        height: 68px;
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
        padding: 0;
      `;
      hudBtn.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        triggerSpecialSkillActivation();
      });
      document.body.appendChild(hudBtn);
    }

    hudBtn.style.display = "flex";

    // タイマー進行（0.1秒刻み）
    const nowMs = performance.now();
    const dt = Math.min(0.5, Math.max(0, (nowMs - battleSkillRuntime.lastTickMs) / 1000));
    battleSkillRuntime.lastTickMs = nowMs;

    if (battleSkillRuntime.isActive) {
      battleSkillRuntime.activeRemainSec -= dt;

      // ブレイズ発動中はアンバーのように高速で火炎弾（1発100ダメージ）を自動連続発射
      if (skill.charId === "blaze") {
        battleSkillRuntime.flameTickAcc += dt;
        while (battleSkillRuntime.flameTickAcc >= 0.11) {
          battleSkillRuntime.flameTickAcc -= 0.11;
          if (typeof window.firePlayerBullet === "function") {
            try { window.firePlayerBullet({ damage: 100, isSpecialFlame: true }); } catch (e) {}
          }
        }
      }

      if (battleSkillRuntime.activeRemainSec <= 0) {
        battleSkillRuntime.isActive = false;
        battleSkillRuntime.activeRemainSec = 0;
        battleSkillRuntime.cooldownRemainSec = skill.cooldownSec;
        syncGlobalSkillEffectFlags();
      }
    } else if (battleSkillRuntime.cooldownRemainSec > 0) {
      battleSkillRuntime.cooldownRemainSec = Math.max(0, battleSkillRuntime.cooldownRemainSec - dt);
    }

    // ボタンの見た目更新
    if (battleSkillRuntime.isActive) {
      hudBtn.style.borderColor = skill.color;
      hudBtn.style.boxShadow = `0 0 24px ${skill.glow}, 0 4px 0 #090d16`;
      hudBtn.style.background = `radial-gradient(circle, ${skill.color} 0%, #090d16 85%)`;
      hudBtn.innerHTML = `
        <span style="font-size:18px; line-height:1;">${skill.icon}</span>
        <span style="font-size:13px; font-weight:900; color:#ffffff;">${battleSkillRuntime.activeRemainSec.toFixed(1)}s</span>
      `;
    } else if (battleSkillRuntime.cooldownRemainSec > 0) {
      hudBtn.style.borderColor = "#475569";
      hudBtn.style.boxShadow = "0 4px 0 #090d16";
      hudBtn.style.background = "rgba(15, 23, 42, 0.85)";
      hudBtn.innerHTML = `
        <span style="font-size:10px; font-weight:800; color:#94a3b8;">CT</span>
        <span style="font-size:15px; font-weight:900; color:#cbd5e1;">${Math.ceil(battleSkillRuntime.cooldownRemainSec)}s</span>
      `;
    } else {
      hudBtn.style.borderColor = skill.color;
      hudBtn.style.boxShadow = `0 0 20px ${skill.glow}, 0 4px 0 #090d16`;
      hudBtn.style.background = "radial-gradient(circle, #1e293b 0%, #090d16 100%)";
      hudBtn.innerHTML = `
        <span style="font-size:22px; line-height:1;">${skill.icon}</span>
        <span style="font-size:9px; font-weight:900; color:#fde047;">READY</span>
      `;
    }
  }

  // 全体の定期同期ループ（0.1秒間隔でタイマー＆画面状態をスムーズ更新）
  function mainTickLoop() {
    const inLobby = isHomeLobbyVisible();
    const coinBadge = ensureCoinHudBadge();
    coinBadge.style.display = inLobby ? "flex" : "none";
    if (inLobby) {
      updateCoinHudUI();
      injectSpecialSkillIntoCharSelect();
    }
    updateBattleSkillHud(!inLobby);
  }

  setTimeout(mainTickLoop, 250);
  setInterval(mainTickLoop, 100);
})();
