// ============================================================================
// settings.js - ホーム画面限定「⚙️ 設定」（BGM・発射音ポンSE・ボイス・日時設定）
// ============================================================================
(function installGameSettingsSystem() {
  if (window._gameSettingsSystemInstalled) return;
  window._gameSettingsSystemInstalled = true;

  const SETTINGS_STORAGE_KEY = "shadowBrawl_gameSettings_v1";

  const defaultSettings = {
    bgmVolume: 80,
    seVolume: 85,
    voiceVolume: 90,
    useCustomTime: false,
    customTimeOffsetMs: 0
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return { ...defaultSettings, ...parsed };
        }
      }
    } catch (e) {}
    return { ...defaultSettings };
  }

  let currentSettings = loadSettings();

  // Web Audio API の GainNode に効果音倍率（seVolume）を自動適用するフック
  function installWebAudioSeHook() {
    if (window._webAudioSeHookInstalled) return;
    window._webAudioSeHookInstalled = true;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !AudioCtx.prototype || !AudioCtx.prototype.createGain) return;

    const origCreateGain = AudioCtx.prototype.createGain;
    AudioCtx.prototype.createGain = function() {
      const gainNode = origCreateGain.apply(this, arguments);
      if (gainNode && gainNode.gain) {
        const gParam = gainNode.gain;
        const origSetValueAtTime = gParam.setValueAtTime.bind(gParam);
        const origLinearRamp = gParam.linearRampToValueAtTime.bind(gParam);
        const origExpRamp = gParam.exponentialRampToValueAtTime.bind(gParam);

        const getSeScale = () => {
          if (window._bypassSeVolumeScale) return 1;
          const v = Number(window.seVolume);
          return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.85;
        };

        const valDesc = Object.getOwnPropertyDescriptor(AudioParam.prototype, "value");
        if (valDesc && valDesc.set && valDesc.get) {
          Object.defineProperty(gParam, "value", {
            configurable: true,
            get() {
              return valDesc.get.call(this);
            },
            set(v) {
              const scaled = (Number(v) || 0) * getSeScale();
              valDesc.set.call(this, scaled);
            }
          });
        }

        gParam.setValueAtTime = function(value, startTime) {
          const scaled = (Number(value) || 0) * getSeScale();
          return origSetValueAtTime(scaled, startTime);
        };

        gParam.linearRampToValueAtTime = function(value, endTime) {
          const scaled = (Number(value) || 0) * getSeScale();
          return origLinearRamp(scaled, endTime);
        };

        gParam.exponentialRampToValueAtTime = function(value, endTime) {
          const scale = getSeScale();
          const rawVal = Number(value) || 0.0001;
          const scaled = scale <= 0 ? 0.00001 : Math.max(0.00001, rawVal * scale);
          return origExpRamp(scaled, endTime);
        };
      }
      return gainNode;
    };
  }

  installWebAudioSeHook();

  // スライダー調整時に確認用の「ポン」音を鳴らす
  function playTestShotPopSound() {
    try {
      const seRatio = Math.max(0, Math.min(1, (Number(currentSettings.seVolume) || 0) / 100));
      if (seRatio <= 0) return;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!window._settingsTestAudioCtx) {
        window._settingsTestAudioCtx = new AudioCtx();
      }
      const ctx = window._settingsTestAudioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.065);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch (e) {}
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(currentSettings));
    } catch (e) {}
    applyAudioVolumesToGame();
  }

  // ゲーム全体のBGM・SE・ボイス音量を即座に反映
  function applyAudioVolumesToGame() {
    const bgmRatio = Math.max(0, Math.min(1, (Number(currentSettings.bgmVolume) || 0) / 100));
    const seRatio = Math.max(0, Math.min(1, (Number(currentSettings.seVolume) || 0) / 100));
    const voiceRatio = Math.max(0, Math.min(1, (Number(currentSettings.voiceVolume) || 0) / 100));

    window.bgmVolume = bgmRatio;
    window.seVolume = seRatio;
    window.voiceVolume = voiceRatio;
    window.isMuted = (bgmRatio === 0 && seRatio === 0 && voiceRatio === 0);

    document.querySelectorAll("audio").forEach((aud) => {
      try {
        aud.volume = bgmRatio;
        aud.muted = (bgmRatio === 0);
      } catch (e) {}
    });

    if (typeof window.setBgmVolume === "function") {
      try { window.setBgmVolume(bgmRatio); } catch (e) {}
    }
    if (typeof window.setSeVolume === "function") {
      try { window.setSeVolume(seRatio); } catch (e) {}
    }
    if (typeof window.updateAudioVolume === "function") {
      try { window.updateAudioVolume(bgmRatio, seRatio, voiceRatio); } catch (e) {}
    }
  }

  window.getGameCurrentDate = function() {
    const nowMs = Date.now() + (currentSettings.useCustomTime ? (Number(currentSettings.customTimeOffsetMs) || 0) : 0);
    return new Date(nowMs);
  };

  function formatDateTimeJP(d) {
    const days = ["日", "月", "火", "水", "木", "金", "土"];
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const w = days[d.getDay()];
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    return `${yyyy}年${mm}月${dd}日(${w}) ${hh}:${mi}:${ss}`;
  }

  function toDatetimeLocalValue(d) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
  }

  // 右上に隠れている古い音ボタンを非表示にする
  function hideLegacyTopRightSoundButton() {
    const knownIds = ["soundToggleBtn", "muteBtn", "bgmToggleBtn", "audioBtn", "topSoundBtn", "btnSound"];
    knownIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });

    document.querySelectorAll("button, div, span").forEach((el) => {
      if (!el || el.closest("#bsGameSettingsModal") || el.id === "bsHomeSettingsSideBtn") return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;

      const isTopRight = r.top >= 0 && r.top <= 110 && r.right >= window.innerWidth - 160 && r.width <= 70 && r.height <= 70;
      if (!isTopRight) return;

      const txt = (el.textContent || "").trim();
      const idClass = `${el.id || ""} ${el.className || ""}`.toLowerCase();
      if (
        txt === "🔊" || txt === "🔇" || txt === "🔈" || txt === "🔉" || txt === "🎵" ||
        idClass.includes("sound") || idClass.includes("mute") || idClass.includes("audio") || idClass.includes("bgm")
      ) {
        el.style.display = "none";
      }
    });
  }

  // ホーム画面（ロビー）が表示中かどうかを厳密に判定（ロビー要素が見えている時だけ true）
  function isHomeLobbyVisible() {
    if (window.gameState && (window.gameState.isPlaying || window.gameState.inMatch || window.gameState.started)) {
      return false;
    }

    const lobbyAnchors = Array.from(document.querySelectorAll("button, div")).filter((el) => {
      if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn" || el.id === "bsHomeEmeraldBadge") return false;
      const txt = (el.textContent || "").trim();
      if (txt !== "PLAY !" && txt !== "PLAY!" && txt !== "キャラ選択" && txt !== "バックパック") return false;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 20 && r.height > 20 && r.top >= 0 && r.left >= 0;
    });

    return lobbyAnchors.length > 0;
  }
// バックパック・ショップと「サイズ・色・X座標・角丸」を1px単位で完全に揃えて真下に配置
  function ensureSettingsSideButton() {
    let btn = document.getElementById("bsHomeSettingsSideBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "bsHomeSettingsSideBtn";
      btn.type = "button";
      btn.style.cssText = `
        position: fixed;
        right: 16px;
        top: 485px;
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
      btn.innerHTML = `
        <span style="font-size:24px; line-height:1;">⚙️</span>
        <span style="font-size:11px; font-weight:900; color:#e2e8f0; letter-spacing:0.02em;">設定</span>
      `;
      btn.addEventListener("pointerdown", () => { btn.style.transform = "scale(0.93)"; });
      btn.addEventListener("pointerup", () => { btn.style.transform = "scale(1)"; });
      btn.addEventListener("pointerleave", () => { btn.style.transform = "scale(1)"; });
      btn.addEventListener("click", () => {
        window.openGameSettingsModal();
      });
      document.body.appendChild(btn);
    }

    const backpackBtn =
      document.getElementById("darkAwardBackpackBtn") ||
      document.getElementById("bsBackpackBtn") ||
      Array.from(document.querySelectorAll("button, div")).find((el) => {
        if (!el || el.id === "bsHomeShopSideBtn" || el.id === "bsHomeSettingsSideBtn") return false;
        const txt = (el.textContent || "").trim();
        const r = el.getBoundingClientRect();
        return (txt.includes("バックパック") || txt.includes("🎒")) && txt.length <= 20 && r.width >= 50 && r.width <= 130 && r.height >= 50;
      });

    const shopBtn = document.getElementById("bsHomeShopSideBtn");
    const refBtn = backpackBtn || shopBtn;

    if (refBtn) {
      const bRect = (backpackBtn || refBtn).getBoundingClientRect();
      const bStyle = window.getComputedStyle(backpackBtn || refBtn);
      const gapPx = 10;

      if (bRect.width > 0 && bRect.height > 0 && bRect.top > 0) {
        const rightPx = Math.round(window.innerWidth - bRect.right);
        const topPos = shopBtn && shopBtn.getBoundingClientRect().height > 0
          ? Math.round(shopBtn.getBoundingClientRect().bottom + gapPx)
          : Math.round(bRect.bottom + bRect.height + gapPx * 2);

        btn.style.top = `${topPos}px`;
        btn.style.right = `${rightPx}px`;
        btn.style.width = `${Math.round(bRect.width)}px`;
        btn.style.height = `${Math.round(bRect.height)}px`;
        btn.style.borderRadius = bStyle.borderRadius || "18px";
        btn.style.background = bStyle.backgroundColor && bStyle.backgroundColor !== "rgba(0, 0, 0, 0)"
          ? bStyle.background
          : "linear-gradient(180deg, #1e2433 0%, #141824 100%)";
        btn.style.border = bStyle.border && bStyle.borderWidth !== "0px"
          ? bStyle.border
          : "1.5px solid rgba(148, 163, 184, 0.35)";
        btn.style.boxShadow = bStyle.boxShadow && bStyle.boxShadow !== "none"
          ? bStyle.boxShadow
          : "0 6px 16px rgba(0, 0, 0, 0.55)";
      }
    }

    return btn;
  }

  function syncSettingsVisibility() {
    hideLegacyTopRightSoundButton();
    const visible = isHomeLobbyVisible();
    const btn = ensureSettingsSideButton();
    btn.style.display = visible ? "flex" : "none";
  }

  let clockIntervalId = null;

  window.openGameSettingsModal = function() {
    let modal = document.getElementById("bsGameSettingsModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "bsGameSettingsModal";
      document.body.appendChild(modal);
    }

    modal.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 10098;
      display: flex;
      flex-direction: column;
      background: radial-gradient(circle at 50% 20%, #1e293b 0%, #090d16 65%, #020617 100%);
      color: #ffffff;
      font-family: inherit;
    `;

    const curDate = window.getGameCurrentDate();

    modal.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:rgba(2,6,23,0.88); border-bottom:2px solid rgba(148,163,184,0.35); flex-shrink:0;">
        <button id="bsSettingsCloseBtn" type="button" style="background:linear-gradient(180deg,#475569,#1e293b); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:14px; padding:6px 14px; border-radius:10px; cursor:pointer;">
          ◀
        </button>
        <div style="font-size:19px; font-weight:900; color:#ffffff; letter-spacing:0.06em; text-shadow:0 3px 0 #090d16;">
          ⚙️ SETTINGS
        </div>
        <div style="width:44px;"></div>
      </div>

      <div style="flex:1; overflow-y:auto; padding:16px; max-width:640px; width:100%; margin:0 auto; box-sizing:border-box; display:flex; flex-direction:column; gap:16px;">

        <!-- サウンド設定セクション -->
        <div style="background:rgba(15,23,42,0.92); border:2px solid #334155; border-radius:18px; padding:16px; display:flex; flex-direction:column; gap:16px; box-shadow:0 6px 16px rgba(0,0,0,0.5);">
          <div style="font-size:14px; font-weight:900; color:#38bdf8; border-bottom:1px solid rgba(255,255,255,0.12); padding-bottom:8px;">
            🎧 サウンド設定
          </div>

          <!-- BGM音量 -->
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="font-size:13px; font-weight:900; color:#f1f5f9;">🎵 BGM音量</span>
              <span id="bsBgmValLabel" style="font-size:13px; font-weight:900; color:#38bdf8;">${currentSettings.bgmVolume}%</span>
            </div>
            <input id="bsBgmSlider" type="range" min="0" max="100" value="${currentSettings.bgmVolume}"
              style="width:100%; accent-color:#38bdf8; cursor:pointer; height:8px;">
          </div>

          <!-- 効果音（発射音ポン）音量 -->
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <div>
                <span style="font-size:13px; font-weight:900; color:#f1f5f9;">🔊 効果音（ショット発射音）</span>
              </div>
              <span id="bsSeValLabel" style="font-size:13px; font-weight:900; color:#4ade80;">${currentSettings.seVolume}%</span>
            </div>
            <input id="bsSeSlider" type="range" min="0" max="100" value="${currentSettings.seVolume}"
              style="width:100%; accent-color:#4ade80; cursor:pointer; height:8px;">
          </div>

          <!-- ボイス音量（今後実装） -->
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <div style="display:flex; align-items:center; gap:6px;">
                <span style="font-size:13px; font-weight:900; color:#f1f5f9;">🗣️ ボイス音量</span>
                <span style="font-size:9px; font-weight:900; background:#7e22ce; color:#f3e8ff; padding:2px 6px; border-radius:6px;">今後実装予定</span>
              </div>
              <span id="bsVoiceValLabel" style="font-size:13px; font-weight:900; color:#c084fc;">${currentSettings.voiceVolume}%</span>
            </div>
            <input id="bsVoiceSlider" type="range" min="0" max="100" value="${currentSettings.voiceVolume}"
              style="width:100%; accent-color:#c084fc; cursor:pointer; height:8px;">
          </div>
        </div>

        <!-- 日付・時間設定セクション -->
        <div style="background:rgba(15,23,42,0.92); border:2px solid #334155; border-radius:18px; padding:16px; display:flex; flex-direction:column; gap:14px; box-shadow:0 6px 16px rgba(0,0,0,0.5);">
          <div style="font-size:14px; font-weight:900; color:#facc15; border-bottom:1px solid rgba(255,255,255,0.12); padding-bottom:8px;">
            🕒 現在の日付・時間設定
          </div>

          <div style="background:#090d16; border:1.5px solid #475569; border-radius:12px; padding:12px; text-align:center;">
            <div style="font-size:11px; font-weight:800; color:#94a3b8; margin-bottom:4px;">
              ${currentSettings.useCustomTime ? "カスタム日時モード適用中" : "リアルタイム現在時刻"}
            </div>
            <div id="bsLiveClockText" style="font-size:18px; font-weight:900; color:#fde047; letter-spacing:0.04em;">
              ${formatDateTimeJP(curDate)}
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            <label style="font-size:12px; font-weight:900; color:#cbd5e1;">日時を変更して設定：</label>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <input id="bsCustomDateTimeInput" type="datetime-local" value="${toDatetimeLocalValue(curDate)}"
                style="flex:1; min-width:190px; background:#0f172a; border:1.5px solid #64748b; border-radius:10px; padding:8px 10px; color:#ffffff; font-weight:800; font-size:13px;">
              <button id="bsApplyCustomTimeBtn" type="button"
                style="background:linear-gradient(180deg,#0284c7,#0369a1); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:12px; padding:8px 14px; border-radius:10px; cursor:pointer;">
                日時を適用
              </button>
              <button id="bsResetRealTimeBtn" type="button"
                style="background:linear-gradient(180deg,#475569,#334155); border:2px solid #090d16; box-shadow:0 3px 0 #090d16; color:#ffffff; font-weight:900; font-size:12px; padding:8px 14px; border-radius:10px; cursor:pointer;">
                現在時刻に戻す
              </button>
            </div>
          </div>
        </div>

      </div>
    `;

    const bgmSlider = document.getElementById("bsBgmSlider");
    const seSlider = document.getElementById("bsSeSlider");
    const voiceSlider = document.getElementById("bsVoiceSlider");

    bgmSlider.addEventListener("input", () => {
      currentSettings.bgmVolume = parseInt(bgmSlider.value, 10);
      document.getElementById("bsBgmValLabel").textContent = `${currentSettings.bgmVolume}%`;
      saveSettings();
    });

    seSlider.addEventListener("input", () => {
      currentSettings.seVolume = parseInt(seSlider.value, 10);
      document.getElementById("bsSeValLabel").textContent = `${currentSettings.seVolume}%`;
      saveSettings();
    });

    seSlider.addEventListener("change", () => {
      playTestShotPopSound();
    });

    voiceSlider.addEventListener("input", () => {
      currentSettings.voiceVolume = parseInt(voiceSlider.value, 10);
      document.getElementById("bsVoiceValLabel").textContent = `${currentSettings.voiceVolume}%`;
      saveSettings();
    });

    document.getElementById("bsApplyCustomTimeBtn").addEventListener("click", () => {
      const val = document.getElementById("bsCustomDateTimeInput").value;
      if (!val) return;
      const targetTime = new Date(val).getTime();
      if (!Number.isFinite(targetTime)) return;
      currentSettings.useCustomTime = true;
      currentSettings.customTimeOffsetMs = targetTime - Date.now();
      saveSettings();
      window.openGameSettingsModal();
    });

    document.getElementById("bsResetRealTimeBtn").addEventListener("click", () => {
      currentSettings.useCustomTime = false;
      currentSettings.customTimeOffsetMs = 0;
      saveSettings();
      window.openGameSettingsModal();
    });

    if (clockIntervalId) clearInterval(clockIntervalId);
    clockIntervalId = setInterval(() => {
      const clockEl = document.getElementById("bsLiveClockText");
      if (!clockEl || modal.style.display === "none") {
        clearInterval(clockIntervalId);
        clockIntervalId = null;
        return;
      }
      clockEl.textContent = formatDateTimeJP(window.getGameCurrentDate());
    }, 1000);

    document.getElementById("bsSettingsCloseBtn").addEventListener("click", () => {
      modal.style.display = "none";
      if (clockIntervalId) {
        clearInterval(clockIntervalId);
        clockIntervalId = null;
      }
    });
  };

  applyAudioVolumesToGame();
  setTimeout(syncSettingsVisibility, 300);
  setInterval(syncSettingsVisibility, 250);
})();
