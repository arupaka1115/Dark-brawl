// ============================================================================
// special_skills.js - コイン通貨・キャラ選択画面スペスキ解放/装備・バトル中秒数スキル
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

    // 画面中央のキャラ名表示から読み取る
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
  // キャラ選択モーダルが開いている時だけ「⚡ スペシャルスキル解放・装備」を表示
  // ==========================================================================
  let lastInjectedCharKey = "";

  function findOpenCharSelectModal() {
    // すでに別モーダル（ショップ・設定・バックパック）が開いていたら除外
    const shopM = document.getElementById("bsEmeraldShopModal");
    if (shopM && shopM.style.display !== "none") return null;
    const setM = document.getElementById("bsGameSettingsModal");
    if (setM && setM.style.display !== "none") return null;

    // キャラ選択画面は複数のキャラ名（例：ブレイズ と フロスト 等）が同時に並び、かつ「PLAY !」ボタンは画面に見えていない
    const candidates = Array.from(document.querySelectorAll("div, section")).filter((el) => {
      if (!el || el.id === "bsCharSelectSpecialSkillBox") return false;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity || "1") === 0) return false;
      // モーダル（position: fixed または zIndex が高いオーバーレイ）に限定！ホーム画面本体を除外
      if (st.position !== "fixed" && st.position !== "absolute") return false;
      const z = parseInt(st.zIndex || "0", 10);
      if (!Number.isFinite(z) || z < 10) return false;

      const r = el.getBoundingClientRect();
      if (r.width < window.innerWidth * 0.6 || r.height < window.innerHeight * 0.6) return false;

      const txt = el.innerText || "";
      if (txt.includes("PLAY !") || txt.includes("PLAY!")) return false;

      // キャラ一覧らしく、少なくとも3キャラ以上の名前が含まれていること
      const names = ["ブレイズ", "ヴァイパー", "タイタン", "サイタル", "エリック", "フロスト", "ポム", "ケンタウロス", "リアーン", "フォーエバー", "マグナーツ"];
      let hitCount = 0;
      for (const n of names) {
        if (txt.includes(n)) hitCount++;
      }
      return hitCount >= 3;
    });

    return candidates.length > 0 ? candidates[candidates.length - 1] : null;
  }

  function injectSpecialSkillIntoCharSelect() {
    const targetModal = findOpenCharSelectModal();
    const existingBox = document.getElementById("bsCharSelectSpecialSkillBox");

    // キャラ選択モーダルが閉じているときは即座に消す（ホーム画面には絶対出さない）
    if (!targetModal) {
      if (existingBox) existingBox.remove();
      lastInjectedCharKey = "";
      return;
    }

    const modalTxt = targetModal.innerText || "";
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

    let box = existingBox;
    if (box && lastInjectedCharKey === renderKey) return;
    lastInjectedCharKey = renderKey;

    if (!box) {
      box = document.createElement("div");
      box.id = "bsCharSelectSpecialSkillBox";
      box.style.cssText = `
        position: fixed;
        left: 50%;
        bottom: 14px;
        transform: translateX(-50%);
        max-width: 580px;
        width: calc(100% - 28px);
        background: linear-gradient(180deg, rgba(15,23,42,0.97) 0%, rgba(2,6,23,0.99) 100%);
        border: 2px solid #eab308;
        border-radius: 16px;
        padding: 12px 14px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.85);
        color: #ffffff;
        box-sizing: border-box;
        z-index: 10050;
      `;
      document.body.appendChild(box);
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

    const p = window.player || (window.gameState && window.gameState.player);
    if (p) {
      p.isStealth = eff.viperStealthActive;
      p.knockbackImmune = eff.knockbackImmune;
      p.damageReduction = eff.damageReductionRatio;
      p.damageReflect = eff.reflectRatio;
      if (eff.viperRapidFire || eff.blazeFlameActive) {
        p.ammo = p.maxAmmo || 3;
        p.reloadTimer = 0;
      }
    }
  }

  window.applySpecialSkillIncomingDamage = function(rawDamage, attackerObj, targetObj) {
    let dmg = Number(rawDamage) || 0;
    if (window.activeSpecialSkillEffect.titanArmorActive) {
      const reflected = Math.round(dmg * 0.30);
      dmg = Math.round(dmg * 0.40);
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

    const nowMs = performance.now();
    const dt = Math.min(0.5, Math.max(0, (nowMs - battleSkillRuntime.lastTickMs) / 1000));
    battleSkillRuntime.lastTickMs = nowMs;

    if (battleSkillRuntime.isActive) {
      battleSkillRuntime.activeRemainSec -= dt;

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

  function mainTickLoop() {
    const inLobby = isHomeLobbyVisible();
    const coinBadge = ensureCoinHudBadge();
    coinBadge.style.display = inLobby ? "flex" : "none";
    if (inLobby) {
      updateCoinHudUI();
      injectSpecialSkillIntoCharSelect();
    } else {
      const box = document.getElementById("bsCharSelectSpecialSkillBox");
      if (box) box.remove();
    }
    updateBattleSkillHud(!inLobby);
  }

  setTimeout(mainTickLoop, 250);
  setInterval(mainTickLoop, 100);
})();
