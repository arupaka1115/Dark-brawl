// ============================================================================
// magnarts.js - 新キャラ「マグナーツ（MAGNARTS）」本物UI完全統一モジュール
// ============================================================================
(function () {
  "use strict";

  // キャラ選択カード・詳細画面・ホーム画面すべてで完全一致させる共通ドット絵SVG
  function buildMagnartsUnifiedSvg(extraClass, extraStyle) {
    return [
      '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" data-magnarts-svg="1" class="' + (extraClass || "") + '" style="' + (extraStyle || "width:100%; height:100%; display:block; image-rendering:pixelated;") + '">',
      '  <rect x="1" y="7" width="2" height="6" fill="#ef4444"/>',
      '  <rect x="1" y="9" width="2" height="1" fill="#f59e0b"/>',
      '  <rect x="1" y="11" width="2" height="1" fill="#f59e0b"/>',
      '  <rect x="5" y="0" width="9" height="2" fill="#94a3b8"/>',
      '  <rect x="4" y="1" width="2" height="5" fill="#94a3b8"/>',
      '  <rect x="13" y="1" width="2" height="5" fill="#94a3b8"/>',
      '  <rect x="4" y="4" width="2" height="2" fill="#ef4444"/>',
      '  <rect x="13" y="4" width="2" height="2" fill="#3b82f6"/>',
      '  <rect x="3" y="6" width="12" height="8" fill="#1e293b"/>',
      '  <rect x="5" y="7" width="10" height="6" fill="#090d16"/>',
      '  <rect x="6" y="8" width="3" height="3" fill="#ef4444"/>',
      '  <rect x="6" y="9" width="3" height="1" fill="#ffffff"/>',
      '  <rect x="11" y="8" width="3" height="3" fill="#38bdf8"/>',
      '  <rect x="11" y="9" width="3" height="1" fill="#ffffff"/>',
      '  <rect x="12" y="8" width="1" height="3" fill="#ffffff"/>',
      '  <rect x="7" y="12" width="7" height="1" fill="#facc15"/>',
      '  <rect x="2" y="14" width="13" height="2" fill="#334155"/>',
      '  <rect x="2" y="14" width="3" height="2" fill="#ef4444"/>',
      '  <rect x="12" y="14" width="3" height="2" fill="#3b82f6"/>',
      '</svg>'
    ].join("");
  }

  var MAGNARTS_DATA = {
    id: "magnarts",
    name: "マグナーツ",
    enName: "MAGNARTS",
    category: "heavy",
    categoryLabel: "ヘビー",
    role: "heavy",
    themeColor: "magnarts",
    tagline: "磁界に昔から住む者",
    desc: "磁界に昔から住んでいるヘビー。リロードは1スロットで遅めだが、細長い磁力ビームを放ち、ウルトで20m以内の敵全員を一気に手元へ引きずり込み、5秒間通常攻撃のリロード数が3つに増え、円形の攻撃になる",
    hp: 11200,
    maxHp: 11200,
    speed: 145,
    reloadTime: 1.9,
    maxAmmo: 1,
    attackName: "マグネティック・テザー",
    attackBadge: "火力 : 280 × 1発 (計280)",
    attackDesc: "リロードは1つだけ(1.90秒)の細長い電磁ビーム(280ダメージ)を発射。命中するごとにマグネットゲージがチャージされていき、5発で火力2倍(560ダメージ)、15発で命中した敵を自分の目の前まで引き寄せ、20発で完全進化、3つの方向に攻撃を打つように",
    ultName: "グラビティ・マグネット",
    ultBadge: "効果 : 20m全員引き寄せ",
    ultDesc: "周囲半径20.0m以内の敵全員に強力な磁力パルスを放ち、自分の目の前へ一気に引き寄せる超広域キャッチ技！その後5秒間はリロードが3つになり、円形の通常攻撃になる。",
    phrase: "「反発」",
    title500: "反発",
    svgMini: buildMagnartsUnifiedSvg("w-8 h-8 rounded-lg", "width:32px; height:32px; display:block; image-rendering:pixelated;")
  };

  window.MAGNARTS_DATA = MAGNARTS_DATA;

// ============================================================================
// magnarts.js - マグナーツ専用 2.5Dアニメーション描画モジュール（完全版）
// ============================================================================
(function () {
  "use strict";

  function drawMagnartsModel(targetCtx, ent) {
    if (!targetCtx) return;

    var isFlashing = Boolean(ent && (ent.isFlashing || (ent.hitFlash && ent.hitFlash > 0)));
    var phaseTime = performance.now() * 0.00062;
    var cycle = phaseTime - Math.floor(phaseTime);
    var hoverLift = 0;
    var poseExtend = 0;
    var landSquash = 0;

    if (cycle < 0.42) {
      var tUp = cycle / 0.42;
      var easeUp = 1 - Math.pow(1 - tUp, 2.5);
      hoverLift = easeUp * 22;
      poseExtend = easeUp;
    } else if (cycle < 0.72) {
      var tHold = (cycle - 0.42) / 0.30;
      hoverLift = 22 + Math.sin(tHold * Math.PI) * 2.5;
      poseExtend = 1.0;
    } else if (cycle < 0.90) {
      var tFall = (cycle - 0.72) / 0.18;
      var easeFall = tFall * tFall;
      hoverLift = 22 * (1 - easeFall);
      poseExtend = Math.max(0.15, 1 - easeFall * 0.85);
    } else {
      var tLand = (cycle - 0.90) / 0.10;
      hoverLift = 0;
      poseExtend = 0.15;
      landSquash = Math.sin(tLand * Math.PI) * 3.5;
    }

    var hullDark = isFlashing ? "#ffffff" : "#172033";
    var hullMid = isFlashing ? "#ffffff" : "#27354f";
    var magnetSteel = isFlashing ? "#ffffff" : "#94a3b8";
    var poleRed = isFlashing ? "#ffffff" : "#ef4444";
    var poleBlue = isFlashing ? "#ffffff" : "#3b82f6";

    // 足元の反発磁力リング（浮遊中に発生）
    if (hoverLift > 0.8 && !isFlashing) {
      var ratio = hoverLift / 22;
      targetCtx.save();
      targetCtx.strokeStyle = "rgba(56, 189, 248, " + (ratio * 0.85) + ")";
      targetCtx.lineWidth = 2.2;
      targetCtx.beginPath();
      targetCtx.ellipse(0, 5, 12 + ratio * 12, (12 + ratio * 12) * 0.34, 0, 0, Math.PI * 2);
      targetCtx.stroke();

      targetCtx.strokeStyle = "rgba(248, 113, 113, " + (ratio * 0.65) + ")";
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.ellipse(0, 5, 7 + ratio * 7, (7 + ratio * 7) * 0.34, 0, 0, Math.PI * 2);
      targetCtx.stroke();
      targetCtx.restore();
    }

    targetCtx.save();
    targetCtx.translate(0, -hoverLift + landSquash);

    // 背面 N極・S極 コイルユニット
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
    [-21, -17.5, -14].forEach(function (cy) {
      targetCtx.beginPath();
      targetCtx.moveTo(-16.5, cy);
      targetCtx.lineTo(-10.5, cy);
      targetCtx.moveTo(10.5, cy);
      targetCtx.lineTo(16.5, cy);
      targetCtx.stroke();
    });

    // 両脚
    var legSpread = (hoverLift / 22) * 2.5;
    var legH = Math.max(8.5, 13 - landSquash * 1.2);
    targetCtx.fillStyle = hullDark;
    targetCtx.strokeStyle = "#090d16";
    targetCtx.lineWidth = 1.2;
    targetCtx.fillRect(-11 - legSpread * 0.4, -7 + landSquash * 0.6, 8.5, legH);
    targetCtx.strokeRect(-11 - legSpread * 0.4, -7 + landSquash * 0.6, 8.5, legH);
    targetCtx.fillRect(2.5 + legSpread * 0.4, -7 + landSquash * 0.6, 8.5, legH);
    targetCtx.strokeRect(2.5 + legSpread * 0.4, -7 + landSquash * 0.6, 8.5, legH);

    // 胴体装甲
    targetCtx.fillStyle = hullMid;
    targetCtx.fillRect(-13.5, -24, 27, 17);
    targetCtx.strokeRect(-13.5, -24, 27, 17);
    targetCtx.fillStyle = "#090d16";
    targetCtx.fillRect(-7, -19, 14, 6);
    targetCtx.fillStyle = poleRed;
    targetCtx.fillRect(-5.5, -17.5, 4.5, 3);
    targetCtx.fillStyle = poleBlue;
    targetCtx.fillRect(1, -17.5, 4.5, 3);

    // 右手（前方へ突き出し＋赤磁力リング）
    targetCtx.save();
    targetCtx.translate(-15.5, -19);
    targetCtx.rotate(0.35 + poseExtend * 0.55);
    var rLen = 13 + poseExtend * 11;
    targetCtx.fillStyle = hullDark;
    targetCtx.fillRect(-4.3, 0, 8.6, rLen);
    targetCtx.strokeRect(-4.3, 0, 8.6, rLen);
    targetCtx.fillStyle = poleRed;
    targetCtx.fillRect(-4.1, rLen - 4.5, 8.2, 4.0);
    if (poseExtend > 0.45 && !isFlashing) {
      targetCtx.strokeStyle = "rgba(248, 113, 113, 0.85)";
      targetCtx.lineWidth = 1.8;
      targetCtx.beginPath();
      targetCtx.arc(0, rLen + 2, 5 + poseExtend * 4.5, 0, Math.PI * 2);
      targetCtx.stroke();
    }
    targetCtx.restore();

    // 左手（真上へ突き上げ＋青白磁力スパーク）
    targetCtx.save();
    targetCtx.translate(15.5, -19);
    targetCtx.rotate(-0.35 - poseExtend * 2.65);
    var lLen = 13 + poseExtend * 9.5;
    targetCtx.fillStyle = hullDark;
    targetCtx.fillRect(-4.3, 0, 8.6, lLen);
    targetCtx.strokeRect(-4.3, 0, 8.6, lLen);
    targetCtx.fillStyle = poleBlue;
    targetCtx.fillRect(-4.1, lLen - 4.5, 8.2, 4.0);
    if (poseExtend > 0.45 && !isFlashing) {
      targetCtx.strokeStyle = "rgba(56, 189, 248, 0.9)";
      targetCtx.lineWidth = 1.8;
      targetCtx.beginPath();
      targetCtx.moveTo(-5, lLen + 1);
      targetCtx.lineTo(0, lLen + 8);
      targetCtx.lineTo(5, lLen + 1);
      targetCtx.stroke();
    }
    targetCtx.restore();

    // 頭部＆U字磁石ホーン
    var hy = -33 - poseExtend * 1.5;
    targetCtx.strokeStyle = magnetSteel;
    targetCtx.lineWidth = 5.5;
    targetCtx.beginPath();
    targetCtx.arc(0, hy - 5, 9.5, Math.PI, 0, false);
    targetCtx.lineTo(9.5, hy + 1);
    targetCtx.moveTo(-9.5, hy - 5);
    targetCtx.lineTo(-9.5, hy + 1);
    targetCtx.stroke();

    targetCtx.fillStyle = poleRed;
    targetCtx.fillRect(-12.3, hy - 1, 5.6, 3.8);
    targetCtx.fillStyle = poleBlue;
    targetCtx.fillRect(6.7, hy - 1, 5.6, 3.8);

    targetCtx.fillStyle = hullDark;
    targetCtx.strokeStyle = "#475569";
    targetCtx.lineWidth = 1.2;
    targetCtx.fillRect(-11.5, hy + 1.5, 23, 13.5);
    targetCtx.strokeRect(-11.5, hy + 1.5, 23, 13.5);

    var ey = hy + 6.5;
    targetCtx.fillStyle = poleRed;
    targetCtx.beginPath();
    targetCtx.arc(-5.2, ey, 3.1, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = "#38bdf8";
    targetCtx.beginPath();
    targetCtx.arc(5.2, ey, 3.1, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#facc15";
    targetCtx.fillRect(-5.5, ey + 4.3, 11, 2.6);

    targetCtx.restore();
  }

  window.drawMagnartsModel = drawMagnartsModel;
})();

  // 本物の詳細画面と100%同じ見た目・構造のマグナーツ専用詳細画面を開く
  function openMagnartsNativeDetailScreen() {
    var old = document.getElementById("magnartsNativeDetailScreen");
    if (old) old.remove();

    var trophies = Number(localStorage.getItem("brawlerTrophies_magnarts") || 0);
    var isSelected = (window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId")) === "magnarts";
    var progressPct = Math.min(100, Math.round((trophies % 10) * 10));

    var screen = document.createElement("div");
    screen.id = "magnartsNativeDetailScreen";
    screen.style.cssText = [
      "position:fixed; inset:0; z-index:99999;",
      "background:radial-gradient(circle at 50% 42%, #311b4e 0%, #15172a 55%, #0c0e1a 100%);",
      "display:flex; flex-direction:column; color:#f8fafc;",
      "font-family:'Noto Sans JP','Inter',sans-serif; overflow-y:auto;"
    ].join("");

    screen.innerHTML = [
      '<div style="display:flex; align-items:center; justify-content:space-between; padding:12px 18px; border-bottom:1px solid rgba(168,85,247,0.35); background:rgba(13,16,30,0.75);">',
      '  <button id="magNativeBackBtn" type="button" style="padding:8px 16px; border-radius:10px; background:#1e2436; border:1px solid #475569; color:#f8fafc; font-weight:900; font-size:13px; cursor:pointer;">◀ 一覧へ戻る</button>',
      '  <div style="font-size:13px; font-weight:900; letter-spacing:2px; color:#a78bfa;">MAGNARTS</div>',
      '  <button id="magNativeSelectBtn" type="button" style="padding:8px 18px; border-radius:10px; background:' + (isSelected ? "linear-gradient(180deg, #22c55e, #15803d)" : "linear-gradient(180deg, #facc15, #ca8a04)") + '; border:1.5px solid ' + (isSelected ? "#86efac" : "#fef08a") + '; color:' + (isSelected ? "#ffffff" : "#1e1b04") + '; font-weight:900; font-size:13px; cursor:pointer;">' + (isSelected ? "✓ 選択中 (ホームへ)" : "このキャラを選択") + '</button>',
      '</div>',

      '<div style="flex:1; max-width:1180px; width:100%; margin:0 auto; padding:20px 18px; display:grid; grid-template-columns:1.05fr 0.9fr 1.25fr; gap:18px; align-items:center;">',

      '  <div style="background:rgba(15,20,36,0.92); border:1px solid rgba(148,163,184,0.22); border-radius:18px; padding:18px; display:flex; flex-direction:column; gap:14px;">',
      '    <div style="display:flex; align-items:center; gap:14px;">',
      '      <div style="width:68px; height:68px; border-radius:14px; background:#1e293b; border:2px solid #475569; overflow:hidden; flex-shrink:0;">',
               buildMagnartsUnifiedSvg("", "width:100%; height:100%; display:block;"),
      '      </div>',
      '      <div>',
      '        <span style="display:inline-block; padding:2px 10px; border-radius:999px; background:#1e293b; border:1px solid #64748b; color:#e2e8f0; font-size:11px; font-weight:900; margin-bottom:4px;">ヘビー</span>',
      '        <div style="font-size:28px; font-weight:900; color:#ffffff; line-height:1.15;">マグナーツ</div>',
      '      </div>',
      '    </div>',
      '    <div style="font-size:12.5px; color:#cbd5e1; line-height:1.5;">' + MAGNARTS_DATA.tagline + '</div>',

      '    <div style="background:rgba(28,25,23,0.92); border:1.5px solid #b45309; border-radius:14px; padding:12px 14px;">',
      '      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">',
      '        <div style="font-size:20px; font-weight:900; color:#fbbf24;">🏆 ' + trophies + '</div>',
      '        <button id="magNativeRewardBtn" type="button" style="padding:5px 12px; border-radius:999px; background:#f59e0b; border:none; color:#1c1917; font-weight:900; font-size:11px; cursor:pointer;">報酬を見る ▸</button>',
      '      </div>',
      '      <div style="width:100%; height:7px; border-radius:999px; background:#292524; overflow:hidden; margin-bottom:8px;">',
      '        <div style="width:' + progressPct + '%; height:100%; background:#f59e0b;"></div>',
      '      </div>',
      '      <div style="font-size:11px; font-weight:800; color:#fde68a;">10🏆ごと: 🎟️ ダークアワード (次:' + (Math.floor(trophies / 10) * 10 + 10) + '🏆) 500🏆フレーズ</div>',
      '    </div>',

      '    <div style="background:rgba(15,23,42,0.88); border:1px solid #334155; border-radius:14px; padding:12px 14px;">',
      '      <div style="font-size:11px; font-weight:800; color:#94a3b8; margin-bottom:4px;">👑 500🏆 限定フレーズ (あと ' + Math.max(0, 500 - trophies) + '🏆)</div>',
      '      <div style="font-size:15px; font-weight:900; color:#ffffff;">' + MAGNARTS_DATA.phrase + '</div>',
      '    </div>',
      '  </div>',

      '  <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:280px;">',
      '    <canvas id="magNativeStageCanvas" style="width:240px; height:240px; display:block;"></canvas>',
      '  </div>',

      '  <div style="display:flex; flex-direction:column; gap:12px;">',

      '    <div style="background:rgba(15,20,36,0.92); border:1px solid rgba(148,163,184,0.22); border-radius:14px; padding:12px 16px;">',
      '      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">',
      '        <span style="font-size:12px; font-weight:900; color:#34d399;">♥ 体力 (HP)</span>',
      '        <span style="font-size:18px; font-weight:900; color:#ffffff;">11,200</span>',
      '      </div>',
      '      <div style="width:100%; height:9px; border-radius:999px; background:#1e293b; overflow:hidden;">',
      '        <div style="width:82%; height:100%; background:linear-gradient(90deg, #10b981, #34d399); border-radius:999px;"></div>',
      '      </div>',
      '    </div>',

      '    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">',
      '      <div style="background:rgba(15,20,36,0.92); border:1px solid rgba(148,163,184,0.22); border-radius:14px; padding:12px 14px;">',
      '        <div style="font-size:11px; font-weight:900; color:#38bdf8; margin-bottom:6px;">👟 移動速度</div>',
      '        <div style="display:flex; align-items:baseline; justify-content:space-between; margin-bottom:6px;">',
      '          <span style="font-size:16px; font-weight:900; color:#ffffff;">普通</span>',
      '          <span style="font-size:11px; font-weight:800; color:#94a3b8;">Lv.3/5</span>',
      '        </div>',
      '        <div style="width:100%; height:4px; border-radius:999px; background:#1e293b; margin-bottom:6px;"><div style="width:60%; height:100%; background:#38bdf8; border-radius:999px;"></div></div>',
      '        <div style="font-size:11px; color:#94a3b8; font-weight:700;">普通 (145)</div>',
      '      </div>',

      '      <div style="background:rgba(15,20,36,0.92); border:1px solid rgba(148,163,184,0.22); border-radius:14px; padding:12px 14px;">',
      '        <div style="font-size:11px; font-weight:900; color:#c084fc; margin-bottom:6px;">🔄 リロード速度</div>',
      '        <div style="display:flex; align-items:baseline; justify-content:space-between; margin-bottom:6px;">',
      '          <span style="font-size:16px; font-weight:900; color:#ffffff;">非常に遅い</span>',
      '          <span style="font-size:11px; font-weight:800; color:#94a3b8;">Lv.1/5</span>',
      '        </div>',
      '        <div style="width:100%; height:4px; border-radius:999px; background:#1e293b; margin-bottom:6px;"><div style="width:22%; height:100%; background:#c084fc; border-radius:999px;"></div></div>',
      '        <div style="font-size:11px; color:#94a3b8; font-weight:700;">1.90秒 (1スロット)</div>',
      '      </div>',
      '    </div>',

      '    <div style="background:rgba(15,20,36,0.92); border:1.5px solid rgba(244,63,94,0.55); border-radius:14px; padding:14px 16px;">',
      '      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:wrap;">',
      '        <span style="font-size:12px; font-weight:900; color:#fb7185;">● 通常攻撃</span>',
      '        <span style="padding:3px 10px; border-radius:999px; background:rgba(244,63,94,0.16); border:1px solid rgba(244,63,94,0.45); font-size:11px; font-weight:900; color:#fda4af;">✳ ' + MAGNARTS_DATA.attackBadge + '</span>',
      '      </div>',
      '      <div style="font-size:16px; font-weight:900; color:#ffffff; margin-bottom:4px;">' + MAGNARTS_DATA.attackName + '</div>',
      '      <div style="font-size:12px; color:#cbd5e1; line-height:1.45;">' + MAGNARTS_DATA.attackDesc + '</div>',
      '    </div>',

      '    <div style="background:rgba(15,20,36,0.92); border:1.5px solid rgba(234,179,8,0.65); border-radius:14px; padding:14px 16px;">',
      '      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; flex-wrap:wrap;">',
      '        <span style="font-size:12px; font-weight:900; color:#facc15;">● ウルト（必殺技）</span>',
      '        <span style="padding:3px 10px; border-radius:999px; background:rgba(234,179,8,0.16); border:1px solid rgba(234,179,8,0.45); font-size:11px; font-weight:900; color:#fde047;">⚡ ' + MAGNARTS_DATA.ultBadge + '</span>',
      '      </div>',
      '      <div style="font-size:16px; font-weight:900; color:#ffffff; margin-bottom:4px;">' + MAGNARTS_DATA.ultName + '</div>',
      '      <div style="font-size:12px; color:#cbd5e1; line-height:1.45;">' + MAGNARTS_DATA.ultDesc + '</div>',
      '    </div>',

      '  </div>',
      '</div>'
    ].join("");

    document.body.appendChild(screen);

    var canvas = document.getElementById("magNativeStageCanvas");
    if (canvas) {
      var ctx = canvas.getContext("2d");
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = 240 * dpr;
      canvas.height = 240 * dpr;

      var previewEnt = {
        id: "magnarts",
        role: "magnarts",
        facingAngle: Math.PI / 2,
        capePhase: 0,
        walkAnim: 0,
        isFlashing: false,
        hitFlash: 0
      };

      var tAnim = 0;
      var loop = function () {
        if (!document.body.contains(canvas)) return;
        tAnim += 0.04;
        previewEnt.capePhase += 0.08;
        previewEnt.walkAnim += 0.05;
        previewEnt.facingAngle = Math.PI / 2 + Math.sin(tAnim * 0.8) * 0.25;

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, 240, 240);

        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.beginPath();
        ctx.ellipse(120, 196, 38, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(120, 186);
        ctx.scale(2.55, 2.55);
        drawMagnartsModel(ctx, previewEnt);
        ctx.restore();
        requestAnimationFrame(loop);
      };
      loop();
    }

    document.getElementById("magNativeBackBtn").onclick = function () {
      screen.remove();
      injectMagnartsCardToRosterUI();
    };

    document.getElementById("magNativeRewardBtn").onclick = function () {
      alert("【マグナーツ トロフィー報酬】\n・10🏆ごと：🎟️ ダークアワード\n・500🏆到達：👑 限定フレーズ「反発」");
    };

    document.getElementById("magNativeSelectBtn").onclick = function () {
      window.selectedBrawlerId = "magnarts";
      localStorage.setItem("selectedBrawlerId", "magnarts");
      localStorage.setItem("bs_selected_brawler_id", "magnarts");
      localStorage.setItem("selectedBrawler", "magnarts");
      localStorage.setItem("selectedRole", "magnarts");

      var nameDisp = document.getElementById("homeHeroNameDisplay") || document.getElementById("selectedBrawlerName");
      var subTag = document.getElementById("homeHeroSubTag") || document.getElementById("selectedBrawlerTagline");
      var catBadge = document.getElementById("homeSelectedCatBadge");
      var miniIcon = document.getElementById("homeSelectedMiniIcon");

      if (nameDisp) nameDisp.textContent = "MAGNARTS - マグナーツ";
      if (subTag) subTag.textContent = "超磁力重装機兵";
      if (catBadge) catBadge.textContent = "ヘビー";
      if (miniIcon) miniIcon.innerHTML = MAGNARTS_DATA.svgMini;

      screen.remove();
      var backBtns = document.querySelectorAll("button");
      for (var b = 0; b < backBtns.length; b++) {
        if ((backBtns[b].textContent || "").indexOf("戻る") !== -1 && backBtns[b].offsetParent !== null) {
          backBtns[b].click();
          break;
        }
      }
    };
  }

  // キャラ選択画面にマグナーツカードを即時追加
  function injectMagnartsCardToRosterUI() {
    if (document.getElementById("magnartsInjectedCard")) return;

    var allElements = document.querySelectorAll("div, button");
    var templateCard = null;
    for (var i = 0; i < allElements.length; i++) {
      var el = allElements[i];
      if (
        el.children.length >= 1 &&
        el.offsetWidth > 120 &&
        el.offsetWidth < 360 &&
        el.offsetHeight > 110 &&
        el.offsetHeight < 280 &&
        (el.textContent.indexOf("タイ...") !== -1 || el.textContent.indexOf("タイタン") !== -1) &&
        el.textContent.indexOf("ヘビー") !== -1
      ) {
        templateCard = el;
        break;
      }
    }

    if (!templateCard || !templateCard.parentElement) return;
    var gridContainer = templateCard.parentElement;
    if (gridContainer.textContent.indexOf("マグナーツ") !== -1 || gridContainer.textContent.indexOf("マグ...") !== -1) return;

    var card = templateCard.cloneNode(true);
    card.id = "magnartsInjectedCard";
    card.setAttribute("data-brawler", "magnarts");
    card.setAttribute("data-id", "magnarts");

    var isSelected = (window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId")) === "magnarts";
    card.style.borderColor = isSelected ? "#facc15" : "#38bdf8";
    card.style.boxShadow = isSelected ? "0 0 18px rgba(250, 204, 21, 0.45)" : "none";
    card.style.background = "linear-gradient(155deg, #1e1b4b 0%, #3b0764 55%, #1d4ed8 100%)";

    var children = card.querySelectorAll("*");
    for (var c = 0; c < children.length; c++) {
      var child = children[c];
      if (child.children.length === 0 && child.textContent.trim().indexOf("選択中") === 0) {
        child.remove();
      }
    }

    var portraitSvg = null;
    var maxW = 0;
    var cardSvgs = card.querySelectorAll("svg");
    for (var s = 0; s < cardSvgs.length; s++) {
      var svgEl = cardSvgs[s];
      var w = parseFloat(svgEl.getAttribute("width")) || svgEl.getBoundingClientRect().width || 50;
      if (w >= maxW) {
        maxW = w;
        portraitSvg = svgEl;
      }
    }
    if (portraitSvg) {
      var cls = portraitSvg.getAttribute("class") || "";
      var sty = portraitSvg.getAttribute("style") || "";
      portraitSvg.outerHTML = buildMagnartsUnifiedSvg(cls, sty);
    }

    var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var txt = node.nodeValue.trim();
      if (txt.indexOf("タイ") === 0) {
        node.nodeValue = txt.indexOf("...") !== -1 ? "マグ..." : "マグナーツ";
      }
    }

    card.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      openMagnartsNativeDetailScreen();
    });

    gridContainer.appendChild(card);
  }

  function installMagnarts() {
    var rosters = [window.BRAWLER_ROSTER, window.BRAWLERS, window.CHARACTERS];
    for (var r = 0; r < rosters.length; r++) {
      var arr = rosters[r];
      if (Array.isArray(arr) && !arr.some(function (b) { return b && b.id === "magnarts"; })) {
        var entry = Object.assign({}, MAGNARTS_DATA);
        arr.push(entry);
      }
    }

    if (typeof window.drawBrawlerModelOnly === "function" && !window.drawBrawlerModelOnly.__magnartsHooked) {
      var origDraw = window.drawBrawlerModelOnly;
      var wrappedDraw = function (targetCtx, ent, x, y, scale) {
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

  document.addEventListener("click", function () {
    installMagnarts();
    requestAnimationFrame(installMagnarts);
    setTimeout(installMagnarts, 30);
  }, true);

  setInterval(installMagnarts, 250);
  installMagnarts();
  // --------------------------------------------------------------------------
  // 【追加分】試合中のステータス同期・通常攻撃「マグネティック・テザー」・ウルト「グラビティ・マグネット」
  // --------------------------------------------------------------------------
  function syncMagnartsCombatStats(ent) {
    if (!ent) return false;
    var r = String(ent.role || ent.id || ent.brawlerId || "").toLowerCase();
    if (r !== "magnarts") return false;

    if (!ent.__magnartsInitialized) {
      ent.__magnartsInitialized = true;
      ent.role = "magnarts";
      ent.maxHp = 11200;
      if (!ent.hp || ent.hp < 10000) ent.hp = 11200;
      ent.maxAmmo = 1;
      if (typeof ent.ammo !== "number" || ent.ammo > 1) ent.ammo = 1;
      ent.reloadTime = 1.8;
      ent.reloadDuration = 1.8;
      ent.speed = 110;
      ent.moveSpeed = 110;
    }
    if (ent.maxAmmo > 1) ent.maxAmmo = 1;
    if (ent.ammo > 1) ent.ammo = 1;
    return true;
  }

  function fireMagnartsPrimary(ent, aimAngle) {
    if (!ent || ent.dead || ent.hp <= 0) return;
    syncMagnartsCombatStats(ent);

    if (typeof ent.ammo === "number" && ent.ammo < 1) return;
    if (typeof ent.ammo === "number") ent.ammo = Math.max(0, ent.ammo - 1);

    var angle = typeof aimAngle === "number" ? aimAngle : (ent.facingAngle || 0);
    ent.facingAngle = angle;

    var startX = ent.x + Math.cos(angle) * 22;
    var startY = ent.y + Math.sin(angle) * 22;
    var speed = 820;
    var range = 520;

    var bulletArr = window.bullets || window.projectiles;
    if (Array.isArray(bulletArr)) {
      bulletArr.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        angle: angle,
        speed: speed,
        damage: 450,
        radius: 9,
        maxDist: range,
        traveled: 0,
        life: range / speed,
        owner: ent,
        ownerId: ent.id,
        team: ent.team,
        isEnemy: Boolean(ent.isEnemy),
        color: "#38bdf8",
        type: "magnarts_tether",
        ultGain: 25
      });
    }

    var allUnits = [];
    if (window.player) allUnits.push(window.player);
    if (Array.isArray(window.entities)) allUnits = allUnits.concat(window.entities);
    if (Array.isArray(window.enemies)) allUnits = allUnits.concat(window.enemies);
    if (Array.isArray(window.allies)) allUnits = allUnits.concat(window.allies);
    if (Array.isArray(window.bots)) allUnits = allUnits.concat(window.bots);

    var seen = new Set();
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);
    var hitTarget = null;
    var bestProj = range;

    allUnits.forEach(function (u) {
      if (!u || u === ent || seen.has(u) || u.dead || u.hp <= 0) return;
      seen.add(u);
      if (u.team !== undefined && ent.team !== undefined && u.team === ent.team) return;

      var dx = u.x - ent.x;
      var dy = u.y - ent.y;
      var proj = dx * cosA + dy * sinA;
      if (proj < 10 || proj > bestProj) return;
      var perp = Math.abs(-dx * sinA + dy * cosA);
      if (perp <= (u.radius || 20) + 14) {
        bestProj = proj;
        hitTarget = u;
      }
    });

    if (hitTarget) {
      if (typeof window.applyDamage === "function") {
        window.applyDamage(hitTarget, 450, ent);
      } else {
        hitTarget.hp = Math.max(0, (hitTarget.hp || 0) - 450);
        hitTarget.hitFlash = 0.15;
      }
      var pullDist = Math.max(44, bestProj * 0.35);
      hitTarget.x = ent.x + cosA * pullDist;
      hitTarget.y = ent.y + sinA * pullDist;
      if (typeof ent.ultCharge === "number") {
        ent.ultCharge = Math.min(100, ent.ultCharge + 25);
      }
    }
  }

  function fireMagnartsUlt(ent) {
    if (!ent || ent.dead || ent.hp <= 0) return;
    if (typeof ent.ultCharge === "number" && ent.ultCharge < 100) return;
    ent.ultCharge = 0;

    var radius = 560;
    var allUnits = [];
    if (window.player) allUnits.push(window.player);
    if (Array.isArray(window.entities)) allUnits = allUnits.concat(window.entities);
    if (Array.isArray(window.enemies)) allUnits = allUnits.concat(window.enemies);
    if (Array.isArray(window.allies)) allUnits = allUnits.concat(window.allies);
    if (Array.isArray(window.bots)) allUnits = allUnits.concat(window.bots);

    var seen = new Set();
    allUnits.forEach(function (u) {
      if (!u || u === ent || seen.has(u) || u.dead || u.hp <= 0) return;
      seen.add(u);
      if (u.team !== undefined && ent.team !== undefined && u.team === ent.team) return;

      var dx = u.x - ent.x;
      var dy = u.y - ent.y;
      var dist = Math.hypot(dx, dy);
      if (dist > 0 && dist <= radius) {
        var ang = Math.atan2(dy, dx);
        u.x = ent.x + Math.cos(ang) * 48;
        u.y = ent.y + Math.sin(ang) * 48;
        u.hitFlash = 0.15;
      }
    });
  }

  function hookCombatFunctions() {
    var attackFns = ["firePrimaryAttack", "shootBullet", "performAttack", "playerAttack", "triggerPrimaryAttack"];
    attackFns.forEach(function (fnName) {
      if (typeof window[fnName] === "function" && !window[fnName].__magnartsWrapped) {
        var orig = window[fnName];
        var wrapped = function (ent, angle) {
          var actor = (ent && typeof ent === "object") ? ent : window.player;
          var ang = (typeof ent === "number") ? ent : angle;
          if (actor && String(actor.role || actor.id || "").toLowerCase() === "magnarts") {
            return fireMagnartsPrimary(actor, ang);
          }
          return orig.apply(this, arguments);
        };
        wrapped.__magnartsWrapped = true;
        window[fnName] = wrapped;
      }
    });

    var ultFns = ["triggerUlt", "useUlt", "activateUlt", "fireUlt", "playerUlt"];
    ultFns.forEach(function (fnName) {
      if (typeof window[fnName] === "function" && !window[fnName].__magnartsWrapped) {
        var origUlt = window[fnName];
        var wrappedUlt = function (ent) {
          var actor = (ent && typeof ent === "object") ? ent : window.player;
          if (actor && String(actor.role || actor.id || "").toLowerCase() === "magnarts") {
            return fireMagnartsUlt(actor);
          }
          return origUlt.apply(this, arguments);
        };
        wrappedUlt.__magnartsWrapped = true;
        window[fnName] = wrappedUlt;
      }
    });

    if (window.player) syncMagnartsCombatStats(window.player);
    if (Array.isArray(window.entities)) window.entities.forEach(syncMagnartsCombatStats);
    if (Array.isArray(window.allies)) window.allies.forEach(syncMagnartsCombatStats);
    if (Array.isArray(window.enemies)) window.enemies.forEach(syncMagnartsCombatStats);
  }

  window.addEventListener("keydown", function (e) {
    if (e.code === "Space" && window.player && String(window.player.role || window.player.id || "").toLowerCase() === "magnarts") {
      fireMagnartsPrimary(window.player, window.player.facingAngle);
    }
  });

  setInterval(hookCombatFunctions, 200);
  hookCombatFunctions();
})();
