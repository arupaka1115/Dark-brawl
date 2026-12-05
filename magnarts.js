// ============================================================================
// magnarts.js - 新キャラ「マグナーツ（MAGNARTS）」完全独立モジュール
// （タイタン流用を完全廃止・専用詳細モーダル＆即時カード生成）
// ============================================================================
(function () {
  "use strict";

  // キャラ選択カード・詳細画面・ホーム画面すべてで完全一致させる共通ドット絵SVG
  function buildMagnartsUnifiedSvg(extraClass, extraStyle) {
    return `
      <svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="${extraClass || ""}" style="${extraStyle || "width:100%; height:100%; display:block;"}">
        <!-- 背面電磁コイル（左端） -->
        <rect x="1" y="7" width="2" height="6" fill="#ef4444"/>
        <rect x="1" y="9" width="2" height="1" fill="#f59e0b"/>
        <rect x="1" y="11" width="2" height="1" fill="#f59e0b"/>
        <!-- U字磁石アーチ（右向きアングル） -->
        <rect x="5" y="0" width="9" height="2" fill="#94a3b8"/>
        <rect x="4" y="1" width="2" height="5" fill="#94a3b8"/>
        <rect x="13" y="1" width="2" height="5" fill="#94a3b8"/>
        <!-- N極(赤) / S極(青) 先端 -->
        <rect x="4" y="4" width="2" height="2" fill="#ef4444"/>
        <rect x="13" y="4" width="2" height="2" fill="#3b82f6"/>
        <!-- ヘルメット＆ダークバイザー -->
        <rect x="3" y="6" width="12" height="8" fill="#1e293b"/>
        <rect x="5" y="7" width="10" height="6" fill="#090d16"/>
        <!-- 左目(赤・マイナス) -->
        <rect x="6" y="8" width="3" height="3" fill="#ef4444"/>
        <rect x="6" y="9" width="3" height="1" fill="#ffffff"/>
        <!-- 右目(青・プラス) -->
        <rect x="11" y="8" width="3" height="3" fill="#38bdf8"/>
        <rect x="11" y="9" width="3" height="1" fill="#ffffff"/>
        <rect x="12" y="8" width="1" height="3" fill="#ffffff"/>
        <!-- 黄色スピーカー口 -->
        <rect x="7" y="12" width="7" height="1" fill="#facc15"/>
        <!-- 重装ボディ＆肩アーマー -->
        <rect x="2" y="14" width="13" height="2" fill="#334155"/>
        <rect x="2" y="14" width="3" height="2" fill="#ef4444"/>
        <rect x="12" y="14" width="3" height="2" fill="#3b82f6"/>
      </svg>
    `;
  }

  const MAGNARTS_DATA = {
    id: "magnarts",
    name: "マグナーツ",
    enName: "MAGNARTS",
    category: "ヘビー",
    role: "heavy",
    tagline: "超磁力重装機兵",
    desc: "N極とS極の巨大電磁コイルを背負う重装ヘビー。リロードは1スロットで遅めだが、細長い磁力ビームで敵を引き寄せ、ウルトで20m以内の敵全員を一気に手元へ引きずり込む！",
    hp: 13200,
    maxHp: 13200,
    speed: 145,
    reloadTime: 1.9,
    maxAmmo: 1,
    attackName: "マグネティック・テザー（1スロット・引き寄せ）",
    attackDesc: "リロードは1つだけ(1.90秒)の細長い電磁ビーム(450ダメージ)を発射。命中した敵を自分の方へ強力に引き寄せる。",
    ultName: "グラビティ・マグネット（20m全員引き寄せ）",
    ultDesc: "周囲半径20.0m以内の敵全員に強力な磁力パルスを放ち、自分の目の前へ一気に引き寄せる超広域キャッチ技。",
    svgMini: buildMagnartsUnifiedSvg("w-8 h-8 rounded-lg", "width:32px; height:32px; display:block;")
  };

  window.MAGNARTS_DATA = MAGNARTS_DATA;

  // マグナーツ専用 2.5D Canvas 全身モデル描画関数
  function drawMagnartsModel(targetCtx, ent) {
    const isFlashing = Boolean(ent.isFlashing || (ent.hitFlash && ent.hitFlash > 0));
    const angle = typeof ent.facingAngle === "number" ? ent.facingAngle : Math.PI / 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const isFacingBack = sinA < -0.35;

    const lookX = cosA * 4.2;
    const lookY = sinA * 2.0;
    const legSwing = Math.sin(ent.walkAnim || 0) * 2.4;
    const pulse = 0.75 + Math.sin((ent.capePhase || 0) * 1.5) * 0.25;

    const hullDark = isFlashing ? "#ffffff" : "#172033";
    const hullMid = isFlashing ? "#ffffff" : "#27354f";
    const magnetSteel = isFlashing ? "#ffffff" : "#94a3b8";
    const poleRed = isFlashing ? "#ffffff" : "#ef4444";
    const poleBlue = isFlashing ? "#ffffff" : "#3b82f6";

    // 背面電磁コイル
    targetCtx.fillStyle = poleRed;
    targetCtx.strokeStyle = "#0f172a";
    targetCtx.lineWidth = 1.2;
    targetCtx.fillRect(-16, -24, 5, 13);
    targetCtx.strokeRect(-16, -24, 5, 13);

    targetCtx.fillStyle = poleBlue;
    targetCtx.fillRect(11, -24, 5, 13);
    targetCtx.strokeRect(11, -24, 5, 13);

    targetCtx.strokeStyle = "#f59e0b";
    targetCtx.lineWidth = 1.4;
    [-21, -17.5, -14].forEach((cy) => {
      targetCtx.beginPath();
      targetCtx.moveTo(-16.5, cy);
      targetCtx.lineTo(-10.5, cy);
      targetCtx.moveTo(10.5, cy);
      targetCtx.lineTo(16.5, cy);
      targetCtx.stroke();
    });

    // 脚部
    targetCtx.fillStyle = hullDark;
    targetCtx.strokeStyle = "#090d16";
    targetCtx.lineWidth = 1.2;
    targetCtx.fillRect(-11, -7 - legSwing * 0.4, 8.5, 13);
    targetCtx.strokeRect(-11, -7 - legSwing * 0.4, 8.5, 13);
    targetCtx.fillRect(2.5, -7 + legSwing * 0.4, 8.5, 13);
    targetCtx.strokeRect(2.5, -7 + legSwing * 0.4, 8.5, 13);

    // 胴体
    targetCtx.fillStyle = hullMid;
    targetCtx.beginPath();
    if (targetCtx.roundRect) {
      targetCtx.roundRect(-13.5, -24, 27, 17, 4);
    } else {
      targetCtx.rect(-13.5, -24, 27, 17);
    }
    targetCtx.fill();
    targetCtx.stroke();

    if (!isFacingBack) {
      targetCtx.fillStyle = "#090d16";
      targetCtx.fillRect(-7, -19, 14, 6);
      targetCtx.fillStyle = poleRed;
      targetCtx.fillRect(-5.5, -17.5, 4.5, 3);
      targetCtx.fillStyle = poleBlue;
      targetCtx.fillRect(1, -17.5, 4.5, 3);
    }

    // 両腕
    [-1, 1].forEach((side) => {
      const ax = side * 16;
      const ay = -20 + (side === -1 ? legSwing : -legSwing);
      targetCtx.fillStyle = hullDark;
      targetCtx.beginPath();
      if (targetCtx.roundRect) {
        targetCtx.roundRect(ax - 4, ay, 8, 13, 3);
      } else {
        targetCtx.rect(ax - 4, ay, 8, 13);
      }
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.fillStyle = side === -1 ? poleRed : poleBlue;
      targetCtx.fillRect(ax - 3.5, ay + 9, 7, 2.6);
    });

    // U字磁石ヘッド＆バイザー
    const hx = lookX * 0.35;
    const hy = -33 + lookY * 0.25;

    targetCtx.strokeStyle = magnetSteel;
    targetCtx.lineWidth = 5.5;
    targetCtx.beginPath();
    targetCtx.arc(hx, hy - 5, 9.5, Math.PI, 0, false);
    targetCtx.lineTo(hx + 9.5, hy + 1);
    targetCtx.moveTo(hx - 9.5, hy - 5);
    targetCtx.lineTo(hx - 9.5, hy + 1);
    targetCtx.stroke();

    targetCtx.fillStyle = poleRed;
    targetCtx.fillRect(hx - 12.3, hy - 1, 5.6, 3.8);
    targetCtx.fillStyle = poleBlue;
    targetCtx.fillRect(hx + 6.7, hy - 1, 5.6, 3.8);

    targetCtx.strokeStyle = `rgba(125, 211, 252, ${pulse * 0.65})`;
    targetCtx.lineWidth = 1.1;
    targetCtx.beginPath();
    targetCtx.moveTo(hx - 6.5, hy + 1);
    targetCtx.lineTo(hx, hy + 2.2 * Math.sin((ent.capePhase || 0) * 3));
    targetCtx.lineTo(hx + 6.5, hy + 1);
    targetCtx.stroke();

    targetCtx.fillStyle = hullDark;
    targetCtx.strokeStyle = "#475569";
    targetCtx.lineWidth = 1.2;
    targetCtx.beginPath();
    if (targetCtx.roundRect) {
      targetCtx.roundRect(hx - 11.5, hy + 1.5, 23, 13.5, 3.5);
    } else {
      targetCtx.rect(hx - 11.5, hy + 1.5, 23, 13.5);
    }
    targetCtx.fill();
    targetCtx.stroke();

    if (!isFacingBack) {
      const ex = hx + lookX * 0.45;
      const ey = hy + 6.5 + lookY * 0.3;

      targetCtx.fillStyle = poleRed;
      targetCtx.beginPath();
      targetCtx.arc(ex - 5.2, ey, 3.1, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = "#ffffff";
      targetCtx.lineWidth = 1.3;
      targetCtx.beginPath();
      targetCtx.moveTo(ex - 6.8, ey);
      targetCtx.lineTo(ex - 3.6, ey);
      targetCtx.stroke();

      targetCtx.fillStyle = "#38bdf8";
      targetCtx.beginPath();
      targetCtx.arc(ex + 5.2, ey, 3.1, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = "#ffffff";
      targetCtx.lineWidth = 1.3;
      targetCtx.beginPath();
      targetCtx.moveTo(ex + 3.6, ey);
      targetCtx.lineTo(ex + 6.8, ey);
      targetCtx.moveTo(ex + 5.2, ey - 1.6);
      targetCtx.lineTo(ex + 5.2, ey + 1.6);
      targetCtx.stroke();

      targetCtx.fillStyle = isFlashing ? "#ffffff" : "#facc15";
      targetCtx.fillRect(ex - 5.5, ey + 4.3, 11, 2.6);
      targetCtx.strokeStyle = "#713f12";
      targetCtx.lineWidth = 0.9;
      targetCtx.beginPath();
      targetCtx.moveTo(ex - 2.7, ey + 4.3);
      targetCtx.lineTo(ex - 2.7, ey + 6.9);
      targetCtx.moveTo(ex, ey + 4.3);
      targetCtx.lineTo(ex, ey + 6.9);
      targetCtx.moveTo(ex + 2.7, ey + 4.3);
      targetCtx.lineTo(ex + 2.7, ey + 6.9);
      targetCtx.stroke();
    }
  }

  // 100%マグナーツ専用の詳細モーダルを直接生成・表示（タイタンは一切使わない）
  function openMagnartsExclusiveModal() {
    const existing = document.getElementById("magnartsExclusiveModal");
    if (existing) existing.remove();

    const trophies = Number(localStorage.getItem("brawlerTrophies_magnarts") || 0);
    const isSelected = (window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId")) === "magnarts";

    const overlay = document.createElement("div");
    overlay.id = "magnartsExclusiveModal";
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 99999;
      background: rgba(6, 9, 19, 0.94); backdrop-filter: blur(8px);
      display: flex; flex-direction: column; color: #f8fafc;
      font-family: 'Noto Sans JP', 'Inter', sans-serif; overflow-y: auto;
    `;

    overlay.innerHTML = `
      <!-- 上部ヘッダー -->
      <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 18px; border-bottom:1px solid rgba(148,163,184,0.2); background:rgba(15,23,42,0.85);">
        <button id="magnartsModalBackBtn" type="button" style="display:flex; align-items:center; gap:6px; padding:8px 14px; border-radius:12px; background:#1e293b; border:1px solid #475569; color:#f8fafc; font-weight:900; font-size:13px; cursor:pointer;">
          ◀ 一覧へ戻る
        </button>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="padding:4px 10px; border-radius:8px; background:rgba(139,92,246,0.25); border:1px solid rgba(167,139,250,0.5); color:#ddd6fe; font-size:11px; font-weight:900;">ヘビー</span>
          <span style="font-size:13px; font-weight:900; color:#fbbf24;">🏆 ${trophies}</span>
        </div>
      </div>

      <!-- メイン2カラム -->
      <div style="flex:1; max-width:1060px; width:100%; margin:0 auto; padding:16px; display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:18px; align-items:center;">
        
        <!-- 左：マグナーツ全身アニメーションステージ -->
        <div style="background:radial-gradient(circle at 50% 55%, rgba(56,189,248,0.16), rgba(15,23,42,0.92) 72%); border:2px solid rgba(99,102,241,0.45); border-radius:24px; padding:18px; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:290px; position:relative;">
          <div style="position:absolute; top:12px; left:14px; display:flex; align-items:center; gap:8px;">
            <div style="width:36px; height:36px; border-radius:10px; overflow:hidden; border:1px solid #475569; background:#0f172a;">
              ${buildMagnartsUnifiedSvg("", "width:100%; height:100%; display:block;")}
            </div>
            <div>
              <div style="font-size:10px; font-weight:800; color:#94a3b8; letter-spacing:1px;">MAGNARTS</div>
              <div style="font-size:13px; font-weight:900; color:#e2e8f0;">超磁力重装機兵</div>
            </div>
          </div>

          <canvas id="magnartsModalStageCanvas" style="width:240px; height:230px; display:block; margin-top:16px;"></canvas>

          <div style="margin-top:4px; padding:4px 14px; border-radius:999px; background:rgba(15,23,42,0.85); border:1px solid rgba(56,189,248,0.4); font-size:11px; font-weight:800; color:#7dd3fc;">
            N極・S極 磁力コア稼働中
          </div>
        </div>

        <!-- 右：マグナーツ専用ステータス＆スキル詳細 -->
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width:46px; height:46px; border-radius:12px; overflow:hidden; border:2px solid #6366f1; background:#0f172a; flex-shrink:0;">
                ${buildMagnartsUnifiedSvg("", "width:100%; height:100%; display:block;")}
              </div>
              <div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span style="padding:2px 8px; border-radius:6px; background:#6d28d9; color:#fff; font-size:10px; font-weight:900;">ヘビー</span>
                  <span style="padding:2px 8px; border-radius:6px; background:#1e293b; border:1px solid #475569; color:#cbd5e1; font-size:10px; font-weight:800;">超磁力重装機兵</span>
                </div>
                <h2 style="margin:2px 0 0; font-size:26px; font-weight:900; color:#fbbf24; letter-spacing:0.5px;">マグナーツ</h2>
              </div>
            </div>

            <button id="magnartsModalSelectBtn" type="button" style="padding:11px 20px; border-radius:14px; background:${isSelected ? "#334155" : "linear-gradient(180deg, #34d399, #059669)"}; border:2px solid ${isSelected ? "#64748b" : "#a7f3d0"}; color:${isSelected ? "#cbd5e1" : "#022c22"}; font-weight:900; font-size:14px; cursor:pointer;">
              ${isSelected ? "✓ 選択中" : "✔ このキャラで決定"}
            </button>
          </div>

          <p style="margin:0; padding:10px 12px; border-radius:14px; background:rgba(15,23,42,0.85); border:1px solid rgba(148,163,184,0.2); font-size:12px; line-height:1.55; color:#cbd5e1;">
            ${MAGNARTS_DATA.desc}
          </p>

          <!-- 8項目ステータスパネル（マグナーツ専用数値） -->
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;">
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#f43f5e;">♥ 最大HP</div>
              <div style="font-size:16px; font-weight:900; color:#fff;">13,200</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#fbbf24;">⏳ リロード速度</div>
              <div style="font-size:16px; font-weight:900; color:#fff;">1発 (1.90s)</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#fb7185;">💥 攻撃ダメージ</div>
              <div style="font-size:16px; font-weight:900; color:#fff;">450 × 1発</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#a3e635;">✳ 全弾命中火力</div>
              <div style="font-size:16px; font-weight:900; color:#fff;">450</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#38bdf8;">📏 攻撃射程距離</div>
              <div style="font-size:15px; font-weight:900; color:#fff;">16.5 m</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#facc15;">⚡ 弾速</div>
              <div style="font-size:15px; font-weight:900; color:#fff;">38 m/s</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#60a5fa;">👟 移動速度</div>
              <div style="font-size:15px; font-weight:900; color:#fff;">4.2 m/s</div>
            </div>
            <div style="padding:9px 11px; border-radius:12px; background:#0f172a; border:1px solid #1e293b;">
              <div style="font-size:10px; font-weight:800; color:#34d399;">✚ 自然回復 / 拡散</div>
              <div style="font-size:15px; font-weight:900; color:#fff;">+1848/s ・ 0°</div>
            </div>
          </div>

          <!-- 通常攻撃 ＆ ウルト -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
            <div style="padding:10px 12px; border-radius:14px; background:rgba(30,41,59,0.75); border:1px solid rgba(56,189,248,0.35);">
              <div style="font-size:11px; font-weight:900; color:#38bdf8; margin-bottom:4px;">⚡ 通常攻撃：${MAGNARTS_DATA.attackName}</div>
              <div style="font-size:11px; line-height:1.45; color:#cbd5e1;">${MAGNARTS_DATA.attackDesc}</div>
            </div>
            <div style="padding:10px 12px; border-radius:14px; background:rgba(30,41,59,0.75); border:1px solid rgba(250,204,21,0.35);">
              <div style="font-size:11px; font-weight:900; color:#facc15; margin-bottom:4px;">🧲 ウルト（必殺技）：${MAGNARTS_DATA.ultName}</div>
              <div style="font-size:11px; line-height:1.45; color:#cbd5e1;">${MAGNARTS_DATA.ultDesc}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // ステージCanvasアニメーション開始
    const canvas = document.getElementById("magnartsModalStageCanvas");
    if (canvas) {
      const ctx = canvas.getContext("2d");
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = 240 * dpr;
      canvas.height = 230 * dpr;

      const previewEnt = {
        id: "magnarts",
        role: "magnarts",
        facingAngle: Math.PI / 2,
        capePhase: 0,
        walkAnim: 0,
        isFlashing: false,
        hitFlash: 0
      };

      let t = 0;
      function renderLoop() {
        if (!document.body.contains(canvas)) return;
        t += 0.04;
        previewEnt.capePhase += 0.08;
        previewEnt.walkAnim += 0.05;
        previewEnt.facingAngle = Math.PI / 2 + Math.sin(t * 0.8) * 0.28;

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, 240, 230);

        // 足元の磁力リング
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(120, 192, 54, 17, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.translate(120, 182);
        ctx.scale(2.45, 2.45);
        drawMagnartsModel(ctx, previewEnt);
        ctx.restore();
        requestAnimationFrame(renderLoop);
      }
      renderLoop();
    }

    // 戻るボタン（一覧へ即座に戻る）
    document.getElementById("magnartsModalBackBtn").onclick = () => {
      overlay.remove();
      injectMagnartsCardToRosterUI();
    };

    // 「このキャラで決定」ボタン
    document.getElementById("magnartsModalSelectBtn").onclick = () => {
      window.selectedBrawlerId = "magnarts";
      localStorage.setItem("selectedBrawlerId", "magnarts");

      const nameDisp = document.getElementById("homeHeroNameDisplay") || document.getElementById("selectedBrawlerName");
      const subTag = document.getElementById("homeHeroSubTag") || document.getElementById("selectedBrawlerTagline");
      const catBadge = document.getElementById("homeSelectedCatBadge");
      const miniIcon = document.getElementById("homeSelectedMiniIcon");

      if (nameDisp) nameDisp.textContent = "MAGNARTS - マグナーツ";
      if (subTag) subTag.textContent = MAGNARTS_DATA.tagline;
      if (catBadge) catBadge.textContent = "ヘビー";
      if (miniIcon) miniIcon.innerHTML = MAGNARTS_DATA.svgMini;

      // 一覧側の選択枠もマグナーツに合わせる
      document.querySelectorAll("[data-brawler], [data-id]").forEach((c) => {
        if (c.id !== "magnartsInjectedCard") {
          c.style.borderColor = "rgba(148, 163, 184, 0.35)";
          c.style.boxShadow = "none";
        }
      });
      const magCard = document.getElementById("magnartsInjectedCard");
      if (magCard) {
        magCard.style.borderColor = "#facc15";
        magCard.style.boxShadow = "0 0 18px rgba(250, 204, 21, 0.45)";
      }

      overlay.remove();
      injectMagnartsCardToRosterUI();
    };
  }

  // キャラ選択画面にマグナーツカードを即時追加（タイタンのクリック処理は一切呼ばない）
  function injectMagnartsCardToRosterUI() {
    if (document.getElementById("magnartsInjectedCard")) return;

    const allElements = document.querySelectorAll("div, button");
    let templateCard = null;
    for (const el of allElements) {
      if (
        el.children.length >= 1 &&
        el.offsetWidth > 120 &&
        el.offsetWidth < 360 &&
        el.offsetHeight > 110 &&
        el.offsetHeight < 280 &&
        (el.textContent.includes("タイ...") || el.textContent.includes("タイタン")) &&
        el.textContent.includes("ヘビー")
      ) {
        templateCard = el;
        break;
      }
    }

    if (!templateCard || !templateCard.parentElement) return;
    const gridContainer = templateCard.parentElement;
    if (gridContainer.textContent.includes("マグナーツ") || gridContainer.textContent.includes("マグ...")) return;

    const card = templateCard.cloneNode(true);
    card.id = "magnartsInjectedCard";
    card.setAttribute("data-brawler", "magnarts");
    card.setAttribute("data-id", "magnarts");

    const isSelected = (window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId")) === "magnarts";
    card.style.borderColor = isSelected ? "#facc15" : "rgba(148, 163, 184, 0.35)";
    card.style.boxShadow = isSelected ? "0 0 18px rgba(250, 204, 21, 0.45)" : "none";
    card.style.background = "linear-gradient(135deg, #1e293b 0%, #311042 100%)";

    // 「選択中✓」バッジだけを削除
    card.querySelectorAll("*").forEach((child) => {
      if (child.children.length === 0 && child.textContent.trim().startsWith("選択中")) {
        child.remove();
      }
    });

    // 顔ポートレートSVGを共通ドット絵SVGに置換
    let portraitSvg = null;
    let maxW = 0;
    card.querySelectorAll("svg").forEach((s) => {
      const w = parseFloat(s.getAttribute("width")) || s.getBoundingClientRect().width || 50;
      if (w >= maxW) {
        maxW = w;
        portraitSvg = s;
      }
    });
    if (portraitSvg) {
      const cls = portraitSvg.getAttribute("class") || "";
      const sty = portraitSvg.getAttribute("style") || "";
      portraitSvg.outerHTML = buildMagnartsUnifiedSvg(cls, sty);
    }

    // テキスト置換
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const txt = node.nodeValue.trim();
      if (txt.startsWith("タイ")) {
        node.nodeValue = txt.includes("...") ? "マグ..." : "マグナーツ";
      }
    }

    // タップ時はタイタンを一切呼ばず、マグナーツ専用詳細モーダルだけを直接開く
    card.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openMagnartsExclusiveModal();
    });

    gridContainer.appendChild(card);
  }

  function installMagnarts() {
    [window.BRAWLER_ROSTER, window.BRAWLERS, window.CHARACTERS].forEach((arr) => {
      if (Array.isArray(arr) && !arr.some((b) => b && b.id === "magnarts")) {
        const titanSample = arr.find((b) => b && b.id === "titan");
        const entry = Object.assign({}, MAGNARTS_DATA);
        if (titanSample && titanSample.category) entry.category = titanSample.category;
        arr.push(entry);
      }
    });

    if (typeof window.drawBrawlerModelOnly === "function" && !window.drawBrawlerModelOnly.__magnartsHooked) {
      const origDraw = window.drawBrawlerModelOnly;
      const wrappedDraw = function (targetCtx, ent, x, y, scale) {
        if (ent && String(ent.role || ent.id || "").toLowerCase() === "magnarts") {
          targetCtx.save();
          targetCtx.translate(x, y);
          targetCtx.scale(scale || 1, scale || 1);
          drawMagnartsModel(targetCtx, ent);
          targetCtx.restore();
          return;
        }
        return origDraw.apply(this, arguments);
      };
      wrappedDraw.__magnartsHooked = true;
      window.drawBrawlerModelOnly = wrappedDraw;
    }

    injectMagnartsCardToRosterUI();
  }

  document.addEventListener("click", () => {
    installMagnarts();
    requestAnimationFrame(installMagnarts);
    setTimeout(installMagnarts, 30);
  }, true);

  setInterval(installMagnarts, 350);
  installMagnarts();
})();
