// ============================================================================
// magnarts.js - 新キャラ「マグナーツ（MAGNARTS）」完全統合モジュール（決定版）
// ============================================================================
(function () {
  "use strict";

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
    stats: {
      hp: 13200,
      speed: "普通 (4.2 m/s)",
      reload: "非常に遅い (1発 / 1.90s)",
      power: "450 × 1発",
      ultPower: "20m全員引き寄せ"
    },
    svgMini: `
      <svg viewBox="0 0 40 40" class="w-8 h-8">
        <rect x="4" y="4" width="32" height="32" rx="8" fill="#172033" stroke="#334155" stroke-width="1.5"/>
        <path d="M12,17 L12,13 A8,8 0 0,1 28,13 L28,17" fill="none" stroke="#94a3b8" stroke-width="4.5" stroke-linecap="butt"/>
        <rect x="9.75" y="16.5" width="4.5" height="3.2" fill="#ef4444"/>
        <rect x="25.75" y="16.5" width="4.5" height="3.2" fill="#3b82f6"/>
        <rect x="11" y="20" width="18" height="12" rx="3" fill="#090d16" stroke="#475569" stroke-width="1"/>
        <circle cx="15.8" cy="24.2" r="2.8" fill="#ef4444"/>
        <line x1="14.3" y1="24.2" x2="17.3" y2="24.2" stroke="#ffffff" stroke-width="1.2"/>
        <circle cx="24.2" cy="24.2" r="2.8" fill="#38bdf8"/>
        <line x1="22.7" y1="24.2" x2="25.7" y2="24.2" stroke="#ffffff" stroke-width="1.2"/>
        <line x1="24.2" y1="22.7" x2="24.2" y2="25.7" stroke="#ffffff" stroke-width="1.2"/>
        <rect x="15" y="28.2" width="10" height="2.4" rx="1" fill="#facc15"/>
        <line x1="17.5" y1="28.2" x2="17.5" y2="30.6" stroke="#713f12" stroke-width="0.9"/>
        <line x1="20" y1="28.2" x2="20" y2="30.6" stroke="#713f12" stroke-width="0.9"/>
        <line x1="22.5" y1="28.2" x2="22.5" y2="30.6" stroke="#713f12" stroke-width="0.9"/>
      </svg>
    `
  };

  window.MAGNARTS_DATA = MAGNARTS_DATA;

  // ピクセルアート風ポートレートSVG（既存カードのSVG要素だけを置換するため右側の文字枠は壊さない）
  function buildMagnartsPortraitSvg(existingClass, existingStyle) {
    return `
      <svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="${existingClass || ""}" style="${existingStyle || "width:100%; height:100%; display:block;"}">
        <!-- U字磁石アーチ -->
        <rect x="3" y="0" width="10" height="2" fill="#94a3b8"/>
        <rect x="2" y="1" width="2" height="5" fill="#94a3b8"/>
        <rect x="12" y="1" width="2" height="5" fill="#94a3b8"/>
        <!-- N極(赤) / S極(青) 先端 -->
        <rect x="2" y="4" width="2" height="2" fill="#ef4444"/>
        <rect x="12" y="4" width="2" height="2" fill="#3b82f6"/>
        <!-- ヘルメット＆バイザー本体 -->
        <rect x="1" y="6" width="14" height="8" fill="#1e293b"/>
        <rect x="2" y="7" width="12" height="6" fill="#090d16"/>
        <!-- 左目(赤・マイナス) -->
        <rect x="3" y="8" width="4" height="3" fill="#ef4444"/>
        <rect x="3" y="9" width="4" height="1" fill="#ffffff"/>
        <!-- 右目(青・プラス) -->
        <rect x="9" y="8" width="4" height="3" fill="#38bdf8"/>
        <rect x="9" y="9" width="4" height="1" fill="#ffffff"/>
        <rect x="10" y="8" width="2" height="3" fill="#ffffff"/>
        <!-- 黄色スピーカー口 -->
        <rect x="4" y="12" width="8" height="1" fill="#facc15"/>
        <!-- 肩アーマー -->
        <rect x="0" y="14" width="16" height="2" fill="#334155"/>
        <rect x="0" y="14" width="3" height="2" fill="#ef4444"/>
        <rect x="13" y="14" width="3" height="2" fill="#3b82f6"/>
      </svg>
    `;
  }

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

  // 詳細モーダル内の「タイタン」表示を確実にマグナーツへ書き換える
  function patchDetailModalForMagnarts() {
    // 画面内で「タイタン」または「TITAN」を含み、かつ「HP」や「通常攻撃」や「選択」を含む最上位モーダルを探す
    let modalRoot = null;
    const allDivs = document.querySelectorAll("div");
    for (const el of allDivs) {
      if (el.id === "magnartsInjectedCard") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width >= 280 && rect.height >= 240) {
        const txt = el.textContent || "";
        if ((txt.includes("タイタン") || txt.includes("TITAN")) && (txt.includes("HP") || txt.includes("通常攻撃") || txt.includes("選択"))) {
          modalRoot = el;
        }
      }
    }
    if (!modalRoot) return false;

    // テキストをタイタン -> マグナーツへ一括置換
    const walker = document.createTreeWalker(modalRoot, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const t = node.nodeValue;
      if (!t || !t.trim()) continue;
      if (t.includes("タイタン")) {
        node.nodeValue = t.replace(/タイタン/g, "マグナーツ");
      } else if (t.includes("TITAN")) {
        node.nodeValue = t.replace(/TITAN/g, "MAGNARTS");
      } else if (t.includes("多面体") || t.includes("重装巨兵") || t.includes("薄紫")) {
        node.nodeValue = MAGNARTS_DATA.desc;
      } else if (t.includes("11000") || t.includes("11,000") || t.includes("12000") || t.includes("12,000")) {
        node.nodeValue = t.replace(/1[12],?000/g, "13,200");
      } else if (t.includes("3スロット") || t.includes("3発")) {
        node.nodeValue = t.replace(/3スロット|3発/g, "1スロット(1.90s)");
      }
    }

    // 詳細画面内の大きなモデル表示エリア（#bsSpinningHeroBox / .bs-spinning-hero / 最大サイズのSVG・Canvas）をマグナーツCanvasに置換
    let heroContainer =
      modalRoot.querySelector("#bsSpinningHeroBox") ||
      modalRoot.querySelector(".bs-spinning-hero");

    if (!heroContainer) {
      let bestArea = 0;
      modalRoot.querySelectorAll("svg, canvas").forEach((media) => {
        const r = media.getBoundingClientRect();
        const area = r.width * r.height;
        if (area > bestArea && r.width >= 60) {
          bestArea = area;
          heroContainer = media.parentElement;
        }
      });
    }

    if (heroContainer && !heroContainer.dataset.magnartsDetailPatched) {
      heroContainer.dataset.magnartsDetailPatched = "1";
      heroContainer.style.animation = "none";
      heroContainer.style.transform = "none";
      heroContainer.style.overflow = "visible";

      const uid = "magnarts-detail-canvas-" + Math.random().toString(36).slice(2, 7);
      heroContainer.innerHTML = `<canvas id="${uid}" style="width:210px; height:200px; display:block; margin:auto; pointer-events:none;"></canvas>`;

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
        function loop() {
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
          requestAnimationFrame(loop);
        }
        loop();
      }
    }

    // 決定・選択ボタンにマグナーツ選択処理を紐付け
    modalRoot.querySelectorAll("button").forEach((btn) => {
      if (!btn.dataset.magnartsSelectBound && (btn.textContent.includes("選択") || btn.textContent.includes("決定"))) {
        btn.dataset.magnartsSelectBound = "1";
        btn.addEventListener("click", () => {
          setTimeout(() => {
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
          }, 30);
        });
      }
    });

    return true;
  }

  // キャラ選択画面のグリッドにマグナーツのカードを正確に追加
  function injectMagnartsCardToRosterUI() {
    if (document.getElementById("magnartsInjectedCard")) return;

    const allElements = document.querySelectorAll("div, button");
    let sampleCard = null;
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
        sampleCard = el;
        break;
      }
    }

    if (!sampleCard || !sampleCard.parentElement) return;
    const gridContainer = sampleCard.parentElement;
    if (gridContainer.textContent.includes("マグナーツ") || gridContainer.textContent.includes("マグ...")) return;

    const card = sampleCard.cloneNode(true);
    card.id = "magnartsInjectedCard";
    card.setAttribute("data-brawler", "magnarts");
    card.setAttribute("data-id", "magnarts");

    // 選択中の黄色枠は外し、他キャラと同じ通常カードデザインに合わせる
    card.style.borderColor = "rgba(148, 163, 184, 0.35)";
    card.style.boxShadow = "none";
    card.style.background = "linear-gradient(135deg, #1e293b 0%, #311042 100%)";

    // 「選択中✓」バッジ要素だけを非表示にし、右側のテキスト枠（「ヘビー」「マグ...」「🏆0」）はそのまま残す
    card.querySelectorAll("*").forEach((child) => {
      if (child.children.length === 0 && child.textContent.trim().startsWith("選択中")) {
        child.remove();
      }
    });

    // 一番大きいSVG（顔ポートレートSVG）だけの outerHTML を差し替える（トロフィーアイコンの小さいSVGは残す）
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
      portraitSvg.outerHTML = buildMagnartsPortraitSvg(cls, sty);
    }

    // テキスト「タイ...」→「マグ...」のみ置換（「ヘビー」や「0」はそのまま綺麗に残る）
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const txt = node.nodeValue.trim();
      if (txt.startsWith("タイ")) {
        node.nodeValue = txt.includes("...") ? "マグ..." : "マグナーツ";
      }
    }

    // タップ時：タイタン詳細を開かせた直後にマグナーツ仕様へ確実に書き換え
    card.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();

      sampleCard.click();

      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        patchDetailModalForMagnarts();
        if (tries >= 25) clearInterval(timer);
      }, 20);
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

  const observer = new MutationObserver(() => {
    installMagnarts();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  setInterval(installMagnarts, 600);
  installMagnarts();
})();
