y// ============================================================================
// magnarts.js - 新キャラ「マグナーツ（MAGNARTS）」既存UI完全統一モジュール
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

  // フラグ：今開いている詳細モーダルが「マグナーツとして開かれたものか」を記憶
  let isMagnartsModalActive = false;

  // 既存の本物詳細モーダルをそのまま使い、中身だけをマグナーツへ完全統一する
  function syncNativeModalToMagnarts() {
    if (!isMagnartsModalActive) return;

    // 画面内で表示されている一番手前の詳細モーダルを特定
    let modalRoot = null;
    document.querySelectorAll("div").forEach((el) => {
      if (el.id === "magnartsInjectedCard") return;
      const st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") return;
      const r = el.getBoundingClientRect();
      if (r.width >= 300 && r.height >= 260) {
        const txt = el.textContent || "";
        if (txt.includes("HP") && (txt.includes("通常攻撃") || txt.includes("リロード") || txt.includes("報酬"))) {
          modalRoot = el;
        }
      }
    });

    if (!modalRoot) {
      // モーダルが閉じられたらフラグを解除
      isMagnartsModalActive = false;
      return;
    }

    // 1. テキスト一覧をマグナーツのステータス・説明・技名へすべて揃える
    const walker = document.createTreeWalker(modalRoot, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const orig = node.nodeValue;
      if (!orig || !orig.trim()) continue;
      let val = orig;

      if (val.includes("タイタン")) val = val.replace(/タイタン/g, "マグナーツ");
      if (val.includes("TITAN")) val = val.replace(/TITAN/g, "MAGNARTS");

      // サブタイトル・説明文
      if (val.includes("重装") || val.includes("多面体") || val.includes("薄紫") || val.includes("装甲")) {
        if (val.trim().length <= 16) {
          val = MAGNARTS_DATA.tagline;
        } else if (!val.includes("N極とS極")) {
          val = MAGNARTS_DATA.desc;
        }
      }

      // 数値（HP・リロード・攻撃力・回復）
      val = val.replace(/\b(9,?500|10,?000|10,?500|11,?000|11,?500|12,?000|12,?500)\b/g, "13,200");
      val = val.replace(/3発\s*\(\d+\.\d+s\)/g, "1発 (1.90s)");
      val = val.replace(/\b(380|400|420|480|500|520|550|600)\s*[×x]\s*3発/g, "450 × 1発");
      val = val.replace(/\b(1,?200|1,?350|1,?440|1,?500|1,?560|1,?650|1,?800)\b/g, "450");
      val = val.replace(/\+\d+\/s/g, "+1848/s");
      val = val.replace(/3スロット|3連撃|3発/g, "1スロット");

      if (val !== orig) {
        node.nodeValue = val;
      }
    }

    // 2. ラベル付きステータスボックス（「最大HP」「リロード速度」「攻撃ダメージ」「全弾命中火力」「攻撃射程距離」「弾速」「移動速度」「通常攻撃」「ウルト」）を直接揃える
    modalRoot.querySelectorAll("div, p, span, h2, h3, h4").forEach((el) => {
      if (el.children.length > 0) return;
      const txt = (el.textContent || "").trim();

      if (txt === "タイタン") el.textContent = "マグナーツ";
      if (txt === "TITAN") el.textContent = "MAGNARTS";

      // 親カード内のラベルを見て値要素を書き換える
      const parentTxt = (el.parentElement && el.parentElement.textContent) || "";
      if (parentTxt.includes("最大HP") && !txt.includes("最大HP") && /\d/.test(txt)) {
        el.textContent = "13,200";
      } else if (parentTxt.includes("リロード") && !txt.includes("リロード") && /\d/.test(txt)) {
        el.textContent = "1発 (1.90s)";
      } else if (parentTxt.includes("攻撃ダメージ") && !txt.includes("攻撃ダメージ") && /\d/.test(txt)) {
        el.textContent = "450 × 1発";
      } else if (parentTxt.includes("全弾命中") && !txt.includes("全弾命中") && /\d/.test(txt)) {
        el.textContent = "450";
      } else if (parentTxt.includes("射程") && !txt.includes("射程") && /\d/.test(txt)) {
        el.textContent = "16.5 m";
      } else if (parentTxt.includes("弾速") && !txt.includes("弾速") && /\d/.test(txt)) {
        el.textContent = "38 m/s";
      } else if (parentTxt.includes("移動速度") && !txt.includes("移動速度") && /\d/.test(txt)) {
        el.textContent = "4.2 m/s";
      } else if (parentTxt.includes("自然回復") && !txt.includes("自然回復") && /\d/.test(txt)) {
        el.textContent = "+1848/s ・ 0°";
      }

      if (txt.startsWith("通常攻撃：") || txt.startsWith("通常攻撃:")) {
        el.textContent = "通常攻撃：" + MAGNARTS_DATA.attackName;
      } else if (txt.startsWith("ウルト（必殺技）：") || txt.startsWith("ウルト:")) {
        el.textContent = "ウルト（必殺技）：" + MAGNARTS_DATA.ultName;
      } else if (
        txt.length > 18 &&
        !txt.includes("N極とS極") &&
        !txt.includes("電磁ビーム") &&
        !txt.includes("磁力パルス") &&
        (parentTxt.includes("マグネティック・テザー") || parentTxt.includes("通常攻撃"))
      ) {
        el.textContent = MAGNARTS_DATA.attackDesc;
      } else if (
        txt.length > 18 &&
        !txt.includes("N極とS極") &&
        !txt.includes("電磁ビーム") &&
        !txt.includes("磁力パルス") &&
        (parentTxt.includes("グラビティ・マグネット") || parentTxt.includes("ウルト"))
      ) {
        el.textContent = MAGNARTS_DATA.ultDesc;
      }
    });

    // 3. モーダル内の小アイコン（24px〜58pxのSVG）をカードと同じドット絵SVGに統一
    modalRoot.querySelectorAll("svg").forEach((svg) => {
      const r = svg.getBoundingClientRect();
      if (r.width >= 22 && r.width <= 58 && !svg.dataset.magnartsIconDone) {
        const cls = svg.getAttribute("class") || "";
        const sty = svg.getAttribute("style") || "";
        const wrap = document.createElement("div");
        wrap.innerHTML = buildMagnartsUnifiedSvg(cls, sty).trim();
        const newSvg = wrap.firstElementChild;
        if (newSvg) {
          newSvg.dataset.magnartsIconDone = "1";
          svg.replaceWith(newSvg);
        }
      }
    });

    // 4. メインの立ち絵エリア（#bsSpinningHeroBox / .bs-spinning-hero / 最大サイズのSVG・Canvas）をマグナーツアニメーションに差し替え
    let heroBox =
      modalRoot.querySelector("#bsSpinningHeroBox") ||
      modalRoot.querySelector(".bs-spinning-hero");

    if (!heroBox) {
      let maxArea = 0;
      modalRoot.querySelectorAll("svg, canvas").forEach((media) => {
        if (media.dataset && media.dataset.magnartsStageCanvas) return;
        const r = media.getBoundingClientRect();
        const area = r.width * r.height;
        if (area > maxArea && r.width >= 65) {
          maxArea = area;
          heroBox = media.parentElement;
        }
      });
    }

    if (heroBox && !heroBox.dataset.magnartsStageDone) {
      heroBox.dataset.magnartsStageDone = "1";
      heroBox.style.animation = "none";
      heroBox.style.transform = "none";
      heroBox.style.overflow = "visible";

      const uid = "magnarts-native-stage-" + Math.random().toString(36).slice(2, 7);
      heroBox.innerHTML = `<canvas id="${uid}" data-magnarts-stage-canvas="1" style="width:210px; height:200px; display:block; margin:auto; pointer-events:none;"></canvas>`;

      const canvas = document.getElementById(uid);
      if (canvas) {
        const ctx = canvas.getContext("2d");
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = 210 * dpr;
        canvas.height = 200 * dpr;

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
          ctx.clearRect(0, 0, 210, 200);
          ctx.translate(105, 160);
          ctx.scale(2.15, 2.15);
          drawMagnartsModel(ctx, previewEnt);
          ctx.restore();
          requestAnimationFrame(renderLoop);
        }
        renderLoop();
      }
    }
  }

  // キャラ選択画面にマグナーツカードを即時追加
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

    // タップ時：他キャラと同じ本物の詳細モーダルを開き、表示中ずっとマグナーツ仕様に固定する
    card.addEventListener("click", (e) => {
      e.preventDefault();
y     e.stopPropagation();

      isMagnartsModalActive = true;
      templateCard.click();

      syncNativeModalToMagnarts();
      requestAnimationFrame(syncNativeModalToMagnarts);
      setTimeout(syncNativeModalToMagnarts, 20);
      setTimeout(syncNativeModalToMagnarts, 60);
      setTimeout(syncNativeModalToMagnarts, 120);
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
    if (isMagnartsModalActive) {
      syncNativeModalToMagnarts();
    }
  }

  // 他キャラ（タイタン等）のカードが直接押されたときはマグナーツ固定を解除
  document.addEventListener("click", (e) => {
    const clickedCard = e.target && e.target.closest && e.target.closest("[data-brawler], [data-id]");
    if (clickedCard && clickedCard.id !== "magnartsInjectedCard") {
      isMagnartsModalActive = false;
    }
    installMagnarts();
    requestAnimationFrame(installMagnarts);
    setTimeout(installMagnarts, 30);
  }, true);

  setInterval(installMagnarts, 250);
  installMagnarts();
})();
