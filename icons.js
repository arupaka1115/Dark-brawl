// ============================================================================
// icons.js - 全画面プレイヤーアイコン選択（カテゴリー・アニメ・多彩背景対応）
// ============================================================================
(function installPixelIconsModule() {
  if (window._pixelIconsModuleInstalled) return;
  window._pixelIconsModuleInstalled = true;

  // アニメーション＆背景テーマ用スタイルを注入
  function injectIconAnimStyles() {
    if (document.getElementById("bsPixelIconAnimStyles")) return;
    const style = document.createElement("style");
    style.id = "bsPixelIconAnimStyles";
    style.textContent = `
      @keyframes bsIconGhostFloat {
        0%, 100% { transform: translateY(0px) scale(1); opacity: 0.92; }
        50% { transform: translateY(-4px) scale(1.04); opacity: 1; }
      }
      @keyframes bsIconPulseGlow {
        0%, 100% { transform: scale(1); filter: brightness(1); }
        50% { transform: scale(1.06); filter: brightness(1.22); }
      }
      @keyframes bsIconSwim {
        0%, 100% { transform: translateX(-2px) rotate(-2deg); }
        50% { transform: translateX(2px) rotate(2deg); }
      }
      @keyframes bsIconSway {
        0%, 100% { transform: rotate(-2.5deg); }
        50% { transform: rotate(2.5deg); }
      }
      @keyframes bsIconSpinSlow {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      .bs-anim-float { animation: bsIconGhostFloat 2.4s ease-in-out infinite; }
      .bs-anim-pulse { animation: bsIconPulseGlow 1.8s ease-in-out infinite; }
      .bs-anim-swim  { animation: bsIconSwim 2.2s ease-in-out infinite; }
      .bs-anim-sway  { animation: bsIconSway 2.8s ease-in-out infinite; }
      .bs-anim-spin  { animation: bsIconSpinSlow 9s linear infinite; }
    `;
    document.head.appendChild(style);
  }

  // 多彩な背景テーマ（ランダム感＆世界観演出）
  const ICON_BG_THEMES = {
    forest:  "radial-gradient(circle at 30% 25%, #166534 0%, #052e16 70%, #020617 100%)",
    ocean:   "radial-gradient(circle at 50% 20%, #0284c7 0%, #0c4a6e 65%, #082f49 100%)",
    magma:   "radial-gradient(circle at 50% 80%, #dc2626 0%, #7f1d1d 60%, #1c1917 100%)",
    cosmos:  "radial-gradient(circle at 35% 30%, #4f46e5 0%, #1e1b4b 60%, #090d16 100%)",
    gold:    "radial-gradient(circle at 50% 25%, #ca8a04 0%, #713f12 65%, #1c1917 100%)",
    ice:     "radial-gradient(circle at 50% 20%, #38bdf8 0%, #0369a1 60%, #0f172a 100%)",
    sakura:  "radial-gradient(circle at 50% 30%, #db2777 0%, #831843 65%, #1f1224 100%)",
    abyss:   "radial-gradient(circle at 50% 50%, #9f1239 0%, #3b0764 55%, #020617 100%)",
    steel:   "radial-gradient(circle at 30% 20%, #475569 0%, #1e293b 65%, #090d16 100%)"
  };

  // カテゴリー定義
  const ICON_CATEGORIES = [
    { id: "all",     label: "すべて" },
    { id: "limited", label: "👑 限定・キャラ" },
    { id: "battle",  label: "⚔️ バトル" },
    { id: "nature",  label: "🌲 森・自然" },
    { id: "sea",     label: "🐟 海・生き物" },
    { id: "mystic",  label: "👻 幻想・ネメシス" }
  ];

  // 意味のあるドット絵アイコン全集（ネメシスレアも含む）
  const MEANINGFUL_EMBLEM_ICONS = [
    // --- ⚔️ バトルカテゴリー ---
    { id: "px_sword", category: "battle", rarity: "common", bg: "steel", anim: "", name: "ブレイブソード", palette: { W: "#ffffff", S: "#cbd5e1", D: "#64748b", G: "#f59e0b", Y: "#fde047", H: "#78350f" }, grid: [".........WS.","........WDS.",".......WDS..","......WDS...",".....WDS....","..Y.WDS.....","...GDS......","..HGD.......",".HH.Y.......",".H..........","............","............"] },
    { id: "px_shield", category: "battle", rarity: "common", bg: "steel", anim: "", name: "アイアンシールド", palette: { G: "#f59e0b", Y: "#fde047", B: "#334155", S: "#94a3b8", D: "#78350f" }, grid: ["............","..YYYYYYYY..","..YSSSSSSG..","..YSBBBBBG..","..YSBBYBBG..","..YSBBBBBG..","...GBBBBD...","....GBBD....",".....GD.....","............","............","............"] },
    { id: "px_target", category: "battle", rarity: "common", bg: "steel", anim: "pulse", name: "スナイプ照準", palette: { R: "#ef4444", W: "#ffffff", S: "#94a3b8" }, grid: [".....RR.....","....R..R....","..RR.RR.RR..",".R...RR...R.","R..RRRRRR..R","RRRR.WW.RRRR","R..RRRRRR..R",".R...RR...R.","..RR.RR.RR..","....R..R....",".....RR.....","............"] },
    { id: "px_bomb", category: "battle", rarity: "common", bg: "magma", anim: "pulse", name: "タイムボム", palette: { K: "#1e293b", S: "#64748b", W: "#ffffff", Y: "#fde047", R: "#ef4444" }, grid: [".......YR...","......Y.....",".....SS.....","....KKKK....","...KWKKKK...","..KWKKKKKK..","..KKKKKKKK..","..KKKKKKKK..","...KKKKKK...","....KKKK....","............","............"] },
    { id: "px_shuriken", category: "battle", rarity: "uncommon", bg: "steel", anim: "spin", name: "シャドウ手裏剣", palette: { W: "#f8fafc", S: "#94a3b8", D: "#334155", G: "#4ade80" }, grid: [".....WW.....",".....SD.....","....WWDD....",".WWWWGDSSSS.",".DDDDGSDDDD.","....DDWW....",".....DS.....",".....DD.....","............","............","............","............"] },
    { id: "px_twin_blades", category: "battle", rarity: "epic", bg: "ice", anim: "pulse", name: "クロスツインブレード", palette: { W: "#ffffff", C: "#38bdf8", B: "#0284c7", G: "#facc15" }, grid: [".W........W.",".CW......WC.","..CW....WC..","...CW..WC...","....CWWC....","....GWWG....","...GC..CG...","..GC....CG..",".G........G.","............","............","............"] },
    { id: "px_crown", category: "battle", rarity: "legendary", bg: "gold", anim: "pulse", name: "ロイヤルクラウン", palette: { W: "#fef9c3", Y: "#facc15", O: "#d97706", R: "#ef4444", B: "#38bdf8" }, grid: ["............","..W..WW..W..","..YY.YY.YY..","..YYYYYYYY..","..YRYBYYRY..","..YYYYYYYY..","..OOOOOOOO..","............","............","............","............","............"] },
    { id: "px_trophy", category: "battle", rarity: "legendary", bg: "gold", anim: "pulse", name: "チャンピオントロフィー", palette: { W: "#ffffff", L: "#fef08a", Y: "#facc15", O: "#b45309" }, grid: ["..WYYYYYYY..",".WLYYYYYYLO.",".WLYYYYYYLO.","..YYYYYYYO..","...YYYYYO...","....YYYO....",".....YO.....","...OOOOOO...","............","............","............","............"] },

    // --- 🌲 森・自然カテゴリー ---
    { id: "px_forest_tree", category: "nature", rarity: "common", bg: "forest", anim: "sway", name: "森の大樹", palette: { G: "#15803d", M: "#22c55e", L: "#86efac", B: "#78350f", D: "#451a03" }, grid: ["....MMMM....","...MLLLLW...","..MLLLLMMM..",".MMLLLLMMMM.",".MMMMMMMMMM.","..GGGGGGGG..","....BBBB....","....BDDB....","...BBDDDB...","............","............","............"] },
    { id: "px_leaf", category: "nature", rarity: "uncommon", bg: "forest", anim: "sway", name: "ヒールリーフ", palette: { G: "#16a34a", M: "#4ade80", L: "#bbf7d0", D: "#14532d" }, grid: ["............","......MMM...",".....MLLM...","....MLLM....","...MDLM.....","..MDDM..MM..","..MD...MLLM.","..G...MDLM..","..G..MDDM...","..D.........","............","............"] },
    { id: "px_mushroom", category: "nature", rarity: "uncommon", bg: "forest", anim: "float", name: "森のキノコ", palette: { R: "#ef4444", W: "#ffffff", C: "#fef3c7", S: "#d97706" }, grid: ["....RRRR....","..RRWRRWRR..",".RRRRRRRRRR.",".RWRRRRRWRR.","..RRRRRRRR..","....CCCC....","....CSSC....","....CCCC....","............","............","............","............"] },
    { id: "px_sakura", category: "nature", rarity: "rare", bg: "sakura", anim: "sway", name: "桜花エンブレム", palette: { P: "#f472b6", L: "#fbcfe8", W: "#ffffff", Y: "#facc15" }, grid: ["..PP....PP..",".PLLP..PLLP.",".PLLLPPLLLP.","..PLLWWLLP..","...PWYYWP...","..PLLWWLLP..",".PLLLPPLLLP.",".PLLP..PLLP.","..PP....PP..","............","............","............"] },
    { id: "px_bolt", category: "nature", rarity: "uncommon", bg: "cosmos", anim: "pulse", name: "ライトニング", palette: { W: "#ffffff", Y: "#fde047", O: "#f59e0b", B: "#38bdf8" }, grid: ["......WW....",".....WYY....","....WYY.....","...WYYYYO...","..WYYYYYO...",".....YYO....","....YYO.....","...YYO......","..YO........","............","............","............"] },
    { id: "px_flame", category: "nature", rarity: "rare", bg: "magma", anim: "pulse", name: "ブレイズフレイム", palette: { P: "#a855f7", R: "#ef4444", O: "#f97316", Y: "#fde047", W: "#ffffff" }, grid: [".....P......","....RRR.....","...PRORP....","..PROOORP...","..PROYORP...",".PROYYWORP..",".PROYYWORP..","..ROYYORR...","...RRRRR....","............","............","............"] },
    { id: "px_ice", category: "nature", rarity: "rare", bg: "ice", anim: "pulse", name: "ダイヤクリスタル", palette: { W: "#ffffff", L: "#bae6fd", C: "#38bdf8", B: "#0284c7" }, grid: [".....WW.....","....WLLW....","...WLLCCW...","..WLLCCCCB..",".WLLCCCCCCB.","..CLCCCCCCB.","...CLCCCCB..","....CLCCB...",".....CB.....","............","............","............"] },

    // --- 🐟 海・生き物カテゴリー ---
    { id: "px_fish", category: "sea", rarity: "common", bg: "ocean", anim: "swim", name: "熱帯フィッシュ", palette: { O: "#fb923c", Y: "#fde047", W: "#ffffff", E: "#0f172a", B: "#38bdf8" }, grid: ["............","....OOOO....","..OOYYYYOO..",".OOYYWEYYOO.","OOYYYYYYYYOO",".OOYYYYYYOO.","..OOYYYYOO..","....OOOO....","..B......B..","............","............","............"] },
    { id: "px_whale", category: "sea", rarity: "rare", bg: "ocean", anim: "swim", name: "ディープホエール", palette: { B: "#0284c7", L: "#38bdf8", W: "#ffffff", E: "#0f172a" }, grid: ["....W..W....",".....WW.....","...BBBBBB...","..BLLLLLLB..",".BLLLLLLLLB.","BLLLLLELLLB.","BWWWWWWWWWB.",".BBBBBBBBB..","............","............","............","............"] },
    { id: "px_octopus", category: "sea", rarity: "epic", bg: "ocean", anim: "float", name: "深海オクトパス", palette: { R: "#fb7185", L: "#fecdd3", W: "#ffffff", E: "#1e1b4b" }, grid: ["....RRRR....","...RLLLLR...","..RLLLLLLR..","..RLELRELR..","..RLLLLLLR..","...RRRRRR...","..RR.RR.RR..",".RR..RR..RR.","............","............","............","............"] },
    { id: "px_slime", category: "sea", rarity: "uncommon", bg: "forest", anim: "float", name: "森のスライム", palette: { B: "#0284c7", M: "#38bdf8", L: "#bae6fd", W: "#ffffff", E: "#0f172a" }, grid: ["............","....MMMM....","...MLLLLW...","..MLLLLLLM..","..MLMLMLMM..","..MLEMELMM..","..MLEMELMM..","..MMMMMMMM..",".BMMMMMMMMB.",".BBBBBBBBBB.","............","............"] },
    { id: "px_wing", category: "sea", rarity: "rare", bg: "ice", anim: "float", name: "スカイフェザー", palette: { W: "#ffffff", L: "#e0f2fe", B: "#38bdf8", D: "#0369a1" }, grid: [".......WWW..",".....WWLLW..","....WLLBBW..","...WLLBBD...","..WLLBBD....","..WLBBD.....","..WBBD......","..WBD.......","..D.........","............","............","............"] },
    { id: "px_dragon", category: "sea", rarity: "legendary", bg: "magma", anim: "pulse", name: "ブレイズドラゴン", palette: { W: "#ffffff", Y: "#fde047", O: "#ea580c", R: "#dc2626" }, grid: ["...YY..YY...","..YYYYYYYY..","..YWWYYWWY..","..YYYYYYYY..","...YOOOOY...","..YYRRRRYY..",".YYYRRRRYYY.","..YY....YY..","............","............","............","............"] },

    // --- 👻 幻想・ネメシスカテゴリー（ネメシスレアもここにしっかり収録） ---
    { id: "px_potion", category: "mystic", rarity: "uncommon", bg: "forest", anim: "float", name: "ライフポーション", palette: { W: "#92400e", Y: "#fbbf24", C: "#e2e8f0", G: "#22c55e", L: "#bbf7d0", D: "#15803d" }, grid: [".....WW.....",".....YY.....","....CCCC....","...CGGGG...","..CGLGGGG...","..CGLGGGG...","..CGGGGGD...","..CGGGGDD...","...CCCCCD...","............","............","............"] },
    { id: "px_orb", category: "mystic", rarity: "epic", bg: "cosmos", anim: "pulse", name: "ミスティックオーブ", palette: { W: "#ffffff", L: "#f3e8ff", P: "#a855f7", D: "#581c87", G: "#facc15" }, grid: ["............","....PPPP....","...PWLLPP...","..PWLLPPPP..","..PWLPPPPD..","..PPPPPPDD..","...PPPPDD...","...GGGGGG...","............","............","............","............"] },
    { id: "px_ghost", category: "mystic", rarity: "epic", bg: "cosmos", anim: "float", name: "ふわっとゴースト", palette: { P: "#c084fc", L: "#f3e8ff", W: "#ffffff", E: "#1e1b4b", R: "#f43f5e" }, grid: ["....PPPP....","...PWWWWP...","..PWWWWWWP..","..PWERERWP..","..PWWWWWWP..","..PWWWWWWP..","..PWWWWWWP..","..PW.WW.WP..","............","............","............","............"] },
    { id: "px_skull", category: "mystic", rarity: "mythic", bg: "abyss", anim: "float", name: "クリムゾンスカル", palette: { W: "#ffffff", L: "#ffe4e6", R: "#f43f5e", D: "#881337" }, grid: ["....WWWW....","...WLLLLW...","..WLLLLLLW..","..WLRRWRRW..","..WLRRWRRW..","...WLLLLW...","...DWDDWD...","....DDDD....","............","............","............","............"] },
    { id: "px_heart", category: "mystic", rarity: "mythic", bg: "sakura", anim: "pulse", name: "イモータルハート", palette: { W: "#ffffff", L: "#fecdd3", R: "#f43f5e", D: "#9f1239" }, grid: ["............","..RRR..RRR..",".RWLRRRRRRR.",".WLLRRRRRRD.",".RRRRRRRRRD.","..RRRRRRRD..","...RRRRRD...","....RRRD....",".....RD.....","............","............","............"] },
    { id: "px_galaxy", category: "mystic", rarity: "ultimate", bg: "cosmos", anim: "spin", name: "コズミックノヴァ", palette: { W: "#ffffff", C: "#22d3ee", P: "#c084fc", B: "#1d4ed8" }, grid: [".....CC.....","...CPWWPC...","..CPWWWWPC..",".CPWWBBWWPC.",".CWWBBBBWWC.",".CPWWBBWWPC.","..CPWWWWPC..","...CPWWPC...",".....CC.....","............","............","............"] },
    { id: "px_dark_star", category: "mystic", rarity: "nemesis", bg: "abyss", anim: "pulse", name: "覇王星（ネメシス）", palette: { N: "#1e1b4b", B: "#3b82f6", R: "#f43f5e", W: "#ffffff", Y: "#fde047" }, grid: [".....RR.....","....RWWB....","...RWYWWB...",".RRRRWWBBBB.","..RRRWWBBB..","...RWWWWB...","..RR....BB..",".R........B.","............","............","............","............"] },
    { id: "px_nemesis_eye", category: "mystic", rarity: "nemesis", bg: "abyss", anim: "float", name: "深淵眼（ネメシス）", palette: { K: "#090d16", P: "#9333ea", R: "#f43f5e", W: "#ffffff", Y: "#fde047" }, grid: ["...PPPPPP...","..PKKKKKKP..",".PKRRRRRRKP.",".PKRRYWRRKP.",".PKRRRRRRKP.","..PKKKKKKP..","...PPPPPP...","............","............","............","............","............"] },
    { id: "px_admin_crest", category: "mystic", rarity: "nemesis", bg: "gold", anim: "pulse", name: "神域の紋章（ネメシス）", palette: { G: "#facc15", W: "#ffffff", P: "#a855f7", C: "#22d3ee" }, grid: [".....WW.....","....WGGW....","..CCWGGWCC..",".CPPPWWPPPC.","WGGWWWWWWGGW",".CPPPWWPPPC.","..CCWGGWCC..","....WGGW....",".....WW.....","............","............","............"] }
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
        category: "limited",
        rarity: "rare",
        isLimited: true,
        bg: "steel",
        anim: "",
        name: `${b.name}（100🏆）`,
        charId: idLow,
        reqTrophy: 100,
        isNeonOutline: false
      });
      list.push({
        id: `char_300_${idLow}`,
        category: "limited",
        rarity: "nemesis",
        isLimited: true,
        bg: "abyss",
        anim: "pulse",
        name: `${b.name}・極光（300🏆）`,
        charId: idLow,
        reqTrophy: 300,
        isNeonOutline: true,
        neonColor: CHAR_NEON_COLORS[idLow] || "#38bdf8"
      });
    });
    return list;
  }

  // 全アイコン取得（限定・キャラアイコンを最上段に、続いて意味のある全エンブレム）
  window.getAllPixelIconsList = function() {
    const charIcons = buildCharLimitedIcons();
    return [...charIcons, ...MEANINGFUL_EMBLEM_ICONS];
  };

  // ガチャ排出用（ネメシスレアを含む全エンブレム）
  window.getGachaOnlyPixelIconsList = function() {
    return [...MEANINGFUL_EMBLEM_ICONS];
  };

  // 全画面アイコン選択モーダル（カテゴリータブ付き・アイコン名なし・背景＆アニメ対応）
  window.openFullScreenIconPickerModal = function(options) {
    injectIconAnimStyles();

    const {
      unlockedSet,
      equippedIconId,
      rarities,
      renderIconFn,
      onSelectIcon
    } = options;

    const allIcons = window.getAllPixelIconsList();
    let activeCategory = "all";

    let picker = document.getElementById("bsProfileIconPickerModal");
    if (!picker) {
      picker = document.createElement("div");
      picker.id = "bsProfileIconPickerModal";
      document.body.appendChild(picker);
    }

    picker.style.cssText = "position:fixed; inset:0; z-index:10090; display:flex; flex-direction:column; background:#060913; color:#ffffff; font-family:inherit;";

    const getAnimClass = (animType) => {
      if (animType === "float") return "bs-anim-float";
      if (animType === "pulse") return "bs-anim-pulse";
      if (animType === "swim")  return "bs-anim-swim";
      if (animType === "sway")  return "bs-anim-sway";
      if (animType === "spin")  return "bs-anim-spin";
      return "";
    };

    const renderIconCell = (ic) => {
      const isUnlocked = unlockedSet.has(ic.id);
      const isEquipped = equippedIconId === ic.id;
      const rObj = (rarities || []).find((r) => r.id === ic.rarity) || { color: "#94a3b8" };
      const bgStyle = ICON_BG_THEMES[ic.bg] || ICON_BG_THEMES.steel;
      const animClass = isUnlocked ? getAnimClass(ic.anim) : "";

      return `
        <button type="button" class="bs-sys10-icon-btn" data-icon-id="${ic.id}" data-unlocked="${isUnlocked ? "1" : "0"}"
          style="position:relative; aspect-ratio:1/1; display:flex; align-items:center; justify-content:center; padding:6px; border-radius:16px; background:${bgStyle}; border:2.5px solid ${isEquipped ? "#4ade80" : isUnlocked ? rObj.color : "rgba(148,163,184,0.25)"}; box-shadow:${isEquipped ? "0 0 16px rgba(74,222,128,0.75)" : isUnlocked && ic.rarity === "nemesis" ? "0 0 12px rgba(244,63,94,0.55)" : "none"}; opacity:${isUnlocked ? "1" : "0.42"}; cursor:pointer; overflow:hidden;">
          <canvas class="bs-sys10-icon-canvas ${animClass}" data-icon-id="${ic.id}" style="width:100%; height:100%; max-width:56px; max-height:56px; border-radius:10px; display:block;"></canvas>
          ${isEquipped ? `<span style="position:absolute; top:3px; right:3px; background:#22c55e; color:#ffffff; font-size:9px; font-weight:900; padding:1px 5px; border-radius:999px; box-shadow:0 2px 6px rgba(0,0,0,0.8);">装備</span>` : ""}
          ${!isUnlocked ? `<span style="position:absolute; bottom:3px; right:4px; font-size:12px; filter:drop-shadow(0 1px 2px #000);">🔒</span>` : ""}
        </button>
      `;
    };

    function renderPickerBody() {
      const filtered = activeCategory === "all"
        ? allIcons
        : allIcons.filter((ic) => ic.category === activeCategory);

      const limitedList = filtered.filter((ic) => ic.isLimited);
      const emblemList = filtered.filter((ic) => !ic.isLimited);

      picker.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 16px; background:#090d16; border-bottom:2px solid rgba(56,189,248,0.35); flex-shrink:0;">
          <div style="display:flex; align-items:center; gap:10px;">
            <button id="bsIconPickerCloseBtn" type="button" style="background:linear-gradient(180deg,#334155,#0f172a); border:1.5px solid #94a3b8; color:#ffffff; font-weight:900; font-size:12px; padding:7px 14px; border-radius:10px; cursor:pointer;">
              ◀ 戻る
            </button>
            <span style="font-size:16px; font-weight:900; color:#ffffff;">プレイヤーアイコン選択</span>
          </div>
          <div style="background:rgba(56,189,248,0.16); border:1.5px solid #38bdf8; border-radius:10px; padding:4px 12px; font-size:12px; font-weight:900; color:#7dd3fc;">
            開放: ${unlockedSet.size} / ${allIcons.length}
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:6px; padding:8px 14px; background:#0b1120; border-bottom:1px solid rgba(255,255,255,0.1); overflow-x:auto; flex-shrink:0;">
          ${ICON_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return `
              <button type="button" class="bs-icon-cat-tab" data-cat="${cat.id}"
                style="padding:6px 12px; border-radius:999px; font-size:11px; font-weight:900; white-space:nowrap; cursor:pointer; border:1.5px solid ${isActive ? "#38bdf8" : "rgba(148,163,184,0.3)"}; background:${isActive ? "linear-gradient(180deg,#0284c7,#0369a1)" : "#0f172a"}; color:${isActive ? "#ffffff" : "#94a3b8"};">
                ${cat.label}
              </button>
            `;
          }).join("")}
        </div>

        <div style="flex:1; overflow-y:auto; padding:14px 16px 28px; display:flex; flex-direction:column; gap:18px; max-width:860px; width:100%; margin:0 auto; box-sizing:border-box;">
          ${limitedList.length > 0 ? `
            <div>
              <div style="font-size:13px; font-weight:900; color:#facc15; margin-bottom:10px;">
                👑 キャラクター ＆ 限定アイコン
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(66px, 1fr)); gap:10px;">
                ${limitedList.map(renderIconCell).join("")}
              </div>
            </div>
          ` : ""}

          ${emblemList.length > 0 ? `
            <div style="${limitedList.length > 0 ? "border-top:1px solid rgba(255,255,255,0.12); padding-top:14px;" : ""}">
              <div style="font-size:13px; font-weight:900; color:#93c5fd; margin-bottom:10px;">
                ⚔️ エンブレムアイコン（ネメシス・自然・生き物・バトル）
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(66px, 1fr)); gap:10px;">
                ${emblemList.map(renderIconCell).join("")}
              </div>
            </div>
          ` : ""}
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

      picker.querySelectorAll(".bs-icon-cat-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          activeCategory = tab.dataset.cat;
          renderPickerBody();
        });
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
    }

    renderPickerBody();
  };
})();
