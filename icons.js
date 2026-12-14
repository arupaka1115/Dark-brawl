// ============================================================================
// icons.js - ブロスタ風「SELECT ICON」全画面システム（45種以上＋背景シーン描画）
// ============================================================================
(function installPixelIconsModule() {
  if (window._pixelIconsModuleInstalled) return;
  window._pixelIconsModuleInstalled = true;

  function injectIconAnimStyles() {
    if (document.getElementById("bsPixelIconAnimStyles")) return;
    const style = document.createElement("style");
    style.id = "bsPixelIconAnimStyles";
    style.textContent = `
      @keyframes bsIconGhostFloat {
        0%, 100% { transform: translateY(0px) scale(1); opacity: 0.94; }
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
      @keyframes bsIconBounce {
        0%, 100% { transform: translateY(0px); }
        45% { transform: translateY(-3px) scaleY(1.04); }
        80% { transform: translateY(1px) scaleY(0.96); }
      }
      .bs-anim-float  { animation: bsIconGhostFloat 2.4s ease-in-out infinite; }
      .bs-anim-pulse  { animation: bsIconPulseGlow 1.8s ease-in-out infinite; }
      .bs-anim-swim   { animation: bsIconSwim 2.2s ease-in-out infinite; }
      .bs-anim-sway   { animation: bsIconSway 2.8s ease-in-out infinite; }
      .bs-anim-spin   { animation: bsIconSpinSlow 9s linear infinite; }
      .bs-anim-bounce { animation: bsIconBounce 2.0s ease-in-out infinite; }
    `;
    document.head.appendChild(style);
  }

  // 意味のある背景シーン（空・海・森・マトリックス・集中線・桜・宇宙・氷・炎・黄金）
  const ICON_BG_SCENES = {
    // 青空＋白い雲＋太陽の光
    sky: `
      radial-gradient(circle at 80% 18%, rgba(254,240,138,0.85) 0%, rgba(254,240,138,0) 28%),
      radial-gradient(ellipse at 25% 75%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 42%),
      radial-gradient(ellipse at 75% 82%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 40%),
      linear-gradient(180deg, #0284c7 0%, #38bdf8 55%, #bae6fd 100%)
    `,
    // 深海＋水面からの光＋気泡
    ocean: `
      radial-gradient(circle at 22% 28%, rgba(186,230,253,0.45) 0%, transparent 12%),
      radial-gradient(circle at 78% 65%, rgba(186,230,253,0.35) 0%, transparent 10%),
      radial-gradient(circle at 50% 0%, rgba(56,189,248,0.65) 0%, transparent 55%),
      linear-gradient(180deg, #0369a1 0%, #0c4a6e 55%, #042f2e 100%)
    `,
    // 深い森＋木漏れ日＋木々のシルエット
    forest: `
      radial-gradient(circle at 50% 15%, rgba(134,239,172,0.5) 0%, transparent 45%),
      radial-gradient(ellipse at 15% 95%, #052e16 0%, transparent 45%),
      radial-gradient(ellipse at 85% 95%, #052e16 0%, transparent 45%),
      linear-gradient(180deg, #15803d 0%, #14532d 58%, #052e16 100%)
    `,
    // マトリックス風デジタルコード背景
    matrix: `
      repeating-linear-gradient(90deg, rgba(74,222,128,0.16) 0px, rgba(74,222,128,0.16) 2px, transparent 2px, transparent 8px),
      repeating-linear-gradient(0deg, rgba(34,197,94,0.14) 0px, rgba(34,197,94,0.14) 2px, transparent 2px, transparent 8px),
      radial-gradient(circle at 50% 50%, #064e3b 0%, #022c22 65%, #010a08 100%)
    `,
    // バトル集中線（サンバースト）
    burst: `
      repeating-conic-gradient(from 0deg at 50% 50%, rgba(250,204,21,0.38) 0deg 15deg, rgba(234,88,12,0.2) 15deg 30deg),
      radial-gradient(circle at 50% 50%, #f59e0b 0%, #9a3412 75%, #431407 100%)
    `,
    // 桜＆朝焼け富士山
    sakura: `
      radial-gradient(circle at 20% 22%, rgba(251,207,232,0.75) 0%, transparent 25%),
      radial-gradient(circle at 82% 28%, rgba(244,114,182,0.65) 0%, transparent 22%),
      linear-gradient(180deg, #f472b6 0%, #be185d 52%, #4c0519 100%)
    `,
    // 星空＆銀河
    cosmos: `
      radial-gradient(circle at 20% 25%, #ffffff 0%, transparent 4%),
      radial-gradient(circle at 80% 20%, #fde047 0%, transparent 5%),
      radial-gradient(circle at 72% 78%, #38bdf8 0%, transparent 4%),
      radial-gradient(circle at 30% 75%, #f472b6 0%, transparent 4%),
      radial-gradient(circle at 50% 45%, #4f46e5 0%, #1e1b4b 60%, #050814 100%)
    `,
    // マグマ火山
    magma: `
      radial-gradient(circle at 50% 85%, #fbbf24 0%, #ef4444 40%, #7f1d1d 75%, #1c1917 100%)
    `,
    // 氷河クリスタル
    ice: `
      linear-gradient(135deg, rgba(255,255,255,0.4) 0%, transparent 35%, rgba(255,255,255,0.25) 50%, transparent 70%),
      linear-gradient(180deg, #7dd3fc 0%, #0284c7 60%, #0c4a6e 100%)
    `,
    // 闇夜のネメシス
    abyss: `
      radial-gradient(circle at 50% 50%, #be123c 0%, #4c0519 48%, #090d16 100%)
    `
  };

  // カテゴリー定義
  const ICON_CATEGORIES = [
    { id: "all",     label: "すべて" },
    { id: "limited", label: "👑 限定・キャラ" },
    { id: "battle",  label: "⚔️ バトル・メカ" },
    { id: "nature",  label: "🌲 森・空・季節" },
    { id: "sea",     label: "🐟 海・生き物" },
    { id: "food",    label: "🍜 フード・雑貨" },
    { id: "mystic",  label: "👻 幻想・ネメシス" }
  ];

  // 大幅増量！46種類の意味あるドット絵アイコン
  const MEANINGFUL_EMBLEM_ICONS = [
    // --- ⚔️ バトル・メカ（10種） ---
    { id: "px_sword", category: "battle", rarity: "common", bg: "burst", anim: "", name: "ブレイブソード", palette: { W: "#ffffff", S: "#cbd5e1", D: "#64748b", G: "#f59e0b", Y: "#fde047", H: "#78350f" }, grid: [".........WS.","........WDS.",".......WDS..","......WDS...",".....WDS....","..Y.WDS.....","...GDS......","..HGD.......",".HH.Y.......",".H..........","............","............"] },
    { id: "px_shield", category: "battle", rarity: "common", bg: "burst", anim: "", name: "アイアンシールド", palette: { G: "#f59e0b", Y: "#fde047", B: "#334155", S: "#94a3b8", D: "#78350f" }, grid: ["............","..YYYYYYYY..","..YSSSSSSG..","..YSBBBBBG..","..YSBBYBBG..","..YSBBBBBG..","...GBBBBD...","....GBBD....",".....GD.....","............","............","............"] },
    { id: "px_target", category: "battle", rarity: "common", bg: "sky", anim: "pulse", name: "スナイプ照準", palette: { R: "#ef4444", W: "#ffffff", S: "#94a3b8" }, grid: [".....RR.....","....R..R....","..RR.RR.RR..",".R...RR...R.","R..RRRRRR..R","RRRR.WW.RRRR","R..RRRRRR..R",".R...RR...R.","..RR.RR.RR..","....R..R....",".....RR.....","............"] },
    { id: "px_bomb", category: "battle", rarity: "common", bg: "magma", anim: "bounce", name: "タイムボム", palette: { K: "#1e293b", S: "#64748b", W: "#ffffff", Y: "#fde047", R: "#ef4444" }, grid: [".......YR...","......Y.....",".....SS.....","....KKKK....","...KWKKKK...","..KWKKKKKK..","..KKKKKKKK..","..KKKKKKKK..","...KKKKKK...","....KKKK....","............","............"] },
    { id: "px_shuriken", category: "battle", rarity: "uncommon", bg: "sky", anim: "spin", name: "シャドウ手裏剣", palette: { W: "#f8fafc", S: "#94a3b8", D: "#334155", G: "#4ade80" }, grid: [".....WW.....",".....SD.....","....WWDD....",".WWWWGDSSSS.",".DDDDGSDDDD.","....DDWW....",".....DS.....",".....DD.....","............","............","............","............"] },
    { id: "px_mecha_bot", category: "battle", rarity: "rare", bg: "burst", anim: "bounce", name: "サイバーロボ", palette: { S: "#cbd5e1", D: "#475569", R: "#ef4444", Y: "#fde047", B: "#38bdf8" }, grid: [".....RR.....","....DDDD....","...SSSSSS...","..SSRRRRSS..","..SSRWWRSS..","..SSSSSSSS..","...BBBBBB...","..DDSSSSDD..","............","............","............","............"] },
    { id: "px_cannon", category: "battle", rarity: "rare", bg: "sky", anim: "pulse", name: "ロケットランチャー", palette: { C: "#14b8a6", L: "#5eead4", R: "#ef4444", Y: "#fde047", K: "#1e293b" }, grid: [".......RR...","......RYYR..","....CCRRRR..","...CLLCCRR..","..CLLWCCC...",".CCLLCCC....",".CKKCCC.....","..KK........","............","............","............","............"] },
    { id: "px_twin_blades", category: "battle", rarity: "epic", bg: "ice", anim: "pulse", name: "クロスツインブレード", palette: { W: "#ffffff", C: "#38bdf8", B: "#0284c7", G: "#facc15" }, grid: [".W........W.",".CW......WC.","..CW....WC..","...CW..WC...","....CWWC....","....GWWG....","...GC..CG...","..GC....CG..",".G........G.","............","............","............"] },
    { id: "px_crown", category: "battle", rarity: "legendary", bg: "burst", anim: "pulse", name: "ロイヤルクラウン", palette: { W: "#fef9c3", Y: "#facc15", O: "#d97706", R: "#ef4444", B: "#38bdf8" }, grid: ["............","..W..WW..W..","..YY.YY.YY..","..YYYYYYYY..","..YRYBYYRY..","..YYYYYYYY..","..OOOOOOOO..","............","............","............","............","............"] },
    { id: "px_trophy", category: "battle", rarity: "legendary", bg: "burst", anim: "pulse", name: "チャンピオントロフィー", palette: { W: "#ffffff", L: "#fef08a", Y: "#facc15", O: "#b45309" }, grid: ["..WYYYYYYY..",".WLYYYYYYLO.",".WLYYYYYYLO.","..YYYYYYYO..","...YYYYYO...","....YYYO....",".....YO.....","...OOOOOO...","............","............","............","............"] },

    // --- 🌲 森・空・季節（10種） ---
    { id: "px_forest_tree", category: "nature", rarity: "common", bg: "forest", anim: "sway", name: "森の大樹", palette: { G: "#15803d", M: "#22c55e", L: "#86efac", B: "#78350f", D: "#451a03" }, grid: ["....MMMM....","...MLLLLW...","..MLLLLMMM..",".MMLLLLMMMM.",".MMMMMMMMMM.","..GGGGGGGG..","....BBBB....","....BDDB....","...BBDDDB...","............","............","............"] },
    { id: "px_leaf", category: "nature", rarity: "uncommon", bg: "forest", anim: "sway", name: "ヒールリーフ", palette: { G: "#16a34a", M: "#4ade80", L: "#bbf7d0", D: "#14532d" }, grid: ["............","......MMM...",".....MLLM...","....MLLM....","...MDLM.....","..MDDM..MM..","..MD...MLLM.","..G...MDLM..","..G..MDDM...","..D.........","............","............"] },
    { id: "px_mushroom", category: "nature", rarity: "uncommon", bg: "forest", anim: "bounce", name: "森のキノコ", palette: { R: "#ef4444", W: "#ffffff", C: "#fef3c7", S: "#d97706" }, grid: ["....RRRR....","..RRWRRWRR..",".RRRRRRRRRR.",".RWRRRRRWRR.","..RRRRRRRR..","....CCCC....","....CSSC....","....CCCC....","............","............","............","............"] },
    { id: "px_fuji", category: "nature", rarity: "rare", bg: "sakura", anim: "pulse", name: "サクラ富士山", palette: { W: "#ffffff", B: "#0284c7", L: "#38bdf8", P: "#f472b6", E: "#0f172a" }, grid: [".....WW.....","....WWWW....","...WWLLWW...","..BBLLLLBB..",".BBBLEELBBB.","BBBBLLLLBBBB","PPPPBBBBPPPP","............","............","............","............","............"] },
    { id: "px_sakura", category: "nature", rarity: "rare", bg: "sakura", anim: "sway", name: "桜花エンブレム", palette: { P: "#f472b6", L: "#fbcfe8", W: "#ffffff", Y: "#facc15" }, grid: ["..PP....PP..",".PLLP..PLLP.",".PLLLPPLLLP.","..PLLWWLLP..","...PWYYWP...","..PLLWWLLP..",".PLLLPPLLLP.",".PLLP..PLLP.","..PP....PP..","............","............","............"] },
    { id: "px_snowman", category: "nature", rarity: "rare", bg: "ice", anim: "sway", name: "マフラー雪だるま", palette: { W: "#ffffff", L: "#e0f2fe", R: "#ef4444", E: "#0f172a", P: "#a855f7" }, grid: ["....PPPP....","...PPPPPP...","...WWWWWW...","..WWEWWEWW..","..WWWWWWWW..","...RRRRRR...","..WWWWWWWW..","..WWWWWWWW..","............","............","............","............"] },
    { id: "px_mitten", category: "nature", rarity: "uncommon", bg: "ice", anim: "sway", name: "スノーミトン", palette: { B: "#0284c7", L: "#38bdf8", W: "#ffffff" }, grid: ["....LLLL....","...LLLLLL...","..LLWLLWLL..",".BBLLLLLLBB.",".BBLLWWLLBB.","..BBBBBBBB..","...WWWWWW...","............","............","............","............","............"] },
    { id: "px_bolt", category: "nature", rarity: "uncommon", bg: "sky", anim: "pulse", name: "ライトニング", palette: { W: "#ffffff", Y: "#fde047", O: "#f59e0b", B: "#38bdf8" }, grid: ["......WW....",".....WYY....","....WYY.....","...WYYYYO...","..WYYYYYO...",".....YYO....","....YYO.....","...YYO......","..YO........","............","............","............"] },
    { id: "px_flame", category: "nature", rarity: "rare", bg: "magma", anim: "pulse", name: "ブレイズフレイム", palette: { P: "#a855f7", R: "#ef4444", O: "#f97316", Y: "#fde047", W: "#ffffff" }, grid: [".....P......","....RRR.....","...PRORP....","..PROOORP...","..PROYORP...",".PROYYWORP..",".PROYYWORP..","..ROYYORR...","...RRRRR....","............","............","............"] },
    { id: "px_ice", category: "nature", rarity: "rare", bg: "ice", anim: "pulse", name: "ダイヤクリスタル", palette: { W: "#ffffff", L: "#bae6fd", C: "#38bdf8", B: "#0284c7" }, grid: [".....WW.....","....WLLW....","...WLLCCW...","..WLLCCCCB..",".WLLCCCCCCB.","..CLCCCCCCB.","...CLCCCCB..","....CLCCB...",".....CB.....","............","............","............"] },

    // --- 🐟 海・生き物（8種） ---
    { id: "px_fish", category: "sea", rarity: "common", bg: "ocean", anim: "swim", name: "熱帯フィッシュ", palette: { O: "#fb923c", Y: "#fde047", W: "#ffffff", E: "#0f172a", B: "#38bdf8" }, grid: ["............","....OOOO....","..OOYYYYOO..",".OOYYWEYYOO.","OOYYYYYYYYOO",".OOYYYYYYOO.","..OOYYYYOO..","....OOOO....","..B......B..","............","............","............"] },
    { id: "px_whale", category: "sea", rarity: "rare", bg: "ocean", anim: "swim", name: "ディープホエール", palette: { B: "#0284c7", L: "#38bdf8", W: "#ffffff", E: "#0f172a" }, grid: ["....W..W....",".....WW.....","...BBBBBB...","..BLLLLLLB..",".BLLLLLLLLB.","BLLLLLELLLB.","BWWWWWWWWWB.",".BBBBBBBBB..","............","............","............","............"] },
    { id: "px_octopus", category: "sea", rarity: "epic", bg: "ocean", anim: "float", name: "深海オクトパス", palette: { R: "#fb7185", L: "#fecdd3", W: "#ffffff", E: "#1e1b4b" }, grid: ["....RRRR....","...RLLLLR...","..RLLLLLLR..","..RLELRELR..","..RLLLLLLR..","...RRRRRR...","..RR.RR.RR..",".RR..RR..RR.","............","............","............","............"] },
    { id: "px_snork_slime", category: "sea", rarity: "rare", bg: "ocean", anim: "bounce", name: "シュノーケルスライム", palette: { G: "#22c55e", L: "#86efac", B: "#38bdf8", W: "#ffffff", Y: "#fde047" }, grid: [".........YY.","....GGGG.Y..","...GLLLLGY..","..GBBWWBBG..","..GBBWWBBG..","..GGGGGGGG..",".GGGGGGGGGG.",".GGGGGGGGGG.","............","............","............","............"] },
    { id: "px_slime", category: "sea", rarity: "uncommon", bg: "forest", anim: "bounce", name: "森のスライム", palette: { B: "#0284c7", M: "#38bdf8", L: "#bae6fd", W: "#ffffff", E: "#0f172a" }, grid: ["............","....MMMM....","...MLLLLW...","..MLLLLLLM..","..MLMLMLMM..","..MLEMELMM..","..MLEMELMM..","..MMMMMMMM..",".BMMMMMMMMB.",".BBBBBBBBBB.","............","............"] },
    { id: "px_caterpillar", category: "sea", rarity: "uncommon", bg: "forest", anim: "bounce", name: "ハートのイモムシ", palette: { P: "#f472b6", G: "#84cc16", L: "#bef264", Y: "#fde047", E: "#0f172a" }, grid: ["....P..P....",".....PP.....","...GGGGGG...","..GLLLLLLG..","..GLELLELG..","..GYYYYYYG..","..GYYYYYYG..","...GGGGGG...","............","............","............","............"] },
    { id: "px_wing", category: "sea", rarity: "rare", bg: "sky", anim: "float", name: "スカイフェザー", palette: { W: "#ffffff", L: "#e0f2fe", B: "#38bdf8", D: "#0369a1" }, grid: [".......WWW..",".....WWLLW..","....WLLBBW..","...WLLBBD...","..WLLBBD....","..WLBBD.....","..WBBD......","..WBD.......","..D.........","............","............","............"] },
    { id: "px_dragon", category: "sea", rarity: "legendary", bg: "magma", anim: "pulse", name: "ブレイズドラゴン", palette: { W: "#ffffff", Y: "#fde047", O: "#ea580c", R: "#dc2626" }, grid: ["...YY..YY...","..YYYYYYYY..","..YWWYYWWY..","..YYYYYYYY..","...YOOOOY...","..YYRRRRYY..",".YYYRRRRYYY.","..YY....YY..","............","............","............","............"] },

    // --- 🍜 フード・雑貨（7種） ---
    { id: "px_nikuman", category: "food", rarity: "uncommon", bg: "sakura", anim: "bounce", name: "ほっかほか肉まん", palette: { W: "#ffffff", L: "#fef3c7", P: "#fb7185", E: "#0f172a" }, grid: [".....WW.....","...WWWWWW...","..WWWWWWWW..",".WWWWWWWWWW.",".WWEWWWWWEW.",".WWPWWWWPWW.",".LLLLLLLLLL.","..LLLLLLLL..","............","............","............","............"] },
    { id: "px_candy", category: "food", rarity: "uncommon", bg: "sakura", anim: "sway", name: "ポップキャンディ", palette: { P: "#f472b6", Y: "#fde047", O: "#fb923c", E: "#0f172a" }, grid: ["............",".PP.YYYY.PP.","PPYYYYYYYYPP",".PPYEYYEYPP.","PPYYYYYYYYPP",".PP.YYYY.PP.","............","............","............","............","............","............"] },
    { id: "px_ginger", category: "food", rarity: "rare", bg: "forest", anim: "sway", name: "ジンジャーマン", palette: { B: "#b45309", L: "#d97706", W: "#ffffff", R: "#ef4444", Y: "#fde047" }, grid: ["....BBBB....","...BWBWBW...","....BBBB....",".BBBBYYBBBB.","..BBBBBBBB..","...BB..BB...","..BB....BB..","............","............","............","............","............"] },
    { id: "px_ramen_neon", category: "food", rarity: "epic", bg: "cosmos", anim: "pulse", name: "ネオンラーメン猫", palette: { Y: "#fde047", W: "#ffffff", R: "#ef4444", C: "#22d3ee" }, grid: ["..Y......Y..",".YYY....YYY.",".YYYYYYYYYY.",".YWYYYYYWYY.",".YYYYYYYYYY.","..CCCCCCCC..","...CCCCCC...","............","............","............","............","............"] },
    { id: "px_potion", category: "food", rarity: "uncommon", bg: "forest", anim: "float", name: "ライフポーション", palette: { W: "#92400e", Y: "#fbbf24", C: "#e2e8f0", G: "#22c55e", L: "#bbf7d0", D: "#15803d" }, grid: [".....WW.....",".....YY.....","....CCCC....","...CGGGG...","..CGLGGGG...","..CGLGGGG...","..CGGGGGD...","..CGGGGDD...","...CCCCCD...","............","............","............"] },
    { id: "px_star_happy", category: "food", rarity: "rare", bg: "sky", anim: "pulse", name: "スマイルスター", palette: { Y: "#fde047", O: "#f59e0b", W: "#ffffff", E: "#0f172a" }, grid: [".....YY.....","....WYYO....","..YYYYYYYY..",".YYYYYYYYYY.","..YYEYYEYY..","...YYYYYY...","..YYO..OYY..",".YO......OY.","............","............","............","............"] },
    { id: "px_kokeshi", category: "food", rarity: "epic", bg: "forest", anim: "sway", name: "和風こけしドール", palette: { K: "#0f172a", W: "#ffffff", R: "#ef4444", G: "#22c55e", E: "#0f172a" }, grid: ["....KKKK....","...KKKKKK...","..KKWWWWKK..","..KWEWWEWK..","...WWWWWW...","...RRRRRR...","..RRGGGGRR..","..RRRRRRRR..","............","............","............","............"] },

    // --- 👻 幻想・ネメシス（11種：ネメシスレアもここにしっかり収録） ---
    { id: "px_matrix_skull", category: "mystic", rarity: "rare", bg: "matrix", anim: "pulse", name: "ハッカー・スカル", palette: { W: "#ffffff", G: "#4ade80", D: "#15803d" }, grid: ["....WWWW....","...WWWWWW...","..WWWWWWWW..","..WGGGGGGW..","..WGDWWGDW..","...WWWWWW...","....W..W....","............","............","............","............","............"] },
    { id: "px_witch_hat", category: "mystic", rarity: "epic", bg: "cosmos", anim: "float", name: "ウィッチハット", palette: { P: "#9333ea", L: "#c084fc", Y: "#fde047", W: "#ffffff" }, grid: ["......PP....",".....PPPP...","....PPPPPP..","...PPPPPPPP.","..PPPPYYPPPP",".PPPPWWWWPPPP","PPPPPPPPPPPP","............","............","............","............","............"] },
    { id: "px_coffin", category: "mystic", rarity: "epic", bg: "abyss", anim: "float", name: "ゴシック棺桶", palette: { K: "#1e293b", S: "#94a3b8", W: "#ffffff", R: "#f43f5e" }, grid: ["....SSSS....","...SKKKKS...","..SKKWWKKS..","..SKWWWWKS..","..SKKWWKKS..","...SKWWKS...","...SKKKKS...","....SSSS....","............","............","............","............"] },
    { id: "px_orb", category: "mystic", rarity: "epic", bg: "cosmos", anim: "pulse", name: "ミスティックオーブ", palette: { W: "#ffffff", L: "#f3e8ff", P: "#a855f7", D: "#581c87", G: "#facc15" }, grid: ["............","....PPPP....","...PWLLPP...","..PWLLPPPP..","..PWLPPPPD..","..PPPPPPDD..","...PPPPDD...","...GGGGGG...","............","............","............","............"] },
    { id: "px_ghost", category: "mystic", rarity: "epic", bg: "cosmos", anim: "float", name: "ふわっとゴースト", palette: { P: "#c084fc", L: "#f3e8ff", W: "#ffffff", E: "#1e1b4b", R: "#f43f5e" }, grid: ["....PPPP....","...PWWWWP...","..PWWWWWWP..","..PWERERWP..","..PWWWWWWP..","..PWWWWWWP..","..PWWWWWWP..","..PW.WW.WP..","............","............","............","............"] },
    { id: "px_skull", category: "mystic", rarity: "mythic", bg: "abyss", anim: "float", name: "クリムゾンスカル", palette: { W: "#ffffff", L: "#ffe4e6", R: "#f43f5e", D: "#881337" }, grid: ["....WWWW....","...WLLLLW...","..WLLLLLLW..","..WLRRWRRW..","..WLRRWRRW..","...WLLLLW...","...DWDDWD...","....DDDD....","............","............","............","............"] },
    { id: "px_heart", category: "mystic", rarity: "mythic", bg: "sakura", anim: "pulse", name: "イモータルハート", palette: { W: "#ffffff", L: "#fecdd3", R: "#f43f5e", D: "#9f1239" }, grid: ["............","..RRR..RRR..",".RWLRRRRRRR.",".WLLRRRRRRD.",".RRRRRRRRRD.","..RRRRRRRD..","...RRRRRD...","....RRRD....",".....RD.....","............","............","............"] },
    { id: "px_galaxy", category: "mystic", rarity: "ultimate", bg: "cosmos", anim: "spin", name: "コズミックノヴァ", palette: { W: "#ffffff", C: "#22d3ee", P: "#c084fc", B: "#1d4ed8" }, grid: [".....CC.....","...CPWWPC...","..CPWWWWPC..",".CPWWBBWWPC.",".CWWBBBBWWC.",".CPWWBBWWPC.","..CPWWWWPC..","...CPWWPC...",".....CC.....","............","............","............"] },
    { id: "px_dark_star", category: "mystic", rarity: "nemesis", bg: "abyss", anim: "pulse", name: "覇王星（ネメシス）", palette: { N: "#1e1b4b", B: "#3b82f6", R: "#f43f5e", W: "#ffffff", Y: "#fde047" }, grid: [".....RR.....","....RWWB....","...RWYWWB...",".RRRRWWBBBB.","..RRRWWBBB..","...RWWWWB...","..RR....BB..",".R........B.","............","............","............","............"] },
    { id: "px_nemesis_eye", category: "mystic", rarity: "nemesis", bg: "abyss", anim: "float", name: "深淵眼（ネメシス）", palette: { K: "#090d16", P: "#9333ea", R: "#f43f5e", W: "#ffffff", Y: "#fde047" }, grid: ["...PPPPPP...","..PKKKKKKP..",".PKRRRRRRKP.",".PKRRYWRRKP.",".PKRRRRRRKP.","..PKKKKKKP..","...PPPPPP...","............","............","............","............","............"] },
    { id: "px_admin_crest", category: "mystic", rarity: "nemesis", bg: "burst", anim: "pulse", name: "神域の紋章（ネメシス）", palette: { G: "#facc15", W: "#ffffff", P: "#a855f7", C: "#22d3ee" }, grid: [".....WW.....","....WGGW....","..CCWGGWCC..",".CPPPWWPPPC.","WGGWWWWWWGGW",".CPPPWWPPPC.","..CCWGGWCC..","....WGGW....",".....WW.....","............","............","............"] }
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
        bg: "sky",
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

  window.getAllPixelIconsList = function() {
    const charIcons = buildCharLimitedIcons();
    return [...charIcons, ...MEANINGFUL_EMBLEM_ICONS];
  };

  window.getGachaOnlyPixelIconsList = function() {
    return [...MEANINGFUL_EMBLEM_ICONS];
  };

  // 全画面 SELECT ICON モーダル（ブロスタ風ブルー背景＋カテゴリー＋多彩背景シーン＋アニメ対応）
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

    // ブロスタ「SELECT ICON」風のロイヤルブルー背景
    picker.style.cssText = "position:fixed; inset:0; z-index:10090; display:flex; flex-direction:column; background:radial-gradient(circle at 50% 25%, #0284c7 0%, #0369a1 45%, #0c4a6e 100%); color:#ffffff; font-family:inherit;";

    const getAnimClass = (animType) => {
      if (animType === "float")  return "bs-anim-float";
      if (animType === "pulse")  return "bs-anim-pulse";
      if (animType === "swim")   return "bs-anim-swim";
      if (animType === "sway")   return "bs-anim-sway";
      if (animType === "spin")   return "bs-anim-spin";
      if (animType === "bounce") return "bs-anim-bounce";
      return "";
    };

    const renderIconCell = (ic) => {
      const isUnlocked = unlockedSet.has(ic.id);
      const isEquipped = equippedIconId === ic.id;
      const rObj = (rarities || []).find((r) => r.id === ic.rarity) || { color: "#0f172a" };
      const bgStyle = ICON_BG_SCENES[ic.bg] || ICON_BG_SCENES.sky;
      const animClass = isUnlocked ? getAnimClass(ic.anim) : "";

      return `
        <button type="button" class="bs-sys10-icon-btn" data-icon-id="${ic.id}" data-unlocked="${isUnlocked ? "1" : "0"}"
          style="position:relative; aspect-ratio:1/1; display:flex; align-items:center; justify-content:center; padding:5px; border-radius:12px; background:${bgStyle}; border:3px solid ${isEquipped ? "#4ade80" : isUnlocked ? "#090d16" : "rgba(15,23,42,0.5)"}; outline:${isEquipped ? "2.5px solid #ffffff" : isUnlocked && ic.rarity === "nemesis" ? "2px solid #f43f5e" : "none"}; box-shadow:${isEquipped ? "0 0 18px rgba(74,222,128,0.95)" : "0 4px 0 rgba(0,0,0,0.45)"}; opacity:${isUnlocked ? "1" : "0.45"}; cursor:pointer; overflow:hidden;">
          <canvas class="bs-sys10-icon-canvas ${animClass}" data-icon-id="${ic.id}" style="width:100%; height:100%; max-width:60px; max-height:60px; border-radius:8px; display:block;"></canvas>
          ${isEquipped ? `<span style="position:absolute; top:2px; right:2px; background:#22c55e; color:#ffffff; font-size:9px; font-weight:900; padding:1px 5px; border-radius:6px; border:1px solid #052e16; box-shadow:0 2px 4px rgba(0,0,0,0.8);">✔</span>` : ""}
          ${!isUnlocked ? `<span style="position:absolute; bottom:2px; right:3px; font-size:12px; filter:drop-shadow(0 1px 2px #000);">🔒</span>` : ""}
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
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:rgba(8,47,73,0.72); border-bottom:2px solid rgba(255,255,255,0.22); flex-shrink:0;">
          <button id="bsIconPickerCloseBtn" type="button" style="background:linear-gradient(180deg,#475569,#1e293b); border:2px solid #0f172a; box-shadow:0 3px 0 #0f172a; color:#ffffff; font-weight:900; font-size:14px; padding:6px 14px; border-radius:10px; cursor:pointer;">
            ◀
          </button>
          <div style="font-size:19px; font-weight:900; color:#ffffff; letter-spacing:0.06em; text-shadow:0 3px 0 #090d16, -1px -1px 0 #090d16, 1px -1px 0 #090d16, -1px 1px 0 #090d16, 1px 1px 0 #090d16;">
            SELECT ICON
          </div>
          <div style="background:#0f172a; border:2px solid #38bdf8; border-radius:10px; padding:4px 10px; font-size:11px; font-weight:900; color:#7dd3fc;">
            ${unlockedSet.size} / ${allIcons.length}
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:6px; padding:8px 12px; background:rgba(9,13,22,0.55); border-bottom:1.5px solid rgba(255,255,255,0.16); overflow-x:auto; flex-shrink:0;">
          ${ICON_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return `
              <button type="button" class="bs-icon-cat-tab" data-cat="${cat.id}"
                style="padding:6px 12px; border-radius:10px; font-size:11px; font-weight:900; white-space:nowrap; cursor:pointer; border:2px solid #090d16; box-shadow:0 2px 0 #090d16; background:${isActive ? "linear-gradient(180deg,#facc15,#eab308)" : "linear-gradient(180deg,#1e293b,#0f172a)"}; color:${isActive ? "#090d16" : "#ffffff"};">
                ${cat.label}
              </button>
            `;
          }).join("")}
        </div>

        <div style="flex:1; overflow-y:auto; padding:12px 14px 28px; display:flex; flex-direction:column; gap:14px; max-width:860px; width:100%; margin:0 auto; box-sizing:border-box;">
          ${limitedList.length > 0 ? `
            <div style="background:rgba(9,13,22,0.45); border:2.5px solid #090d16; border-radius:14px; padding:10px;">
              <div style="font-size:12px; font-weight:900; color:#fde047; text-shadow:0 2px 0 #090d16; margin-bottom:8px;">
                👑 キャラクター ＆ 限定アイコン
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(64px, 1fr)); gap:8px;">
                ${limitedList.map(renderIconCell).join("")}
              </div>
            </div>
          ` : ""}

          ${emblemList.length > 0 ? `
            <div style="background:rgba(9,13,22,0.45); border:2.5px solid #090d16; border-radius:14px; padding:10px;">
              <div style="font-size:12px; font-weight:900; color:#ffffff; text-shadow:0 2px 0 #090d16; margin-bottom:8px;">
                ⚔️ エンブレムアイコン
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(64px, 1fr)); gap:8px;">
                ${emblemList.map(renderIconCell).join("")}
              </div>
            </div>
          ` : ""}
        </div>
      `;

      picker.querySelectorAll(".bs-sys10-icon-canvas").forEach((cvs) => {
        if (typeof renderIconFn === "function") {
          renderIconFn(cvs, cvs.dataset.iconId, 56);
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
