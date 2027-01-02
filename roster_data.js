// ============================================================================
// roster_data.js - 8カテゴリー定義 ＆ キャラクターロスターデータ
// ============================================================================

const CATEGORIES = [
    { id: "all", name: "すべて", badgeClass: "bg-slate-700/40 text-slate-200 border-slate-500/50" },
    { id: "supporter", name: "サポーター", badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
    { id: "speeder", name: "スピーダー", badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" },
    { id: "attack_dealer", name: "アタックディーラー", badgeClass: "bg-orange-500/20 text-orange-300 border-orange-500/40" },
    { id: "sniper", name: "スナイパー", badgeClass: "bg-lime-500/20 text-lime-300 border-lime-500/40" },
    { id: "thrower", name: "スロワー", badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
    { id: "heavy", name: "ヘビー", badgeClass: "bg-blue-500/20 text-blue-300 border-blue-500/40" },
    { id: "controller", name: "コントローラー", badgeClass: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
    { id: "killer", name: "キラー", badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40" }
];

const BRAWLER_ROSTER = [
    {
        id: "blaze",
        name: "ブレイズ",
        enName: "BLAZE",
        category: "attack_dealer",
        playable: true,
        themeColor: "amber",
        tagline: "王族の骸骨王",
        attackName: "ソウルアストラル",
        attackDesc: "王族に代々伝わる320ダメージの火球を3つ発射する魔法",
        ultName: "ファントムダート",
        ultDesc: "炎の風で前へ移動しながら軌道上の敵に1280ダメージを与える",
        stats: {
            hp: 7600,
            speed: "普通",
            reload: "早い",
            bulletSpeed: "普通",
            range: "中射程",
            ultCharge: "1発 9%(計27%)",
            power: "320 × 3発 (計960)",
            ultPower: "1280 ダメージ + 前方ダッシュ　+当たった敵1人ごとに14%チャージ"
        },
        svgLarge: `
            <svg viewBox="0 0 80 80" class="w-16 h-16 sm:w-20 sm:h-20">
                <ellipse cx="40" cy="70" rx="22" ry="6" fill="rgba(0,0,0,0.6)"/>
                <path d="M16 66 Q18 38 26 32 L54 32 Q62 38 64 66 Q50 61 40 66 Q30 61 16 66 Z" fill="#dc2626" stroke="#991b1b" stroke-width="2"/>
                <path d="M24 34 L56 34 L50 62 L30 62 Z" fill="#b91c1c"/>
                <rect x="33" y="36" width="14" height="16" rx="4" fill="#e2e8f0"/>
                <circle cx="40" cy="27" r="13" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
                <rect x="33" y="34" width="14" height="7" rx="2.5" fill="#f1f5f9"/>
                <circle cx="35" cy="26" r="3.2" fill="#1e293b"/>
                <circle cx="45" cy="26" r="3.2" fill="#1e293b"/>
                <circle cx="35" cy="26" r="1.8" fill="#ef4444"/>
                <circle cx="45" cy="26" r="1.8" fill="#ef4444"/>
                <polygon points="27,16 30,6 35,12 40,4 45,12 50,6 53,16" fill="#facc15" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>
            </svg>
        `,
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <path d="M8 34 L12 18 L28 18 L32 34 Z" fill="#dc2626"/>
                <polygon points="13,12 15,6 20,10 25,6 27,12" fill="#facc15" stroke="#ca8a04" stroke-width="1"/>
                <circle cx="20" cy="18" r="7" fill="#f1f5f9"/>
                <circle cx="17.5" cy="17.5" r="1.8" fill="#ef4444"/>
                <circle cx="22.5" cy="17.5" r="1.8" fill="#ef4444"/>
            </svg>
        `
    },
    {
        id: "viper",
        name: "ヴァイパー",
        enName: "VIPER",
        category: "sniper",
        playable: true,
        themeColor: "pink",
        tagline: "超銀河系アイドルスナイパー",
        attackName: "ラブリー・スナイプ",
        attackDesc: "1320ダメージ単発一発を発射！",
        ultName: "ハートブレイク・キャノン",
        ultDesc: "2320の特大エネルギー弾を放つ必殺の一撃！",
        stats: {
            hp: 8200,
            speed: "普通",
            reload: "極遅",
            bulletSpeed: "超高速",
            range: "長射程",
            ultCharge: "1発 25%",
            power: "1320 × 1発",
            ultPower: "2320 ダメージ"
        },
        svgLarge: `
            <svg viewBox="0 0 80 80" class="w-16 h-16 sm:w-20 sm:h-20">
                <ellipse cx="40" cy="70" rx="20" ry="5" fill="rgba(0,0,0,0.6)"/>
                <path d="M22 26 Q10 38 14 58 Q20 55 24 42 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.5"/>
                <path d="M58 26 Q70 38 66 58 Q60 55 56 42 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.5"/>
                <polygon points="21,23 15,19 17,27" fill="#fb7185"/>
                <polygon points="59,23 65,19 63,27" fill="#fb7185"/>
                <path d="M26 65 L31 38 L49 38 L54 65 Z" fill="#831843" stroke="#f472b6" stroke-width="1.5"/>
                <circle cx="40" cy="27" r="13" fill="#ffe4e6"/>
                <path d="M26 27 Q26 12 40 12 Q54 12 54 27 Q48 21 40 24 Q32 21 26 27 Z" fill="#f472b6"/>
                <ellipse cx="35" cy="28" rx="2.4" ry="3" fill="#be185d"/>
                <ellipse cx="45" cy="28" rx="2.4" ry="3" fill="#be185d"/>
                <circle cx="34.3" cy="27" r="1" fill="#ffffff"/>
                <circle cx="44.3" cy="27" r="1" fill="#ffffff"/>
                <ellipse cx="31.5" cy="31" rx="2" ry="1.1" fill="#fda4af"/>
                <ellipse cx="48.5" cy="31" rx="2" ry="1.1" fill="#fda4af"/>
                <rect x="14" y="46" width="52" height="4.5" rx="2" fill="#334155" stroke="#f472b6" stroke-width="1"/>
                <circle cx="66" cy="48" r="3" fill="#f472b6"/>
            </svg>
        `,
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <path d="M10 15 Q4 22 7 33 Q11 31 13 23 Z" fill="#f472b6"/>
                <path d="M30 15 Q36 22 33 33 Q29 31 27 23 Z" fill="#f472b6"/>
                <path d="M13 34 L16 21 L24 21 L27 34 Z" fill="#9d174d"/>
                <circle cx="20" cy="16" r="7.5" fill="#ffe4e6"/>
                <path d="M12 16 Q12 7 20 7 Q28 7 28 16 Q24 12 20 14 Q16 12 12 16 Z" fill="#f472b6"/>
                <circle cx="17.5" cy="16.5" r="1.5" fill="#be185d"/>
                <circle cx="22.5" cy="16.5" r="1.5" fill="#be185d"/>
            </svg>
        `
    },
    {
        id: "titan",
        name: "タイタン",
        enName: "TITAN",
        category: "heavy",
        playable: true,
        themeColor: "purple",
        tagline: "古代より眠る魔王直結の破壊兵器",
        attackName: "ペンタ・ショック",
        attackDesc: "横に並んだ各220ダメージの球を5つ発射。",
        ultName: "タイタン・ノヴァ",
        ultDesc: "周囲の敵を衝撃波で大きく吹き飛ばしながら650ダメージを与え、自身のHPを2800回復する！",
        stats: {
            hp: 13200,
            speed: "遅い",
            reload: "普通",
            bulletSpeed: "遅い",
            range: "中距離",
            ultCharge: "1発 4%",
            power: "220 × 5発 (計1100)",
            ultPower: "HP 2800 回復 + 周囲吹き飛ばし"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <polygon points="20,2 17,8 23,8" fill="#d8cce8"/>
                <polygon points="14,8 26,8 29,14 25,18 15,18 11,14" fill="#2d2640" stroke="#130f1d" stroke-width="1"/>
                <rect x="14.5" y="12" width="11" height="2.6" fill="#e2d6f3"/>
                <polygon points="7,14 4,17 9,19" fill="#d8cce8"/>
                <polygon points="33,14 36,17 31,19" fill="#d8cce8"/>
                <polygon points="5,18 12,17 12,26 4,24" fill="#64587c"/>
                <polygon points="35,18 28,17 28,26 36,24" fill="#64587c"/>
                <polygon points="11,18 29,18 26,29 14,29" fill="#1e192b"/>
                <polygon points="20,21 24,23.5 20,26 16,23.5" fill="#d8cce8"/>
                <rect x="13" y="29" width="5.5" height="8" fill="#1e192b"/>
                <rect x="21.5" y="29" width="5.5" height="8" fill="#1e192b"/>
            </svg>
        `
    },
    {
        id: "saital",
        name: "サイタル",
        enName: "SAITAL",
        category: "supporter",
        playable: true,
        themeColor: "emerald",
        tagline: "100万年続くエルフ家の最後の末裔",
        attackName: "ヒール・レイ",
        attackDesc: "時間差で3発の貫通弾を発射！170ダメ/味方100回復を与える外側2発と520ダメ/味方300回復を与える高速な真ん中弾。",
        ultName: "サンクチュアリ・ヒール",
        ultDesc: "周囲の広い範囲内にいる味方全員(自身含む)のHPを2800回復する！",
        stats: {
            hp: 8200,
            speed: "普通",
            reload: "普通",
            bulletSpeed: "外側 170 / 中央 520",
            range: "中距離",
            ultCharge: "外側 12% / 中央 26%",
            power: "外側170・中央520 (貫通)",
            ultPower: "範囲内の味方を 2800 回復"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <polygon points="20,2 12,13 28,13" fill="#6ee7b7" stroke="#065f46" stroke-width="1"/>
                <ellipse cx="20" cy="13" rx="11" ry="2.5" fill="#34d399" stroke="#065f46" stroke-width="1"/>
                <polygon points="11,17 7,15 11,20" fill="#f8fafc"/>
                <polygon points="29,17 33,15 29,20" fill="#f8fafc"/>
                <circle cx="20" cy="18" r="7.5" fill="#f1f5f9"/>
                <rect x="11.5" y="15" width="2.5" height="10" rx="1" fill="#ffffff"/>
                <rect x="26" y="15" width="2.5" height="10" rx="1" fill="#ffffff"/>
                <line x1="15.5" y1="18" x2="18.5" y2="18" stroke="#1e293b" stroke-width="1.3"/>
                <circle cx="23" cy="18" r="2.6" fill="#6ee7b7" stroke="#fef08a" stroke-width="1.2"/>
                <polygon points="13,25 27,25 29,31 11,31" fill="#fef3c7"/>
                <polygon points="20,26 22.5,28 20,30 17.5,28" fill="#34d399"/>
                <polygon points="12,31 28,31 30,38 10,38" fill="#6ee7b7"/>
            </svg>
        `
    },
    {
        id: "eric",
        name: "エリック",
        enName: "ERIC",
        category: "killer",
        playable: true,
        themeColor: "rose",
        tagline: "戸籍に載らない闇の忍者",
        attackName: "影走りの居合斬り",
        attackDesc: "自身が前方へ素早く移動して斬り抜け、軌道に巻き込んだ敵全員に840ダメージを与える！",
        ultName: "紅蓮・影縫いの疾風斬",
        ultDesc: "前方に長く高速ダッシュし、そこにいた敵1体ごとに自身のHPを1000回復＆1340ダメージ！",
        stats: {
            hp: 7400,
            speed: "早い",
            reload: "高速",
            bulletSpeed: "自身突進",
            range: "120",
            ultCharge: "1発 15%",
            power: "840 ダメージ",
            ultPower: "1340 ダメージ + 1体につき1000回復"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <path d="M10 40 L12 25 L28 25 L30 40 Z" fill="#1e293b"/>
                <circle cx="20" cy="17" r="8" fill="#fcd34d"/>
                <path d="M12 17 A8 8 0 0 1 28 17 L28 25 L12 25 Z" fill="#0f172a"/>
                <rect x="14" y="9" width="12" height="4" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1"/>
                <path d="M12 24 L28 24 L32 30 L8 30 Z" fill="#be123c"/>
                <circle cx="17" cy="19" r="1.5" fill="#1e293b"/>
                <circle cx="23" cy="19" r="1.5" fill="#1e293b"/>
            </svg>
        `
    },
    {
        id: "frost",
        name: "フロスト",
        enName: "FROST",
        category: "controller",
        playable: true,
        themeColor: "cyan",
        tagline: "絶対零度で戦場を支配する氷の帝王",
        attackName: "ブリザード・イズ・フロスト",
        attackDesc: "自身に追従する扇形の冷気を放ち2秒間滞留させる。範囲内の敵に毎秒430ダメージ＆1.5秒のスローダウンを付与。",
        ultName: "アブソリュート・ゼロ",
        ultDesc: "指定位置に7秒間残る氷結エリアを展開。毎秒250ダメージを与え、敵をツルツル滑らせてボールも落とさせる！",
        stats: {
            hp: 7100,
            speed: "普通",
            reload: "普通",
            bulletSpeed: "エリア滞留",
            range: "360",
            ultCharge: "1ヒット 3%",
            power: "毎秒 430 ダメージ",
            ultPower: "毎秒 250 ダメージ + スリップ"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <path d="M10 40 L12 25 L28 25 L30 40 Z" fill="#0891b2"/>
                <path d="M8 26 Q20 30 32 26" fill="none" stroke="#f1f5f9" stroke-width="4"/>
                <circle cx="20" cy="17" r="8" fill="#e0f2fe"/>
                <polygon points="12,14 10,4 16,10 20,2 24,10 30,4 28,14" fill="#67e8f9" stroke="#06b6d4" stroke-width="1"/>
                <circle cx="17" cy="19" r="1.8" fill="#06b6d4"/>
                <circle cx="23" cy="19" r="1.8" fill="#06b6d4"/>
            </svg>
        `
    },
    {
        id: "pom",
        name: "ポム＆リル",
        enName: "POM & LIL",
        category: "thrower",
        playable: true,
        themeColor: "purple",
        tagline: "邪悪で粗悪で険悪で凛悪な道化師",
        attackName: "マジック・フラスコ",
        attackDesc: "壁を越えて飛ぶ魔法の瓶を投擲し、着弾時に爆発して範囲ダメージ(850)を与える。",
        ultName: "カモン！リル",
        ultDesc: "体力4200のリルを召喚！リルは毎秒周囲に620ダメージを与え、倒されるとウルトが100%還元される。最大300%ストック可能（最大5匹）。",
        stats: {
            hp: 6000,
            speed: "普通",
            reload: "遅い",
            bulletSpeed: "投擲",
            range: "長距離",
            ultCharge: "1発 約8.4%",
            power: "850 範囲ダメージ",
            ultPower: "リル召喚"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <polygon points="12,18 28,18 20,4" fill="#a855f7"/>
                <circle cx="20" cy="24" r="8" fill="#fcd34d"/>
                <circle cx="17" cy="24" r="1.5" fill="#1e293b"/>
                <circle cx="23" cy="24" r="1.5" fill="#1e293b"/>
            </svg>
        `
    },
    {
        id: "centaur",
        name: "ケンタウロス",
        enName: "CENTAUR",
        category: "speeder",
        playable: true,
        isTest: true,
        themeColor: "cyan",
        tagline: "止まらぬ迷宮の覇者",
        attackName: "チャージアックス",
        attackDesc: "長押し／ドラッグで最大5秒チャージ！最初は250だった火力がフルチャージで700まで上昇し、横幅（攻撃角度）も大きく広がる。弾数2・リロード極遅。",
        ultName: "ブレイキングメイズ",
        ultDesc: "壁や草むらを破壊しながら前方へ突撃！範囲内の敵に700ダメージ＆範囲外へノックバックし、ボールを強制ドロップ。",
        stats: {
            hp: 7800,
            speed: "加速型 (3.5 → 最大12.5 / 12超え体当たりでノックバック＆ボール落下)",
            reload: "超極遅",
            bulletSpeed: "近接チャージ斬撃(角度拡大) + 体当たり(350〜1200)",
            range: "145 (近接扇形) / ウルト15m(壁・草破壊)",
            ultCharge: "通常10%〜16% / 体当たり8% / 走行で自動チャージ",
            power: "250〜700 (5秒チャージ・横幅拡大)",
            ultPower: "700ダメージ + 壁・草破壊 + ノックバック＆ボールドロップ"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <ellipse cx="18" cy="28" rx="11" ry="6" fill="#78350f" stroke="#451a03" stroke-width="1.2"/>
                <rect x="18" y="13" width="9" height="12" rx="3" fill="#d97706"/>
                <circle cx="22.5" cy="10" r="5" fill="#fed7aa"/>
                <path d="M17 9 Q22.5 3 28 9 Z" fill="#06b6d4"/>
                <line x1="27" y1="22" x2="34" y2="7" stroke="#cbd5e1" stroke-width="2"/>
                <path d="M31 6 Q38 8 34 14 Z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="0.8"/>
            </svg>
        `
    },
    {
        id: "rearn",
        name: "レアーン",
        enName: "REARN",
        category: "attack_dealer",
        playable: true,
        themeColor: "purple",
        tagline: "二℃とｶｴrあniﾖ？",
        attackName: "縺ゅ°縺?＠縺?■繧薙％",
        attackDesc: "縺翫＞縺励＞縺翫°縺励◆縺ｹ縺溘＞縺ｪ420縺ゅ◆縺九∪縺吶※繧?",
        ultName: "縺ｴ繧翫☆縺?",
        ultDesc: "縺翫＞縺九☆縺励＞縺倥§縺?＠縺ｭ縺翫°縺励▲縺｣縺九◆縺ｹ縺溘＞縺ｪ3縺ゅ◆縺九°縺ｾ縺?縺ｦ繧ｿ。",
        stats: {
            hp: 6200,
            speed: "早い",
            reload: "遅い",
            bulletSpeed: "500",
            range: "長距離",
            ultCharge: "周囲の円内に敵がいると自動蓄積 + 命中6%",
            power: "420 × 2発",
            ultPower: "敵を5秒間人形化 → 解除時に敵HPの半分をレアーンへ吸収"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <line x1="10" y1="5" x2="30" y2="5" stroke="#7e22ce" stroke-width="2.2"/>
                <line x1="20" y1="5" x2="20" y2="11" stroke="#d8b4fe" stroke-width="0.9"/>
                <line x1="11" y1="5" x2="7" y2="20" stroke="#d8b4fe" stroke-width="0.9"/>
                <line x1="29" y1="5" x2="33" y2="20" stroke="#d8b4fe" stroke-width="0.9"/>
                <line x1="6" y1="21" x2="34" y2="21" stroke="#e9d5ff" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="7" cy="21" r="1.8" fill="#a855f7"/>
                <circle cx="33" cy="21" r="1.8" fill="#a855f7"/>
                <polygon points="15,19 25,19 28,31 12,31" fill="#581c87" stroke="#c084fc" stroke-width="1.2"/>
                <line x1="17" y1="31" x2="16" y2="38" stroke="#e9d5ff" stroke-width="2.8" stroke-linecap="round"/>
                <line x1="23" y1="31" x2="24" y2="38" stroke="#e9d5ff" stroke-width="2.8" stroke-linecap="round"/>
                <circle cx="20" cy="14" r="6" fill="#f3e8ff" stroke="#7e22ce" stroke-width="1.2"/>
                <circle cx="17.8" cy="13.5" r="1.4" fill="#a855f7"/>
                <circle cx="22.2" cy="13.5" r="1.4" fill="#a855f7"/>
                <line x1="17.5" y1="16.8" x2="22.5" y2="16.8" stroke="#4c1d95" stroke-width="1"/>
            </svg>
        `
    },
    {
        id: "forever",
        name: "フォーエバー",
        enName: "FOREVER",
        category: "sniper",
        playable: true,
        themeColor: "yellow",
        tagline: "蜂の女王の反逆",
        attackName: "スティンガー・コンボ",
        attackDesc: "通常は400ダメージ(ウルト6%)だが、1発当てると次弾が1500ダメージ(ウルト16%)に強化！リロード1・極遅。目の前の細い範囲にHP半分以下の敵がいる時のみ移動速度2倍＆壁貫通！",
        ultName: "ホーネット・ラッシュ",
        ultDesc: "前方へ毎秒15の速度でダッシュし、5秒間リロードが4つに増加！ケンタウロス最大チャージと同等の超広角範囲攻撃(600ダメージ)を連打できる。",
        stats: {
            hp: 7400,
            speed: "普通/HP半分以下の敵探知で2倍",
            reload: "超極遅",
            bulletSpeed: "920",
            range: "長射程",
            ultCharge: "400弾 6% / 1500弾 16%",
            power: "400 → 命中後次弾 1500",
            ultPower: "15m/sダッシュ + 5秒間リロード4＆広角600ダメージ連撃"
        },
        svgMini: `
            <svg viewBox="0 0 40 40" class="w-8 h-8">
                <ellipse cx="11" cy="18" rx="6" ry="3.5" transform="rotate(-25 11 18)" fill="rgba(224,242,254,0.85)" stroke="#38bdf8" stroke-width="1"/>
                <ellipse cx="29" cy="18" rx="6" ry="3.5" transform="rotate(25 29 18)" fill="rgba(224,242,254,0.85)" stroke="#38bdf8" stroke-width="1"/>
                <ellipse cx="20" cy="25" rx="7.5" ry="9" fill="#facc15" stroke="#1e293b" stroke-width="1.3"/>
                <rect x="13" y="21" width="14" height="3" fill="#0f172a"/>
                <rect x="14" y="27" width="12" height="3" fill="#0f172a"/>
                <circle cx="20" cy="14" r="6.5" fill="#fde047" stroke="#1e293b" stroke-width="1.2"/>
                <path d="M17 8 Q14 3 12 5" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M23 8 Q26 3 28 5" fill="none" stroke="#0f172a" stroke-width="1.6" stroke-linecap="round"/>
                <rect x="14.5" y="11.5" width="11" height="4" rx="2" fill="#0f172a"/>
                <circle cx="17.5" cy="13.5" r="1.4" fill="#38bdf8"/>
                <circle cx="22.5" cy="13.5" r="1.4" fill="#38bdf8"/>
            </svg>
        `
    },
    {
        id: "magnarts",
        name: "マグナーツ",
        enName: "MAGNARTS",
        category: "heavy",
        playable: true,
        themeColor: "magnarts",
        tagline: "N極とS極の巨大電磁コイルを背負う超磁力重装機兵",
        attackName: "マグネティック・テザー",
        attackDesc: "リロードは1つだけ(1.8秒)の細長い電磁ビーム(280ダメージ)を発射。命中した敵を自分の方へ強力に引き寄せる。ゲージをチャージするごとに火力が560なったり、引き寄せるようになったり、通常攻撃が3つに分かれたりする。",
        ultName: "グラビティ・マグネット",
        ultDesc: "半径内の敵全員に強力な磁力パルスを放ち、自分の目の前へ一気に引き寄せる超広域キャッチ技！ウルト発動から5秒間はリロードが3つになり、円形の通常攻撃になる",
        stats: {
            hp: 11200,
            speed: "極遅",
            reload: "極遅",
            bulletSpeed: "820",
            range: "長距離",
            ultCharge: "1発 8%",
            power: "280 × 1発",
            ultPower: "半径内の敵全員を引き寄せ"
        },
        svgMini: `
            <svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="w-8 h-8" style="image-rendering:pixelated;">
                <rect x="1" y="7" width="2" height="6" fill="#ef4444"/>
                <rect x="1" y="9" width="2" height="1" fill="#f59e0b"/>
                <rect x="1" y="11" width="2" height="1" fill="#f59e0b"/>
                <rect x="5" y="0" width="9" height="2" fill="#94a3b8"/>
                <rect x="4" y="1" width="2" height="5" fill="#94a3b8"/>
                <rect x="13" y="1" width="2" height="5" fill="#94a3b8"/>
                <rect x="4" y="4" width="2" height="2" fill="#ef4444"/>
                <rect x="13" y="4" width="2" height="2" fill="#3b82f6"/>
                <rect x="3" y="6" width="12" height="8" fill="#1e293b"/>
                <rect x="5" y="7" width="10" height="6" fill="#090d16"/>
                <rect x="6" y="8" width="3" height="3" fill="#ef4444"/>
                <rect x="6" y="9" width="3" height="1" fill="#ffffff"/>
                <rect x="11" y="8" width="3" height="3" fill="#38bdf8"/>
                <rect x="11" y="9" width="3" height="1" fill="#ffffff"/>
                <rect x="12" y="8" width="1" height="3" fill="#ffffff"/>
                <rect x="7" y="12" width="7" height="1" fill="#facc15"/>
                <rect x="2" y="14" width="13" height="2" fill="#334155"/>
                <rect x="2" y="14" width="3" height="2" fill="#ef4444"/>
                <rect x="12" y="14" width="3" height="2" fill="#3b82f6"/>
            </svg>
        `
    }
];
// ============================================================================
// blaze_motions.js - ブレイズ（王族の骸骨王）バトル専用モーション描画
// ============================================================================
(function installBlazeBattleMotion() {
  if (window._blazeBattleMotionInstalled) return;
  window._blazeBattleMotionInstalled = true;

  function getGameStateObj() {
    if (typeof gameState !== "undefined" && gameState) return gameState;
    if (window.gameState) return window.gameState;
    return null;
  }

  function getBattlePlayerEntity() {
    const gs = getGameStateObj();
    if (gs) {
      if (gs.player) return gs.player;
      const list = gs.players || gs.brawlers || gs.entities || [];
      if (Array.isArray(list)) {
        const p = list.find((b) => b && b.isPlayer);
        if (p) return p;
      }
    }
    if (window.player) return window.player;
    return null;
  }

  function isBattleActive() {
    const gs = getGameStateObj();
    const p = getBattlePlayerEntity();
    if (!gs || !p) return false;
    if (gs.isLobby || gs.isBattleCard || gs.showBattleCard || gs.gameOver || gs.isGameOver || gs.resultShown) {
      return false;
    }
    return typeof p.x === "number" && typeof p.hp === "number";
  }

  function getOrCreateOverlay() {
    let ov = document.getElementById("bsBlazeBattleMotionOverlay");
    if (!ov) {
      ov = document.createElement("canvas");
      ov.id = "bsBlazeBattleMotionOverlay";
      ov.style.cssText = `
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 2147482400;
      `;
      document.body.appendChild(ov);
    }
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (ov.width !== w || ov.height !== h) {
      ov.width = w;
      ov.height = h;
    }
    return ov;
  }

  function worldToScreen(wx, wy) {
    const gs = getGameStateObj();
    const p = getBattlePlayerEntity();
    const mainCanvas = document.querySelector("canvas:not(#bsSpecialSkillOverlayCanvas):not(#bsBlazeBattleMotionOverlay)");
    const cam = (gs && (gs.camera || gs.cam)) || null;

    if (mainCanvas) {
      const rect = mainCanvas.getBoundingClientRect();
      const cw = rect.width || window.innerWidth;
      const ch = rect.height || window.innerHeight;
      const zoom = (cam && typeof cam.zoom === "number") ? cam.zoom : 1;

      if (cam && typeof cam.x === "number" && typeof cam.y === "number") {
        const isCenterCam = p && Math.hypot(cam.x - p.x, cam.y - p.y) < Math.max(cw, ch) * 0.48;
        if (isCenterCam) {
          return { x: rect.left + cw * 0.5 + (wx - cam.x) * zoom, y: rect.top + ch * 0.5 + (wy - cam.y) * zoom, zoom };
        }
        return { x: rect.left + (wx - cam.x) * zoom, y: rect.top + (wy - cam.y) * zoom, zoom };
      }
      if (p && typeof p.x === "number" && typeof p.y === "number") {
        return { x: rect.left + cw * 0.5 + (wx - p.x) * zoom, y: rect.top + ch * 0.5 + (wy - p.y) * zoom, zoom };
      }
    }
    return { x: wx, y: wy, zoom: 1 };
  }

  // バトル中の王族の骸骨王モーション描画
  function drawSkeletonKingBattle(ctx, cx, cy, scale, state) {
    const t = state.timeSec;
    const dirX = Math.cos(state.facingAngle) >= 0 ? 1 : -1;
    const isMoving = state.isMoving;
    const isAttacking = state.isAttacking;
    const isSpecial = state.isSpecialActive;

    const runWave = isMoving ? Math.sin(t * 16) : 0;
    const bobY = isMoving ? Math.abs(runWave) * -3.5 : Math.sin(t * 6) * 2;
    const lean = isMoving ? dirX * 0.22 : (isAttacking || isSpecial ? dirX * 0.14 : 0);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // スペスキ中の炎オーラ
    if (isSpecial) {
      ctx.strokeStyle = "rgba(249, 115, 22, 0.9)";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 20, 23 + Math.sin(t * 18) * 3, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 移動中の炎残像トレイル
    if (isMoving) {
      for (let k = 1; k <= 3; k++) {
        ctx.fillStyle = `rgba(220, 38, 38, ${0.26 - k * 0.06})`;
        ctx.beginPath();
        ctx.arc(-dirX * k * 8, bobY + 2, 11 - k * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.translate(0, bobY);
    ctx.rotate(lean);

    // なびく赤い王族マント
    const capeSway = isMoving ? -dirX * 7 + Math.sin(t * 18) * 3 : Math.sin(t * 5) * 2.5;
    ctx.fillStyle = "#dc2626";
    ctx.strokeStyle = "#991b1b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(11, -6);
    ctx.lineTo(15 + capeSway, 18);
    ctx.lineTo(-15 + capeSway, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 肋骨アーマー
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(-6, -4, 12, 14, 3);
    ctx.fill();

    // 骸骨の頭部
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 赤い瞳（攻撃・スペスキ時は強く発光）
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-4 + dirX * 1.5, -15, 2.8, 0, Math.PI * 2);
    ctx.arc(4 + dirX * 1.5, -15, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isSpecial ? "#facc15" : "#ef4444";
    ctx.beginPath();
    ctx.arc(-4 + dirX * 1.5, -15, 1.7, 0, Math.PI * 2);
    ctx.arc(4 + dirX * 1.5, -15, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // 黄金の王冠
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-10, -23);
    ctx.lineTo(-8, -31);
    ctx.lineTo(-4, -26);
    ctx.lineTo(0, -33);
    ctx.lineTo(4, -26);
    ctx.lineTo(8, -31);
    ctx.lineTo(10, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 攻撃・スペスキ時のソウルファイア突き出し
    if (isAttacking || isSpecial) {
      const thrust = 18 + Math.sin(t * 25) * 3;
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(dirX * thrust, -4, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(dirX * thrust, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  let prevX = null;
  let prevY = null;

  function loop() {
    const nowSec = performance.now() / 1000;
    const ov = getOrCreateOverlay();
    const ctx = ov.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (isBattleActive()) {
      const gs = getGameStateObj();
      const entities = (gs && (gs.players || gs.brawlers || gs.entities)) || [];
      const list = Array.isArray(entities) && entities.length > 0 ? entities : [getBattlePlayerEntity()].filter(Boolean);

      for (let i = 0; i < list.length; i++) {
        const ent = list[i];
        if (!ent || ent.dead) continue;
        const isBlaze = String(ent.role || ent.id || ent.name || "").toLowerCase().includes("blaze");
        if (!isBlaze) continue;

        let isMoving = Math.hypot(ent.vx || 0, ent.vy || 0) > 1;
        if (ent.isPlayer) {
          if (prevX !== null && prevY !== null && Math.hypot(ent.x - prevX, ent.y - prevY) > 0.35) {
            isMoving = true;
          }
          prevX = ent.x;
          prevY = ent.y;
        }

        const isSpecialActive = !!(
          ent.isPlayer &&
          window.activeSpecialSkillEffect &&
          window.activeSpecialSkillEffect.isActive &&
          window.activeSpecialSkillEffect.charId === "blaze"
        );

        const sp = worldToScreen(ent.x, ent.y - 6);
        drawSkeletonKingBattle(ctx, sp.x, sp.y, Math.max(0.85, sp.zoom), {
          timeSec: nowSec,
          facingAngle: typeof ent.facingAngle === "number" ? ent.facingAngle : 0,
          isMoving,
          isAttacking: !!(ent.isAttacking || ent.isAiming || isSpecialActive),
          isSpecialActive
        });
      }
    } else {
      prevX = null;
      prevY = null;
    }

    // requestAnimationFrame(loop);
  }

 // requestAnimationFrame(loop);
})();
window.CATEGORIES = CATEGORIES;
window.BRAWLER_ROSTER = BRAWLER_ROSTER;
