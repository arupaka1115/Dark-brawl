// ============================================================================
// magnarts.js - 新キャラ「マグナーツ（MAGNARTS）」完全統合モジュール（安全版）
// ============================================================================
(function () {
  "use strict";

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

  function drawMagnartsModel(targetCtx, ent) {
    var isFlashing = Boolean(ent.isFlashing || (ent.hitFlash && ent.hitFlash > 0));
    var angle = typeof ent.facingAngle === "number" ? ent.facingAngle : Math.PI / 2;
    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);
    var isFacingBack = sinA < -0.35;

    var lookX = cosA * 4.2;
    var lookY = sinA * 2.0;
    var legSwing = Math.sin(ent.walkAnim || 0) * 2.4;
    var pulse = 0.75 + Math.sin((ent.capePhase || 0) * 1.5) * 0.25;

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

  var isMagnartsModalActive = false;

  function syncNativeModalToMagnarts() {
    if (!isMagnartsModalActive) return;

    var modalRoot = null;
    var allDivs = document.querySelectorAll("div");
    for (var i = 0; i < allDivs.length; i++) {
      var el = allDivs[i];
      if (el.id === "magnartsInjectedCard") continue;
      var st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") continue;
      var r = el.getBoundingClientRect();
      if (r.width >= 300 && r.height >= 260) {
        var txt = el.textContent || "";
        if (txt.indexOf("HP") !== -1 && (txt.indexOf("通常攻撃") !== -1 || txt.indexOf("リロード") !== -1 || txt.indexOf("報酬") !== -1)) {
          modalRoot = el;
        }
      }
    }

    if (!modalRoot) {
      isMagnartsModalActive = false;
      return;
    }

    var leaves = modalRoot.querySelectorAll("div, p, span, h2, h3, h4");
    for (var j = 0; j < leaves.length; j++) {
      var item = leaves[j];
      if (item.children.length > 0) continue;
      var t = (item.textContent || "").trim();
      var pTxt = (item.parentElement && item.parentElement.textContent) || "";

      if (t === "タイタン") item.textContent = "マグナーツ";
      else if (t === "TITAN") item.textContent = "MAGNARTS";
      else if (t.indexOf("タイタン") !== -1) item.textContent = t.split("タイタン").join("マグナーツ");

      if (t.indexOf("重装") !== -1 || t.indexOf("多面体") !== -1 || t.indexOf("薄紫") !== -1 || t.indexOf("装甲") !== -1) {
        if (t.length <= 16) {
          item.textContent = MAGNARTS_DATA.tagline;
        } else if (t.indexOf("N極とS極") === -1) {
          item.textContent = MAGNARTS_DATA.desc;
        }
      }

      if (pTxt.indexOf("最大HP") !== -1 && t.indexOf("最大HP") === -1 && /\d/.test(t)) {
        item.textContent = "13,200";
      } else if (pTxt.indexOf("リロード") !== -1 && t.indexOf("リロード") === -1 && /\d/.test(t)) {
        item.textContent = "1発 (1.90s)";
      } else if (pTxt.indexOf("攻撃ダメージ") !== -1 && t.indexOf("攻撃ダメージ") === -1 && /\d/.test(t)) {
        item.textContent = "450 × 1発";
      } else if (pTxt.indexOf("全弾命中") !== -1 && t.indexOf("全弾命中") === -1 && /\d/.test(t)) {
        item.textContent = "450";
      } else if (pTxt.indexOf("射程") !== -1 && t.indexOf("射程") === -1 && /\d/.test(t)) {
        item.textContent = "16.5 m";
      } else if (pTxt.indexOf("弾速") !== -1 && t.indexOf("弾速") === -1 && /\d/.test(t)) {
        item.textContent = "38 m/s";
      } else if (pTxt.indexOf("移動速度") !== -1 && t.indexOf("移動速度") === -1 && /\d/.test(t)) {
        item.textContent = "4.2 m/s";
      } else if (pTxt.indexOf("自然回復") !== -1 && t.indexOf("自然回復") === -1 && /\d/.test(t)) {
        item.textContent = "+1848/s ・ 0°";
      }

      if (t.indexOf("通常攻撃：") === 0 || t.indexOf("通常攻撃:") === 0) {
        item.textContent = "通常攻撃：" + MAGNARTS_DATA.attackName;
      } else if (t.indexOf("ウルト（必殺技）：") === 0 || t.indexOf("ウルト:") === 0) {
        item.textContent = "ウルト（必殺技）：" + MAGNARTS_DATA.ultName;
      } else if (t.length > 18 && t.indexOf("N極とS極") === -1 && t.indexOf("電磁ビーム") === -1 && t.indexOf("磁力パルス") === -1) {
        if (pTxt.indexOf("マグネティック・テザー") !== -1 || pTxt.indexOf("通常攻撃") !== -1) {
          item.textContent = MAGNARTS_DATA.attackDesc;
        } else if (pTxt.indexOf("グラビティ・マグネット") !== -1 || pTxt.indexOf("ウルト") !== -1) {
          item.textContent = MAGNARTS_DATA.ultDesc;
        }
      }
    }

    var svgs = modalRoot.querySelectorAll("svg");
    for (var k = 0; k < svgs.length; k++) {
      var svg = svgs[k];
      var sr = svg.getBoundingClientRect();
      if (sr.width >= 22 && sr.width <= 58 && !svg.dataset.magnartsIconDone) {
        var cls = svg.getAttribute("class") || "";
        var sty = svg.getAttribute("style") || "";
        var wrap = document.createElement("div");
        wrap.innerHTML = buildMagnartsUnifiedSvg(cls, sty);
        var newSvg = wrap.firstElementChild;
        if (newSvg) {
          newSvg.dataset.magnartsIconDone = "1";
          svg.replaceWith(newSvg);
        }
      }
    }

    var heroBox = modalRoot.querySelector("#bsSpinningHeroBox") || modalRoot.querySelector(".bs-spinning-hero");
    if (!heroBox) {
      var maxArea = 0;
      var medias = modalRoot.querySelectorAll("svg, canvas");
      for (var m = 0; m < medias.length; m++) {
        var media = medias[m];
        if (media.dataset && media.dataset.magnartsStageCanvas) continue;
        var mr = media.getBoundingClientRect();
        var area = mr.width * mr.height;
        if (area > maxArea && mr.width >= 65) {
          maxArea = area;
          heroBox = media.parentElement;
        }
      }
    }

    if (heroBox && !heroBox.dataset.magnartsStageDone) {
      heroBox.dataset.magnartsStageDone = "1";
      heroBox.style.animation = "none";
      heroBox.style.transform = "none";
      heroBox.style.overflow = "visible";

      var uid = "magnarts-native-stage-" + Math.floor(Math.random() * 100000);
      heroBox.innerHTML = '<canvas id="' + uid + '" data-magnarts-stage-canvas="1" style="width:210px; height:200px; display:block; margin:auto; pointer-events:none;"></canvas>';

      var canvas = document.getElementById(uid);
      if (canvas) {
        var ctx = canvas.getContext("2d");
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = 210 * dpr;
        canvas.height = 200 * dpr;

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
        var renderLoop = function () {
          if (!document.body.contains(canvas)) return;
          tAnim += 0.04;
          previewEnt.capePhase += 0.08;
          previewEnt.walkAnim += 0.05;
          previewEnt.facingAngle = Math.PI / 2 + Math.sin(tAnim * 0.8) * 0.28;

          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, 210, 200);
          ctx.translate(105, 160);
          ctx.scale(2.15, 2.15);
          drawMagnartsModel(ctx, previewEnt);
          ctx.restore();
          requestAnimationFrame(renderLoop);
        };
        renderLoop();
      }
    }
  }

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
    var rosters = [window.BRAWLER_ROSTER, window.BRAWLERS, window.CHARACTERS];
    for (var r = 0; r < rosters.length; r++) {
      var arr = rosters[r];
      if (Array.isArray(arr) && !arr.some(function (b) { return b && b.id === "magnarts"; })) {
        var titanSample = arr.find(function (b) { return b && b.id === "titan"; });
        var entry = Object.assign({}, MAGNARTS_DATA);
        if (titanSample && titanSample.category) entry.category = titanSample.category;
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
    if (isMagnartsModalActive) {
      syncNativeModalToMagnarts();
    }
  }

  document.addEventListener("click", function (e) {
    var clickedCard = e.target && e.target.closest && e.target.closest("[data-brawler], [data-id]");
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
