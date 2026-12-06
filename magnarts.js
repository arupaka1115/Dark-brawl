// ============================================================================
// magnarts.js - 新キャラ「マグナーツ（MAGNARTS）」本物UI完全統一モジュール
// ============================================================================
(function () {
  "use strict";

  // キャラ選択カード・詳細画面・プロフィール・ホーム画面すべてで完全一致させる共通ドット絵SVG
  function buildMagnartsUnifiedSvg(extraClass, extraStyle) {
    return [
      '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="' + (extraClass || "") + '" style="' + (extraStyle || "width:100%; height:100%; display:block;") + '">',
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
    category: "ヘビー",
    role: "heavy",
    tagline: "N極とS極の巨大電磁コイルを背負う超磁力重装機兵",
    desc: "N極とS極の巨大電磁コイルを背負う重装ヘビー。リロードは1スロットで遅めだが、細長い磁力ビームで敵を引き寄せ、ウルトで20m以内の敵全員を一気に手元へ引きずり込む！",
    hp: 11200,
    maxHp: 11200,
    speed: 145,
    reloadTime: 1.9,
    maxAmmo: 1,
    ammo: 1,
    attackName: "マグネティック・テザー",
    attackBadge: "火力 : 450 × 1発 (計450)",
    attackDesc: "リロードは1つだけ(1.90秒)の細長い電磁ビーム(450ダメージ)を発射。命中した敵を自分の方へ強力に引き寄せる。",
    ultName: "グラビティ・マグネット",
    ultBadge: "効果 : 20m全員引き寄せ",
    ultDesc: "周囲半径20.0m以内の敵全員に強力な磁力パルスを放ち、自分の目の前へ一気に引き寄せる超広域キャッチ技！",
    phrase: "「反発」",
    catchphrase: "反発",
    svgMini: buildMagnartsUnifiedSvg("w-8 h-8 rounded-lg", "width:32px; height:32px; display:block;")
  };

  window.MAGNARTS_DATA = MAGNARTS_DATA;

  // マグナーツ専用 2.5D Canvas 全身モデル描画関数
  function drawMagnartsModel(targetCtx, ent) {
    var isFlashing = Boolean(ent && (ent.isFlashing || (ent.hitFlash && ent.hitFlash > 0)));
    var angle = ent && typeof ent.facingAngle === "number" ? ent.facingAngle : Math.PI / 2;
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);
    var isFacingBack = sinA < -0.35;

    var lookX = cosA * 4.2;
    var lookY = sinA * 2.0;
    var legSwing = Math.sin((ent && ent.walkAnim) || 0) * 2.4;
    var pulse = 0.75 + Math.sin(((ent && ent.capePhase) || 0) * 1.5) * 0.25;

    var hullDark = isFlashing ? "#ffffff" : "#172033";
    var hullMid = isFlashing ? "#ffffff" : "#27354f";
    var magnetSteel = isFlashing ? "#ffffff" : "#94a3b8";
    var poleRed = isFlashing ? "#ffffff" : "#ef4444";
    var poleBlue = isFlashing ? "#ffffff" : "#3b82f6";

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

    targetCtx.fillStyle = hullDark;
    targetCtx.strokeStyle = "#090d16";
    targetCtx.lineWidth = 1.2;
    targetCtx.fillRect(-11, -7 - legSwing * 0.4, 8.5, 13);
    targetCtx.strokeRect(-11, -7 - legSwing * 0.4, 8.5, 13);
    targetCtx.fillRect(2.5, -7 + legSwing * 0.4, 8.5, 13);
    targetCtx.strokeRect(2.5, -7 + legSwing * 0.4, 8.5, 13);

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

    [-1, 1].forEach(function (side) {
      var ax = side * 16;
      var ay = -20 + (side === -1 ? legSwing : -legSwing);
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

    var hx = lookX * 0.35;
    var hy = -33 + lookY * 0.25;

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

    targetCtx.strokeStyle = "rgba(125, 211, 252, " + (pulse * 0.65) + ")";
    targetCtx.lineWidth = 1.1;
    targetCtx.beginPath();
    targetCtx.moveTo(hx - 6.5, hy + 1);
    targetCtx.lineTo(hx, hy + 2.2 * Math.sin(((ent && ent.capePhase) || 0) * 3));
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
      var ex = hx + lookX * 0.45;
      var ey = hy + 6.5 + lookY * 0.3;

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

  window.drawMagnartsModel = drawMagnartsModel;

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
      syncAllMagnartsIcons();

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

  // キャラ選択画面・プロフィール画面・ホームアイコンがブレイズになるのを防ぎ、マグナーツSVGへ統一
  function syncAllMagnartsIcons() {
    var currentSel = window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId");
    if (currentSel !== "magnarts") return;

    // 1. ホーム左上のキャラ選択ボタン内アイコン・プロフィール内アイコンのSVG差し替え
    var targetSelectors = [
      "#homeSelectedMiniIcon",
      "#profileBrawlerIcon",
      "#profileAvatar",
      "#profileSelectedBrawlerIcon",
      ".profile-brawler-icon"
    ];
    for (var s = 0; s < targetSelectors.length; s++) {
      var el = document.querySelector(targetSelectors[s]);
      if (el && el.innerHTML.indexOf("#38bdf8") === -1) {
        el.innerHTML = buildMagnartsUnifiedSvg("w-full h-full", "width:100%; height:100%; display:block;");
      }
    }

    // 2. プロフィールモーダルが開いている場合、その中のキャラアイコン枠（ブレイズSVGになっている箇所）を差し替え
    var modals = document.querySelectorAll("[id*='profile' i], [id*='Profile'], [class*='profile' i]");
    for (var m = 0; m < modals.length; m++) {
      var modal = modals[m];
      if (modal.offsetParent === null) continue;
      var svgs = modal.querySelectorAll("svg");
      for (var i = 0; i < svgs.length; i++) {
        var svg = svgs[i];
        var box = svg.getBoundingClientRect();
        if (box.width >= 28 && box.width <= 96 && svg.innerHTML.indexOf("#38bdf8") === -1) {
          var cls = svg.getAttribute("class") || "";
          var sty = svg.getAttribute("style") || "";
          svg.outerHTML = buildMagnartsUnifiedSvg(cls, sty);
        }
      }
    }
  }

  // キャラ選択画面にマグナーツカードを即時追加（カード内アイコンも確実にマグナーツSVGにする）
  function injectMagnartsCardToRosterUI() {
    var existingCard = document.getElementById("magnartsInjectedCard");
    if (existingCard) {
      // 既にカードがある場合も、中のアイコンがブレイズに戻っていないかチェックして補正
      var existingSvgs = existingCard.querySelectorAll("svg");
      for (var es = 0; es < existingSvgs.length; es++) {
        if (existingSvgs[es].innerHTML.indexOf("#38bdf8") === -1) {
          var eCls = existingSvgs[es].getAttribute("class") || "";
          var eSty = existingSvgs[es].getAttribute("style") || "";
          existingSvgs[es].outerHTML = buildMagnartsUnifiedSvg(eCls, eSty);
        }
      }
      return;
    }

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
    card.style.borderColor = isSelected ? "#facc15" : "rgba(148, 163, 184, 0.35)";
    card.style.boxShadow = isSelected ? "0 0 18px rgba(250, 204, 21, 0.45)" : "none";
    card.style.background = "linear-gradient(135deg, #1e293b 0%, #311042 100%)";

    var children = card.querySelectorAll("*");
    for (var c = 0; c < children.length; c++) {
      var child = children[c];
      if (child.children.length === 0 && child.textContent.trim().indexOf("選択中") === 0) {
        child.remove();
      }
    }

    // カード内のすべてのポートレートSVG/CanvasをマグナーツSVGに置換（ブレイズ表示を防止）
    var cardSvgs = card.querySelectorAll("svg");
    for (var s = 0; s < cardSvgs.length; s++) {
      var svgEl = cardSvgs[s];
      var w = parseFloat(svgEl.getAttribute("width")) || svgEl.getBoundingClientRect().width || 50;
      if (w >= 24) {
        var cls = svgEl.getAttribute("class") || "";
        var sty = svgEl.getAttribute("style") || "";
        svgEl.outerHTML = buildMagnartsUnifiedSvg(cls, sty);
      }
    }
    var cardCanvases = card.querySelectorAll("canvas");
    for (var cv = 0; cv < cardCanvases.length; cv++) {
      cardCanvases[cv].outerHTML = buildMagnartsUnifiedSvg("w-12 h-12", "width:48px; height:48px; display:block;");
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

  // バトル開始時のリロード数（1発）強制同期 ＆ 弾が撃てないバグ修正
  function fireMagnartsBeam(shooter, angle) {
    if (!shooter) return false;
    if (typeof shooter.ammo !== "number") shooter.ammo = 1;
    if (shooter.ammo < 1) return false;

    shooter.ammo = Math.max(0, shooter.ammo - 1);
    shooter.lastFireTime = Date.now();

    var bulletArr = window.bullets || (typeof bullets !== "undefined" ? bullets : null);
    if (Array.isArray(bulletArr)) {
      var spd = 13.5;
      bulletArr.push({
        x: shooter.x + Math.cos(angle) * 24,
        y: shooter.y + Math.sin(angle) * 24,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        angle: angle,
        radius: 10,
        damage: 450,
        owner: shooter,
        ownerId: shooter.id || "player",
        team: shooter.team || "blue",
        role: "magnarts",
        brawlerId: "magnarts",
        isMagnartsTether: true,
        pullStrength: 55,
        range: 460,
        traveled: 0,
        life: 36,
        color: "#38bdf8"
      });
    }
    return true;
  }

  window.fireMagnartsBeam = fireMagnartsBeam;

  function syncMagnartsBattleAndShooting() {
    var p = window.player || window.localPlayer || (typeof player !== "undefined" ? player : null);
    var selId = window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId");

    if (p && (p.id === "magnarts" || p.role === "magnarts" || p.brawlerId === "magnarts" || selId === "magnarts")) {
      // バトル開始時・バトル中のリロード枠を必ず1つに固定
      if (p.maxAmmo !== 1) {
        p.maxAmmo = 1;
      }
      if (typeof p.ammo === "number" && p.ammo > 1) {
        p.ammo = 1;
      }
      if (p.maxHp === 13200) {
        p.maxHp = 11200;
        if (p.hp > 11200) p.hp = 11200;
      }
      p.reloadTime = 1.9;
    }

    // 分割後に射撃関数が呼ばれた際、マグナーツなら確実に電磁ビームを発射させる
    var shootFns = ["shoot", "fireBullet", "playerAttack", "performAttack", "handleAttack", "shootBullet"];
    for (var f = 0; f < shootFns.length; f++) {
      var fnName = shootFns[f];
      if (typeof window[fnName] === "function" && !window[fnName].__magnartsShootHooked) {
        (function (origFn) {
          var wrapped = function (arg1, arg2) {
            var curP = window.player || window.localPlayer || (typeof player !== "undefined" ? player : null);
            var curSel = window.selectedBrawlerId || localStorage.getItem("selectedBrawlerId");
            if (curP && (curP.id === "magnarts" || curP.role === "magnarts" || curP.brawlerId === "magnarts" || curSel === "magnarts")) {
              var ang = typeof arg1 === "number" ? arg1 : (typeof arg2 === "number" ? arg2 : (curP.aimAngle || curP.facingAngle || 0));
              return fireMagnartsBeam(curP, ang);
            }
            return origFn.apply(this, arguments);
          };
          wrapped.__magnartsShootHooked = true;
          window[fnName] = wrapped;
        })(window[fnName]);
      }
    }
  }

  function installMagnarts() {
    var rosters = [window.BRAWLER_ROSTER, window.BRAWLERS, window.CHARACTERS];
    for (var r = 0; r < rosters.length; r++) {
      var arr = rosters[r];
      if (Array.isArray(arr)) {
        var existing = arr.find(function (b) { return b && b.id === "magnarts"; });
        if (existing) {
          Object.assign(existing, MAGNARTS_DATA);
        } else {
          var titanSample = arr.find(function (b) { return b && b.id === "titan"; });
          var entry = Object.assign({}, MAGNARTS_DATA);
          if (titanSample && titanSample.category) entry.category = titanSample.category;
          arr.push(entry);
        }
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
    syncAllMagnartsIcons();
    syncMagnartsBattleAndShooting();
  }

  document.addEventListener("click", function () {
    installMagnarts();
    requestAnimationFrame(installMagnarts);
    setTimeout(installMagnarts, 30);
  }, true);

  setInterval(installMagnarts, 250);
  installMagnarts();
})();
