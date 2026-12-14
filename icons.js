// ============================================================================
// icons.js - 全画面プレイヤーアイコン選択 ＆ 意味のあるドット絵アイコン定義
// ============================================================================
(function installPixelIconsModule() {
  if (window._pixelIconsModuleInstalled) return;
  window._pixelIconsModuleInstalled = true;

  // 意味のあるドット絵アイコン（エンブレム・武器・魔法・象徴）
  const MEANINGFUL_EMBLEM_ICONS = [
    { id: "px_sword", rarity: "common", name: "ブレイブソード", palette: { W: "#ffffff", S: "#cbd5e1", D: "#64748b", G: "#f59e0b", Y: "#fde047", H: "#78350f" }, grid: [".........WS.","........WDS.",".......WDS..","......WDS...",".....WDS....","..Y.WDS.....","...GDS......","..HGD.......",".HH.Y.......",".H..........","............","............"] },
    { id: "px_shield", rarity: "common", name: "アイアンシールド", palette: { G: "#f59e0b", Y: "#fde047", B: "#334155", S: "#94a3b8", D: "#78350f" }, grid: ["............","..YYYYYYYY..","..YSSSSSSG..","..YSBBBBBG..","..YSBBYBBG..","..YSBBBBBG..","...GBBBBD...","....GBBD....",".....GD.....","............","............","............"] },
    { id: "px_target", rarity: "common", name: "スナイプ照準", palette: { R: "#ef4444", W: "#ffffff", S: "#94a3b8" }, grid: [".....RR.....","....R..R....","..RR.RR.RR..",".R...RR...R.","R..RRRRRR..R","RRRR.WW.RRRR","R..RRRRRR..R",".R...RR...R.","..RR.RR.RR..","....R..R....",".....RR.....","............"] },
    { id: "px_bomb", rarity: "common", name: "タイムボム", palette: { K: "#1e293b", S: "#64748b", W: "#ffffff", Y: "#fde047", R: "#ef4444" }, grid: [".......YR...","......Y.....",".....SS.....","....KKKK....","...KWKKKK...","..KWKKKKKK..","..KKKKKKKK..","..KKKKKKKK..","...KKKKKK...","....KKKK....","............","............"] },
    { id: "px_potion", rarity: "uncommon", name: "ライフポーション", palette: { W: "#92400e", Y: "#fbbf24", C: "#e2e8f0", G: "#22c55e", L: "#bbf7d0", D: "#15803d" }, grid: [".....WW.....",".....YY.....","....CCCC....","...CGGGG...","..CGLGGGG...","..CGLGGGG...","..CGGGGGD...","..CGGGGDD...","...CCCCCD...","............","............","............"] },
    { id: "px_shuriken", rarity: "uncommon", name: "シャドウ手裏剣", palette: { W: "#f8fafc", S: "#94a3b8", D: "#334155", G: "#4ade80" }, grid: [".....WW.....",".....SD.....","....WWDD....",".WWWWGDSSSS.",".DDDDGSDDDD.","....DDWW....",".....DS.....",".....DD.....","............","............","............","............"] },
    { id: "px_bolt", rarity: "uncommon", name: "ライトニング", palette: { W: "#ffffff", Y: "#fde047", O: "#f59e0b", B: "#38bdf8" }, grid: ["......WW....",".....WYY....","....WYY.....","...WYYYYO...","..WYYYYYO...",".....YYO....","....YYO.....","...YYO......","..YO........","............","............","............"] },
    { id: "px_leaf", rarity: "uncommon", name: "ヒールリーフ", palette: { G: "#16a34a", M: "#4ade80", L: "#bbf7d0", D: "#14532d" }, grid: ["............","......MMM...",".....MLLM...","....MLLM....","...MDLM.....","..MDDM..MM..","..MD...MLLM.","..G...MDLM..","..G..MDDM...","..D.........","............","............"] },
    { id: "px_ice", rarity: "rare", name: "ダイヤクリスタル", palette: { W: "#ffffff", L: "#bae6fd", C: "#38bdf8", B: "#0284c7" }, grid: [".....WW.....","....WLLW....","...WLLCCW...","..WLLCCCCB..",".WLLCCCCCCB.","..CLCCCCCCB.","...CLCCCCB..","....CLCCB...",".....CB.....","............","............","............"] },
    { id: "px_wing", rarity: "rare", name: "エンジェルウィング", palette: { W: "#ffffff", L: "#e0f2fe", B: "#38bdf8", D: "#0369a1" }, grid: [".......WWW..",".....WWLLW..","....WLLBBW..","...WLLBBD...","..WLLBBD....","..WLBBD.....","..WBBD......","..WBD.......","..D.........","............","............","............"] },
    { id: "px_flame", rarity: "rare", name: "ブレイズフレイム", palette: { P: "#a855f7", R: "#ef4444", O: "#f97316", Y: "#fde047", W: "#ffffff" }, grid: [".....P......","....RRR.....","...PRORP....","..PROOORP...","..PROYORP...",".PROYYWORP..",".PROYYWORP..","..ROYYORR...","...RRRRR....","............","............","............"] },
    { id: "px_slime", rarity: "rare", name: "ブルースライム", palette: { B: "#0284c7", M: "#38bdf8", L: "#bae6fd", W: "#ffffff", E: "#0f172a" }, grid: ["............","....MMMM....","...MLLLLW...","..MLLLLLLM..","..MLMLMLMM..","..MLEMELMM..","..MLEMELMM..","..MMMMMMMM..",".BMMMMMMMMB.",".BBBBBBBBBB.","............","............"] },
    { id: "px_orb", rarity: "epic", name: "ミスティックオーブ", palette: { W: "#ffffff", L: "#f3e8ff", P: "#a855f7", D: "#581c87", G: "#facc15" }, grid: ["............","....PPPP....","...PWLLPP...","..PWLLPPPP..","..PWLPPPPD..","..PPPPPPDD..","...PPPPDD...","...GGGGGG...","............","............","............","............"] },
    { id: "px_ghost", rarity: "epic", name: "シャドウゴースト", palette: { P: "#c084fc", L: "#f3e8ff", W: "#ffffff", E: "#1e1b4b", R: "#f43f5e" }, grid: ["....PPPP....","...PWWWWP...","..PWWWWWWP..","..PWERERWP..","..PWWWWWWP..","..PWWWWWWP..","..PWWWWWWP..","..PW.WW.WP..","............","............","............","............"] },
    { id: "px_twin_blades", rarity: "epic", name: "クロスツインブレード", palette: { W: "#ffffff", C: "#38bdf8", B: "#0284c7", G: "#facc15" }, grid: [".W........W.",".CW......WC.","..CW....WC..","...CW..WC...","....CWWC....","....GWWG....","...GC..CG...","..GC....CG..",".G........G.","............","............","............"] },
    { id: "px_star_medal", rarity: "epic", name: "スターメダル", palette: { W: "#ffffff", Y: "#fde047", O: "#f59e0b", B: "#3b82f6" }, grid: ["....BBBB....","....BBBB....",".....YY.....","....WYYO....",".YYYYWYYYYO.","..YYYYYYYO..","...YYYYYO...","..YYO..OYO..",".YO......OO.","............","............","............"] },
    { id: "px_crown", rarity: "legendary", name: "ロイヤルクラウン", palette: { W: "#fef9c3", Y: "#facc15", O: "#d97706", R: "#ef4444", B: "#38bdf8" }, grid: ["............","..W..WW..W..","..YY.YY.YY..","..YYYYYYYY..","..YRYBYYRY..","..YYYYYYYY..","..OOOOOOOO..","............","............","............","............","............"] },
    { id: "px_dragon", rarity: "legendary", name: "ブレイズドラゴン", palette: { W: "#ffffff", Y: "#fde047", O: "#ea580c", R: "#dc2626" }, grid: ["...YY..YY...","..YYYYYYYY..","..YWWYYWWY..","..YYYYYYYY..","...YOOOOY...","..YYRRRRYY..",".YYYRRRRYYY.","..YY....YY..","............","............","............","............"] },
    { id: "px_trophy", rarity: "legendary", name: "チャンピオントロフィー", palette: { W: "#ffffff", L: "#fef08a", Y: "#facc15", O: "#b45309" }, grid: ["..WYYYYYYY..",".WLYYYYYYLO.",".WLYYYYYYLO.","..YYYYYYYO..","...YYYYYO...","....YYYO....",".....YO.....","...OOOOOO...","............","............","............","............"] },
    { id: "px_skull", rarity: "mythic", name: "クリムゾンスカル", palette: { W: "#ffffff", L: "#ffe4e6", R: "#f43f5e", D: "#881337" }, grid: ["....WWWW....","...WLLLLW...","..WLLLLLLW..","..WLRRWRRW..","..WLRRWRRW..","...WLLLLW...","...DWDDWD...","....DDDD....","............","............","............","............"] },
    { id: "px_heart", rarity: "mythic", name: "イモータルハート", palette: { W: "#ffffff", L: "#fecdd3", R: "#f43f5e", D: "#9f1239" }, grid: ["............","..RRR..RRR..",".RWLRRRRRRR.",".WLLRRRRRRD.",".RRRRRRRRRD.","..RRRRRRRD..","...RRRRRD...","....RRRD....",".....RD.....","............","............","............"] },
    { id: "px_galaxy", rarity: "ultimate", name: "コズミックノヴァ", palette: { W: "#ffffff", C: "#22d3ee", P: "#c084fc", B: "#1d4ed8" }, grid: [".....CC.....","...CPWWPC...","..CPWWWWPC..",".CPWWBBWWPC.",".CWWBBBBWWC.",".CPWWBBWWPC.","..CPWWWWPC..","...CPWWPC...",".....CC.....","............","............","............"] }
  ];

  // 特別限定エンブレム（最上段の限定枠に表示）
  const LIMITED_SPECIAL_ICONS = [
    { id: "px_dark_star", rarity: "nemesis", isLimited: true, name: "覇王星", palette: { N: "#1e1b4b", B: "#3b82f6", R: "#f43f5e", W: "#ffffff", Y: "#fde047" }, grid: [".....RR.....","....RWWB....","...RWYWWB...",".RRRRWWBBBB.","..RRRWWBBB..","...RWWWWB...","..RR....BB..",".R........B.","............","............","............","............"] },
    { id: "px_nemesis_eye", rarity: "nemesis", isLimited: true, name: "深淵眼", palette: { K: "#090d16", P: "#9333ea", R: "#f43f5e", W: "#ffffff", Y: "#fde047" }, grid: ["...PPPPPP...","..PKKKKKKP..",".PKRRRRRRKP.",".PKRRYWRRKP.",".PKRRRRRRKP.","..PKKKKKKP..","...PPPPPP...","............","............","............","............","............"] },
    { id: "px_admin_crest", rarity: "nemesis", isLimited: true, name: "神域の紋章", palette: { G: "#facc15", W: "#ffffff", P: "#a855f7", C: "#22d3ee" }, grid: [".....WW.....","....WGGW....","..CCWGGWCC..",".CPPPWWPPPC.","WGGWWWWWWGGW",".CPPPWWPPPC.","..CCWGGWCC..","....WGGW....",".....WW.....","............","............","............"] }
  ];

  const CHAR_NEON_COLORS = {
    blaze: "#fb923c", viper: "#f472b6", titan: "#c084fc", saital: "#34d399",
    eric: "#fb7185", frost: "#38bdf8", pom: "#e879f9", centaur: "#22d3ee",
    rearn: "#a855f7", forever: "#facc15", magnarts: "#60a5fa"
  };

  function buildCharLimitedIcons() {
    const list = [];
    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER))
      ? BRAWLER_ROSTER
      : [
          { id: "blaze", name: "ブレイズ" }, { id: "viper", name: "ヴァイパー" },
          { id: "titan", name: "タイタン" }, { id: "saital", name: "サイタル" },
          { id: "eric", name: "エリック" }, { id: "frost", name: "フロスト" },
          { id: "pom", name: "ポム" }, { id: "centaur", name: "ケンタウロス" },
          { id: "rearn", name: "リアーン" }, { id: "forever", name: "フォーエバー" }
        ];

    roster.forEach((b) => {
      const idLow = String(b.id).toLowerCase();
      list.push({
        id: `char_100_${idLow}`,
        rarity: "rare",
        isLimited: true,
        name: `${b.name}（100🏆）`,
        charId: idLow,
        reqTrophy: 100,
        isNeonOutline: false
      });
      list.push({
        id: `char_300_${idLow}`,
        rarity: "nemesis",
        isLimited: true,
        name: `${b.name}・極光（300🏆）`,
        charId: idLow,
        reqTrophy: 300,
        isNeonOutline: true,
        neonColor: CHAR_NEON_COLORS[idLow] || "#38bdf8"
      });
    });
    return list;
  }

  // 外部（social.js）からも参照できるように公開（限定・キャラアイコンを先頭に配置）
  window.getAllPixelIconsList = function() {
    const charIcons = buildCharLimitedIcons();
    return [...charIcons, ...LIMITED_SPECIAL_ICONS, ...MEANINGFUL_EMBLEM_ICONS];
  };

  window.getGachaOnlyPixelIconsList = function() {
    return [...MEANINGFUL_EMBLEM_ICONS, ...LIMITED_SPECIAL_ICONS];
  };

  // 全画面アイコン選択モーダル（アイコン名なし・限定＆キャラアイコン最上段）
  window.openFullScreenIconPickerModal = function(options) {
    const {
      unlockedSet,
      equippedIconId,
      rarities,
      renderIconFn,
      onSelectIcon
    } = options;

    const allIcons = window.getAllPixelIconsList();
    const limitedIcons = allIcons.filter((ic) => ic.isLimited);
    const standardIcons = allIcons.filter((ic) => !ic.isLimited);

    let picker = document.getElementById("bsProfileIconPickerModal");
    if (!picker) {
      picker = document.createElement("div");
      picker.id = "bsProfileIconPickerModal";
      document.body.appendChild(picker);
    }

    picker.style.cssText = "position:fixed; inset:0; z-index:10090; display:flex; flex-direction:column; background:#060913; color:#ffffff; font-family:inherit;";

    const renderIconCell = (ic) => {
      const isUnlocked = unlockedSet.has(ic.id);
      const isEquipped = equippedIconId === ic.id;
      const rObj = (rarities || []).find((r) => r.id === ic.rarity) || { color: "#94a3b8" };

      return `
        <button type="button" class="bs-sys10-icon-btn" data-icon-id="${ic.id}" data-unlocked="${isUnlocked ? "1" : "0"}"
          style="position:relative; aspect-ratio:1/1; display:flex; align-items:center; justify-content:center; padding:6px; border-radius:16px; background:${isEquipped ? "rgba(34,197,94,0.22)" : "rgba(15,23,42,0.92)"}; border:2.5px solid ${isEquipped ? "#4ade80" : isUnlocked ? rObj.color : "rgba(148,163,184,0.2)"}; box-shadow:${isEquipped ? "0 0 14px rgba(74,222,128,0.65)" : "none"}; opacity:${isUnlocked ? "1" : "0.42"}; cursor:pointer; transition:transform 0.1s ease;">
          <canvas class="bs-sys10-icon-canvas" data-icon-id="${ic.id}" style="width:100%; height:100%; max-width:56px; max-height:56px; border-radius:10px; display:block;"></canvas>
          ${isEquipped ? `<span style="position:absolute; top:-6px; right:-6px; background:#22c55e; color:#ffffff; font-size:9px; font-weight:900; padding:2px 6px; border-radius:999px; box-shadow:0 2px 6px rgba(0,0,0,0.7);">装備</span>` : ""}
          ${!isUnlocked ? `<span style="position:absolute; bottom:3px; right:4px; font-size:12px; filter:drop-shadow(0 1px 2px #000);">🔒</span>` : ""}
        </button>
      `;
    };

    picker.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; background:#090d16; border-bottom:2px solid rgba(56,189,248,0.35); flex-shrink:0;">
        <div style="display:flex; align-items:center; gap:10px;">
          <button id="bsIconPickerCloseBtn" type="button" style="background:linear-gradient(180deg,#334155,#0f172a); border:1.5px solid #94a3b8; color:#ffffff; font-weight:900; font-size:12px; padding:7px 14px; border-radius:10px; cursor:pointer;">
            ◀ 戻る
          </button>
          <span style="font-size:16px; font-weight:900; color:#ffffff;">プレイヤーアイコン選択</span>
        </div>
        <div style="background:rgba(56,189,248,0.16); border:1.5px solid #38bdf8; border-radius:10px; padding:4px 12px; font-size:12px; font-weight:900; color:#7dd3fc;">
          開放数: ${unlockedSet.size} / ${allIcons.length}
        </div>
      </div>

      <div style="flex:1; overflow-y:auto; padding:14px 16px 28px; display:flex; flex-direction:column; gap:18px; max-width:860px; width:100%; margin:0 auto; box-sizing:border-box;">
        <div>
          <div style="font-size:13px; font-weight:900; color:#facc15; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
            <span>👑 キャラクター ＆ 限定アイコン</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(66px, 1fr)); gap:10px;">
            ${limitedIcons.map(renderIconCell).join("")}
          </div>
        </div>

        <div style="border-top:1px solid rgba(255,255,255,0.12); padding-top:14px;">
          <div style="font-size:13px; font-weight:900; color:#93c5fd; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
            <span>⚔️ エンブレムアイコン</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(66px, 1fr)); gap:10px;">
            ${standardIcons.map(renderIconCell).join("")}
          </div>
        </div>
      </div>
    `;

    picker.querySelectorAll(".bs-sys10-icon-canvas").forEach((cvs) => {
      if (typeof renderIconFn === "function") {
        renderIconFn(cvs, cvs.dataset.iconId, 52);
      }
    });

    document.getElementById("bsIconPickerCloseBtn").addEventListener("click", () => {
      picker.style.display = "none";
    });

    picker.querySelectorAll(".bs-sys10-icon-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.unlocked !== "1") {
          alert("未開放のアイコンです（キャラトロフィー達成またはダークアワード開封で獲得できます）");
          return;
        }
        if (typeof onSelectIcon === "function") {
          onSelectIcon(btn.dataset.iconId);
        }
        picker.style.display = "none";
      });
    });
  };
})();
