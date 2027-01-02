// ==========================================
// 効果音（オーディオ・スプライト）管理システム（ブレイズ完成版・重なり防止＆ボイス音量連動）
// ==========================================
const SfxManager = {
    ctx: null,
    buffer: null,
    isLoaded: false,
    filePath: "./blaze_sfx.mp3",

    clips: {
        laugh:          { start: 0.0,  duration: 1.2 },
        word_1:         { start: 1.2,  duration: 2.0 },
        word_2:         { start: 3.2,  duration: 3.9 },
        word_3:         { start: 7.1,  duration: 1.8 },
        word_4:         { start: 8.9,  duration: 2.7 },
        word_5:         { start: 11.6, duration: 2.6 },
        word_6:         { start: 14.2, duration: 4.3 },
        word_7:         { start: 18.5, duration: 4.0 },
        word_8:         { start: 22.5, duration: 3.0 },
        word_9:         { start: 25.8, duration: 3.0 },
        soul_astral:    { start: 29.0, duration: 2.8 },
        phantom_dart:   { start: 31.8, duration: 1.2 },
        inferno_rush:   { start: 33.0, duration: 1.5 },
    },

    tapPool: [
        "laugh", "word_1", "word_2", "word_3", "word_4",
        "word_5", "word_6", "word_7", "word_8", "word_9"
    ],

    currentSource: null,

    async init() {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === "suspended") {
                await this.ctx.resume();
            }
            if (!this.isLoaded) {
                const res = await fetch(encodeURI(this.filePath));
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const arrayBuffer = await res.arrayBuffer();
                this.buffer = await this.ctx.decodeAudioData(arrayBuffer);
                this.isLoaded = true;
            }
        } catch (err) {
            console.warn("効果音の読み込みに失敗しました:", err);
        }
    },

    getVoiceRatio() {
        if (typeof window.getVoiceVolume === "function") {
            return window.getVoiceVolume();
        }
        const v = Number(window.voiceVolume);
        return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.9;
    },

    stopCurrent() {
        if (this.currentSource) {
            try {
                this.currentSource.onended = null;
                this.currentSource.stop();
                this.currentSource.disconnect();
            } catch (e) {}
            this.currentSource = null;
        }
    },

    play(name, volume = 0.85, stopPrev = true) {
        const clip = this.clips[name];
        if (!clip || !this.buffer || !this.ctx) return;

        const voiceRatio = this.getVoiceRatio();
        if (voiceRatio <= 0) {
            this.stopCurrent();
            return;
        }

        if (this.ctx.state === "suspended") {
            this.ctx.resume();
        }

        // 2つ目が流れる前に、1つ目を必ず停止
        if (stopPrev) {
            this.stopCurrent();
            if (typeof window._globalActiveVoiceStop === "function") {
                window._globalActiveVoiceStop();
            }
        }

        const source = this.ctx.createBufferSource();
        const gainNode = this.ctx.createGain();
        source.buffer = this.buffer;

        const prevBypass = window._bypassSeVolumeScale;
        window._bypassSeVolumeScale = true;
        gainNode.gain.value = volume * voiceRatio;
        window._bypassSeVolumeScale = prevBypass;

        source.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        source.onended = () => {
            if (this.currentSource === source) {
                this.currentSource = null;
            }
        };

        this.currentSource = source;
        window._globalActiveVoiceStop = () => this.stopCurrent();
        source.start(0, clip.start, clip.duration);
    },

    playRandomBlazeVoice(volume = 0.85) {
        const list = this.tapPool;
        const picked = list[Math.floor(Math.random() * list.length)];
        this.play(picked, volume, true);
    }
};

window.addEventListener("pointerdown", () => {
    SfxManager.init();
}, { once: true });
        // ----------------------------------------------------------------------------
        // 5. キャラクター生成・戦闘ロジック（ブレイズ・ヴァイパー・タイタン ＆ AIブロウラー）
        // ----------------------------------------------------------------------------
        function createBrawler(id, name, team, role, isPlayer, x, y) {
            // 全体の移動速度を少しだけ引き上げ、ブレイズ(リロードやや速め)・ヴァイパー(リロードやや遅め)・タイタン(HP13200/若干遅め/リロード普通)を設定
            const configs = {
                blaze: {
                    category: "attack_dealer",
                    maxHp: 7600,
                    speed: 120,
                    radius: 22,
                    reloadTime: 1.15,
                    range: 430,
                    damage: 320
                },
                viper: {
                    category: "sniper",
                    maxHp: 8200,
                    speed: 115,
                    radius: 21,
                    reloadTime: 1.85,
                    range: 660,
                    damage: 1320
                },
                titan: {
                    category: "heavy",
                    maxHp: 13200,
                    speed: 104,
                    radius: 25,
                    reloadTime: 1.45,
                    range: 350,
                    damage: 220
                },
                saital: {
                    category: "supporter",
                    maxHp: 8200,
                    speed: 118,
                    radius: 21,
                    reloadTime: 1.45,
                    range: 470,
                    damage: 520
                },
                eric: {
                    category: "killer",
                    maxHp: 7400,
                    speed: 142,
                    radius: 21,
                    reloadTime: 0.95,
                    range: 120,
                    damage: 840
                },
                frost: {
                    category: "controller",
                    maxHp: 7100,
                    speed: 115,
                    radius: 21,
                    reloadTime: 1.45,
                    range: 360,
                    damage: 430
                },
                pom: {
                    category: "thrower",
                    maxHp: 6000,
                    speed: 115,
                    radius: 20,
                    reloadTime: 1.65,
                    range: 500,
                    damage: 850
                },
                centaur: {
                    category: "speeder",
                    maxHp: 7800,
                    speed: 80, // 初期速度 3.5相当（徐々に12.5相当まで加速）
                    radius: 24,
                    reloadTime: 3.2, // 極遅
                    maxAmmo: 2.0, // リロードは2つのみ
                    range: 145,
                    damage: 250
                },
                rearn: {
                    category: "attack_dealer",
                    maxHp: 6200,
                    speed: 138, // 移動速度は早め
                    radius: 21,
                    reloadTime: 1.65, // リロードは少し遅め
                    range: 460,
                    damage: 420
                },
                forever: {
                    category: "sniper",
                    maxHp: 7400,
                    speed: 115, // 足の早さは普通（探知時2倍）
                    radius: 21,
                    reloadTime: 2.35, // リロードはとても遅い
                    maxAmmo: 1.0, // リロードは1つのみ（ウルト中5秒間は4つ）
                    range: 640,
                    damage: 400
                },
                lil: {
                    category: "pet",
                    maxHp: 4200,
                    speed: 130,
                    radius: 16,
                    reloadTime: 1,
                    range: 120,
                    damage: 620
                },
                magnarts: {
                    category: "heavy",
                    maxHp: 11200,
                    speed: 110,
                    radius: 22,
                    reloadTime: 1.8,
                    maxAmmo: 1.0,
                    range: 420,
                    damage: 450
                },
                knight: {
                    category: "heavy",
                    maxHp: 7800,
                    speed: 110,
                    radius: 24,
                    reloadTime: 1.45,
                    range: 210,
                    damage: 780
                },
                witch: {
                    category: "controller",
                    maxHp: 6400,
                    speed: 112,
                    radius: 21,
                    reloadTime: 1.5,
                    range: 500,
                    damage: 980
                }
            };
            const cfg = configs[role] || configs.blaze;

            return {
                id,
                name,
                team,
                role,
                category: cfg.category,
                isPlayer,
                ownerId: null, // リルなどのペット用
                x,
                y,
                spawnX: x,
                spawnY: y,
                vx: 0,
                vy: 0,
                radius: cfg.radius,
                hp: cfg.maxHp,
                maxHp: cfg.maxHp,
                speed: cfg.speed,
                ammo: cfg.maxAmmo || 3.0,
                maxAmmo: cfg.maxAmmo || 3.0,
                reloadTime: cfg.reloadTime,
                attackCooldown: 0,
                burstQueue: [],
                range: cfg.range,
                damage: cfg.damage,
                ultCharge: 0,
                maxUltCharge: role === "pom" ? 300 : 100,
                dashTimer: 0,
                dashAngle: 0,
                dashSpeed: 680,
                dashHitIds: new Set(),
                dashType: "blaze_ult",
                centaurSpeedScale: 3.5, // ケンタウロス現在速度(3.5〜12.5)
                ramHitCooldowns: {}, // ケンタウロス体当たりクールダウン
                axeChargeTimer: 0, // ケンタウロス斧チャージ時間(0〜3.0秒)
                axeSwingAnim: 0, // 斧振りアニメタイマー
                axeSwingAngle: 0,
                facingAngle: team === "blue" ? 0 : Math.PI,
                capePhase: Math.random() * Math.PI * 2,
                walkAnim: 0,
                hurtFlash: 0,
                inBush: false,
                revealedTimer: 0,
                outOfCombatTimer: 0,
                gems: 0,
                dead: false,
                respawnTimer: 0,
                aiTimer: Math.random() * 0.5,
                aiMoveDir: { x: 0, y: 0 },
                aiStuckTimer: 0,
                aiLastX: x,
                aiLastY: y,
                aiUnstuckDir: { x: 0, y: 0 },
                slowTimer: 0, // スローダウン用
                slipTimer: 0, // ツルツル滑る用
                slipVx: 0,
                slipVy: 0,
                lilTickTimer: 0, // リル攻撃タイマー
                rearnZoneRadius: 210, // レアーン周囲の円半径
                rearnUltTimer: 0, // レアーンウルト発動中の3秒カウント
                isPuppet: false, // レアーンのウルトで黒く染められ操られている状態
                puppetTimer: 0, // 人形化の残り時間（5秒で解除）
                puppetMasterId: null, // 人形化させたレアーンのID
                originalTeam: team,
                puppetSpin: 0,
                puppetAttackCd: 0,
                foreverChargedShot: false, // 400弾を当てた後、次弾が1500になるフラグ
                foreverHuntActive: false, // 目の先の範囲にHP1/3以下の敵がいるか
                foreverUltTimer: 0, // ウルト発動中の5秒カウント（リロード4＆広角600連撃）
                magnartsUltTimer: 0, // マグナーツウルト発動中の5秒カウント（リロード3＆1秒リロード＆140px・500ダメ弾）
                magnartsPullTimer: 0, // ウルト発動後2秒間の味方引き寄せタイマー
                magnartsHitCount: 0,
                baseReloadTime: null, // 通常時のリロード時間バックアップ
                foreverSwingAnim: 0,
                foreverSwingAngle: 0,
                stats: { kills: 0, deaths: 0, damageDealt: 0, damageTaken: 0, healAmount: 0 }
            };
        }

        /**
         * サッカーボールを蹴る（通常シュート or ウルトスーパーシュート）
         */
        function kickSoccerBall(kicker, angle, isSuperShot) {
            const ball = gameState.soccer.ball;
            if (!gameState.soccer.active || ball.holderId !== kicker.id) return false;

            ball.holderId = null;
            ball.lastKickerId = kicker.id;
            ball.lastKickerTeam = kicker.team;
            ball.pickupCooldown = 0.35;
            ball.superShot = isSuperShot;

            const speed = isSuperShot ? 950 : 550;
            ball.x = kicker.x + Math.cos(angle) * (kicker.radius + ball.radius + 6);
            ball.y = kicker.y + Math.sin(angle) * (kicker.radius + ball.radius + 6);
            ball.vx = Math.cos(angle) * speed;
            ball.vy = Math.sin(angle) * speed;

            kicker.facingAngle = angle;
            kicker.revealedTimer = 1.5;

            if (isSuperShot) {
                kicker.ultCharge = 0;
         if (kicker.isPlayer) 
             window.addQuestProgress?.("goal5", 1);
                if (kicker.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 8;
                    showToast("スーパーシュート！超高速・長距離キック！");
                }
                spawnParticles(ball.x, ball.y, "#facc15", 18, 240);
                spawnParticles(ball.x, ball.y, "#34d399", 14, 180);
            } else {
                if (kicker.isPlayer) sound.playShoot();
                spawnParticles(ball.x, ball.y, "#ffffff", 8, 120);
            }
            return true;
        }

        /**
         * プレイヤー＆キャラクター共通 通常攻撃ディスパッチャー
         */
        function fireBrawlerAttack(shooter, angle, overrideAimDist = null) {
            if (gameState.soccer.active && gameState.soccer.goalResetTimer > 0) return;
            if (gameState.knockout.active && gameState.knockout.roundResetTimer > 0) return;
            if (shooter.dead || shooter.isPuppet || shooter.rearnUltTimer > 0 || shooter.ammo < 0.999 || shooter.attackCooldown > 0 || shooter.dashTimer > 0) return;

            // フォートレスモードでアイテム所持中なら通常操作で投げて落とす
            if (gameState.siege?.active && shooter.carryingResource) {
                shooter.facingAngle = angle;
                dropCarriedResource(shooter);
                shooter.attackCooldown = 0.25;
                return;
            }
            // サッカーモードでボール所持中なら通常シュートを放つ
            if (gameState.soccer.active && gameState.soccer.ball.holderId === shooter.id) {
                kickSoccerBall(shooter, angle, false);
                shooter.attackCooldown = 0.25;
                return;
            }

                if (shooter.role === "blaze") {
                // ブレイズ（アタックディーラー）：横に並んだ3つの玉を発射！（ウルトチャージを14%→9%に調整）
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.22;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

if (shooter.isPlayer) {
                    sound.playShoot();
                    if (typeof SfxManager !== "undefined") {
                        if (!SfxManager.isLoaded) {
                            SfxManager.init().then(() => SfxManager.play("soul_astral"));
                        } else {
                            SfxManager.play("soul_astral");
                        }
                    }
                }

                const speed = 640;
                const life = shooter.range / speed;
                const perpX = -Math.sin(angle);
                const perpY = Math.cos(angle);
                const forwardX = Math.cos(angle);
                const forwardY = Math.sin(angle);

                const lateralOffsets = [-24, 0, 24];
                lateralOffsets.forEach((offset, idx) => {
                    const forwardOffset = idx === 1 ? 26 : 20;
                    const startX = shooter.x + forwardX * forwardOffset + perpX * offset;
                    const startY = shooter.y + forwardY * forwardOffset + perpY * offset;

                    gameState.projectiles.push({
                        ownerId: shooter.id,
                        team: shooter.team,
                        type: "blaze_orb",
                        x: startX,
                        y: startY,
                        vx: forwardX * speed,
                        vy: forwardY * speed,
                        radius: 9,
                        damage: shooter.damage,
                        healAmount: 0,
                        life: life,
                        maxLife: life,
                        ultGain: 9,
                        piercing: false,
                        hitEntityIds: new Set()
                    });
                });
            } else if (shooter.role === "viper") {
                // ヴァイパー（スナイパー）：超長射程＆高火力の単発スナイプ（4発命中でウルトMAX）
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.28;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) sound.playSniperShoot();

                const speed = 940;
                const life = shooter.range / speed;
                const forwardX = Math.cos(angle);
                const forwardY = Math.sin(angle);
                const startX = shooter.x + forwardX * 26;
                const startY = shooter.y + forwardY * 26;

                gameState.projectiles.push({
                    ownerId: shooter.id,
                    team: shooter.team,
                    type: "viper_snipe",
                    x: startX,
                    y: startY,
                    vx: forwardX * speed,
                    vy: forwardY * speed,
                    radius: 7,
                    damage: shooter.damage,
                    healAmount: 0,
                    life: life,
                    maxLife: life,
                    ultGain: 25,
                    piercing: false,
                    hitEntityIds: new Set()
                });
                spawnParticles(startX, startY, "#f472b6", 6, 120);
            } else if (shooter.role === "titan") {
                // タイタン（ヘビー）：横に並んだ5つのエネルギー弾を同時発射
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.3;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) sound.playShoot();

                const speed = 560;
                const life = shooter.range / speed;
                const perpX = -Math.sin(angle);
                const perpY = Math.cos(angle);
                const forwardX = Math.cos(angle);
                const forwardY = Math.sin(angle);

                const lateralOffsets = [-36, -18, 0, 18, 36];
                lateralOffsets.forEach((offset, idx) => {
                    const forwardOffset = idx === 2 ? 26 : (idx === 1 || idx === 3 ? 22 : 18);
                    const startX = shooter.x + forwardX * forwardOffset + perpX * offset;
                    const startY = shooter.y + forwardY * forwardOffset + perpY * offset;

                    gameState.projectiles.push({
                        ownerId: shooter.id,
                        team: shooter.team,
                        type: "titan_orb",
                        x: startX,
                        y: startY,
                        vx: forwardX * speed,
                        vy: forwardY * speed,
                        radius: 8,
                        damage: shooter.damage,
                        healAmount: 0,
                        life: life,
                        maxLife: life,
                        ultGain: 4,
                        piercing: false,
                        hitEntityIds: new Set()
                    });
                });
            } else if (shooter.role === "saital") {
                // サイタル（サポーター）：時間差で3発の貫通弾を発射（敵ダメ＆味方回復）
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.32;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                // 3発を同時発射（左側・右側・中央高速）
                spawnSaitalShot(shooter, {
                    angle: angle,
                    lateral: -22,
                    speed: 520,
                    damage: 170,
                    heal: 100,
                    ultGain: 12,
                    isCenter: false
                });
                spawnSaitalShot(shooter, {
                    angle: angle,
                    lateral: 22,
                    speed: 520,
                    damage: 170,
                    heal: 100,
                    ultGain: 12,
                    isCenter: false
                });
                spawnSaitalShot(shooter, {
                    angle: angle,
                    lateral: 0,
                    speed: 860, // 真ん中だけ高速
                    damage: 520,
                    heal: 300,
                    ultGain: 26,
                    isCenter: true
                });
            } else if (shooter.role === "eric") {
                // エリック（キラー）：自身が前方へ素早く移動して斬り抜けるショートダッシュ攻撃
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.25;
                shooter.facingAngle = angle;
                shooter.dashAngle = angle;
                shooter.dashSpeed = 800;
                shooter.dashTimer = shooter.range / shooter.dashSpeed;
                shooter.dashHitIds.clear();
                shooter.dashType = "eric_attack";
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) sound.playDash();
                spawnParticles(shooter.x, shooter.y, "#94a3b8", 10, 140);
            } else if (shooter.role === "frost") {
                // フロスト（コントローラー）：扇形の冷気を放ち、2秒間滞留させる（自身に追従・壁貫通なし）
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.35;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) sound.playShoot();

                gameState.zones.push({
                    ownerId: shooter.id,
                    team: shooter.team,
                    type: "frost_attack",
                    x: shooter.x,
                    y: shooter.y,
                    angle: angle,
                    radius: shooter.range,
                    spread: Math.PI / 4, // 約45度の扇形（範囲を縮小）
                    damagePerSec: shooter.damage,
                    life: 2.0,
                    maxLife: 2.0,
                    tickTimer: 0
                });
            } else if (shooter.role === "pom") {
                // ポム＆リル（スロワー）：壁を越えて飛ぶ魔法のフラスコ
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.35;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) sound.playShoot();

                let aimDist = shooter.range;
                if (overrideAimDist !== null) {
                    aimDist = Math.min(shooter.range, overrideAimDist);
                } else if (shooter.isPlayer && input.attackStick.active) {
                    aimDist = Math.min(shooter.range, (input.attackStick.dragDist / input.attackStick.radius) * shooter.range);
                } else if (shooter.isPlayer && input.mouse.active) {
                    const wx = input.mouse.x - viewWidth / 2 + gameState.camera.x;
                    const wy = input.mouse.y - viewHeight / 2 + gameState.camera.y;
                    aimDist = Math.min(shooter.range, Math.hypot(wx - shooter.x, wy - shooter.y));
                }

                const targetX = shooter.x + Math.cos(angle) * aimDist;
                const targetY = shooter.y + Math.sin(angle) * aimDist;

                gameState.projectiles.push({
                    ownerId: shooter.id,
                    team: shooter.team,
                    type: "pom_flask",
                    startX: shooter.x,
                    startY: shooter.y,
                    targetX: targetX,
                    targetY: targetY,
                    x: shooter.x,
                    y: shooter.y,
                    vx: 0,
                    vy: 0,
                    radius: 65, // 爆発半径を拡大
                    damage: shooter.damage,
                    healAmount: 0,
                    life: 0.8,
                    maxLife: 0.8,
                    ultGain: 8.4, // 12発命中で100%
                    piercing: false,
                    wallPiercing: true // 壁を越える
                });
            } else if (shooter.role === "centaur") {
                // ケンタウロス（スピーダー）：5秒チャージで250→700ダメージになる斧フルスイング（弾数2・極遅リロード）
                const chargeRatio = Math.min(1, (shooter.axeChargeTimer || 0) / 5.0);
                const finalDamage = Math.round(250 + 450 * chargeRatio);

                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.35;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;
                shooter.axeChargeTimer = 0;
                shooter.axeSwingAnim = 0.28;
                shooter.axeSwingAngle = angle;

                if (shooter.isPlayer) {
                    if (chargeRatio >= 0.95) {
                        sound.playPiercingUlt();
                        gameState.camera.shake = 6;
                    } else {
                        sound.playDash();
                    }
                }

                const axeRange = shooter.range;
                const spreadDeg = 35 + 135 * chargeRatio; // 最初は目の前(35度)のみ → フルチャージで170度の超広角へ拡大
                const halfSpread = (Math.PI * spreadDeg) / 360;
                const ultGain = chargeRatio >= 0.95 ? 16 : 10;

                // 斬撃パーティクル
                for (let k = -4; k <= 4; k++) {
                    const a = angle + (k / 4) * halfSpread;
                    const px = shooter.x + Math.cos(a) * (axeRange * 0.72);
                    const py = shooter.y + Math.sin(a) * (axeRange * 0.72);
                    spawnParticles(px, py, chargeRatio >= 0.95 ? "#facc15" : "#38bdf8", 3, 120);
                }

                for (const target of gameState.entities) {
                    if (target.dead || target.team === shooter.team) continue;
                    const dist = Math.hypot(target.x - shooter.x, target.y - shooter.y);
                    if (dist <= axeRange + target.radius) {
                        const angleTo = Math.atan2(target.y - shooter.y, target.x - shooter.x);
                        let diff = Math.abs(angleTo - angle);
                        if (diff > Math.PI) diff = Math.PI * 2 - diff;
                        if (diff <= halfSpread + 0.12) {
                            applyDamage(shooter, target, finalDamage);
                            const prevUlt = shooter.ultCharge;
                            shooter.ultCharge = Math.min(shooter.maxUltCharge, shooter.ultCharge + ultGain);
                            if (shooter.isPlayer && prevUlt < 100 && shooter.ultCharge >= 100) {
                                sound.playUltReady();
                                showToast("ウルトチャージ完了！15m疾風突撃 発動可能！");
                            }
                        }
                    }
                }
            } else if (shooter.role === "rearn") {
                // レアーン（アタックディーラー）：右側と左側に弧を描くように壁貫通＆敵ホーミング弾を2発発射（1発420ダメージ）
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.28;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) sound.playShoot();

                const speed = 500;
                const life = shooter.range / speed + 0.22;
                const sides = [-1, 1]; // 左側と右側に弧を描く

                sides.forEach((side) => {
                    const launchAngle = angle + side * 0.68;
                    const startX = shooter.x + Math.cos(launchAngle) * 22;
                    const startY = shooter.y + Math.sin(launchAngle) * 22;

                    gameState.projectiles.push({
                        ownerId: shooter.id,
                        team: shooter.team,
                        type: "rearn_homing",
                        x: startX,
                        y: startY,
                        vx: Math.cos(launchAngle) * speed,
                        vy: Math.sin(launchAngle) * speed,
                        speed: speed,
                        baseAngle: angle,
                        curveSide: side,
                        radius: 9,
                        damage: shooter.damage,
                        healAmount: 0,
                        life: life,
                        maxLife: life,
                        ultGain: 6,
                        piercing: false,
                        wallPiercing: true, // 壁を貫通する
                        hitEntityIds: new Set()
                    });
                });
                spawnParticles(shooter.x, shooter.y, "#f43f5e", 10, 130);
            } else if (shooter.role === "forever") {
                // フォーエバー（スナイパー・蜂キャラ）
                shooter.ammo -= 1.0;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                if (shooter.foreverUltTimer > 0) {
                    // ウルト発動中（5秒間）：ケンタウロスの最大チャージと同じくらいの超広角（170度）600ダメージ攻撃を繰り返し出す
                    shooter.attackCooldown = 0.22;
                    shooter.foreverSwingAnim = 0.24;
                    shooter.foreverSwingAngle = angle;

                    if (shooter.isPlayer) {
                        sound.playDash();
                        gameState.camera.shake = Math.max(gameState.camera.shake, 4);
                    }

                    const swarmRange = 165;
                    const halfSpread = (Math.PI * 170) / 360;

                    for (let k = -5; k <= 5; k++) {
                        const a = angle + (k / 5) * halfSpread;
                        const px = shooter.x + Math.cos(a) * (swarmRange * 0.72);
                        const py = shooter.y + Math.sin(a) * (swarmRange * 0.72);
                        spawnParticles(px, py, k % 2 === 0 ? "#facc15" : "#fef08a", 2, 130);
                    }

                    for (const target of gameState.entities) {
                        if (target.dead || target.team === shooter.team) continue;
                        const dist = Math.hypot(target.x - shooter.x, target.y - shooter.y);
                        if (dist <= swarmRange + target.radius) {
                            const angleTo = Math.atan2(target.y - shooter.y, target.x - shooter.x);
                            let diff = Math.abs(angleTo - angle);
                            if (diff > Math.PI) diff = Math.PI * 2 - diff;
                            if (diff <= halfSpread + 0.12) {
                                applyDamage(shooter, target, 600);
                                spawnParticles(target.x, target.y, "#facc15", 8, 150);
                            }
                        }
                    }
                } else {
                    // 通常攻撃：基本400ダメ(ウルト3%)、1発当てた後の次弾は1500ダメ(ウルト8%)
                    // 目の先の範囲にHP1/3以下の敵がいる場合のみ壁を貫通できる
                    shooter.attackCooldown = 0.28;
                    const isSuperSting = shooter.foreverChargedShot;
                    shooter.foreverChargedShot = false;

                    if (shooter.isPlayer) {
                        if (isSuperSting) sound.playPiercingUlt();
                        else sound.playSniperShoot();
                    }

                    const speed = isSuperSting ? 1020 : 920;
                    const life = shooter.range / speed;
                    const forwardX = Math.cos(angle);
                    const forwardY = Math.sin(angle);
                    const startX = shooter.x + forwardX * 26;
                    const startY = shooter.y + forwardY * 26;

                    gameState.projectiles.push({
                        ownerId: shooter.id,
                        team: shooter.team,
                        type: isSuperSting ? "forever_super_sting" : "forever_sting",
                        x: startX,
                        y: startY,
                        vx: forwardX * speed,
                        vy: forwardY * speed,
                        radius: isSuperSting ? 12 : 7,
                        damage: isSuperSting ? 1500 : 400,
                        healAmount: 0,
                        life: life,
                        maxLife: life,
                        ultGain: isSuperSting ? 16 : 6,
                        piercing: false,
                        wallPiercing: shooter.foreverHuntActive,
                        hitEntityIds: new Set()
                    });
                    spawnParticles(startX, startY, isSuperSting ? "#facc15" : "#fde047", isSuperSting ? 12 : 6, 140);
      }
  } else if (shooter.role === "magnarts") {
                shooter.ammo -= 1.0;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                const isUltBuffed = shooter.magnartsUltTimer > 0;
                const hits = shooter.magnartsHitCount || 0;
                const dmgMult = hits >= 20 ? 4 : (hits >= 5 ? 2 : 1);
                shooter.attackCooldown = isUltBuffed ? 0.25 : 0.35;

                if (shooter.isPlayer) {
                    if (isUltBuffed) sound.playPiercingUlt();
                    else sound.playShoot();
                }

                if (isUltBuffed) {
                    // ウルト強化中：進化段階に応じて火力アップ（500 → 1000 → 2000）
                    const ultOrbDamage = 500 * dmgMult;
                    // 20発以上（最終形態）は自分中心(1箇所)＋周囲8方向(8箇所)＝合計9箇所に出現！
                    const orbPositions = [{ x: shooter.x, y: shooter.y }];
                    if (hits >= 20) {
                        const ringDist = 78;
                        for (let i = 0; i < 8; i++) {
                            const ringAng = angle + (Math.PI * 2 * i) / 8;
                            orbPositions.push({
                                x: shooter.x + Math.cos(ringAng) * ringDist,
                                y: shooter.y + Math.sin(ringAng) * ringDist
                            });
                        }
                    }

                    for (const pos of orbPositions) {
                        gameState.projectiles.push({
                            ownerId: shooter.id,
                            team: shooter.team,
                            type: "magnarts_ult_orb",
                            x: pos.x,
                            y: pos.y,
                            vx: 0,
                            vy: 0,
                            radius: hits >= 20 ? 58 : 70,
                            damage: ultOrbDamage,
                            healAmount: 0,
                            life: 0.22,
                            maxLife: 0.22,
                            ultGain: 0,
                            piercing: true,
                            wallPiercing: true,
                            hitEntityIds: new Set()
                        });
                    }

                    spawnParticles(shooter.x, shooter.y, hits >= 20 ? "#f59e0b" : "#ef4444", hits >= 20 ? 20 : 12, 200);
                    spawnParticles(shooter.x, shooter.y, "#3b82f6", 12, 180);
                } else {
                    // 通常時：ヒット数に応じて進化（5発で2倍、20発で4倍＆3方向）
                    const shotDamage = 280 * dmgMult;
                    const spreadAngles = hits >= 20 ? [-0.24, 0, 0.24] : [0];
                    const speed = 680;
                    const life = (shooter.range || 420) / speed;

                    for (const offset of spreadAngles) {
                        const shotAng = angle + offset;
                        const forwardX = Math.cos(shotAng);
                        const forwardY = Math.sin(shotAng);
                        const startX = shooter.x + forwardX * 26;
                        const startY = shooter.y + forwardY * 26;

                        gameState.projectiles.push({
                            ownerId: shooter.id,
                            team: shooter.team,
                            type: "magnarts_shot",
                            x: startX,
                            y: startY,
                            vx: forwardX * speed,
                            vy: forwardY * speed,
                            radius: hits >= 20 ? 16 : 14,
                            damage: shotDamage,
                            healAmount: 0,
                            life: life,
                            maxLife: life,
                            ultGain: 12,
                            piercing: false,
                            wallPiercing: false,
                            hitEntityIds: new Set()
                        });
                    }

                    const muzzleX = shooter.x + Math.cos(angle) * 26;
                    const muzzleY = shooter.y + Math.sin(angle) * 26;
                    spawnParticles(muzzleX, muzzleY, hits >= 20 ? "#f59e0b" : "#38bdf8", 8, 160);
                }
            } else if (shooter.role === "knight" || shooter.role === "witch") {
                // AI専用キャラの通常攻撃処理
                shooter.ammo -= 1.0;
                shooter.attackCooldown = 0.4;
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.5;
                shooter.outOfCombatTimer = 0;

                const speed = shooter.role === "knight" ? 500 : 400;
                const life = shooter.range / speed;
                const pType = shooter.role === "knight" ? "knight_slash" : "witch_bolt";
                const pColor = shooter.role === "knight" ? "#38bdf8" : "#a855f7";

                gameState.projectiles.push({
                    ownerId: shooter.id,
                    team: shooter.team,
                    type: pType,
                    x: shooter.x + Math.cos(angle) * 20,
                    y: shooter.y + Math.sin(angle) * 20,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    radius: shooter.role === "knight" ? 14 : 10,
                    damage: shooter.damage,
                    healAmount: 0,
                    life: life,
                    maxLife: life,
                    ultGain: 0,
                    piercing: false,
                    hitEntityIds: new Set()
                });
                spawnParticles(shooter.x, shooter.y, pColor, 5, 100);
            }
        }

        /**
         * サイタルの時間差3連発を生成するヘルパー関数
         */
        function spawnSaitalShot(shooter, shot) {
            if (shooter.dead) return;
            const startX = shooter.x + Math.cos(shot.angle) * 20 - Math.sin(shot.angle) * shot.lateral;
            const startY = shooter.y + Math.sin(shot.angle) * 20 + Math.cos(shot.angle) * shot.lateral;
            
            if (shooter.isPlayer) sound.playShoot();
            
            gameState.projectiles.push({
                ownerId: shooter.id,
                team: shooter.team,
                type: shot.isCenter ? "saital_center" : "saital_outer",
                x: startX,
                y: startY,
                vx: Math.cos(shot.angle) * shot.speed,
                vy: Math.sin(shot.angle) * shot.speed,
                radius: shot.isCenter ? 12 : 9,
                damage: shot.damage,
                healAmount: shot.heal,
                life: shooter.range / shot.speed,
                maxLife: shooter.range / shot.speed,
                ultGain: shot.ultGain,
                piercing: true,
                hitEntityIds: new Set()
            });
            spawnParticles(startX, startY, shot.isCenter ? "#34d399" : "#a7f3d0", 6, 90);
        }

        /**
         * ウルト発動ディスパッチャー
         */
        function triggerBrawlerUlt(shooter, angle, aimDist = 300) {
            if (gameState.soccer.active && gameState.soccer.goalResetTimer > 0) return;
            if (gameState.knockout.active && gameState.knockout.roundResetTimer > 0) return;
            if (shooter.dead || shooter.isPuppet || shooter.rearnUltTimer > 0 || shooter.ultCharge < 100 || shooter.dashTimer > 0) return;

            // フォートレスモードでアイテム所持中なら、エイムした方向へ投げて落とす
            if (gameState.siege?.active && shooter.carryingResource) {
                shooter.facingAngle = angle;
                dropCarriedResource(shooter);
                return;
            }
            // サッカーモードでボール所持中ならウルトで超高速・長距離シュート！
            if (gameState.soccer.active && gameState.soccer.ball.holderId === shooter.id) {
                kickSoccerBall(shooter, angle, true);
                return;
            }

            if (shooter.role === "blaze") {
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.facingAngle = angle;
                shooter.dashAngle = angle;
                shooter.dashTimer = 0.6;
                shooter.dashSpeed = 283; // 0.6 × 283 = 約170px（少しゆっくり）
                shooter.dashHitIds.clear();
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

if (shooter.isPlayer) {
                    sound.playDash();
                    if (typeof SfxManager !== "undefined") {
                        SfxManager.play("inferno_rush");
                    }
                    gameState.camera.shake = 7;
                }

                spawnParticles(shooter.x, shooter.y, "#facc15", 16, 220);
                spawnParticles(shooter.x, shooter.y, "#ef4444", 14, 180);
            } else if (shooter.role === "viper") {
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.facingAngle = angle;
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 9;
                }

                const speed = 1080;
                const range = 820;
                const life = range / speed;
                const forwardX = Math.cos(angle);
                const forwardY = Math.sin(angle);
                const startX = shooter.x + forwardX * 28;
                const startY = shooter.y + forwardY * 28;

                gameState.projectiles.push({
                    ownerId: shooter.id,
                    team: shooter.team,
                    type: "viper_pierce_ult",
                    x: startX,
                    y: startY,
                    vx: forwardX * speed,
                    vy: forwardY * speed,
                    radius: 15,
                    damage: 2320,
                    life: life,
                    maxLife: life,
                    ultGain: 0,
                    piercing: true,
                    wallPiercing: false,
                    hitEntityIds: new Set()
                });

                spawnParticles(startX, startY, "#f472b6", 18, 240);
                spawnParticles(startX, startY, "#facc15", 14, 200);
            } else if (shooter.role === "titan") {
                // タイタンのウルト（タイタン・ノヴァ）：周りの敵を吹き飛ばし＆2800回復！
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

                // 自身を2800回復
                const healAmount = 2800;
                const actualHeal = Math.min(healAmount, shooter.maxHp - shooter.hp);
                shooter.hp += actualHeal;
                shooter.stats.healAmount += actualHeal;
                spawnFloatingText(shooter.x, shooter.y - 38, `+${actualHeal}`, "#4ade80");

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 10;
                }

                const novaRadius = 200;
                gameState.shockwaves.push({
                    x: shooter.x,
                    y: shooter.y,
                    maxRadius: novaRadius,
                    color: "#c084fc",
                    life: 0.36,
                    maxLife: 0.36
                });

                spawnParticles(shooter.x, shooter.y, "#c084fc", 22, 260);
                spawnParticles(shooter.x, shooter.y, "#4ade80", 16, 180);

                // 周囲の敵を吹き飛ばし＆衝撃波ダメージ
                for (const target of gameState.entities) {
                    if (target.dead || target.team === shooter.team) continue;
                    const dx = target.x - shooter.x;
                    const dy = target.y - shooter.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist <= novaRadius + target.radius) {
                        applyDamage(shooter, target, 650);
                        const pushAngle = dist > 1 ? Math.atan2(dy, dx) : angle;
                        const knockbackDist = 125;
                        target.x += Math.cos(pushAngle) * knockbackDist;
                        target.y += Math.sin(pushAngle) * knockbackDist;
                        resolveMapCollision(target);
                        spawnParticles(target.x, target.y, "#e9d5ff", 10, 160);
                    }
                }
            } else if (shooter.role === "saital") {
                // サイタルのウルト（サンクチュアリ・ヒール）：範囲内の味方を2800回復！
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playUltReady();
                    gameState.camera.shake = 5;
                }

                const healRadius = 230;
                const healAmount = 2800;

                gameState.shockwaves.push({
                    x: shooter.x,
                    y: shooter.y,
                    maxRadius: healRadius,
                    color: "#34d399",
                    life: 0.42,
                    maxLife: 0.42
                });

                spawnParticles(shooter.x, shooter.y, "#34d399", 24, 240);
                spawnParticles(shooter.x, shooter.y, "#fef08a", 14, 180);

                for (const ally of gameState.entities) {
                    if (ally.dead || ally.team !== shooter.team) continue;
                    const dist = Math.hypot(ally.x - shooter.x, ally.y - shooter.y);
                    if (dist <= healRadius + ally.radius) {
                        const actualHeal = Math.min(healAmount, ally.maxHp - ally.hp);
                        ally.hp += actualHeal;
                        shooter.stats.healAmount += actualHeal;
                        spawnFloatingText(ally.x, ally.y - 36, `+${actualHeal}`, "#4ade80");
                        spawnParticles(ally.x, ally.y, "#6ee7b7", 12, 140);
                    }
                }
            } else if (shooter.role === "eric") {
                // エリックのウルト（紅蓮・影縫いの疾風斬）：ロングダッシュ＆敵1体ごと1000回復＆1340ダメージ
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.facingAngle = angle;
                shooter.dashAngle = angle;
                shooter.dashTimer = 0.8;
                shooter.dashSpeed = 1250;
                shooter.dashHitIds.clear();
                shooter.dashType = "eric_ult";
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playDash();
                    gameState.camera.shake = 8;
                }

                spawnParticles(shooter.x, shooter.y, "#be123c", 18, 260);
                spawnParticles(shooter.x, shooter.y, "#1e293b", 12, 180);
            } else if (shooter.role === "frost") {
                // フロストのウルト（アブソリュート・ゼロ）：投擲で指定位置に氷結エリアを生成
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 8;
                }

                const targetX = shooter.x + Math.cos(angle) * aimDist;
                const targetY = shooter.y + Math.sin(angle) * aimDist;

                gameState.zones.push({
                    ownerId: shooter.id,
                    team: shooter.team,
                    type: "frost_ult",
                    x: targetX,
                    y: targetY,
                    radius: 215,
                    damagePerSec: 250,
                    life: 7.0,
                    maxLife: 7.0,
                    tickTimer: 0
                });
            } else if (shooter.role === "pom") {
                // ポムのウルト（カモン！リル）：リルを召喚する
                shooter.ultCharge -= 100; // 300%のうち100%を消費
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.revealedTimer = 1.8;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playDash();
                }

                // 最大5匹までの制限。5匹いる場合は一番古いものを自爆させる
                const lils = gameState.entities.filter(e => e.ownerId === shooter.id && e.role === "lil" && !e.dead);
                if (lils.length >= 5) {
                    lils[0].hp = 0;
                }

                const spawnX = shooter.x + Math.cos(angle) * 50;
                const spawnY = shooter.y + Math.sin(angle) * 50;
                const lilId = Date.now() + Math.floor(Math.random() * 1000);
                const lil = createBrawler(lilId, "リル", shooter.team, "lil", false, spawnX, spawnY);
                lil.ownerId = shooter.id;
                gameState.entities.push(lil);
                
                spawnParticles(spawnX, spawnY, "#d946ef", 16, 160);
            } else if (shooter.role === "centaur") {
                // ケンタウロスのウルト（15m疾風突撃）：15m/秒の速度で前方へ15m突撃（1m=32px換算: 480px/s × 1.0s）
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.facingAngle = angle;
                shooter.dashAngle = angle;
                shooter.dashSpeed = 480; // 15m/s
                shooter.dashTimer = 1.0; // 15m (480px)
                shooter.dashHitIds.clear();
                shooter.dashType = "centaur_ult";
                shooter.centaurSpeedScale = 12.5; // 突撃後は最高速を維持
                shooter.revealedTimer = 2.0;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 9;
                }

                spawnParticles(shooter.x, shooter.y, "#38bdf8", 20, 240);
                spawnParticles(shooter.x, shooter.y, "#facc15", 14, 200);
            } else if (shooter.role === "rearn") {
                // レアーンのウルト（ブラッドムーン・パペット）：円の範囲内を真っ黒のブラッドムーンにし、自身を3秒間くるくる回らせる
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.rearnUltTimer = 3.0;
                shooter.revealedTimer = 3.2;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 10;
                }

                gameState.shockwaves.push({
                    x: shooter.x,
                    y: shooter.y,
                    maxRadius: shooter.rearnZoneRadius,
                    color: "#dc2626",
                    life: 0.45,
                    maxLife: 0.45
                });
                spawnParticles(shooter.x, shooter.y, "#09080f", 20, 220);
                spawnParticles(shooter.x, shooter.y, "#dc2626", 18, 220);
            } else if (shooter.role === "forever") {
                // フォーエバーのウルト（ホーネット・ラッシュ）：前方へ毎秒15の速度(480px/s)でダッシュ＆5秒間リロード4＆広角600連撃
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.facingAngle = angle;
                shooter.dashAngle = angle;
                shooter.dashSpeed = 480; // 15m/s
                shooter.dashTimer = 0.45;
                shooter.dashHitIds.clear();
                shooter.dashType = "forever_ult";
                shooter.foreverUltTimer = 5.0;
                shooter.maxAmmo = 4.0;
                shooter.ammo = 4.0;
                shooter.revealedTimer = 2.0;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 8;
                }

                spawnParticles(shooter.x, shooter.y, "#facc15", 20, 240);
                spawnParticles(shooter.x, shooter.y, "#0f172a", 12, 180);
      } else if (shooter.role === "magnarts") {
                // マグナーツのウルト（マグネティック・オーバードライブ）：
                // 1.0秒かけて範囲420px内の敵全員を足元まで引き寄せ＋5秒間リロード3発・1.0秒リロード・半径70pxの500ダメ強化通常攻撃
                shooter.ultCharge = 0;
                if (shooter.isPlayer) window.addQuestProgress?.("ult5", 1);
                shooter.facingAngle = angle;
                shooter.magnartsPullTimer = 1.0;
                shooter.magnartsUltTimer = 5.0;
                if (shooter.baseReloadTime === null) {
                    shooter.baseReloadTime = shooter.reloadTime;
                }
                shooter.reloadTime = 1.0;
                shooter.maxAmmo = 3.0;
                shooter.ammo = 3.0;
                shooter.revealedTimer = 2.0;
                shooter.outOfCombatTimer = 0;

                if (shooter.isPlayer) {
                    sound.playPiercingUlt();
                    gameState.camera.shake = 8;
                }

                spawnParticles(shooter.x, shooter.y, "#ef4444", 18, 240);
                spawnParticles(shooter.x, shooter.y, "#3b82f6", 18, 240);
            }
        }

        function applyDamage(attacker, target, amount) {
            if (target.dead) return;
            target.hp = Math.max(0, target.hp - amount);
            target.hurtFlash = 0.14;
            target.revealedTimer = 1.5;
            target.outOfCombatTimer = 0;
            
            target.stats.damageTaken += amount;

            spawnParticles(target.x, target.y, "#ef4444", 7, 130);
            spawnFloatingText(target.x, target.y - 28, `-${amount}`, "#fca5a5");

            if (attacker) {
                attacker.stats.damageDealt += amount;
                if (attacker.isPlayer) {
                    gameState.stats.damage += amount;
                    sound.playHit();
                }
            }

            if (target.hp <= 0) {
                handleBrawlerDeath(attacker, target);
            }
        }

        function handleBrawlerDeath(killer, victim) {
            victim.dead = true;
            victim.stats.deaths += 1;

            // マグナーツ専用：死亡時に進化ゲージ（ヒット数）が半減する
            if (victim.role === "magnarts") {
                victim.magnartsHitCount = Math.floor((victim.magnartsHitCount || 0) / 2);
            }

            // 人形化されていた場合は元のチームへ戻して解除
            if (victim.isPuppet) {
                victim.isPuppet = false;
                victim.team = victim.originalTeam;
                victim.puppetTimer = 0;
                victim.puppetMasterId = null;
                victim.puppetAttackCd = 0;
            }
            victim.rearnUltTimer = 0;

            if (victim.role === "lil") {
                spawnParticles(victim.x, victim.y, "#d946ef", 16, 160);
                const owner = gameState.entities.find(e => e.id === victim.ownerId);
                if (owner && !owner.dead) {
                    const prevUlt = owner.ultCharge;
                    owner.ultCharge = Math.min(owner.maxUltCharge, owner.ultCharge + 100);
                    if (owner.isPlayer && Math.floor(prevUlt/100) < Math.floor(owner.ultCharge/100)) {
                        sound.playUltReady();
                    }
                }
                if (killer && killer.isPlayer) {
                    gameState.stats.kills += 1; // ペットをキルした場合もキル数追加
                }
                return; // リルはジェムやボールを落とさない、リスポーンしない
            }

            victim.respawnTimer = 3.5;
            victim.respawnTimer = gameState.knockout.active ? 99999 : 3.5;
            victim.dashTimer = 0;

            spawnParticles(victim.x, victim.y, "#f87171", 22, 220);
            spawnParticles(victim.x, victim.y, "#fef08a", 12, 160);

            // 所持していたジェムをその場にすべてドロップ
            if (victim.gems > 0) {
                for (let i = 0; i < victim.gems; i++) {
                    spawnGem(victim.x, victim.y, true);
                }
                victim.gems = 0;
                recalculateTeamGems();
            }

            // サッカーモードでボールを持っていたらその場に落とす
            if (gameState.soccer.active && gameState.soccer.ball.holderId === victim.id) {
                gameState.soccer.ball.holderId = null;
                gameState.soccer.ball.vx = (Math.random() - 0.5) * 180;
                gameState.soccer.ball.vy = (Math.random() - 0.5) * 180;
                gameState.soccer.ball.pickupCooldown = 0.25;
            }

            if (killer) {
                killer.stats.kills += 1;
                if (killer.isPlayer) {
                    gameState.stats.kills += 1;
                    showToast(`${victim.name} を撃破！`);
                    window.addQuestProgress?.("kill10", 1);
                    window.recordMatchKills?.(gameState.stats.kills);
                }
            }
            
            if (victim.isPlayer) {
                gameState.camera.shake = 10;
                if (gameState.knockout.active) {
                    const ov = document.getElementById("respawnOverlay");
                    if (ov) {
                        ov.classList.remove("hidden");
                        ov.innerHTML = `撃破された！次のラウンドまで観戦中...`;
                    }
                }
            }
        }

        function recalculateTeamGems() {
            let blue = 0;
            let red = 0;
            for (const ent of gameState.entities) {
                if (!ent.dead) {
                    if (ent.team === "blue") blue += ent.gems;
                    else red += ent.gems;
                }
            }
            gameState.blueGems = blue;
            gameState.redGems = red;
        }

        function checkLineOfSight(x1, y1, x2, y2) {
            const dist = Math.hypot(x2 - x1, y2 - y1);
            const steps = Math.ceil(dist / 14);
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                const cx = x1 + (x2 - x1) * t;
                const cy = y1 + (y2 - y1) * t;
                const col = Math.floor(cx / TILE_SIZE);
                const row = Math.floor(cy / TILE_SIZE);
                if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
                    const tile = gameState.map[row][col];
                    if (tile === 1 || tile === 3 || tile === 5) return false;
                }
            }
            return true;
        }

        function resolveMapCollision(ent) {
            let hitWall = false;

            // 外壁バウンダリ制限
            const clampedX = Math.max(ent.radius, Math.min(MAP_WIDTH - ent.radius, ent.x));
            const clampedY = Math.max(ent.radius, Math.min(MAP_HEIGHT - ent.radius, ent.y));
            if (clampedX !== ent.x || clampedY !== ent.y) {
                ent.x = clampedX;
                ent.y = clampedY;
                hitWall = true;
            }

            const col = Math.floor(ent.x / TILE_SIZE);
            const row = Math.floor(ent.y / TILE_SIZE);

            // 近隣の3x3タイルをチェックして円形と矩形（AABB）の押し出し処理
            for (let r = row - 1; r <= row + 1; r++) {
                for (let c = col - 1; c <= col + 1; c++) {
                    if (r >= 0 && r < MAP_ROWS && c >= 0 && c < MAP_COLS) {
                        const tile = gameState.map[r][c];
                        // 1: 2.5D石壁, 3: 壊せる骨箱, 5: 松明
                        if (tile === 1 || tile === 3 || tile === 5) {
                            const tileX = c * TILE_SIZE;
                            const tileY = r * TILE_SIZE;
                            const testX = Math.max(tileX, Math.min(ent.x, tileX + TILE_SIZE));
                            const testY = Math.max(tileY, Math.min(ent.y, tileY + TILE_SIZE));
                            const distX = ent.x - testX;
                            const distY = ent.y - testY;
                            const distance = Math.hypot(distX, distY);
                            
                            if (distance < ent.radius) {
                                hitWall = true;
                                const pushDist = ent.radius - distance;
                                if (distance === 0) { 
                                    ent.x += pushDist; // 完全に中心が重なった場合のフェールセーフ
                                } else {
                                    ent.x += (distX / distance) * pushDist;
                                    ent.y += (distY / distance) * pushDist;
                                }
                            }
                        }
                    }
                }
            }
            return hitWall;
        }

        // ----------------------------------------------------------------------------
        // 7. AI思考ルーチン（壁から隙間を開けて一度もぶつからない完全ルート探索）
        // ----------------------------------------------------------------------------

        // マス (cx, cy) が「壁そのもの」または「壁に近すぎる（隙間が足りない）」か判定
        function isCellUnsafe(cx, cy, mapGrid, cols, rows, isWallFn, clearanceTiles) {
            if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return true;
            if (isWallFn(mapGrid[cy][cx])) return true;

            // 上下左右・斜めの周囲に壁があるマスは「隙間確保」のため通行禁止扱いにする
            if (clearanceTiles > 0) {
                for (let dy = -clearanceTiles; dy <= clearanceTiles; dy++) {
                    for (let dx = -clearanceTiles; dx <= clearanceTiles; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const nx = cx + dx;
                        const ny = cy + dy;
                        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || isWallFn(mapGrid[ny][nx])) {
                            return true;
                        }
                    }
                }
            }
            return false;
        }

        // 指定マスが壁や危険地帯だった場合、一番近い安全な空きマスを探す
        function findNearestSafeCell(cx, cy, mapGrid, cols, rows, isWallFn, clearanceTiles) {
            if (!isCellUnsafe(cx, cy, mapGrid, cols, rows, isWallFn, clearanceTiles)) {
                return { c: cx, r: cy };
            }
            for (let rad = 1; rad <= 4; rad++) {
                for (let dy = -rad; dy <= rad; dy++) {
                    for (let dx = -rad; dx <= rad; dx++) {
                        if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
                        const nc = cx + dx;
                        const nr = cy + dy;
                        if (!isCellUnsafe(nc, nr, mapGrid, cols, rows, isWallFn, clearanceTiles)) {
                            return { c: nc, r: nr };
                        }
                    }
                }
            }
            return { c: cx, r: cy };
        }

        // スタートからゴールまで、壁にぶつからず狭い通路も抜けられるルートを計算
        function buildSafePath(startX, startY, goalX, goalY, mapGrid, tileSize, isWallFn) {
            if (!mapGrid || !mapGrid.length || !mapGrid[0]) {
                return [{ x: goalX, y: goalY }];
            }
            const rows = mapGrid.length;
            const cols = mapGrid[0].length;

            // 通路を塞がないよう、通常は clearance=0（ただし斜め移動の角は厳格に禁止）
            // 広めのルートを優先したいので、上下左右を優先的に探索
            const rawSx = Math.max(0, Math.min(cols - 1, Math.floor(startX / tileSize)));
            const rawSy = Math.max(0, Math.min(rows - 1, Math.floor(startY / tileSize)));
            const rawGx = Math.max(0, Math.min(cols - 1, Math.floor(goalX / tileSize)));
            const rawGy = Math.max(0, Math.min(rows - 1, Math.floor(goalY / tileSize)));

            const start = findNearestSafeCell(rawSx, rawSy, mapGrid, cols, rows, isWallFn, 0);
            const goal = findNearestSafeCell(rawGx, rawGy, mapGrid, cols, rows, isWallFn, 0);

            if (start.c === goal.c && start.r === goal.r) {
                return [{ x: goalX, y: goalY }];
            }

            const visited = new Uint8Array(rows * cols);
            const parent = new Int32Array(rows * cols).fill(-1);
            const startIdx = start.r * cols + start.c;
            const goalIdx = goal.r * cols + goal.c;
            const queue = [startIdx];
            visited[startIdx] = 1;

            // 上下左右を先に調べる（角に引っかかりにくい）
            const dirs = [
                [1, 0], [-1, 0], [0, 1], [0, -1]
            ];

            let found = false;
            let head = 0;
            while (head < queue.length) {
                const cur = queue[head++];
                const cx = cur % cols;
                const cy = (cur / cols) | 0;

                if (cur === goalIdx) {
                    found = true;
                    break;
                }

                for (const [dx, dy] of dirs) {
                    const nx = cx + dx;
                    const ny = cy + dy;
                    if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
                    const nIdx = ny * cols + nx;
                    if (visited[nIdx]) continue;
                    if (isWallFn(mapGrid[ny][nx])) continue;

                    visited[nIdx] = 1;
                    parent[nIdx] = cur;
                    queue.push(nIdx);
                }
            }

            if (found) {
                const path = [];
                let step = goalIdx;
                while (step !== -1) {
                    path.push({
                        x: (step % cols) * tileSize + tileSize / 2,
                        y: ((step / cols) | 0) * tileSize + tileSize / 2
                    });
                    step = parent[step];
                }
                path.reverse();
                if (path.length > 1) path.shift();
                return path;
            }

            return [{ x: goalX, y: goalY }];
        }

        // 目的地（goalX, goalY）へ、壁から隙間を開けたルートに沿って進む共通ヘルパー
        function steerAiToward(ai, goalX, goalY, dt) {
            const mapGrid = (typeof gameState !== "undefined" && gameState.map) ? gameState.map : null;
            const tSize = (typeof TILE_SIZE !== "undefined") ? TILE_SIZE : 48;
            // 壁判定（1=壁, 3=壊れる壁/障害物など。環境に合わせて調整可）
            const isWallFn = (tile) => tile === 1 || tile === 3;

            ai.aiGoalX = goalX;
            ai.aiGoalY = goalY;

            // 目的地が大きく変わった時、またはルートが空になった時だけ再計算
            const lastGoalDist = (ai.aiLastCalcGoalX !== undefined)
                ? Math.hypot(goalX - ai.aiLastCalcGoalX, goalY - ai.aiLastCalcGoalY)
                : Infinity;

            ai.aiPathTimer = (ai.aiPathTimer || 0) - dt;
            if (!ai.aiPath || ai.aiPath.length === 0 || lastGoalDist > tSize * 1.5 || ai.aiPathTimer <= 0) {
                ai.aiPath = buildSafePath(ai.x, ai.y, goalX, goalY, mapGrid, tSize, isWallFn);
                ai.aiLastCalcGoalX = goalX;
                ai.aiLastCalcGoalY = goalY;
                ai.aiPathTimer = 0.8; // 0.8秒は同じルートを最後まで信じて進む
            }

            // 現在の経由点に到達したら次の経由点へ切り替える
            while (ai.aiPath.length > 1) {
                const wp = ai.aiPath[0];
                if (Math.hypot(wp.x - ai.x, wp.y - ai.y) < tSize * 0.45) {
                    ai.aiPath.shift();
                } else {
                    break;
                }
            }

            const target = ai.aiPath[0] || { x: goalX, y: goalY };
            const angle = Math.atan2(target.y - ai.y, target.x - ai.x);
            ai.vx = Math.cos(angle) * ai.speed;
            ai.vy = Math.sin(angle) * ai.speed;
            return angle;
        }

        function applyAiAntiStuck(ai, dt) {
            // 万が一他のキャラとぶつかって止まったら、即座に安全ルートを再計算する
            const moved = Math.hypot(ai.x - (ai.aiLastX || ai.x), ai.y - (ai.aiLastY || ai.y));
            if (Math.hypot(ai.vx, ai.vy) > 10 && moved < ai.speed * dt * 0.25) {
                ai.aiStuckTimer = (ai.aiStuckTimer || 0) + dt;
                if (ai.aiStuckTimer >= 0.2) {
                    ai.aiStuckTimer = 0;
                    ai.aiPath = null;
                    ai.aiPathTimer = 0;
                    if (ai.aiGoalX !== undefined && ai.aiGoalY !== undefined) {
                        steerAiToward(ai, ai.aiGoalX, ai.aiGoalY, dt);
                        ai.aiLastX = ai.x;
                        ai.aiLastY = ai.y;
                        return true;
                    }
                }
            } else {
                ai.aiStuckTimer = Math.max(0, (ai.aiStuckTimer || 0) - dt);
            }
            ai.aiLastX = ai.x;
            ai.aiLastY = ai.y;
            return false;
        }

        function applyAiAntiStuck(ai, dt) {
            // もし壁の角に擦って一瞬だけ止まったら、ランダムに横へ逃げるのではなく
            // 現在のターゲット（敵やジェム）へ向けてルートを再計算させる
            const moved = Math.hypot(ai.x - (ai.aiLastX || ai.x), ai.y - (ai.aiLastY || ai.y));
            if (Math.hypot(ai.vx, ai.vy) > 10 && moved < ai.speed * dt * 0.25) {
                ai.aiStuckTimer = (ai.aiStuckTimer || 0) + dt;
                if (ai.aiStuckTimer >= 0.15) {
                    ai.aiStuckTimer = 0;
                    ai.aiPathTimer = 0; // 即座にBFSを再計算させる
                    if (ai.aiGoalX !== undefined && ai.aiGoalY !== undefined) {
                        steerAiToward(ai, ai.aiGoalX, ai.aiGoalY, dt);
                        ai.aiLastX = ai.x;
                        ai.aiLastY = ai.y;
                        return true;
                    }
                }
            } else {
                ai.aiStuckTimer = Math.max(0, (ai.aiStuckTimer || 0) - dt);
            }
            ai.aiLastX = ai.x;
            ai.aiLastY = ai.y;
            return false;
        }

        function updateAiController(ai, dt) {
            ai.aiTimer -= dt;

            // 壁の角などに一瞬引っかかった場合のみルートを即時再計算
            if (applyAiAntiStuck(ai, dt)) {
                if (Math.hypot(ai.vx, ai.vy) > 5) {
                    ai.facingAngle = Math.atan2(ai.vy, ai.vx);
                }
                return;
            }

            // 近くのターゲット探索（ジェム or 敵）
            let nearestEnemy = null;
            let nearestEnemyDist = Infinity;
            for (const other of gameState.entities) {
                if (other.dead || other.team === ai.team) continue;
                const d = Math.hypot(other.x - ai.x, other.y - ai.y);
                if (other.inBush && other.revealedTimer <= 0 && d > 170) continue;
                if (d < nearestEnemyDist) {
                    nearestEnemyDist = d;
                    nearestEnemy = other;
                }
            }

            let nearestGem = null;
            let nearestGemDist = Infinity;
            for (const g of gameState.gems) {
                const d = Math.hypot(g.x - ai.x, g.y - ai.y);
                if (d < nearestGemDist) {
                    nearestGemDist = d;
                    nearestGem = g;
                }
            }

// キックオフサッカー専用AI思考（壁回避・経路探索対応版）
            if (gameState.soccer.active) {
                // リルはサッカーボールを追わないし蹴らない（単純に敵を追うのみ）
                if (ai.role === "lil") {
                    if (nearestEnemy) {
                        const moveAngle = steerAiToward(ai, nearestEnemy.x, nearestEnemy.y, dt);
                        ai.facingAngle = moveAngle;
                    } else {
                        const owner = gameState.entities.find(e => e.id === ai.ownerId);
                        if (owner && !owner.dead) {
                            const dx = owner.x - ai.x;
                            const dy = owner.y - ai.y;
                            if (Math.hypot(dx, dy) > 80) {
                                const moveAngle = steerAiToward(ai, owner.x, owner.y, dt);
                                ai.facingAngle = moveAngle;
                            } else {
                                ai.vx = 0; ai.vy = 0;
                            }
                        } else {
                            ai.vx = 0; ai.vy = 0;
                        }
                    }
                    return;
                }

                const ball = gameState.soccer.ball;
                const enemyGoalX = ai.team === "blue" ? MAP_WIDTH - TILE_SIZE * 0.6 : TILE_SIZE * 0.6;
                const enemyGoalY = MAP_HEIGHT * 0.5;

                if (ball.holderId === ai.id) {
                    const goalAngle = Math.atan2(enemyGoalY - ai.y, enemyGoalX - ai.x);
                    const distToGoal = Math.hypot(enemyGoalX - ai.x, enemyGoalY - ai.y);

                    // 敵が近づいてきたら前線の味方へパス、または空きスペースへ蹴る
                    if (nearestEnemy && nearestEnemyDist < 180) {
                        let bestAlly = null;
                        let bestAllyDistToGoal = distToGoal;
                        for (const ally of gameState.entities) {
                            if (ally.dead || ally.team !== ai.team || ally.id === ai.id) continue;
                            const dGoal = Math.hypot(enemyGoalX - ally.x, enemyGoalY - ally.y);
                            if (dGoal < bestAllyDistToGoal) {
                                bestAllyDistToGoal = dGoal;
                                bestAlly = ally;
                            }
                        }
                        
                        const rand = Math.random();
                        if (bestAlly && rand < 0.5) {
                            // 前線の味方へパス
                            const passAngle = Math.atan2(bestAlly.y - ai.y, bestAlly.x - ai.x);
                            ai.facingAngle = passAngle;
                            kickSoccerBall(ai, passAngle, false);
                            return;
                        } else if (rand < 0.75) {
                            // 何もない前方の空きスペースへスルーパス・クリア
                            const randomAngle = goalAngle + (Math.random() - 0.5) * Math.PI * 0.8;
                            ai.facingAngle = randomAngle;
                            kickSoccerBall(ai, randomAngle, false);
                            return;
                        } else {
                            // 苦し紛れにゴール方向へ蹴り出す
                            ai.facingAngle = goalAngle;
                            kickSoccerBall(ai, goalAngle, false);
                            return;
                        }
                    }

                    // ボールを持っている場合：壁を避けて敵ゴールへドリブル＆射程内でシュート！
                    const moveAngle = steerAiToward(ai, enemyGoalX, enemyGoalY, dt);
                    ai.facingAngle = moveAngle;

                    if (ai.ultCharge >= 100 && distToGoal < 680) {
                        kickSoccerBall(ai, goalAngle, true);
                    } else if (distToGoal < 420) {
                        kickSoccerBall(ai, goalAngle, false);
                    }
                    return;
                } else {
                    // ボールを追いかける or 近くの敵を牽制
                    let closestAllyToBall = null;
                    let closestAllyDist = Infinity;
                    for (const ally of gameState.entities) {
                        if (ally.dead || ally.team !== ai.team) continue;
                        const refX = ball.holderId === ally.id ? ally.x : ball.x;
                        const refY = ball.holderId === ally.id ? ally.y : ball.y;
                        const d = Math.hypot(ally.x - refX, ally.y - refY);
                        if (d < closestAllyDist) {
                            closestAllyDist = d;
                            closestAllyToBall = ally;
                        }
                    }

                    // 自分よりボールに近い味方がいる場合は群がらずに散らばる（壁回避付き）
                    if (closestAllyToBall && closestAllyToBall.id !== ai.id) {
                        const enemyGoalX = ai.team === "blue" ? MAP_WIDTH - TILE_SIZE * 3 : TILE_SIZE * 3;
                        const spreadY = (ai.id % 2 === 0) ? -160 : 160;
                        let targetX = ball.x * 0.4 + enemyGoalX * 0.6; 
                        let targetY = MAP_HEIGHT / 2 + spreadY;

                        // フィールド内に収める
                        targetX = Math.max(TILE_SIZE * 2, Math.min(MAP_WIDTH - TILE_SIZE * 2, targetX));
                        targetY = Math.max(TILE_SIZE * 2, Math.min(MAP_HEIGHT - TILE_SIZE * 2, targetY));

                        const lenTarget = Math.hypot(targetX - ai.x, targetY - ai.y);
                        
                        if (lenTarget > 40) {
                            steerAiToward(ai, targetX, targetY, dt);
                            ai.vx *= 0.95;
                            ai.vy *= 0.95;
                        } else {
                            ai.vx = 0; ai.vy = 0;
                        }

                        if (nearestEnemy && nearestEnemyDist <= ai.range * 1.05) {
                            const aimAngle = Math.atan2(nearestEnemy.y - ai.y, nearestEnemy.x - ai.x);
                            ai.facingAngle = aimAngle;
                            if (ai.ammo >= 1.0) fireBrawlerAttack(ai, aimAngle);
                        } else if (Math.hypot(ai.vx, ai.vy) > 5) {
                            ai.facingAngle = Math.atan2(ai.vy, ai.vx);
                        }
                        return;
                    }
                    
                    // 自分が一番ボールに近い場合は壁を避けてボールに向かってダッシュ！
                    const moveAngle = steerAiToward(ai, ball.x, ball.y, dt);

                    if (nearestEnemy && nearestEnemyDist <= ai.range * 1.05) {
                        const aimAngle = Math.atan2(nearestEnemy.y - ai.y, nearestEnemy.x - ai.x);
                        ai.facingAngle = aimAngle;
                        if (ai.ammo >= 1.0) fireBrawlerAttack(ai, aimAngle);
                    } else {
                        ai.facingAngle = moveAngle;
                    }
                    return;
                }
            }

       // 通常モードのリルAI思考（敵と少し距離を保って円形攻撃）
            if (ai.role === "lil") {
                if (nearestEnemy) {
                    const dx = nearestEnemy.x - ai.x;
                    const dy = nearestEnemy.y - ai.y;
                    const dist = Math.hypot(dx, dy);
                    const aimAngle = Math.atan2(dy, dx);
                    ai.facingAngle = aimAngle;

                    const idealMax = 95; // これより遠ければ近づく（攻撃範囲120pxの内側）
                    const idealMin = 70; // これより近ければ少し下がる（重なり防止）

                    if (dist > idealMax) {
                        ai.vx = Math.cos(aimAngle) * ai.speed;
                        ai.vy = Math.sin(aimAngle) * ai.speed;
                    } else if (dist < idealMin) {
                        // 近すぎるときは少しゆっくり後ろに下がる
                        ai.vx = -Math.cos(aimAngle) * (ai.speed * 0.65);
                        ai.vy = -Math.sin(aimAngle) * (ai.speed * 0.65);
                    } else {
                        // ちょうどいい間合いならその場で止まって攻撃
                        ai.vx = 0;
                        ai.vy = 0;
                    }
                } else {
                    const owner = gameState.entities.find(e => e.id === ai.ownerId);
                    if (owner && !owner.dead) {
                        const dx = owner.x - ai.x;
                        const dy = owner.y - ai.y;
                        const dist = Math.hypot(dx, dy);
                        if (dist > 80) {
                            ai.vx = (dx / dist) * ai.speed;
                            ai.vy = (dy / dist) * ai.speed;
                            ai.facingAngle = Math.atan2(dy, dx);
                        } else {
                            ai.vx = 0; ai.vy = 0;
                        }
                    } else {
                        ai.vx = 0; ai.vy = 0;
                    }
                }
                return;
            }

            if (ai.aiTimer <= 0) {
                ai.aiTimer = 0.25 + Math.random() * 0.25;
                let goalX = MAP_WIDTH * 0.5;
                let goalY = MAP_HEIGHT * 0.5;

                if (gameState.dangerZone.active) {
                    const dz = gameState.dangerZone;
                    const distToZone = Math.hypot(ai.x - dz.x, ai.y - dz.y);
                    const spreadAngle = ((ai.id * 2.1) % (Math.PI * 2));
                    const targetOffsetR = dz.radius * 0.48;
                    if (distToZone > dz.radius * 0.72) {
                        goalX = dz.x + Math.cos(spreadAngle) * targetOffsetR;
                        goalY = dz.y + Math.sin(spreadAngle) * targetOffsetR;
                    } else if (nearestEnemy && nearestEnemyDist < ai.range * 0.95) {
                        const strafe = (Math.random() < 0.5 ? 1 : -1) * (Math.PI * 0.45);
                        const aToE = Math.atan2(nearestEnemy.y - ai.y, nearestEnemy.x - ai.x);
                        goalX = Math.max(dz.x - dz.radius * 0.75, Math.min(dz.x + dz.radius * 0.75, ai.x + Math.cos(aToE + strafe) * 90));
                        goalY = Math.max(dz.y - dz.radius * 0.75, Math.min(dz.y + dz.radius * 0.75, ai.y + Math.sin(aToE + strafe) * 90));
                    } else {
                        goalX = dz.x + Math.cos(spreadAngle + gameState.time * 0.4) * targetOffsetR;
                        goalY = dz.y + Math.sin(spreadAngle + gameState.time * 0.4) * targetOffsetR;
                    }
                } else if (ai.gems >= 4 && ai.hp < ai.maxHp * 0.55) {
                    // ジェムを多く持っている場合は自陣側へ後退
                    goalX = ai.spawnX;
                    goalY = ai.spawnY;
                } else if (nearestGem && nearestGemDist < 420) {
                    goalX = nearestGem.x;
                    goalY = nearestGem.y;
                } else if (nearestEnemy) {
                    const idealRange = ai.range * 0.72;
                    const angleToEnemy = Math.atan2(nearestEnemy.y - ai.y, nearestEnemy.x - ai.x);
                    if (nearestEnemyDist > idealRange) {
                        goalX = nearestEnemy.x;
                        goalY = nearestEnemy.y;
                    } else {
                        // 適度な距離を保ちつつ横ステップ
                        const strafe = (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2);
                        goalX = ai.x + Math.cos(angleToEnemy + strafe) * 120;
                        goalY = ai.y + Math.sin(angleToEnemy + strafe) * 120;
                    }
                } else if (gameState.knockout.active) {
                    // ノックアウト時：敵が視界にいなければマップ中央〜敵陣方向へ積極的に索敵
                    const patrolX = ai.team === "blue" ? MAP_WIDTH * 0.58 : MAP_WIDTH * 0.42;
                    goalX = patrolX + (Math.random() - 0.5) * 260;
                    goalY = MAP_HEIGHT * 0.5 + (Math.random() - 0.5) * 380;
                }

                const dx = goalX - ai.x;
                const dy = goalY - ai.y;
                const len = Math.hypot(dx, dy);
                if (len > 10) {
                    ai.aiMoveDir.x = dx / len;
                    ai.aiMoveDir.y = dy / len;
                } else {
                    ai.aiMoveDir.x = 0;
                    ai.aiMoveDir.y = 0;
                }

                // 決まった目的地をAI自身に保存しておく
                ai.aiGoalX = goalX;
                ai.aiGoalY = goalY;
            }

            // 保存された目的地に向かってBFS最短ルートで壁を避けて移動
            if (ai.aiGoalX !== undefined && ai.aiGoalY !== undefined) {
                steerAiToward(ai, ai.aiGoalX, ai.aiGoalY, dt);
            }
            if (nearestEnemy && nearestEnemyDist <= ai.range * 1.05) {
                const aimAngle = Math.atan2(nearestEnemy.y - ai.y, nearestEnemy.x - ai.x);
                ai.facingAngle = aimAngle;
                if (ai.ultCharge >= 100 && (ai.role === "blaze" || ai.role === "viper" || ai.role === "titan" || ai.role === "saital" || ai.role === "eric" || ai.role === "frost" || ai.role === "centaur" || ai.role === "rearn" || ai.role === "forever")) {
                    triggerBrawlerUlt(ai, aimAngle, nearestEnemyDist);
                } else if (ai.ammo >= 1.0) {
                    fireBrawlerAttack(ai, aimAngle);
                }
            } else if (Math.hypot(ai.vx, ai.vy) > 5) {
                ai.facingAngle = Math.atan2(ai.vy, ai.vx);
            }
        }

        // ----------------------------------------------------------------------------
        // 8. ゲーム全体アップデート処理
        // ----------------------------------------------------------------------------
        function resetAfterSoccerGoal(concedingTeam) {
            const sc = gameState.soccer;
            const ball = sc.ball;
            ball.holderId = null;
            ball.lastKickerId = null;
            ball.vx = 0;
            ball.vy = 0;
            ball.superShot = false;
            ball.pickupCooldown = 0.4;

            // 先に一点決めると「失点した敵チーム側」にボールがスポーンする
            ball.x = concedingTeam === "red" ? MAP_WIDTH * 0.68 : MAP_WIDTH * 0.32;
            ball.y = MAP_HEIGHT * 0.5;

            for (const ent of gameState.entities) {
                ent.dead = false;
                ent.respawnTimer = 0;
                ent.hp = ent.maxHp;
                ent.ammo = ent.maxAmmo;
                ent.dashTimer = 0;
                ent.x = ent.spawnX;
                ent.y = ent.spawnY;
            }
            document.getElementById("respawnOverlay").classList.add("hidden");
            spawnParticles(ball.x, ball.y, "#34d399", 20, 180);
        }

        function triggerSoccerSuddenDeath() {
            const sc = gameState.soccer;
            if (sc.suddenDeath) return;
            sc.suddenDeath = true;
            window.addQuestProgress?.("suddenDeath", 1);
            gameState.camera.shake = 14;
            sound.playPiercingUlt();
            showToast("サドンデス突入！フィールドの壁がすべて消滅！");

            // 外周とフィールド内の壁をすべて消滅させる
            for (let r = 0; r < MAP_ROWS; r++) {
                for (let c = 0; c < MAP_COLS; c++) {
                    if (gameState.map[r][c] === 1 || gameState.map[r][c] === 3 || gameState.map[r][c] === 5) {
                        gameState.map[r][c] = 0;
                        if ((r + c) % 2 === 0) {
                            spawnParticles((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, "#facc15", 5, 160);
                        }
                    }
                }
            }
        }

        function updateSoccerMode(dt) {
            const sc = gameState.soccer;
            const ball = sc.ball;

            // ゴール直後の小休止演出
            if (sc.goalResetTimer > 0) {
                sc.goalResetTimer -= dt;
                if (sc.goalResetTimer <= 0 && gameState.status === "playing") {
                    const lastConceding = sc.lastConcedingTeam || "red";
                    resetAfterSoccerGoal(lastConceding);
                }
                return;
            }

            // 3分（180秒）タイマー進行
            if (!sc.suddenDeath) {
                sc.matchTimer = Math.max(0, sc.matchTimer - dt);
                const mins = Math.floor(sc.matchTimer / 60);
                const secs = Math.floor(sc.matchTimer % 60);
                document.getElementById("hudSoccerClock").textContent =
                    `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

                if (sc.matchTimer <= 0) {
                    // 3分経って 1対1 の場合のみサドンデスになり壁が全部消える
                    if (sc.blueGoals === 1 && sc.redGoals === 1) {
                        triggerSoccerSuddenDeath();
                        document.getElementById("hudSoccerClock").textContent = "SUDDEN!";
                    } else if (sc.blueGoals !== sc.redGoals) {
                        finishMatch(sc.blueGoals > sc.redGoals);
                        return;
                    } else {
                        // 0-0 の場合も延長サドンデスへ突入
                        triggerSoccerSuddenDeath();
                        document.getElementById("hudSoccerClock").textContent = "SUDDEN!";
                    }
                }
            }

            if (ball.pickupCooldown > 0) ball.pickupCooldown = Math.max(0, ball.pickupCooldown - dt);

            const holder = ball.holderId ? gameState.entities.find((e) => e.id === ball.holderId && !e.dead) : null;
            if (holder) {
                ball.x = holder.x + Math.cos(holder.facingAngle) * (holder.radius + 10);
                ball.y = holder.y + Math.sin(holder.facingAngle) * (holder.radius + 10);
                ball.vx = 0;
                ball.vy = 0;
                ball.spin += dt * 8;
            } else {
                ball.holderId = null;
                ball.x += ball.vx * dt;
                ball.y += ball.vy * dt;
                const speed = Math.hypot(ball.vx, ball.vy);
                ball.spin += speed * dt * 0.04;

                if (ball.superShot && speed > 300) {
                    spawnParticles(ball.x, ball.y, "#facc15", 2, 70);
                }

                // 摩擦減速
                const drag = ball.superShot ? 0.5 : 0.25;
                ball.vx *= Math.pow(drag, dt);
                ball.vy *= Math.pow(drag, dt);
                if (speed < 25) {
                    ball.vx = 0;
                    ball.vy = 0;
                    ball.superShot = false;
                }

                // タイル壁との反射（ウルトシュートの壁破壊オフ・常に反射）
                const col = Math.floor(ball.x / TILE_SIZE);
                const row = Math.floor(ball.y / TILE_SIZE);
                if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
                    const tile = gameState.map[row][col];
                    if (tile === 1 || tile === 3 || tile === 5) {
                        const tileCenterX = (col + 0.5) * TILE_SIZE;
                        const tileCenterY = (row + 0.5) * TILE_SIZE;
                        if (Math.abs(ball.x - tileCenterX) > Math.abs(ball.y - tileCenterY)) {
                            ball.vx = -ball.vx * 0.78;
                            ball.x += Math.sign(ball.x - tileCenterX) * 8;
                        } else {
                            ball.vy = -ball.vy * 0.78;
                            ball.y += Math.sign(ball.y - tileCenterY) * 8;
                        }
                        ball.superShot = false;
                    }
                }

                // 上下境界バウンド
                if (ball.y < TILE_SIZE + ball.radius) {
                    ball.y = TILE_SIZE + ball.radius;
                    ball.vy = Math.abs(ball.vy) * 0.8;
                } else if (ball.y > MAP_HEIGHT - TILE_SIZE - ball.radius) {
                    ball.y = MAP_HEIGHT - TILE_SIZE - ball.radius;
                    ball.vy = -Math.abs(ball.vy) * 0.8;
                }

                // キャラクターによるボール拾い判定（蹴った本人はクールダウン中拾えないが、他人は拾える）
                for (const ent of gameState.entities) {
                    if (ent.dead) continue;
                    if (ent.id === ball.lastKickerId && ball.pickupCooldown > 0) continue;
                    
                    if (Math.hypot(ent.x - ball.x, ent.y - ball.y) < ent.radius + ball.radius + 18) {
                        ball.holderId = ent.id;
                        ball.superShot = false;
                        if (ent.isPlayer) showToast("ボール所持！攻撃でシュート / ウルトで超高速シュート！");
                        break;
                    }
                }
            }

            // ゴールライン判定（左ゴール＝赤得点 / 右ゴール＝青得点）を少し広げて壁反射を防ぐ
            const inGoalY = ball.y >= 5.0 * TILE_SIZE && ball.y <= 13.0 * TILE_SIZE;
            if (inGoalY && ball.x <= TILE_SIZE * 1.5) {
                if (ball.lastKickerTeam === "blue") {
                    // 自陣へのオウンゴール防止（見えない壁で反射）
                    ball.x = TILE_SIZE * 1.5;
                    ball.vx = Math.abs(ball.vx) * 0.8;
                } else {
                    // 赤チーム得点！
                    sc.redGoals += 1;
                    sc.lastConcedingTeam = "blue";
                    document.getElementById("redGemCount").textContent = sc.redGoals;
                    gameState.camera.shake = 12;
                    sound.playEnd(false);
                    spawnParticles(ball.x, ball.y, "#f43f5e", 28, 260);
                    if (sc.redGoals >= 2) {
                        finishMatch(false);
                        return;
                    }
                    showToast("RED GOAL!! 失点した青陣地にボール出現！");
                    sc.goalResetTimer = 2.5;
                }
            } else if (inGoalY && ball.x >= MAP_WIDTH - TILE_SIZE * 1.5) {
                if (ball.lastKickerTeam === "red") {
                    // 自陣へのオウンゴール防止（見えない壁で反射）
                    ball.x = MAP_WIDTH - TILE_SIZE * 1.5;
                    ball.vx = -Math.abs(ball.vx) * 0.8;
                } else {
                    // 青チーム得点！
                    sc.blueGoals += 1;
                    window.addQuestProgress?.("soccerGoal5", 1);
                    sc.lastConcedingTeam = "red";
                    document.getElementById("blueGemCount").textContent = sc.blueGoals;
                    gameState.camera.shake = 12;
                    sound.playGem();
                    spawnParticles(ball.x, ball.y, "#38bdf8", 28, 260);
                    if (sc.blueGoals >= 2) {
                        finishMatch(true);
                        return;
                    }
                    showToast("BLUE GOAL!! 失点した赤陣地にボール出現！");
                    sc.goalResetTimer = 2.5;
                }
            } else {
                // ゴール枠外の左右壁跳ね返り
                if (ball.x < TILE_SIZE + ball.radius) {
                    ball.x = TILE_SIZE + ball.radius;
                    ball.vx = Math.abs(ball.vx) * 0.8;
                } else if (ball.x > MAP_WIDTH - TILE_SIZE - ball.radius) {
                    ball.x = MAP_WIDTH - TILE_SIZE - ball.radius;
                    ball.vx = -Math.abs(ball.vx) * 0.8;
                }
            }
        }

        function resetKnockoutRound() {
            const ko = gameState.knockout;
            ko.currentRound += 1;
            ko.lastRoundWinner = null;

            // マップと戦場エフェクトを新ラウンド用に初期化
            gameState.map = createKnockoutArenaMap();
            gameState.projectiles = [];
            gameState.zones = [];
            gameState.particles = [];
            gameState.shockwaves = [];
            gameState.afterimages = [];

            // 召喚ペット（リル）を除去
            gameState.entities = gameState.entities.filter((e) => e.role !== "lil");

            // 全キャラクターを初期位置へ復帰・全回復（ウルトゲージは引き継ぎ）
            for (const ent of gameState.entities) {
                ent.dead = false;
                ent.respawnTimer = 0;
                ent.hp = ent.maxHp;
                ent.ammo = ent.maxAmmo;
                ent.dashTimer = 0;
                ent.slowTimer = 0;
                ent.slipTimer = 0;
                ent.centaurSpeedScale = 3.5;
                ent.axeChargeTimer = 0;
                ent.rearnUltTimer = 0;
                ent.burstQueue = [];
                if (ent.role === "forever") {
                    ent.foreverChargedShot = false;
                    ent.foreverHuntActive = false;
                    ent.foreverUltTimer = 0;
                    ent.maxAmmo = 1.0;
                    ent.ammo = 1.0;
                }
                if (ent.isPuppet) {
                    ent.isPuppet = false;
                    ent.team = ent.originalTeam;
                    ent.puppetTimer = 0;
                    ent.puppetMasterId = null;
                }
                ent.x = ent.spawnX;
                ent.y = ent.spawnY;
                ent.vx = 0;
                ent.vy = 0;
                ent.facingAngle = ent.team === "blue" ? 0 : Math.PI;
            }

            const ov = document.getElementById("respawnOverlay");
            if (ov) {
                ov.classList.add("hidden");
                ov.innerHTML = `撃破された！復活まで <span id="respawnSec" class="text-white text-lg">3</span> 秒...`;
            }

            document.getElementById("hudSoccerClock").textContent = `ROUND ${ko.currentRound}`;
        }

        function updateKnockoutMode(dt) {
            const ko = gameState.knockout;
            const banner = document.getElementById("countdownBanner");

            if (ko.roundResetTimer > 0) {
                ko.roundResetTimer -= dt;
                if (ko.roundResetTimer <= 0 && gameState.status === "playing") {
                    resetKnockoutRound();
                }
                return;
            }

            let blueAlive = 0;
            let redAlive = 0;
            for (const ent of gameState.entities) {
                if (ent.dead || ent.role === "lil") continue;
                const origTeam = ent.originalTeam || ent.team;
                if (origTeam === "blue") blueAlive++;
                else if (origTeam === "red") redAlive++;
            }

            // 生存人数バナー表示
            banner.classList.remove("hidden");
            banner.className = "mt-2 px-4 py-1 rounded-full bg-slate-900/90 border border-slate-600/80 text-slate-100 font-black text-xs sm:text-sm tracking-wider shadow-lg";
            banner.textContent = `生存数：BLUE ${blueAlive} vs ${redAlive} RED`;

            // どちらかのチームが全滅したら相手チームに＋1点
            if (blueAlive === 0 || redAlive === 0) {
                if (redAlive === 0 && blueAlive > 0) {
                    ko.blueRounds += 1;
                    ko.lastRoundWinner = "blue";
                    document.getElementById("blueGemCount").textContent = ko.blueRounds;
                    sound.playGem();
                    gameState.camera.shake = 10;
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-sky-400 text-slate-950 font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                    if (ko.blueRounds >= 3) {
                        finishMatch(true);
                        return;
                    }
                } else if (blueAlive === 0 && redAlive > 0) {
                    ko.redRounds += 1;
                    ko.lastRoundWinner = "red";
                    document.getElementById("redGemCount").textContent = ko.redRounds;
                    sound.playEnd(false);
                    gameState.camera.shake = 10;
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-rose-500 text-white font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                    if (ko.redRounds >= 3) {
                        finishMatch(false);
                        return;
                    }
                } else {
                    // 完全相打ちの場合はドローで次ラウンドへ
                    ko.lastRoundWinner = "draw";
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                }
                ko.roundResetTimer = 2.2;
            }
        }

        function updateGame(dt) {
            gameState.time += dt;

            if (gameState.camera.shake > 0) {
                gameState.camera.shake = Math.max(0, gameState.camera.shake - dt * 28);
            }

            if (gameState.status !== "playing") return;

            // ゴール後・ノックアウトラウンド間の休止中は全員の動きを止める
            const isGoalPause =
                (gameState.soccer.active && gameState.soccer.goalResetTimer > 0) ||
                (gameState.knockout.active && gameState.knockout.roundResetTimer > 0);

            // 中央ジェム鉱脈からの定期スポーン（サッカー・危険地帯・ノックアウト時は無効）
            if (!gameState.soccer.active && !gameState.dangerZone.active && !gameState.knockout.active && !gameState.siege?.active) {
                gameState.gemSpawnerTimer -= dt;
                if (gameState.gemSpawnerTimer <= 0) {
                    gameState.gemSpawnerTimer = selectedGameMode === "gem_rush" ? 3.5 : 6.5;
                    if (gameState.gems.length < 14) {
                        spawnGem(MAP_WIDTH * 0.5, MAP_HEIGHT * 0.5, false);
                        spawnParticles(MAP_WIDTH * 0.5, MAP_HEIGHT * 0.5, "#22d3ee", 10, 100);
                    }
                }
            }
            // ★ フォートレスモードの毎フレーム更新（タイマー・フェーズ切替・資源湧き）
            if (gameState.siege && gameState.siege.active) {
                if (typeof updateSiege === "function") updateSiege(dt);
                if (typeof updateSiegeTimerUI === "function") updateSiegeTimerUI();
            }

            // キャラクター更新
            for (const ent of gameState.entities) {
                ent.capePhase += dt * 7.5;
                if (ent.hurtFlash > 0) ent.hurtFlash = Math.max(0, ent.hurtFlash - dt);
                if (ent.revealedTimer > 0) ent.revealedTimer = Math.max(0, ent.revealedTimer - dt);
                if (ent.axeSwingAnim > 0) ent.axeSwingAnim = Math.max(0, ent.axeSwingAnim - dt);
                if (ent.foreverSwingAnim > 0) ent.foreverSwingAnim = Math.max(0, ent.foreverSwingAnim - dt);

                if (ent.dead) {
                    if (ent.role === "lil") {
                        gameState.entities.splice(gameState.entities.indexOf(ent), 1);
                        continue;
                    }
                    // ノックアウトモードではそのラウンド中の復活なし
                    if (gameState.knockout.active) {
                        continue;
                    }
                    ent.respawnTimer -= dt;
                    if (ent.isPlayer) {
                        document.getElementById("respawnOverlay").classList.remove("hidden");
                        const secEl = document.getElementById("respawnSec");
                        if (secEl) secEl.textContent = Math.max(1, Math.ceil(ent.respawnTimer));
                    }
                    if (ent.respawnTimer <= 0) {
                        ent.dead = false;
                        ent.hp = ent.maxHp;
                        ent.ammo = ent.maxAmmo;
                        ent.x = ent.spawnX;
                        ent.y = ent.spawnY;
                        ent.dashTimer = 0;
                        ent.slowTimer = 0;
                        ent.slipTimer = 0;
                        ent.centaurSpeedScale = 3.5;
                        ent.axeChargeTimer = 0;
                        ent.rearnUltTimer = 0;
                        if (ent.role === "forever") {
                            ent.foreverChargedShot = false;
                            ent.foreverHuntActive = false;
                            ent.foreverUltTimer = 0;
                            ent.maxAmmo = 1.0;
                            ent.ammo = 1.0;
                        }
                        if (ent.isPuppet) {
                            ent.isPuppet = false;
                            ent.team = ent.originalTeam;
                            ent.puppetTimer = 0;
                            ent.puppetMasterId = null;
                        }
                        if (ent.isPlayer) {
                            document.getElementById("respawnOverlay").classList.add("hidden");
                            showToast("戦場へ復帰した！");
                        }
                        spawnParticles(ent.x, ent.y, "#38bdf8", 16, 160);
                    }
                    continue;
                }

                // レアーン専用パッシブ：自分の周囲の大きめの円内に敵がいるとウルトが自動で溜まる
                if (ent.role === "rearn" && ent.rearnUltTimer <= 0 && !ent.isPuppet && !isGoalPause) {
                    let enemyInAura = false;
                    for (const other of gameState.entities) {
                        if (other.dead || other.team === ent.team) continue;
                        if (Math.hypot(other.x - ent.x, other.y - ent.y) <= ent.rearnZoneRadius + other.radius) {
                            enemyInAura = true;
                            break;
                        }
                    }
                    if (enemyInAura) {
                        const prevUlt = ent.ultCharge;
                        ent.ultCharge = Math.min(ent.maxUltCharge, ent.ultCharge + 14 * dt);
                        if (ent.isPlayer && prevUlt < 100 && ent.ultCharge >= 100) {
                            sound.playUltReady();
                            showToast("ウルトチャージ完了！ブラッドムーン発動可能！");
                        }
                    }
                }

                // レアーン専用ウルト発動中：3秒間くるくる回転し、終了時に円内の敵を5秒間人形化
                if (ent.role === "rearn" && ent.rearnUltTimer > 0) {
                    ent.rearnUltTimer -= dt;
                    ent.facingAngle += dt * 14;
                    ent.vx = 0;
                    ent.vy = 0;
                    if (Math.random() < 0.5) {
                        spawnParticles(ent.x, ent.y, "#dc2626", 1, 90);
                    }
                    if (ent.rearnUltTimer <= 0) {
                        ent.rearnUltTimer = 0;
                        let puppetCount = 0;
                        for (const target of gameState.entities) {
                            if (target.dead || target.team === ent.team || target.role === "lil") continue;
                            if (Math.hypot(target.x - ent.x, target.y - ent.y) <= ent.rearnZoneRadius + target.radius) {
                                // 3秒後に円の中にいた敵を黒く染めて人形化！5秒後に解除され、体力の半分をレアーンへ献上する
                                target.isPuppet = true;
                                target.team = ent.team;
                                target.puppetTimer = 5.0;
                                target.puppetMasterId = ent.id;
                                target.puppetSpin = 0;
                                target.puppetAttackCd = 0;
                                target.dashTimer = 0;
                                target.rearnUltTimer = 0;
                                puppetCount++;

                                // ボールを所持していれば落とす
                                if (gameState.soccer.active && gameState.soccer.ball.holderId === target.id) {
                                    gameState.soccer.ball.holderId = null;
                                    gameState.soccer.ball.vx = (Math.random() - 0.5) * 200;
                                    gameState.soccer.ball.vy = (Math.random() - 0.5) * 200;
                                }
                                spawnParticles(target.x, target.y, "#09080f", 20, 180);
                                spawnParticles(target.x, target.y, "#a855f7", 14, 160);
                                spawnFloatingText(target.x, target.y - 42, "人形支配(5秒)！", "#c084fc");
                            }
                        }
                        if (ent.isPlayer) {
                            sound.playPiercingUlt();
                            gameState.camera.shake = 12;
                            showToast(puppetCount > 0 ? `ブラッドムーン発動！${puppetCount}体を5秒間人形化！` : "円内に敵がいなかった…");
                        }
                    }
                    continue;
                }

                // 人形化状態（黒く染められ、くるくる回り手を横に上げながら敵に攻撃し続ける／5秒で解除時に体力半分をレアーンへ献上）
                if (ent.isPuppet) {
                    ent.puppetTimer -= dt;
                    if (ent.puppetTimer <= 0) {
                        // 5秒経過で人形化解除：現在の体力の半分をレアーンに収める
                        const tribute = Math.max(1, Math.floor(ent.hp * 0.5));
                        ent.hp = Math.max(1, ent.hp - tribute);
                        ent.hurtFlash = 0.2;
                        ent.stats.damageTaken += tribute;
                        spawnFloatingText(ent.x, ent.y - 40, `-${tribute} (体力献上)`, "#c084fc");
                        spawnParticles(ent.x, ent.y, "#a855f7", 18, 170);

                        const master = gameState.entities.find((e) => e.id === ent.puppetMasterId && !e.dead);
                        if (master) {
                            master.stats.damageDealt += tribute;
                            const actualHeal = Math.min(tribute, master.maxHp - master.hp);
                            master.hp += actualHeal;
                            master.stats.healAmount += actualHeal;
                            spawnFloatingText(master.x, master.y - 42, `+${actualHeal} (吸収)`, "#d8b4fe");
                            spawnParticles(master.x, master.y, "#c084fc", 18, 160);
                            if (master.isPlayer) {
                                sound.playGem();
                                showToast(`${ent.name} から体力を半分(${tribute})回収した！`);
                            }
                        }

                        ent.isPuppet = false;
                        ent.team = ent.originalTeam;
                        ent.puppetTimer = 0;
                        ent.puppetMasterId = null;
                        ent.puppetAttackCd = 0;
                        continue;
                    }

                    ent.puppetSpin += dt * 11;
                    ent.facingAngle = ent.puppetSpin;
                    if (ent.puppetAttackCd > 0) ent.puppetAttackCd -= dt;

                    let nearestTarget = null;
                    let minDist = Infinity;
                    for (const other of gameState.entities) {
                        if (other.dead || other.team === ent.team) continue;
                        const d = Math.hypot(other.x - ent.x, other.y - ent.y);
                        if (d < minDist) {
                            minDist = d;
                            nearestTarget = other;
                        }
                    }

                    if (nearestTarget && !isGoalPause) {
                        const a = Math.atan2(nearestTarget.y - ent.y, nearestTarget.x - ent.x);
                        const chaseSpd = Math.max(ent.speed, 130);
                        ent.vx = Math.cos(a) * chaseSpd;
                        ent.vy = Math.sin(a) * chaseSpd;

                        if (minDist <= ent.radius + nearestTarget.radius + 16 && ent.puppetAttackCd <= 0) {
                            ent.puppetAttackCd = 0.45;
                            applyDamage(ent, nearestTarget, 420);
                            spawnParticles(nearestTarget.x, nearestTarget.y, "#dc2626", 8, 120);
                        }
                    } else {
                        ent.vx = 0;
                        ent.vy = 0;
                    }

                    ent.x += ent.vx * dt;
                    ent.y += ent.vy * dt;
                    ent.walkAnim += dt * 12;
                    resolveMapCollision(ent);
                    continue;
                }

                // 攻撃クールダウン＆リロード＆自然回復
                if (ent.attackCooldown > 0) ent.attackCooldown = Math.max(0, ent.attackCooldown - dt);

                // フォーエバー専用：ウルト5秒間タイマー＆リロード4管理
                if (ent.role === "forever" && ent.foreverUltTimer > 0) {
                    ent.foreverUltTimer -= dt;
                    if (ent.foreverUltTimer <= 0) {
                        ent.foreverUltTimer = 0;
                        ent.maxAmmo = 1.0;
                        ent.ammo = Math.min(1.0, ent.ammo);
                        if (ent.isPlayer) showToast("ホーネット・ラッシュ終了！");
                    }
                }

                // フォーエバー専用：ウルト5秒間タイマー＆リロード4管理
                if (ent.role === "forever" && ent.foreverUltTimer > 0) {
                    ent.foreverUltTimer -= dt;
                    if (ent.foreverUltTimer <= 0) {
                        ent.foreverUltTimer = 0;
                        ent.maxAmmo = 1.0;
                        ent.ammo = Math.min(1.0, ent.ammo);
                        if (ent.isPlayer) showToast("ホーネット・ラッシュ終了！");
                    }
                }

 // マグナーツ専用：1.0秒かけて徐々に範囲内（420px）の敵全員を自分の足元まで引き寄せる
                if (ent.role === "magnarts") {
                    if (ent.magnartsPullTimer > 0) {
                        const prevTimer = ent.magnartsPullTimer;
                        ent.magnartsPullTimer = Math.max(0, ent.magnartsPullTimer - dt);
                        const pullRadius = 420; // ウルト範囲

                        for (const enemy of gameState.entities) {
                            // 生存している敵チーム全員が対象
                            if (enemy.dead || enemy.id === ent.id || enemy.team === ent.team) continue;
                            const dx = ent.x - enemy.x;
                            const dy = ent.y - enemy.y;
                            const dist = Math.hypot(dx, dy);

                            if (dist > 0 && dist <= pullRadius) {
                                // 残り時間(prevTimer)に対して経過時間(dt)の割合ずつ進むことで、1.0秒かけて徐々に足元へ到達
                                const stepRatio = prevTimer <= dt ? 1.0 : Math.min(1.0, dt / prevTimer);
                                const nx = enemy.x + dx * stepRatio;
                                const ny = enemy.y + dy * stepRatio;

                                // 壁にめり込まないか確認して移動
                                const col = Math.floor(nx / TILE_SIZE);
                                const row = Math.floor(ny / TILE_SIZE);
                                if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
                                    const tile = gameState.map[row][col];
                                    if (tile !== 1 && tile !== 5) {
                                        enemy.x = nx;
                                        enemy.y = ny;
                                    }
                                }
                            }
                        }

                        // 引き寄せ中の磁力エフェクト
                        if (Math.random() < 0.5) {
                            const rAng = Math.random() * Math.PI * 2;
                            const rDist = 40 + Math.random() * 360;
                            spawnParticles(
                                ent.x + Math.cos(rAng) * rDist,
                                ent.y + Math.sin(rAng) * rDist,
                                Math.random() < 0.5 ? "#ef4444" : "#3b82f6",
                                1,
                                90
                            );
                        }
                    }

                    if (ent.magnartsUltTimer > 0) {
                        ent.magnartsUltTimer -= dt;
                        if (ent.magnartsUltTimer <= 0) {
                            ent.magnartsUltTimer = 0;
                            ent.maxAmmo = 1.0;
                            ent.ammo = Math.min(1.0, ent.ammo);
                            if (ent.baseReloadTime !== null) {
                                ent.reloadTime = ent.baseReloadTime;
                            }
                            if (ent.isPlayer) showToast("マグネティック・オーバードライブ終了！");
                        }
                    }
                }

                if (ent.ammo < ent.maxAmmo) {
                    const activeReloadTime = (ent.role === "forever" && ent.foreverUltTimer > 0) ? 0.6 : ent.reloadTime;
                    ent.ammo = Math.min(ent.maxAmmo, ent.ammo + dt / activeReloadTime);
                }

                ent.outOfCombatTimer += dt;
                if (ent.outOfCombatTimer >= 3.5 && ent.hp < ent.maxHp && ent.role !== "lil") {
                    const regen = Math.min(ent.maxHp - ent.hp, ent.maxHp * 0.1 * dt);
                    ent.hp += regen;
                }

                // サイタル等の時間差バースト射撃キュー処理
                if (ent.burstQueue && ent.burstQueue.length > 0) {
                    for (let bIdx = ent.burstQueue.length - 1; bIdx >= 0; bIdx--) {
                        ent.burstQueue[bIdx].delay -= dt;
                        if (ent.burstQueue[bIdx].delay <= 0) {
                            const shot = ent.burstQueue.splice(bIdx, 1)[0];
                            spawnSaitalShot(ent, shot);
                        }
                    }
                }

                // ダッシュ中処理 (ブレイズ、エリック、ケンタウロスなど)
                if (ent.dashTimer > 0) {
                    ent.dashTimer -= dt;
                    ent.x += Math.cos(ent.dashAngle) * ent.dashSpeed * dt;
                    ent.y += Math.sin(ent.dashAngle) * ent.dashSpeed * dt;

                    // ケンタウロスウルト：フィールド内の壁・草むら・骨箱・松明を破壊しながら突き進む
                    if (ent.dashType === "centaur_ult") {
                        const smashRadius = ent.radius + 16;
                        const minCol = Math.max(1, Math.floor((ent.x - smashRadius) / TILE_SIZE));
                        const maxCol = Math.min(MAP_COLS - 2, Math.floor((ent.x + smashRadius) / TILE_SIZE));
                        const minRow = Math.max(1, Math.floor((ent.y - smashRadius) / TILE_SIZE));
                        const maxRow = Math.min(MAP_ROWS - 2, Math.floor((ent.y + smashRadius) / TILE_SIZE));

                        for (let r = minRow; r <= maxRow; r++) {
                            for (let c = minCol; c <= maxCol; c++) {
                                const tile = gameState.map[r][c];
                                if (tile === 1 || tile === 2 || tile === 3 || tile === 5) {
                                    const tx = (c + 0.5) * TILE_SIZE;
                                    const ty = (r + 0.5) * TILE_SIZE;
                                    gameState.map[r][c] = 0;
                                    if (tile === 2) {
                                        spawnParticles(tx, ty, "#10b981", 10, 140);
                                    } else if (tile === 3) {
                                        spawnParticles(tx, ty, "#e2e8f0", 14, 180);
                                        spawnGem(tx, ty, true);
                                    } else {
                                        spawnParticles(tx, ty, "#94a3b8", 12, 180);
                                        spawnParticles(tx, ty, "#facc15", 6, 150);
                                        if (ent.isPlayer) gameState.camera.shake = Math.max(gameState.camera.shake, 5);
                                    }
                                }
                            }
                        }
                    }

                    resolveMapCollision(ent);

                    // 残像と軌跡
                    if (Math.random() < 0.75) {
                        gameState.afterimages.push({
                            x: ent.x,
                            y: ent.y,
                            facingAngle: ent.dashAngle,
                            life: 0.22,
                            maxLife: 0.22,
                            type: ent.dashType
                        });
                        const pColor = ent.dashType === "blaze_ult"
                            ? "#fb923c"
                            : ent.dashType === "centaur_ult"
                            ? "#38bdf8"
                            : ent.dashType === "forever_ult"
                            ? "#facc15"
                            : "#94a3b8";
                        spawnParticles(ent.x, ent.y, pColor, 2, 70);
                    }

                    // ダッシュ軌道上の敵へダメージ
                    const hitReach = ent.dashType === "centaur_ult" ? 46 : 14;
                    for (const target of gameState.entities) {
                        if (target.dead || target.team === ent.team) continue;
                        if (ent.dashHitIds.has(target.id)) continue;
                        if (Math.hypot(target.x - ent.x, target.y - ent.y) < ent.radius + target.radius + hitReach) {
                            ent.dashHitIds.add(target.id);
                            
                            if (ent.dashType === "blaze_ult") {
                                applyDamage(ent, target, 1280);
                                target.x += Math.cos(ent.dashAngle) * 42;
                                target.y += Math.sin(ent.dashAngle) * 42;
                                resolveMapCollision(target);

                                // 敵に当たるごとにウルトを14%回収
                                ent.ultCharge = Math.min(100, ent.ultCharge + 14);
                                if (ent.isPlayer && ent.ultCharge >= 100) {
                                    sound.playUltReady();
                                    showToast("ウルトチャージ完了！");
                                }
                            } else if (ent.dashType === "eric_attack") {
                                applyDamage(ent, target, 840);
                                ent.ultCharge = Math.min(100, ent.ultCharge + 15);
                                if (ent.isPlayer && ent.ultCharge >= 100) {
                                    sound.playUltReady();
                                    showToast("ウルトチャージ完了！");
                                }
                            } else if (ent.dashType === "eric_ult") {
                                applyDamage(ent, target, 1340);
                                const healAmount = 1000;
                                const actualHeal = Math.min(healAmount, ent.maxHp - ent.hp);
                                ent.hp += actualHeal;
                                ent.stats.healAmount += actualHeal;
                                spawnFloatingText(ent.x, ent.y - 38, `+${actualHeal}`, "#4ade80");
                                spawnParticles(target.x, target.y, "#be123c", 8, 150);
                            } else if (ent.dashType === "centaur_ult") {
                                // ケンタウロスウルト：火力700＆範囲外へノックバック＆ボール強制ドロップ
                                applyDamage(ent, target, 700);
                                // 突撃ラインの外側へ大きく弾き飛ばす
                                const dx = target.x - ent.x;
                                const dy = target.y - ent.y;
                                const cross = Math.cos(ent.dashAngle) * dy - Math.sin(ent.dashAngle) * dx;
                                const sideDir = cross >= 0 ? 1 : -1;
                                const knockAngle = ent.dashAngle + sideDir * (Math.PI * 0.42);
                                const knockDist = 155;
                                target.x += Math.cos(knockAngle) * knockDist;
                                target.y += Math.sin(knockAngle) * knockDist;
                                resolveMapCollision(target);
                                spawnParticles(target.x, target.y, "#facc15", 14, 200);

                                // ボールを所持していれば強制ドロップ
                                if (gameState.soccer.active && gameState.soccer.ball.holderId === target.id) {
                                    gameState.soccer.ball.holderId = null;
                                    gameState.soccer.ball.vx = Math.cos(knockAngle) * 320;
                                    gameState.soccer.ball.vy = Math.sin(knockAngle) * 320;
                                    gameState.soccer.ball.pickupCooldown = 0.65;
                                    showToast(`${target.name} が突撃で吹き飛ばされボールを落とした！`);
                                }
                            }
                        }
                    }
                    continue;
                }

                // ケンタウロス：5秒間斧チャージタイマー更新（プレイヤー用）
                if (ent.role === "centaur" && ent.isPlayer) {
                    const isChargingStick = input.attackStick.active && !input.attackStick.isCanceled;
                    const isChargingMouse = input.mouseCharge.active;
                    const holdingBall = gameState.soccer.active && gameState.soccer.ball.holderId === ent.id;
                    if ((isChargingStick || isChargingMouse) && !holdingBall && ent.ammo >= 1.0 && ent.attackCooldown <= 0) {
                        ent.axeChargeTimer = Math.min(5.0, ent.axeChargeTimer + dt);
                    } else {
                        ent.axeChargeTimer = 0;
                    }
                }

                // 通常移動入力（プレイヤー or AI）
                if (isGoalPause) {
                    ent.vx = 0;
                    ent.vy = 0;
                } else if (ent.isPlayer) {
                    let moveX = 0;
                    let moveY = 0;

                    if (input.keys["KeyW"] || input.keys["ArrowUp"]) moveY -= 1;
                    if (input.keys["KeyS"] || input.keys["ArrowDown"]) moveY += 1;
                    if (input.keys["KeyA"] || input.keys["ArrowLeft"]) moveX -= 1;
                    if (input.keys["KeyD"] || input.keys["ArrowRight"]) moveX += 1;

                    if (input.moveStick.active) {
                        moveX = input.moveStick.dx;
                        moveY = input.moveStick.dy;
                    } else if (moveX !== 0 || moveY !== 0) {
                        const len = Math.hypot(moveX, moveY);
                        moveX /= len;
                        moveY /= len;
                    }

                    ent.vx = moveX * ent.speed;
                    ent.vy = moveY * ent.speed;

                    if (input.mouse.active && !input.attackStick.active && !input.ultStick.active) {
                        const worldMouseX = input.mouse.x - viewWidth / 2 + gameState.camera.x;
                        const worldMouseY = input.mouse.y - viewHeight / 2 + gameState.camera.y;
                        ent.facingAngle = Math.atan2(worldMouseY - ent.y, worldMouseX - ent.x);
                    } else if (Math.hypot(ent.vx, ent.vy) > 10) {
                        ent.facingAngle = Math.atan2(ent.vy, ent.vx);
                    }
                } else {
                    updateAiController(ent, dt);
                }

                // フォーエバー専用パッシブ：目の先の細い範囲にHP半分以下の敵がいる場合のみ足の速さが2倍＆通常攻撃が壁貫通
                if (ent.role === "forever" && !isGoalPause) {
                    const huntRange = 480;
                    const huntHalfAngle = (Math.PI * 10) / 180;
                    let lowHpDetected = false;

                    for (const target of gameState.entities) {
                        if (target.dead || target.team === ent.team) continue;
                        if (target.hp > target.maxHp * 0.5) continue;
                        const dist = Math.hypot(target.x - ent.x, target.y - ent.y);
                        if (dist <= huntRange + target.radius) {
                            const angleTo = Math.atan2(target.y - ent.y, target.x - ent.x);
                            let diff = Math.abs(angleTo - ent.facingAngle);
                            if (diff > Math.PI) diff = Math.PI * 2 - diff;
                            if (diff <= huntHalfAngle) {
                                lowHpDetected = true;
                                break;
                            }
                        }
                    }

                    ent.foreverHuntActive = lowHpDetected;
                    if (lowHpDetected) {
                        ent.vx *= 2.0;
                        ent.vy *= 2.0;
                        if (Math.hypot(ent.vx, ent.vy) > 10 && Math.random() < 0.4) {
                            spawnParticles(ent.x, ent.y + 6, "#facc15", 1, 55);
                        }
                    }
                }

                // ケンタウロス専用：加速システム（3.5 → 最大12.5）＆体当たり攻撃（350〜1200ダメージ）
                if (ent.role === "centaur" && !isGoalPause) {
                    const inputMag = Math.hypot(ent.vx, ent.vy);
                    if (inputMag > 5) {
                        // 走り続けると徐々に加速（従来の半分の速度：dt * 1.0）
                        ent.centaurSpeedScale = Math.min(12.5, ent.centaurSpeedScale + dt * 1.0);
                        const dynamicSpeed = (ent.centaurSpeedScale / 3.5) * ent.speed;
                        ent.vx = (ent.vx / inputMag) * dynamicSpeed;
                        ent.vy = (ent.vy / inputMag) * dynamicSpeed;

                        if (ent.centaurSpeedScale >= 9.0 && Math.random() < 0.45) {
                            spawnParticles(ent.x, ent.y + 8, "#38bdf8", 1, 50);
                        }

                        // 走ることでも徐々にウルトが溜まる（現在の速度が高いほど増加量がアップ）
                        const runSpeedRatio = Math.max(0, Math.min(1, (ent.centaurSpeedScale - 3.5) / (12.5 - 3.5)));
                        const runUltGain = (0.8 + runSpeedRatio * 5.2) * dt;
                        const prevRunUlt = ent.ultCharge;
                        ent.ultCharge = Math.min(ent.maxUltCharge, ent.ultCharge + runUltGain);
                        if (ent.isPlayer && prevRunUlt < 100 && ent.ultCharge >= 100) {
                            sound.playUltReady();
                            showToast("ウルトチャージ完了！15m疾風突撃 発動可能！");
                        }
                    } else {
                        // 立ち止まると初期速度(3.5)へ戻る
                        ent.centaurSpeedScale = Math.max(3.5, ent.centaurSpeedScale - dt * 6.0);
                    }

                    // 体当たりクールダウン減算
                    for (const tid in ent.ramHitCooldowns) {
                        ent.ramHitCooldowns[tid] -= dt;
                        if (ent.ramHitCooldowns[tid] <= 0) delete ent.ramHitCooldowns[tid];
                    }

                    // 移動中の敵への体当たり判定（最低350〜最大1200ダメージ / 速度12超えでノックバック＆ボールドロップ）
                    if (inputMag > 5) {
                        const speedRatio = Math.max(0, Math.min(1, (ent.centaurSpeedScale - 3.5) / (12.5 - 3.5)));
                        const ramDamage = Math.round(350 + 850 * speedRatio);
                        const isOver12 = ent.centaurSpeedScale > 12.0;
                        for (const target of gameState.entities) {
                            if (target.dead || target.team === ent.team) continue;
                            if (ent.ramHitCooldowns[target.id]) continue;
                            if (Math.hypot(target.x - ent.x, target.y - ent.y) < ent.radius + target.radius + 6) {
                                ent.ramHitCooldowns[target.id] = 0.65;
                                applyDamage(ent, target, ramDamage);
                                const pushA = Math.atan2(target.y - ent.y, target.x - ent.x);
                                const knockDist = isOver12 ? 125 : (16 + speedRatio * 24);
                                target.x += Math.cos(pushA) * knockDist;
                                target.y += Math.sin(pushA) * knockDist;
                                resolveMapCollision(target);
                                spawnParticles(target.x, target.y, isOver12 ? "#facc15" : "#38bdf8", isOver12 ? 16 : 10, isOver12 ? 210 : 160);

                                if (isOver12 && gameState.soccer.active && gameState.soccer.ball.holderId === target.id) {
                                    gameState.soccer.ball.holderId = null;
                                    gameState.soccer.ball.vx = Math.cos(pushA) * 320;
                                    gameState.soccer.ball.vy = Math.sin(pushA) * 320;
                                    gameState.soccer.ball.pickupCooldown = 0.65;
                                    showToast(`${target.name} を超高速体当たりで吹き飛ばしボールを落とした！`);
                                }

                                const prevUlt = ent.ultCharge;
                                ent.ultCharge = Math.min(ent.maxUltCharge, ent.ultCharge + 8);
                                if (ent.isPlayer && prevUlt < 100 && ent.ultCharge >= 100) {
                                    sound.playUltReady();
                                    showToast("ウルトチャージ完了！15m疾風突撃 発動可能！");
                                }
                            }
                        }
                    }
                }

                // スローダウン処理
                if (ent.slowTimer > 0) {
                    ent.slowTimer = Math.max(0, ent.slowTimer - dt);
                    ent.vx *= 0.5;
                    ent.vy *= 0.5;
                }

                // 氷のスリップ（慣性）処理
                if (ent.slipTimer > 0) {
                    ent.slipTimer = Math.max(0, ent.slipTimer - dt);
                    ent.slipVx = (ent.slipVx !== undefined) ? ent.slipVx : ent.vx;
                    ent.slipVy = (ent.slipVy !== undefined) ? ent.slipVy : ent.vy;
                    
                    ent.slipVx += (ent.vx - ent.slipVx) * dt * 1.5;
                    ent.slipVy += (ent.vy - ent.slipVy) * dt * 1.5;
                    
                    ent.vx = ent.slipVx;
                    ent.vy = ent.slipVy;
                    
                    // ボール所持中に滑ると落とす
                    if (gameState.soccer.active && gameState.soccer.ball.holderId === ent.id) {
                        gameState.soccer.ball.holderId = null;
                        gameState.soccer.ball.vx = (Math.random() - 0.5) * 300;
                        gameState.soccer.ball.vy = (Math.random() - 0.5) * 300;
                        gameState.soccer.ball.pickupCooldown = 0.6;
                        showToast(`${ent.name} が氷で滑ってボールを手放した！`);
                    }
                } else {
                    ent.slipVx = ent.vx;
                    ent.slipVy = ent.vy;
                }

                ent.x += ent.vx * dt;
                ent.y += ent.vy * dt;
                if (Math.hypot(ent.vx, ent.vy) > 12 && !isGoalPause) {
                    ent.walkAnim += dt * 11;
                }
                const hitWall = resolveMapCollision(ent);

                // ケンタウロス：壁につっかえたりぶつかると減速する
                if (ent.role === "centaur" && hitWall && !isGoalPause) {
                    ent.centaurSpeedScale = Math.max(3.5, ent.centaurSpeedScale - dt * 7.5);
                }

                // 草むら（ダークブッシュ）潜伏判定
                const footCol = Math.floor(ent.x / TILE_SIZE);
                const footRow = Math.floor(ent.y / TILE_SIZE);
                ent.inBush = (
                    footRow >= 0 && footRow < MAP_ROWS &&
                    footCol >= 0 && footCol < MAP_COLS &&
                    gameState.map[footRow][footCol] === 2
                );

         // リルの自動攻撃処理（毎秒620ダメージ ＋ 円形衝撃波エフェクト ＋ 1ヒットごとに親のウルト6%回復）
                if (ent.role === "lil" && !isGoalPause) {
                    // 衝撃波エフェクトのタイマーを進める
                    if (ent.lilWaveTimer > 0) {
                        ent.lilWaveTimer = Math.max(0, ent.lilWaveTimer - dt);
                    }

                    ent.lilTickTimer -= dt;
                    if (ent.lilTickTimer <= 0) {
                        ent.lilTickTimer = 1.0;
                        const dmgRadius = 120;
                        ent.lilWaveTimer = 0.45; // 0.45秒かけて円形エフェクトを広げる
                        ent.lilWaveRadius = dmgRadius;

                        let hitEnemy = false;
                        for (const target of gameState.entities) {
                            if (target.dead || target.team === ent.team) continue;
                            const dist = Math.hypot(target.x - ent.x, target.y - ent.y);
                            if (dist < target.radius + dmgRadius) {
                                applyDamage(ent, target, ent.damage);
                                spawnParticles(target.x, target.y, "#d946ef", 5, 80);
                                hitEnemy = true;
                            }
                        }
                        if (hitEnemy) {
                            spawnParticles(ent.x, ent.y, "#fbcfe8", 8, 100);
                            const owner = gameState.entities.find(e => e.id === ent.ownerId);
                            if (owner && !owner.dead) {
                                const prevUlt = owner.ultCharge;
                                owner.ultCharge = Math.min(owner.maxUltCharge, owner.ultCharge + 6);
                                if (owner.isPlayer && Math.floor(prevUlt/100) < Math.floor(owner.ultCharge/100)) {
                                    sound.playUltReady();
                                }
                            }
                        }
                    }
                }
            }
            
            // カメラ追従（プレイヤー中心、ゴール時はボール中心、ノックアウト死亡時は生存中の味方を観戦）
            if (gameState.soccer.active && gameState.soccer.goalResetTimer > 0) {
                const ball = gameState.soccer.ball;
                const targetCamX = Math.max(viewWidth * 0.42, Math.min(MAP_WIDTH - viewWidth * 0.42, ball.x));
                const targetCamY = Math.max(viewHeight * 0.42, Math.min(MAP_HEIGHT - viewHeight * 0.42, ball.y));
                gameState.camera.x += (targetCamX - gameState.camera.x) * Math.min(1, dt * 6);
                gameState.camera.y += (targetCamY - gameState.camera.y) * Math.min(1, dt * 6);
            } else {
                let focusEnt = getPlayer();
                if (gameState.knockout.active && focusEnt && focusEnt.dead) {
                    focusEnt =
                        gameState.entities.find((e) => !e.dead && e.role !== "lil" && e.team === "blue") ||
                        gameState.entities.find((e) => !e.dead && e.role !== "lil") ||
                        focusEnt;
                }
                if (focusEnt) {
                    const targetCamX = Math.max(viewWidth * 0.42, Math.min(MAP_WIDTH - viewWidth * 0.42, focusEnt.x));
                    const targetCamY = Math.max(viewHeight * 0.42, Math.min(MAP_HEIGHT - viewHeight * 0.42, focusEnt.y));
                    gameState.camera.x += (targetCamX - gameState.camera.x) * Math.min(1, dt * 8);
                    gameState.camera.y += (targetCamY - gameState.camera.y) * Math.min(1, dt * 8);
                }
            }

            // 弾丸（プロジェクタイル）更新
            for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
                const p = gameState.projectiles[i];
                p.life -= dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;

                if (p.type === "blaze_orb" && Math.random() < 0.65) {
                    spawnParticles(p.x, p.y, "#f97316", 1, 35);
                } else if (p.type === "pom_flask") {
                    const progress = 1 - (p.life / p.maxLife);
                    p.x = p.startX + (p.targetX - p.startX) * progress;
                    p.y = p.startY + (p.targetY - p.startY) * progress;

                    if (p.life <= 0) {
                        // 着弾爆発
                        spawnParticles(p.x, p.y, "#d946ef", 16, 150);
                        gameState.shockwaves.push({
                            x: p.x, y: p.y, maxRadius: p.radius, color: "#d946ef", life: 0.2, maxLife: 0.2
                        });
                        for (const target of gameState.entities) {
                            if (target.dead || target.team === p.team) continue;
                            const dist = Math.hypot(target.x - p.x, target.y - p.y);
                            if (dist < target.radius + p.radius) {
                                const attacker = gameState.entities.find((e) => e.id === p.ownerId);
                                applyDamage(attacker, target, p.damage);
                                if (attacker && !attacker.dead && p.ultGain > 0) {
                                    const prevUlt = attacker.ultCharge;
                                    attacker.ultCharge = Math.min(attacker.maxUltCharge, attacker.ultCharge + p.ultGain);
                                    if (attacker.isPlayer && Math.floor(prevUlt/100) < Math.floor(attacker.ultCharge/100)) {
                                        sound.playUltReady();
                                    }
                                }
                            }
                        }
                        gameState.projectiles.splice(i, 1);
                        continue;
                    }
                    continue; // 飛行中は当たり判定なし
                } else if (p.type === "viper_snipe") {
                    spawnParticles(p.x, p.y, "#f472b6", 1, 25);
                } else if (p.type === "viper_pierce_ult") {
                    spawnParticles(p.x, p.y, "#f472b6", 2, 60);
                    spawnParticles(p.x, p.y, "#fde047", 1, 50);
                } else if (p.type === "titan_orb" && Math.random() < 0.45) {
                    spawnParticles(p.x, p.y, "#a855f7", 1, 30);
                } else if (p.type === "saital_center") {
                    spawnParticles(p.x, p.y, "#34d399", 1, 35);
                } else if (p.type === "saital_outer" && Math.random() < 0.5) {
                    spawnParticles(p.x, p.y, "#a7f3d0", 1, 25);
                } else if (p.type === "forever_sting") {
                    if (Math.random() < 0.55) spawnParticles(p.x, p.y, "#fde047", 1, 30);
                } else if (p.type === "forever_super_sting") {
                    spawnParticles(p.x, p.y, "#facc15", 2, 55);
                } else if (p.type === "magnarts_shot") {
                    if (Math.random() < 0.65) spawnParticles(p.x, p.y, "#38bdf8", 1, 35);
                } else if (p.type === "magnarts_shot") {
                    if (Math.random() < 0.65) spawnParticles(p.x, p.y, "#38bdf8", 1, 35);
                } else if (p.type === "magnarts_ult_orb") {
                    if (Math.random() < 0.8) {
                        spawnParticles(p.x, p.y, Math.random() < 0.5 ? "#ef4444" : "#3b82f6", 2, 55);
                    }
                } else if (p.type === "rearn_homing") {
                    // レアーンの弧を描きながら敵をホーミングする壁貫通弾
                    const elapsedRatio = 1 - (p.life / p.maxLife);
                    let curAngle = Math.atan2(p.vy, p.vx);

                    // 近くの敵を探索してホーミング追尾
                    let targetEnemy = null;
                    let bestDist = 340;
                    for (const cand of gameState.entities) {
                        if (cand.dead || cand.team === p.team) continue;
                        const d = Math.hypot(cand.x - p.x, cand.y - p.y);
                        if (cand.inBush && cand.revealedTimer <= 0 && d > 165) continue;
                        if (d < bestDist) {
                            bestDist = d;
                            targetEnemy = cand;
                        }
                    }

                    let desiredAngle = p.baseAngle - p.curveSide * Math.max(0, (0.45 - elapsedRatio) * 0.9);
                    if (targetEnemy && elapsedRatio > 0.14) {
                        desiredAngle = Math.atan2(targetEnemy.y - p.y, targetEnemy.x - p.x);
                    } else if (elapsedRatio > 0.2) {
                        // 敵がいなくても左右から正面へ綺麗に弧を描いて収束
                        desiredAngle = p.baseAngle - p.curveSide * 0.25;
                    }

                    let diff = desiredAngle - curAngle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    const turnRate = targetEnemy ? 5.6 : 3.2;
                    curAngle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

                    p.vx = Math.cos(curAngle) * p.speed;
                    p.vy = Math.sin(curAngle) * p.speed;

                    if (Math.random() < 0.55) {
                        spawnParticles(p.x, p.y, "#a855f7", 1, 28);
                    }
                }

                if (p.life <= 0) {
                    gameState.projectiles.splice(i, 1);
                    continue;
                }

                // マップ壁・骨箱との衝突チェック
                const col = Math.floor(p.x / TILE_SIZE);
                const row = Math.floor(p.y / TILE_SIZE);
                if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
                    const tile = gameState.map[row][col];
                    if (tile === 1 || tile === 5) {
                        if (!p.wallPiercing) {
                            const wallHitColor = p.type.startsWith("viper")
                                ? "#f472b6"
                                : p.type === "titan_orb"
                                ? "#c084fc"
                                : p.type.startsWith("saital")
                                ? "#34d399"
                                : p.type === "magnarts_shot"
                                ? "#38bdf8"
                                : "#fbbf24";
                            spawnParticles(p.x, p.y, wallHitColor, 8, 110);
                            gameState.projectiles.splice(i, 1);
                            continue;
                        }
                    } else if (tile === 3) {
                        gameState.map[row][col] = 0;
                        const boxX = (col + 0.5) * TILE_SIZE;
                        const boxY = (row + 0.5) * TILE_SIZE;
                        spawnParticles(boxX, boxY, "#e2e8f0", 16, 180);
                        spawnGem(boxX, boxY, true);
                        if (!p.piercing) {
                            gameState.projectiles.splice(i, 1);
                            continue;
                        }
                    }
                }

                // キャラクターとの命中チェック（敵へのダメージ ＋ サポーター弾による味方回復）
                let hitSomething = false;
                for (const target of gameState.entities) {
                    if (target.dead) continue;
                    if (target.id === p.ownerId) continue;
                    if (p.hitEntityIds && p.hitEntityIds.has(target.id)) continue;

                    const dist = Math.hypot(target.x - p.x, target.y - p.y);
                    if (dist < target.radius + p.radius) {
                        if (target.team === p.team) {
                            // 同じチーム（味方）に当たった場合：回復効果を持つ弾なら味方を回復！
                            if (p.healAmount && p.healAmount > 0) {
                                if (p.hitEntityIds) p.hitEntityIds.add(target.id);
                                const actualHeal = Math.min(p.healAmount, target.maxHp - target.hp);
                                target.hp += actualHeal;
                                const healer = gameState.entities.find((e) => e.id === p.ownerId);
                                if (healer) healer.stats.healAmount += actualHeal;
                                spawnParticles(target.x, target.y, "#34d399", 8, 120);
                                spawnFloatingText(target.x, target.y - 30, `+${actualHeal}`, "#4ade80");

                                if (healer && !healer.dead && p.ultGain > 0) {
                                    const prevUlt = healer.ultCharge;
                                    healer.ultCharge = Math.min(healer.maxUltCharge, healer.ultCharge + p.ultGain);
                                    if (healer.isPlayer && Math.floor(prevUlt/100) < Math.floor(healer.ultCharge/100)) {
                                        sound.playUltReady();
                                    }
                                }
                            }
                            continue;
                        }

                        // 敵キャラクターへの命中
                        if (p.hitEntityIds) p.hitEntityIds.add(target.id);
                        const attacker = gameState.entities.find((e) => e.id === p.ownerId);
                        applyDamage(attacker, target, p.damage);

                     // フォーエバー：400ダメージの弾を当てると、次の1発が1500ダメージに強化される！
                        if (p.type === "forever_sting" && attacker && !attacker.dead) {
                            attacker.foreverChargedShot = true;
                            spawnFloatingText(attacker.x, attacker.y - 44, "次弾 1500 DMG!", "#facc15");
                            spawnParticles(attacker.x, attacker.y - 16, "#facc15", 10, 120);
                        }

// マグナーツ：通常弾＆ウルト強化攻撃ヒット時にカウント加算＆進化通知＆15発以上で目の前引き寄せ
                        if ((p.type === "magnarts_shot" || p.type === "magnarts_ult_orb") && attacker && !attacker.dead) {
                            attacker.magnartsHitCount = (attacker.magnartsHitCount || 0) + 1;
                            const hits = attacker.magnartsHitCount;

                            // 15発以上：通常弾を当てたあと自分の目の前（48px先）まで敵を持ってくる
                            if (p.type === "magnarts_shot" && hits >= 15 && !target.dead) {
                                const pullAng = Math.atan2(target.y - attacker.y, target.x - attacker.x);
                                const destX = attacker.x + Math.cos(pullAng) * 48;
                                const destY = attacker.y + Math.sin(pullAng) * 48;
                                const col = Math.floor(destX / TILE_SIZE);
                                const row = Math.floor(destY / TILE_SIZE);
                                if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
                                    const tile = gameState.map[row][col];
                                    if (tile !== 1 && tile !== 5) {
                                        target.x = destX;
                                        target.y = destY;
                                        spawnParticles(destX, destY, "#a855f7", 10, 140);
                                    }
                                }
                            }
                        }

                        if (attacker && !attacker.dead && p.ultGain > 0) {
                            const prevUlt = attacker.ultCharge;
                            attacker.ultCharge = Math.min(attacker.maxUltCharge, attacker.ultCharge + p.ultGain);
                            if (attacker.isPlayer && Math.floor(prevUlt/100) < Math.floor(attacker.ultCharge/100)) {
                                sound.playUltReady();
                                showToast("ウルトチャージ完了！発動可能！");
                            }
                        }

                        if (p.piercing) {
                            const pierceColor = p.type.startsWith("saital") ? "#34d399" : "#f472b6";
                            spawnParticles(target.x, target.y, pierceColor, 10, 160);
                        } else {
                            hitSomething = true;
                            break;
                        }
                    }
                }

                if (hitSomething) {
                    gameState.projectiles.splice(i, 1);
                }
            }

            // 滞留エリア（ゾーン）更新
            for (let i = gameState.zones.length - 1; i >= 0; i--) {
                const z = gameState.zones[i];
                z.life -= dt;
                z.tickTimer -= dt;

                // フロスト通常攻撃：持ち主の座標にのみ追従させ、向き（angle）は固定する
                if (z.type === "frost_attack") {
                    const owner = gameState.entities.find(e => e.id === z.ownerId);
                    if (owner && !owner.dead) {
                        z.x = owner.x;
                        z.y = owner.y;
                    }
                }

                // 視覚的なパーティクル発生
                if (z.type === "frost_attack" && Math.random() < 0.4) {
                    const r = Math.random() * z.radius;
                    const a = z.angle + (Math.random() - 0.5) * z.spread;
                    // 壁貫通なし：壁越しにはエフェクトを出さない
                    if (checkLineOfSight(z.x, z.y, z.x + Math.cos(a)*r, z.y + Math.sin(a)*r)) {
                        spawnParticles(z.x + Math.cos(a)*r, z.y + Math.sin(a)*r, "#67e8f9", 1, 40);
                    }
                } else if (z.type === "frost_ult" && Math.random() < 0.6) {
                    const a = Math.random() * Math.PI * 2;
                    const r = Math.random() * z.radius;
                    spawnParticles(z.x + Math.cos(a)*r, z.y + Math.sin(a)*r, "#a5f3fc", 1, 30);
                }

                if (z.tickTimer <= 0) {
                    z.tickTimer = 0.5; // 0.5秒ごとにダメージと効果を適用
                    const dmg = z.damagePerSec * 0.5;
                    for (const target of gameState.entities) {
                        if (target.dead || target.team === z.team) continue;
                        
                        let hit = false;
                        const dist = Math.hypot(target.x - z.x, target.y - z.y);
                        
                        if (z.type === "frost_attack") {
                            if (dist <= z.radius + target.radius) {
                                let angleTo = Math.atan2(target.y - z.y, target.x - z.x);
                                let diff = Math.abs(angleTo - z.angle);
                                if (diff > Math.PI) diff = Math.PI * 2 - diff;
                                if (diff <= z.spread / 2) {
                                    // 壁貫通なし：間に障害物があるかチェック
                                    if (checkLineOfSight(z.x, z.y, target.x, target.y)) {
                                        hit = true;
                                    }
                                }
                            }
                        } else if (z.type === "frost_ult") {
                            if (dist <= z.radius + target.radius) hit = true;
                        }

                        if (hit) {
                            const owner = gameState.entities.find(e => e.id === z.ownerId);
                            applyDamage(owner, target, dmg);
                            if (z.type === "frost_attack") {
                                target.slowTimer = 1.5;
                            } else if (z.type === "frost_ult") {
                                target.slipTimer = 0.6;
                            }
                            if (owner && owner.isPlayer && owner.ultCharge < 100) {
                                const prevUlt = owner.ultCharge;
                                owner.ultCharge = Math.min(owner.maxUltCharge, owner.ultCharge + 3);
                                if (Math.floor(prevUlt/100) < Math.floor(owner.ultCharge/100)) sound.playUltReady();
                            }
                        }
                    }
                }

                if (z.life <= 0) {
                    gameState.zones.splice(i, 1);
                }
            }

            // ジェム更新＆回収判定
            for (let i = gameState.gems.length - 1; i >= 0; i--) {
                const g = gameState.gems[i];
                g.bobPhase += dt * 4.5;
                if (g.pickupDelay > 0) g.pickupDelay = Math.max(0, g.pickupDelay - dt);

                g.x += g.vx * dt;
                g.y += g.vy * dt;
                g.vx *= Math.pow(0.04, dt);
                g.vy *= Math.pow(0.04, dt);
                g.x = Math.max(TILE_SIZE * 1.2, Math.min(MAP_WIDTH - TILE_SIZE * 1.2, g.x));
                g.y = Math.max(TILE_SIZE * 1.2, Math.min(MAP_HEIGHT - TILE_SIZE * 1.2, g.y));

                if (g.pickupDelay <= 0) {
                    for (const ent of gameState.entities) {
                        if (ent.dead || ent.role === "lil") continue;
                        if (Math.hypot(ent.x - g.x, ent.y - g.y) < ent.radius + 18) {
                            ent.gems += 1;
                            recalculateTeamGems();
                            spawnParticles(g.x, g.y, "#22d3ee", 8, 110);
                            if (ent.isPlayer) {
                                sound.playGem();
                                showToast("ダイヤモンド獲得！");
                            }
                            gameState.gems.splice(i, 1);
                            break;
                        }
                    }
                }
            }

            // パーティクル・衝撃波・ダメージ表記・残像の更新
            for (let i = gameState.particles.length - 1; i >= 0; i--) {
                const pt = gameState.particles[i];
                pt.life -= dt;
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                pt.vx *= Math.pow(0.15, dt);
                pt.vy *= Math.pow(0.15, dt);
                if (pt.life <= 0) gameState.particles.splice(i, 1);
            }

            for (let i = gameState.shockwaves.length - 1; i >= 0; i--) {
                const sw = gameState.shockwaves[i];
                sw.life -= dt;
                if (sw.life <= 0) gameState.shockwaves.splice(i, 1);
            }

            for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
                const ft = gameState.floatingTexts[i];
                ft.life -= dt;
                ft.y -= 32 * dt;
                if (ft.life <= 0) gameState.floatingTexts.splice(i, 1);
            }

            for (let i = gameState.afterimages.length - 1; i >= 0; i--) {
                const aiImg = gameState.afterimages[i];
                aiImg.life -= dt;
                if (aiImg.life <= 0) gameState.afterimages.splice(i, 1);
            }

            // サッカーモード更新 or 危険地帯モード更新 or ノックアウトモード更新 or ダイヤモンドハント勝利条件更新
            if (gameState.soccer.active) {
                updateSoccerMode(dt);
                const banner = document.getElementById("countdownBanner");
                if (gameState.soccer.suddenDeath) {
                    banner.classList.remove("hidden");
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                } else {
                    banner.classList.add("hidden");
                }
                return;
            }

            if (gameState.knockout.active) {
                updateKnockoutMode(dt);
                return;
            }

            if (gameState.dangerZone.active) {
                const dz = gameState.dangerZone;
                let blueIn = false;
                let redIn = false;

                for (const ent of gameState.entities) {
                    if (ent.dead || ent.role === "lil") continue;
                    if (Math.hypot(ent.x - dz.x, ent.y - dz.y) <= dz.radius + ent.radius * 0.5) {
                        if (ent.team === "blue") blueIn = true;
                        else if (ent.team === "red") redIn = true;
                    }
                }

                dz.bluePresent = blueIn;
                dz.redPresent = redIn;
                dz.contested = blueIn && redIn;

                // 1人で踏んでもみんなで踏んでも一定のスピード（約50秒で100%）で進行（両方踏んでいるときはどちらも増える）
                const captureRate = 2.0;
                if (blueIn) {
                    dz.blueProgress = Math.min(100, dz.blueProgress + captureRate * dt);
                }
                if (redIn) {
                    dz.redProgress = Math.min(100, dz.redProgress + captureRate * dt);
                }

                const bluePct = Math.floor(dz.blueProgress);
                const redPct = Math.floor(dz.redProgress);
                document.getElementById("blueGemCount").textContent = `${bluePct}%`;
                document.getElementById("redGemCount").textContent = `${redPct}%`;

                const banner = document.getElementById("countdownBanner");
                if (dz.contested) {
                    banner.classList.remove("hidden");
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                    banner.textContent = `⚠️ 両チーム同時制圧中！ BLUE ${bluePct}% / RED ${redPct}%`;
                } else if (blueIn) {
                    banner.classList.remove("hidden");
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-sky-400 text-slate-950 font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                    banner.textContent = `BLUE 制圧中... ${bluePct}%`;
                } else if (redIn) {
                    banner.classList.remove("hidden");
                    banner.className = "mt-2 px-4 py-1 rounded-full bg-rose-500 text-white font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                    banner.textContent = `RED 制圧中... ${redPct}%`;
                } else {
                    banner.classList.add("hidden");
                }

                if (gameState.status !== "ended") {
                    if (dz.blueProgress >= 100) {
                        dz.blueProgress = 100;
                        finishMatch(true);
                    } else if (dz.redProgress >= 100) {
                        dz.redProgress = 100;
                        finishMatch(false);
                    }
                }
                return;
            }

            // スコアHUD更新 ＆ 10ジェムカウントダウン勝利条件
            document.getElementById("blueGemCount").textContent = gameState.blueGems;
            document.getElementById("redGemCount").textContent = gameState.redGems;

            const banner = document.getElementById("countdownBanner");
            let leadingTeam = null;
            if (gameState.blueGems >= 10 && gameState.blueGems > gameState.redGems) {
                leadingTeam = "blue";
            } else if (gameState.redGems >= 10 && gameState.redGems > gameState.blueGems) {
                leadingTeam = "red";
            }

            if (leadingTeam) {
                if (gameState.countdownTeam !== leadingTeam) {
                    gameState.countdownTeam = leadingTeam;
                    gameState.countdownTimer = 15.0;
                }
                gameState.countdownTimer -= dt;
                if (banner) {
                    banner.classList.remove("hidden");
                    banner.className = leadingTeam === "blue"
                        ? "mt-2 px-4 py-1 rounded-full bg-sky-400 text-slate-950 font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse"
                        : "mt-2 px-4 py-1 rounded-full bg-rose-500 text-white font-black text-xs sm:text-sm tracking-wider shadow-lg animate-pulse";
                }
                const countdownSecEl = document.getElementById("countdownSec");
                if (countdownSecEl) {
                    countdownSecEl.textContent = Math.max(0, Math.ceil(gameState.countdownTimer));
                }

                if (gameState.countdownTimer <= 0) {
                    finishMatch(leadingTeam === "blue");
                }
            } else {
                gameState.countdownTeam = null;
                gameState.countdownTimer = 15.0;
                if (banner) {
                    banner.classList.add("hidden");
                }
            }
        }

        function finishMatch(playerWon) {
            gameState.status = "ended";
            if (typeof updateMyPresence === "function") updateMyPresence("online");
            if (typeof leaveCoopRoom === "function" && coopState.active) leaveCoopRoom(true);
            sound.playEnd(playerWon);

          // ▼ 戦績をFirestoreにクラウド保存（勝利: +8 / 敗北: -4）
            if (typeof saveMatchResult === "function") {
                saveMatchResult(playerWon, playerWon ? 8 : -4);
            } else {
                alert("エラー: saveMatchResult が見つかりません！");
            }

            document.getElementById("hudLayer").classList.add("hidden");
            document.getElementById("respawnOverlay").classList.add("hidden");
            document.getElementById("resultModal").classList.remove("hidden");

            const titleEl = document.getElementById("resultTitle");
            const subEl = document.getElementById("resultSubtitle");
            const badgeEl = document.getElementById("resultBadge");

            if (playerWon) {
                badgeEl.textContent = "VICTORY";
                badgeEl.className = "px-2.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-black tracking-widest bg-amber-400 text-slate-950";
                titleEl.textContent = "VICTORY!";
                titleEl.className = "font-fantasy text-2xl sm:text-4xl font-black text-amber-300 drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]";
                subEl.textContent = gameState.soccer.active
                    ? "キックオフサッカーで勝利を掴み取った！"
                    : gameState.dangerZone.active
                    ? "中央の危険地帯を100%制圧した！"
                    : gameState.knockout.active
                    ? "ノックアウト5本勝負で先に3本先取した！"
                    : "ダイヤモンドを守り抜き、闇のアリーナを制覇！";
// ▼ クエスト進捗の記録（勝利時）
                const myFighter = gameState.fighters?.find(f => f.isPlayer);

                if (gameState.dangerZone.active) {
                    // 危険地帯を3回制圧する
                    window.addQuestProgress?.("zone3", 1);
                } else if (gameState.knockout.active) {
                    // ノックアウトで3対0で勝利する（赤チームの勝利数が0のときだけ）
                    const redWins = gameState.knockout.redWins ?? gameState.knockout.redScore ?? 0;
                    if (redWins === 0) {
                        window.addQuestProgress?.("ko3_0", 1);
                    }
                } else if (!gameState.soccer.active) {
                    // ダイヤモンドハントで10個自分が持って勝利する
                    const myGems = myFighter?.gems ?? 0;
                    if (myGems >= 10) {
                        window.addQuestProgress?.("gem10Win", 1);
                    }
                }

                // 特定キャラ（「フォーエバー」など）で5回勝利する
                const myCharId = myFighter?.role || myFighter?.charId || myFighter?.id || gameState.selectedRole;
                if (myCharId) {
                    window.recordCharWin?.(myCharId);
                }
            } else {
                badgeEl.textContent = "DEFEAT";
                badgeEl.className = "px-2.5 py-0.5 rounded-lg text-[10px] sm:text-xs font-black tracking-widest bg-rose-500 text-white";
                titleEl.textContent = "DEFEAT...";
                titleEl.className = "font-fantasy text-2xl sm:text-4xl font-black text-rose-300 drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]";
                subEl.textContent = gameState.soccer.active
                    ? "ゴールを奪われてしまった…リベンジしよう！"
                    : gameState.dangerZone.active
                    ? "危険地帯を制圧されてしまった…リベンジしよう！"
                    : gameState.knockout.active
                    ? "相手に3本先取されてしまった…リベンジしよう！"
                    : "ダイヤモンドを奪われてしまった…リベンジしよう！";
            }

            // リルが与えたダメージ・キル数を親（ポム）のスタッツに合算（二重加算防止フラグ付き）
            gameState.entities.forEach((lilEnt) => {
                if (lilEnt.role === "lil" && lilEnt.stats && !lilEnt._statsMergedToOwner) {
                    const owner = gameState.entities.find((e) => e.id === lilEnt.ownerId);
                    if (owner && owner.stats) {
                        owner.stats.kills = (Number(owner.stats.kills) || 0) + (Number(lilEnt.stats.kills) || 0);
                        owner.stats.damageDealt = (Number(owner.stats.damageDealt) || 0) + (Number(lilEnt.stats.damageDealt) || 0);
                    }
                    lilEnt._statsMergedToOwner = true;
                }
            });

      // 6人本体のみを対象にMVP（STAR PLAYER）および最多称号を判定（ペットのリルは除外）
            const mainEntities = gameState.entities.filter((e) => e.role !== "lil");
            let mvp = null;
            let maxScore = -Infinity;
            let mostKillsEnt = null;
            let maxKills = 0;
            let mostHealEnt = null;
            let maxHeal = 0;
            let mostDmgEnt = null;
            let maxDmg = 0;

            mainEntities.forEach((ent) => {
                const kills = Number(ent.stats.kills) || 0;
                const deaths = Number(ent.stats.deaths) || 0;
                const heal = Number(ent.stats.healAmount) || 0;
                const damage = Number(ent.stats.damageDealt) || 0;
                const taken = Number(ent.stats.damageTaken) || 0;

                const score = (kills * 2000) - (deaths * 1000) + (heal * 0.2) + (damage * 1) + (taken * 0);
                if (score > maxScore) {
                    maxScore = score;
                    mvp = ent;
                }
                if (ent.stats.kills > maxKills) {
                    maxKills = ent.stats.kills;
                    mostKillsEnt = ent;
                }
                if (ent.stats.healAmount > maxHeal) {
                    maxHeal = ent.stats.healAmount;
                    mostHealEnt = ent;
                }
                if (ent.stats.damageDealt > maxDmg) {
                    maxDmg = ent.stats.damageDealt;
                    mostDmgEnt = ent;
                }
            });

            const blueTeam = mainEntities.filter((e) => e.team === "blue");
            const redTeam = mainEntities.filter((e) => e.team === "red");

            // いいね（Kudos）ボタン用ハンドラ
            window.toggleResultKudos = function (btnEl) {
                const liked = btnEl.dataset.liked === "1";
                if (liked) return;
                btnEl.dataset.liked = "1";
                btnEl.className = "w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-400 text-slate-950 border-2 border-yellow-100 flex items-center justify-center text-xs sm:text-sm font-black shadow-[0_0_12px_rgba(250,204,21,0.85)] scale-110 transition cursor-default";
                btnEl.innerHTML = "👍";
                sound.playGem();
            };

            const buildResultSlotHtml = (ent, isBlue) => {
                const isMvp = mvp && mvp.id === ent.id;
                const cardBg = isBlue
                    ? "bg-[#172554]/95 border-blue-400/70"
                    : "bg-[#450a0a]/95 border-rose-400/70";
                const nameClass = ent.isPlayer
                    ? "text-amber-300"
                    : (isBlue ? "text-emerald-300" : "text-amber-200");

                const dmgDealtVal = Math.round(ent.stats.damageDealt).toLocaleString();
                const healVal = Math.round(ent.stats.healAmount).toLocaleString();
                const dmgTakenVal = Math.round(ent.stats.damageTaken).toLocaleString();

                // カード下部の黄色い称号ラベル
                let awardLabel = "";
                if (mostKillsEnt && mostKillsEnt.id === ent.id && maxKills > 0) {
                    awardLabel = "Most Takedowns";
                } else if (mostHealEnt && mostHealEnt.id === ent.id && maxHeal >= 500) {
                    awardLabel = "Most Healing";
                } else if (mostDmgEnt && mostDmgEnt.id === ent.id && maxDmg > 0) {
                    awardLabel = "Most Damage";
                }

                return `
                    <div class="flex flex-col items-center w-full">
                        <!-- 実物キャラクター描画エリア -->
                        <div class="relative w-full h-28 sm:h-36 flex items-end justify-center overflow-visible">
                            ${isMvp ? `<div class="absolute bottom-1 w-24 h-6 rounded-full bg-yellow-300/45 blur-md pointer-events-none"></div>` : ""}
                            <canvas id="resultCharCanvas_${ent.id}" class="w-full h-full block"></canvas>
                            ${isMvp ? `<div class="absolute bottom-0 px-2 py-0.5 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 text-slate-950 font-black text-[9px] sm:text-[11px] tracking-wider shadow-[0_2px_8px_rgba(250,204,21,0.9)] border border-white whitespace-nowrap">STAR PLAYER</div>` : ""}
                        </div>

                        <!-- ブロスタ風スタッツカード -->
                        <div class="w-full rounded-xl border-2 ${cardBg} p-1.5 sm:p-2.5 shadow-xl relative">
                            <div class="flex items-center justify-between gap-1 mb-1.5">
                                <div class="text-[10px] sm:text-xs font-black ${nameClass} truncate" title="${ent.name}">${ent.name}</div>
                                <button type="button" onclick="toggleResultKudos(this)" data-liked="0" title="いいね！"
                                    class="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-sky-500 hover:bg-sky-400 text-white border-2 border-sky-200 flex items-center justify-center text-[11px] sm:text-xs shadow transition cursor-pointer shrink-0">
                                    👍
                                </button>
                            </div>

                            <!-- キル＆デス -->
                            <div class="flex items-center justify-around text-xs sm:text-sm font-black text-white mb-1.5 pb-1 border-b border-white/15">
                                <span class="flex items-center gap-1" title="キル数"><span class="text-sky-300">🔫</span>${ent.stats.kills}</span>
                                <span class="flex items-center gap-1" title="デス数"><span class="text-slate-200">💀</span>${ent.stats.deaths}</span>
                            </div>

                            <!-- 与ダメージ・回復・被弾の全3項目 -->
                            <div class="space-y-0.5 text-[10px] sm:text-xs font-extrabold">
                                <div class="flex items-center justify-between text-amber-200" title="与ダメージ">
                                    <span>✊ 与ダメ</span>
                                    <span class="text-white">${dmgDealtVal}</span>
                                </div>
                                <div class="flex items-center justify-between text-emerald-300" title="回復量">
                                    <span>💚 回復</span>
                                    <span class="text-white">${healVal}</span>
                                </div>
                                <div class="flex items-center justify-between text-rose-300" title="被弾ダメージ">
                                    <span>🛡️ 被弾</span>
                                    <span class="text-white">${dmgTakenVal}</span>
                                </div>
                            </div>
                        </div>

                        <!-- 最多称号ラベル -->
                        <div class="h-5 mt-1 flex items-center justify-center">
                            ${awardLabel ? `<span class="text-[10px] sm:text-xs font-black text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.9)] whitespace-nowrap">${awardLabel}</span>` : ""}
                        </div>
                    </div>
                `;
            };

            const blueContainer = document.getElementById("resultBlueLineup");
            const redContainer = document.getElementById("resultRedLineup");
            if (blueContainer) blueContainer.innerHTML = blueTeam.map((e) => buildResultSlotHtml(e, true)).join("");
            if (redContainer) redContainer.innerHTML = redTeam.map((e) => buildResultSlotHtml(e, false)).join("");

            // 各キャラのキャンバスに実物モデルを正面向きで大きく描画
            requestAnimationFrame(() => {
                mainEntities.forEach((ent) => {
                    const rCanvas = document.getElementById(`resultCharCanvas_${ent.id}`);
                    if (!rCanvas) return;
                    const rCtx = rCanvas.getContext("2d");
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);
                    const rect = rCanvas.getBoundingClientRect();
                    const w = Math.max(90, rect.width);
                    const h = Math.max(100, rect.height);
                    rCanvas.width = Math.floor(w * dpr);
                    rCanvas.height = Math.floor(h * dpr);

                    rCtx.save();
                    rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    rCtx.clearRect(0, 0, w, h);

                    const poseEnt = {
                        ...ent,
                        facingAngle: Math.PI * 0.5,
                        walkAnim: 0,
                        capePhase: 0.6,
                        hurtFlash: 0,
                        axeChargeTimer: 0,
                        axeSwingAnim: 0,
                        isPuppet: false
                    };
                    const isMvp = mvp && mvp.id === ent.id;
                    const scale = isMvp ? 1.95 : 1.72;
                    drawBrawlerModelOnly(rCtx, poseEnt, w / 2, h * 0.84, scale);
                    rCtx.restore();
                });
            });

            if (gameState.soccer.active) {
                document.getElementById("statScoreLabel").textContent = "GOALS:";
                document.getElementById("statGems").textContent = `${gameState.soccer.blueGoals} - ${gameState.soccer.redGoals}`;
            } else if (gameState.dangerZone.active) {
                document.getElementById("statScoreLabel").textContent = "ZONE:";
                document.getElementById("statGems").textContent = `${Math.floor(gameState.dangerZone.blueProgress)}% - ${Math.floor(gameState.dangerZone.redProgress)}%`;
            } else if (gameState.knockout.active) {
                document.getElementById("statScoreLabel").textContent = "ROUNDS:";
                document.getElementById("statGems").textContent = `${gameState.knockout.blueRounds} - ${gameState.knockout.redRounds}`;
            } else {
                document.getElementById("statScoreLabel").textContent = "DIAMONDS:";
                document.getElementById("statGems").textContent = `${gameState.blueGems} - ${gameState.redGems}`;
            }
        }

        // ----------------------------------------------------------------------------
        // 9. 2.5D レンダリングエンジン
        // ----------------------------------------------------------------------------
        function drawArenaFloor() {
            const startCol = Math.max(0, Math.floor((gameState.camera.x - viewWidth / 2) / TILE_SIZE) - 1);
            const endCol = Math.min(MAP_COLS - 1, Math.ceil((gameState.camera.x + viewWidth / 2) / TILE_SIZE) + 1);
            const startRow = Math.max(0, Math.floor((gameState.camera.y - viewHeight / 2) / TILE_SIZE) - 1);
            const endRow = Math.min(MAP_ROWS - 1, Math.ceil((gameState.camera.y + viewHeight / 2) / TILE_SIZE) + 1);

            for (let r = startRow; r <= endRow; r++) {
                for (let c = startCol; c <= endCol; c++) {
                    const x = c * TILE_SIZE;
                    const y = r * TILE_SIZE;
                    const isAlt = (r + c) % 2 === 0;

                    if (gameState.soccer.active) {
                        ctx.fillStyle = isAlt ? "#0b291e" : "#0e3326";
                    } else {
                        ctx.fillStyle = isAlt ? "#12101c" : "#161322";
                    }
                    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

                    ctx.strokeStyle = gameState.soccer.active ? "rgba(16, 185, 129, 0.14)" : "rgba(30, 27, 46, 0.85)";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

                    // 中央ジェム鉱脈の魔法陣・光る亀裂
                    if (gameState.map[r][c] === 4) {
                        const pulse = 0.65 + Math.sin(gameState.time * 4) * 0.25;
                        ctx.fillStyle = `rgba(6, 182, 212, ${0.18 * pulse})`;
                        ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);

                        ctx.strokeStyle = `rgba(34, 211, 238, ${0.65 * pulse})`;
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 16, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                }
            }

            // サッカーコートの白線＆左右ゴールエリア描画
            if (gameState.soccer.active) {
                ctx.save();
                ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
                ctx.lineWidth = 3;
                // センターライン＆センターサークル
                ctx.beginPath();
                ctx.moveTo(MAP_WIDTH / 2, TILE_SIZE);
                ctx.lineTo(MAP_WIDTH / 2, MAP_HEIGHT - TILE_SIZE);
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(MAP_WIDTH / 2, MAP_HEIGHT / 2, 95, 0, Math.PI * 2);
                ctx.stroke();

                // 左ゴール（青陣地ゴール）
                const goalTop = 6 * TILE_SIZE;
                const goalH = 6 * TILE_SIZE;
                ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
                ctx.fillRect(0, goalTop, TILE_SIZE * 0.9, goalH);
                ctx.strokeStyle = "#38bdf8";
                ctx.lineWidth = 4;
                ctx.strokeRect(2, goalTop, TILE_SIZE * 0.9, goalH);

                // 右ゴール（赤陣地ゴール）
                ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
                ctx.fillRect(MAP_WIDTH - TILE_SIZE * 0.9, goalTop, TILE_SIZE * 0.9, goalH);
                ctx.strokeStyle = "#f43f5e";
                ctx.strokeRect(MAP_WIDTH - TILE_SIZE * 0.9 - 2, goalTop, TILE_SIZE * 0.9, goalH);
                ctx.restore();
            }

            // 危険地帯モード：中央の大きな制圧サークル描画
            if (gameState.dangerZone.active) {
                const dz = gameState.dangerZone;
                ctx.save();

                // サークル背景塗りつぶし
                let fillCol = "rgba(148, 163, 184, 0.14)";
                let strokeCol = "rgba(226, 232, 240, 0.65)";
                if (dz.contested) {
                    fillCol = "rgba(251, 191, 36, 0.22)";
                    strokeCol = "#facc15";
                } else if (dz.bluePresent) {
                    fillCol = "rgba(56, 189, 248, 0.22)";
                    strokeCol = "#38bdf8";
                } else if (dz.redPresent) {
                    fillCol = "rgba(244, 63, 94, 0.22)";
                    strokeCol = "#f43f5e";
                }

                ctx.fillStyle = fillCol;
                ctx.beginPath();
                ctx.arc(dz.x, dz.y, dz.radius, 0, Math.PI * 2);
                ctx.fill();

                // 外周破線リング
                ctx.strokeStyle = strokeCol;
                ctx.lineWidth = 4;
                ctx.setLineDash([14, 10]);
                ctx.beginPath();
                ctx.arc(dz.x, dz.y, dz.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                // 青チーム進行度リング（内側）
                if (dz.blueProgress > 0) {
                    ctx.strokeStyle = "rgba(56, 189, 248, 0.9)";
                    ctx.lineWidth = 7;
                    ctx.beginPath();
                    ctx.arc(dz.x, dz.y, dz.radius - 10, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (dz.blueProgress / 100)));
                    ctx.stroke();
                }

                // 赤チーム進行度リング（さらに内側）
                if (dz.redProgress > 0) {
                    ctx.strokeStyle = "rgba(244, 63, 94, 0.9)";
                    ctx.lineWidth = 7;
                    ctx.beginPath();
                    ctx.arc(dz.x, dz.y, dz.radius - 20, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (dz.redProgress / 100)));
                    ctx.stroke();
                }

                // サークル中央の進行度テキスト
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.font = "900 13px Inter, sans-serif";
                ctx.fillStyle = "rgba(248, 250, 252, 0.75)";
                ctx.fillText("DANGER ZONE", dz.x, dz.y - 18);

                ctx.font = "900 22px Inter, sans-serif";
                ctx.fillStyle = "#38bdf8";
                ctx.fillText(`${Math.floor(dz.blueProgress)}%`, dz.x - 42, dz.y + 8);
                ctx.fillStyle = "#94a3b8";
                ctx.fillText("/", dz.x, dz.y + 8);
                ctx.fillStyle = "#f43f5e";
                ctx.fillText(`${Math.floor(dz.redProgress)}%`, dz.x + 42, dz.y + 8);

                ctx.restore();
            }
        }
        function drawBrawler25D(ent) {
            const player = getPlayer();

            // 草むらに潜む敵は、プレイヤーが近づく(165px以内)か攻撃/被弾して露見するまで非表示
            if (ent.inBush && ent.revealedTimer <= 0 && player && ent.team !== player.team) {
                const distToPlayer = Math.hypot(ent.x - player.x, ent.y - player.y);
                if (distToPlayer > 165) return;
            }

            // プレイヤー自身が草むらにいる時、敵に視認されているか判定
            let playerSpottedInBush = false;
            if (ent.isPlayer && ent.inBush) {
                if (ent.revealedTimer > 0) {
                    playerSpottedInBush = true;
                } else {
                    for (const other of gameState.entities) {
                        if (other.dead || other.team === ent.team) continue;
                        if (Math.hypot(other.x - ent.x, other.y - ent.y) <= 165) {
                            playerSpottedInBush = true;
                            break;
                        }
                    }
                }
            }

            ctx.save();
            if (ent.inBush) ctx.globalAlpha = playerSpottedInBush ? 0.85 : 0.45;

            // 足元のチームリング
            ctx.strokeStyle = ent.isPlayer
                ? "rgba(250, 204, 21, 0.85)"
                : (ent.team === "blue" ? "rgba(56, 189, 248, 0.7)" : "rgba(244, 63, 94, 0.7)");
            ctx.lineWidth = ent.isPlayer ? 3 : 2;
            ctx.beginPath();
            ctx.ellipse(ent.x, ent.y + 8, ent.radius * 1.15, ent.radius * 0.58, 0, 0, Math.PI * 2);
            ctx.stroke();

// リルの円形攻撃エフェクト描画（キャラの足元に表示）
            if (ent.role === "lil" && ent.lilWaveTimer > 0) {
                const maxWave = 0.45;
                const progress = 1 - (ent.lilWaveTimer / maxWave); // 0 -> 1
                const r = (ent.lilWaveRadius || 120) * (0.35 + progress * 0.65);
                const alpha = Math.max(0, 1 - progress);

                ctx.save();
                ctx.translate(ent.x, ent.y);
                // 外側のリング
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(217, 70, 239, ${alpha * 0.9})`;
                ctx.lineWidth = 4 * (1 - progress * 0.5);
                ctx.stroke();

                // 内側の薄いピンクの塗り
                ctx.fillStyle = `rgba(251, 207, 232, ${alpha * 0.25})`;
                ctx.fill();
                ctx.restore();
            }

            // キャラクター本体モデル描画（人形化中は真っ黒に染めた姿で両手を横に上げてくるくる回る）
            if (ent.isPuppet) {
                ctx.save();
                ctx.translate(ent.x, ent.y);
                const spinWobble = Math.sin(ent.puppetSpin * 2) * 3;
                // 影
                ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
                ctx.beginPath();
                ctx.ellipse(0, 8, ent.radius, ent.radius * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();

                // 頭上の赤い操り糸
                ctx.strokeStyle = "rgba(244, 63, 94, 0.75)";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(0, -50);
                ctx.lineTo(0, -34);
                ctx.moveTo(-16, -50);
                ctx.lineTo(-24, -18 + spinWobble);
                ctx.moveTo(16, -50);
                ctx.lineTo(24, -18 - spinWobble);
                ctx.stroke();

                // 真っ黒に染まった体＆横に上げた両手
                ctx.strokeStyle = "#050509";
                ctx.lineWidth = 6;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(-24, -18 + spinWobble);
                ctx.lineTo(24, -18 - spinWobble);
                ctx.stroke();

                ctx.fillStyle = "#050509";
                ctx.strokeStyle = "#dc2626";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-11, -24, 22, 24, 6);
                ctx.fill();
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(0, -33, 11, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // 回転する赤い目
                const eyeX = Math.cos(ent.puppetSpin) * 5;
                if (Math.sin(ent.puppetSpin) > -0.3) {
                    ctx.fillStyle = "#ef4444";
                    ctx.beginPath();
                    ctx.arc(eyeX - 3, -33, 2.2, 0, Math.PI * 2);
                    ctx.arc(eyeX + 3, -33, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            } else {
                drawBrawlerModelOnly(ctx, ent, ent.x, ent.y, 1.0);
            }

            // 頭上HPバー＆弾薬ゲージ＆名前描画
            const barW = 46;
            const barH = 5.5;
            const barY = ent.y - 54;
            const hpRatio = Math.max(0, ent.hp / ent.maxHp);

            ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
            ctx.fillRect(ent.x - barW / 2 - 1, barY - 1, barW + 2, barH + 2);

            ctx.fillStyle = ent.team === "blue" ? "#38bdf8" : "#f43f5e";
            ctx.fillRect(ent.x - barW / 2, barY, barW * hpRatio, barH);
            // 現在の体力をHPバーと名前の間に描画
            ctx.save();
            ctx.font = "bold 9px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = "rgba(2, 6, 23, 0.9)";
            const hpText = Math.ceil(Math.max(0, ent.hp)).toString();
            ctx.strokeText(hpText, ent.x, barY - 2);
            ctx.fillStyle = "#ffffff";
            ctx.fillText(hpText, ent.x, barY - 2);
            ctx.restore();
            // マグナーツ専用：体力ゲージの右に丸い進化ゲージを描画（敵・味方全員に表示）
            if (ent.role === "magnarts") {
                const hits = ent.magnartsHitCount || 0;
                const maxHits = 20;
                const ratio = Math.min(1, hits / maxHits);
                const gaugeR = 10;
                const gaugeX = ent.x + barW / 2 + gaugeR + 6;
                const gaugeY = barY + barH / 2 + 2;

                // 背景の丸
                ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
                ctx.beginPath();
                ctx.arc(gaugeX, gaugeY, gaugeR, 0, Math.PI * 2);
                ctx.fill();

                // 段階に応じたリング色（0-4:水色 / 5-14:青 / 15-19:紫 / 20+:黄金）
                let ringColor = "#38bdf8";
                if (hits >= 20) ringColor = "#f59e0b";
                else if (hits >= 15) ringColor = "#d946ef";
                else if (hits >= 5) ringColor = "#3b82f6";

                // 進捗リング（12時方向から時計回り）
                if (ratio > 0) {
                    ctx.strokeStyle = ringColor;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(gaugeX, gaugeY, gaugeR - 1.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
                    ctx.stroke();
                }

                // 外枠
                ctx.strokeStyle = hits >= 20 ? "#fde047" : "rgba(255, 255, 255, 0.45)";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(gaugeX, gaugeY, gaugeR, 0, Math.PI * 2);
                ctx.stroke();

                // 中央に現在のヒット数（20到達時はMAX）
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 8px sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(String(hits), gaugeX, gaugeY + 0.5);
            }

            // プレイヤー用 弾薬ゲージ（キャラのmaxAmmoに対応：通常3発 / ケンタウロス2発）
            if (ent.isPlayer) {
                const ammoY = barY + 8;
                const slots = Math.round(ent.maxAmmo);
                const segW = (barW - (slots - 1) * 2) / slots;
                for (let s = 0; s < slots; s++) {
                    const fillRatio = Math.max(0, Math.min(1, ent.ammo - s));
                    const sx = ent.x - barW / 2 + s * (segW + 2);
                    ctx.fillStyle = "rgba(2, 6, 23, 0.8)";
                    ctx.fillRect(sx, ammoY, segW, 3.5);
                    ctx.fillStyle = fillRatio >= 1 ? "#fb923c" : "#94a3b8";
                    ctx.fillRect(sx, ammoY, segW * fillRatio, 3.5);
                }

                // ケンタウロス専用：速度ゲージ（3.5〜12.5）＆斧チャージゲージ（250→700）
                if (ent.role === "centaur") {
                    const spdRatio = Math.max(0, Math.min(1, (ent.centaurSpeedScale - 3.5) / (12.5 - 3.5)));
                    const spdY = barY - 22;
                    ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
                    ctx.fillRect(ent.x - barW / 2, spdY, barW, 4);
                    ctx.fillStyle = spdRatio > 0.75 ? "#facc15" : "#22d3ee";
                    ctx.fillRect(ent.x - barW / 2, spdY, barW * spdRatio, 4);

                    ctx.font = "900 9px Inter, sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillStyle = spdRatio > 0.75 ? "#fde047" : "#67e8f9";
                    ctx.fillText(`SPD ${ent.centaurSpeedScale.toFixed(1)}`, ent.x, spdY - 3);

                    if (ent.axeChargeTimer > 0) {
                        const cRatio = Math.min(1, ent.axeChargeTimer / 5.0);
                        const dmgPreview = Math.round(250 + 450 * cRatio);
                        const cY = barY - 36;
                        ctx.fillStyle = "rgba(2, 6, 23, 0.9)";
                        ctx.fillRect(ent.x - barW / 2, cY, barW, 5);
                        ctx.fillStyle = cRatio >= 0.95 ? "#facc15" : "#fb923c";
                        ctx.fillRect(ent.x - barW / 2, cY, barW * cRatio, 5);
                        ctx.fillStyle = cRatio >= 0.95 ? "#fef08a" : "#fed7aa";
                        ctx.fillText(`斧 ${dmgPreview} DMG`, ent.x, cY - 3);
                    }
                }

                // フォーエバー専用：1500強化弾 / 探知2倍速＆壁貫通 / ウルト残り秒数表示
                if (ent.role === "forever") {
                    ctx.font = "900 9px Inter, sans-serif";
                    ctx.textAlign = "center";
                    if (ent.foreverUltTimer > 0) {
                        ctx.fillStyle = "#fde047";
                        ctx.fillText(`🐝 RUSH ${ent.foreverUltTimer.toFixed(1)}s`, ent.x, barY - 22);
                    } else if (ent.foreverChargedShot) {
                        ctx.fillStyle = "#facc15";
                        ctx.fillText("⚡ 1500 DMG READY!", ent.x, barY - 22);
                    }
                    if (ent.foreverHuntActive) {
                        ctx.fillStyle = "#fb7185";
                        ctx.fillText("🔥 SPD×2 / 壁貫通", ent.x, barY - 34);
                    }
                }
            }

            // 名前ラベル
            ctx.font = "800 10px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = ent.isPlayer ? "#fde047" : "#e2e8f0";
            ctx.fillText(ent.name, ent.x, barY - 14);

            // 人形化中の残り時間インジケーター（5秒カウントダウン）
            if (ent.isPuppet) {
                ctx.font = "900 10px Inter, sans-serif";
                ctx.fillStyle = "#d8b4fe";
                ctx.fillText(`🟣 人形化 ${Math.max(1, Math.ceil(ent.puppetTimer))}s`, ent.x, barY - 18);
            }

            // 草むら隠密ステータス表示（プレイヤー用）
            if (ent.isPlayer && ent.inBush) {
                ctx.font = "900 10px Inter, sans-serif";
                ctx.fillStyle = playerSpottedInBush ? "#fb7185" : "#4ade80";
                ctx.fillText(playerSpottedInBush ? "⚠ 発見中" : "🌿 隠密中", ent.x, barY - 18);
            }

            // 所持ジェム表示
            if (ent.gems > 0) {
                ctx.fillStyle = "#06b6d4";
                ctx.beginPath();
                ctx.moveTo(ent.x, barY - 25);
                ctx.lineTo(ent.x + 6, barY - 18);
                ctx.lineTo(ent.x, barY - 11);
                ctx.lineTo(ent.x - 6, barY - 18);
                ctx.closePath();
                ctx.fill();
                ctx.font = "900 9px Inter, sans-serif";
                ctx.fillStyle = "#ffffff";
                ctx.fillText(ent.gems, ent.x, barY - 15);
            }

            ctx.restore();
        }

        function drawProjectiles() {
            for (const p of gameState.projectiles) {
                ctx.save();
                ctx.translate(p.x, p.y);

                if (p.type === "blaze_orb") {
                    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, p.radius * 1.8);
                    grad.addColorStop(0, "rgba(254, 240, 138, 0.95)");
                    grad.addColorStop(0.55, "rgba(249, 115, 22, 0.85)");
                    grad.addColorStop(1, "rgba(220, 38, 38, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, -6, p.radius * 1.8, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#fef08a";
                    ctx.beginPath();
                    ctx.arc(0, -6, p.radius * 0.7, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.type === "viper_snipe") {
                    const angle = Math.atan2(p.vy, p.vx);
                    ctx.rotate(angle);
                    const grad = ctx.createLinearGradient(-22, -6, 12, -6);
                    grad.addColorStop(0, "rgba(244, 114, 182, 0)");
                    grad.addColorStop(1, "rgba(244, 114, 182, 0.95)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.ellipse(-4, -6, 18, 5, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#fce7f3";
                    ctx.beginPath();
                    ctx.arc(6, -6, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.type === "viper_pierce_ult") {
                    const angle = Math.atan2(p.vy, p.vx);
                    ctx.rotate(angle);
                    const grad = ctx.createRadialGradient(0, -6, 3, 0, -6, 26);
                    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
                    grad.addColorStop(0.45, "rgba(244, 114, 182, 0.95)");
                    grad.addColorStop(0.8, "rgba(250, 204, 21, 0.7)");
                    grad.addColorStop(1, "rgba(244, 114, 182, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.ellipse(0, -6, 28, 16, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#ffffff";
                    ctx.beginPath();
                    ctx.ellipse(6, -6, 12, 5, 0, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.type === "titan_orb") {
                    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, p.radius * 1.7);
                    grad.addColorStop(0, "rgba(243, 232, 255, 0.95)");
                    grad.addColorStop(0.55, "rgba(168, 85, 247, 0.85)");
                    grad.addColorStop(1, "rgba(88, 28, 135, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, -6, p.radius * 1.7, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#e9d5ff";
                    ctx.beginPath();
                    ctx.arc(0, -6, p.radius * 0.68, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.type === "saital_center") {
                    const angle = Math.atan2(p.vy, p.vx);
                    ctx.rotate(angle);
                    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, 20);
                    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
                    grad.addColorStop(0.5, "rgba(52, 211, 153, 0.9)");
                    grad.addColorStop(1, "rgba(16, 185, 129, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.ellipse(0, -6, 20, 11, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "#ecfdf5";
                    ctx.beginPath();
                    ctx.moveTo(10, -6);
                    ctx.lineTo(0, -11);
                    ctx.lineTo(-10, -6);
                    ctx.lineTo(0, -1);
                    ctx.closePath();
                    ctx.fill();
                } else if (p.type === "pom_flask") {
                    const progress = 1 - (p.life / p.maxLife);
                    const arcHeight = Math.sin(progress * Math.PI) * 40;
                    
                    ctx.save();
                    ctx.translate(0, -arcHeight);
                    const angle = gameState.time * 10;
                    ctx.rotate(angle);
                    
                    ctx.fillStyle = "#d946ef";
                    ctx.beginPath();
                    ctx.arc(0, 0, 6, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = "#fdf4ff";
                    ctx.fillRect(-2, -8, 4, 4);
                    ctx.restore();
                    
                    ctx.fillStyle = "rgba(0,0,0,0.3)";
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI*2);
                    ctx.fill();
                } else if (p.type === "saital_outer") {
                    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, p.radius * 1.7);
                    grad.addColorStop(0, "rgba(236, 253, 245, 0.95)");
                    grad.addColorStop(0.6, "rgba(110, 231, 183, 0.85)");
                    grad.addColorStop(1, "rgba(16, 185, 129, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, -6, p.radius * 1.7, 0, Math.PI * 2);
                    ctx.fill();
           // マグナーツ通常弾ヒット時：カウント加算＆進化通知＆15発以上で目の前引き寄せ
                    if (p.type === "magnarts_shot") {
                        const owner = gameState.entities.find(e => e.id === p.ownerId);
                        if (owner && !owner.dead) {
                            const prevHits = owner.magnartsHitCount || 0;
                            owner.magnartsHitCount = prevHits + 1;

                            if (owner.isPlayer) {
                                if (owner.magnartsHitCount === 5) {
                                    showToast("【磁力進化 Lv.1】通常攻撃の火力が2倍になった！");
                                } else if (owner.magnartsHitCount === 15) {
                                    showToast("【磁力進化 Lv.2】通常命中時に敵を目の前へ引き寄せる！");
                                } else if (owner.magnartsHitCount === 20) {
                                    showToast("【磁力進化 MAX】3方向分裂＆火力4倍解放！");
                                }
                            }

                            // 15発以上：当てたあと自分の目の前（48px先）まで敵を持ってくる
                            if (owner.magnartsHitCount >= 15 && !target.dead) {
                                const pullAng = Math.atan2(target.y - owner.y, target.x - owner.x);
                                const destX = owner.x + Math.cos(pullAng) * 48;
                                const destY = owner.y + Math.sin(pullAng) * 48;
                                const col = Math.floor(destX / TILE_SIZE);
                                const row = Math.floor(destY / TILE_SIZE);
                                if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS) {
                                    const tile = gameState.map[row][col];
                                    if (tile !== 1 && tile !== 5) {
                                        target.x = destX;
                                        target.y = destY;
                                        spawnParticles(destX, destY, "#a855f7", 10, 140);
                                    }
                                }
                            }
                        }
                    }
} else if (p.type === "magnarts_ult_orb") {
                // マグナーツ強化通常攻撃：半径70の円形マグネットフィールド（N極・赤 / S極・青）
                const spin = performance.now() * 0.008;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(spin);

                // 半円ずつ赤と青の円形塗りつぶし
                ctx.fillStyle = "rgba(239, 68, 68, 0.32)";
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, p.radius, 0, Math.PI);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "rgba(59, 130, 246, 0.32)";
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, p.radius, Math.PI, Math.PI * 2);
                ctx.closePath();
                ctx.fill();

                // 外周の円形リング（半径70）
                ctx.lineWidth = 4;
                ctx.strokeStyle = "#ef4444";
                ctx.beginPath();
                ctx.arc(0, 0, p.radius, 0, Math.PI);
                ctx.stroke();

                ctx.strokeStyle = "#3b82f6";
                ctx.beginPath();
                ctx.arc(0, 0, p.radius, Math.PI, Math.PI * 2);
                ctx.stroke();

                // 中心コア
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(0, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                } else if (p.type === "forever_sting" || p.type === "forever_super_sting") {
                    const angle = Math.atan2(p.vy, p.vx);
                    const isSuper = p.type === "forever_super_sting";
                    ctx.rotate(angle);

                    const glowR = isSuper ? 26 : 14;
                    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, glowR);
                    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
                    grad.addColorStop(0.45, isSuper ? "rgba(250, 204, 21, 0.95)" : "rgba(253, 224, 71, 0.85)");
                    grad.addColorStop(1, "rgba(234, 179, 8, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.ellipse(0, -6, glowR * 1.1, isSuper ? 12 : 6, 0, 0, Math.PI * 2);
                    ctx.fill();

                    // 鋭い蜂の針形状
                    ctx.fillStyle = isSuper ? "#fef08a" : "#ffffff";
                    ctx.strokeStyle = "#0f172a";
                    ctx.lineWidth = 1.3;
                    ctx.beginPath();
                    ctx.moveTo(isSuper ? 22 : 13, -6);
                    ctx.lineTo(isSuper ? -12 : -8, isSuper ? -11 : -9);
                    ctx.lineTo(isSuper ? -7 : -4, -6);
                    ctx.lineTo(isSuper ? -12 : -8, isSuper ? -1 : -3);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                } else {
                    const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, p.radius * 1.7);
                    grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
                    grad.addColorStop(0.6, "rgba(168, 85, 247, 0.85)");
                    grad.addColorStop(1, "rgba(88, 28, 135, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, -6, p.radius * 1.7, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.restore();
            }
        }

        function drawTorchLights() {
            for (let r = 0; r < MAP_ROWS; r++) {
                for (let c = 0; c < MAP_COLS; c++) {
                    if (gameState.map[r][c] === 5) {
                        const cx = c * TILE_SIZE + TILE_SIZE / 2;
                        const cy = r * TILE_SIZE + TILE_SIZE / 2 - 26;
                        const flicker = Math.sin(gameState.time * 16 + r * 3) * 5;
                        const grad = ctx.createRadialGradient(cx, cy, 5, cx, cy, 60 + flicker);
                        grad.addColorStop(0, "rgba(251, 146, 60, 0.3)");
                        grad.addColorStop(1, "rgba(251, 146, 60, 0)");
                        ctx.fillStyle = grad;
                        ctx.beginPath();
                        ctx.arc(cx, cy, 60 + flicker, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        }

        function drawDarkVignette() {
            const cx = viewWidth / 2;
            const cy = viewHeight / 2;
            const maxR = Math.hypot(cx, cy);
            const grad = ctx.createRadialGradient(cx, cy, maxR * 0.42, cx, cy, maxR);
            grad.addColorStop(0, "rgba(0, 0, 0, 0)");
            grad.addColorStop(1, "rgba(3, 2, 8, 0.72)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, viewWidth, viewHeight);
        }

        // ----------------------------------------------------------------------------
        // 10. デュアルバーチャルスティックUI描画
        // ----------------------------------------------------------------------------
        function drawVirtualSticks() {
            const player = getPlayer();

            // 1. 左：移動スティック
            const ms = input.moveStick;
            ctx.save();
            ctx.beginPath();
            ctx.arc(ms.baseX, ms.baseY, ms.radius, 0, Math.PI * 2);
            ctx.fillStyle = ms.active ? "rgba(56, 189, 248, 0.18)" : "rgba(148, 163, 184, 0.12)";
            ctx.fill();
            ctx.strokeStyle = ms.active ? "rgba(56, 189, 248, 0.55)" : "rgba(148, 163, 184, 0.3)";
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(ms.currX, ms.currY, 22, 0, Math.PI * 2);
            ctx.fillStyle = ms.active ? "rgba(56, 189, 248, 0.75)" : "rgba(226, 232, 240, 0.45)";
            ctx.fill();
            ctx.restore();

            // 2. 右：通常攻撃スティック（赤 / キャンセル時はグレー＆×印）
            const as = input.attackStick;
            ctx.save();
            ctx.beginPath();
            ctx.arc(as.baseX, as.baseY, as.radius, 0, Math.PI * 2);
            ctx.fillStyle = as.isCanceled
                ? "rgba(100, 116, 139, 0.25)"
                : (as.active ? "rgba(239, 68, 68, 0.25)" : "rgba(239, 68, 68, 0.14)");
            ctx.fill();
            ctx.strokeStyle = as.isCanceled ? "rgba(148, 163, 184, 0.75)" : "rgba(248, 113, 113, 0.55)";
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(as.currX, as.currY, 24, 0, Math.PI * 2);
            ctx.fillStyle = as.isCanceled ? "#475569" : "#ef4444";
            ctx.fill();
            ctx.strokeStyle = as.isCanceled ? "#cbd5e1" : "#fecaca";
            ctx.lineWidth = 2;
            ctx.stroke();

            if (as.isCanceled) {
                ctx.strokeStyle = "#f87171";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(as.currX - 7, as.currY - 7);
                ctx.lineTo(as.currX + 7, as.currY + 7);
                ctx.moveTo(as.currX + 7, as.currY - 7);
                ctx.lineTo(as.currX - 7, as.currY + 7);
                ctx.stroke();
            } else if (player && player.role === "viper") {
                ctx.strokeStyle = "#fce7f3";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(as.currX, as.currY, 8, 0, Math.PI * 2);
                ctx.moveTo(as.currX - 12, as.currY);
                ctx.lineTo(as.currX + 12, as.currY);
                ctx.moveTo(as.currX, as.currY - 12);
                ctx.lineTo(as.currX, as.currY + 12);
                ctx.stroke();
            } else if (player && player.role === "titan") {
                ctx.fillStyle = "#e9d5ff";
                ctx.beginPath();
                ctx.arc(as.currX - 10, as.currY, 2.2, 0, Math.PI * 2);
                ctx.arc(as.currX - 5, as.currY - 1, 2.4, 0, Math.PI * 2);
                ctx.arc(as.currX, as.currY - 1.5, 2.6, 0, Math.PI * 2);
                ctx.arc(as.currX + 5, as.currY - 1, 2.4, 0, Math.PI * 2);
                ctx.arc(as.currX + 10, as.currY, 2.2, 0, Math.PI * 2);
                ctx.fill();
            } else if (player && player.role === "saital") {
                ctx.fillStyle = "#a7f3d0";
                ctx.beginPath();
                ctx.arc(as.currX - 7, as.currY + 1, 2.5, 0, Math.PI * 2);
                ctx.arc(as.currX + 7, as.currY + 1, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(as.currX, as.currY - 3, 3.8, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.arc(as.currX - 7, as.currY, 3, 0, Math.PI * 2);
                ctx.arc(as.currX, as.currY - 2, 3.3, 0, Math.PI * 2);
                ctx.arc(as.currX + 7, as.currY, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // 3. 右上寄り：ウルトスティック（黄 / キャンセル時はグレー＆×印）
            const us = input.ultStick;
            const ultCharge = player ? player.ultCharge : 0;
            const isReady = ultCharge >= 100;

            ctx.save();
            ctx.beginPath();
            ctx.arc(us.baseX, us.baseY, us.radius, 0, Math.PI * 2);
            ctx.fillStyle = us.isCanceled
                ? "rgba(100, 116, 139, 0.3)"
                : (isReady ? "rgba(250, 204, 21, 0.28)" : "rgba(15, 23, 42, 0.65)");
            ctx.fill();
            ctx.strokeStyle = us.isCanceled ? "#94a3b8" : (isReady ? "#facc15" : "rgba(148, 163, 184, 0.35)");
            ctx.lineWidth = 2.5;
            ctx.stroke();

            if (ultCharge > 0) {
                const drawCharge = ultCharge % 100;
                if (drawCharge > 0 || !isReady) {
                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 3.5;
                    ctx.beginPath();
                    ctx.arc(
                        us.baseX,
                        us.baseY,
                        us.radius,
                        -Math.PI / 2,
                        -Math.PI / 2 + (Math.PI * 2 * (drawCharge === 0 ? 1 : drawCharge / 100))
                    );
                    ctx.stroke();
                }
            }

            ctx.beginPath();
            ctx.arc(us.currX, us.currY, 19, 0, Math.PI * 2);
            ctx.fillStyle = us.isCanceled ? "#475569" : (isReady ? "#facc15" : "#334155");
            ctx.fill();

            if (us.isCanceled) {
                ctx.strokeStyle = "#f87171";
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(us.currX - 6, us.currY - 6);
                ctx.lineTo(us.currX + 6, us.currY + 6);
                ctx.moveTo(us.currX + 6, us.currY - 6);
                ctx.lineTo(us.currX - 6, us.currY + 6);
                ctx.stroke();
            } else {
                ctx.font = "900 10px Inter, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillStyle = isReady ? "#0f172a" : "#cbd5e1";
                if (isReady && player.maxUltCharge > 100) {
                    const stocks = Math.floor(ultCharge / 100);
                    ctx.fillText(`ULTx${stocks}`, us.currX, us.currY);
                } else {
                    ctx.fillText(isReady ? "ULT" : `${Math.floor(ultCharge)}%`, us.currX, us.currY);
                }
            }
            ctx.restore();
        }

        function drawZones() {
            // レアーン周囲のウルトチャージ円＆ブラッドムーン領域（床面に完全な真円で描画）
            for (const ent of gameState.entities) {
                if (ent.dead || ent.role !== "rearn" || ent.isPuppet) continue;
                const r = ent.rearnZoneRadius || 210;
                ctx.save();
                if (ent.rearnUltTimer > 0) {
                    // 真っ黒のブラッドムーン領域（完全な真円）
                    ctx.fillStyle = "rgba(5, 2, 12, 0.92)";
                    ctx.beginPath();
                    ctx.arc(ent.x, ent.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    // 領域内に浮かぶ紅と紫のブラッドムーン
                    const moonGrad = ctx.createRadialGradient(ent.x, ent.y, 12, ent.x, ent.y, r * 0.62);
                    moonGrad.addColorStop(0, "rgba(220, 38, 38, 0.72)");
                    moonGrad.addColorStop(0.58, "rgba(147, 51, 234, 0.38)");
                    moonGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
                    ctx.fillStyle = moonGrad;
                    ctx.beginPath();
                    ctx.arc(ent.x, ent.y, r * 0.65, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = "#ef4444";
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(ent.x, ent.y, r, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.font = "900 16px Inter, sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillStyle = "#fca5a5";
                    ctx.fillText(`BLOOD MOON ${Math.ceil(ent.rearnUltTimer)}s`, ent.x, ent.y - r + 24);
                } else {
                    // 通常時のチャージ円（完全な真円）
                    let hasEnemyInside = false;
                    for (const other of gameState.entities) {
                        if (other.dead || other.team === ent.team) continue;
                        if (Math.hypot(other.x - ent.x, other.y - ent.y) <= r + other.radius) {
                            hasEnemyInside = true;
                            break;
                        }
                    }
                    ctx.fillStyle = hasEnemyInside ? "rgba(168, 85, 247, 0.16)" : "rgba(88, 28, 135, 0.08)";
                    ctx.beginPath();
                    ctx.arc(ent.x, ent.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = hasEnemyInside ? "rgba(192, 132, 252, 0.85)" : "rgba(168, 85, 247, 0.45)";
                    ctx.lineWidth = hasEnemyInside ? 3 : 2;
                    ctx.setLineDash([12, 8]);
                    ctx.beginPath();
                    ctx.arc(ent.x, ent.y, r, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
                ctx.restore();
            }

            // フォーエバーの目の先の細い探知範囲（HP半分以下の敵がいると赤／黄金に光り、移動速度2倍＆壁貫通）
            for (const ent of gameState.entities) {
                if (ent.dead || ent.role !== "forever" || ent.isPuppet) continue;
                const huntRange = 480;
                const huntHalfAngle = (Math.PI * 10) / 180;
                ctx.save();
                const isActive = ent.foreverHuntActive;
                ctx.fillStyle = isActive ? "rgba(251, 113, 133, 0.14)" : "rgba(250, 204, 21, 0.06)";
                ctx.beginPath();
                ctx.moveTo(ent.x, ent.y);
                ctx.arc(ent.x, ent.y, huntRange, ent.facingAngle - huntHalfAngle, ent.facingAngle + huntHalfAngle);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = isActive ? "rgba(251, 113, 133, 0.72)" : "rgba(250, 204, 21, 0.3)";
                ctx.lineWidth = isActive ? 2.5 : 1.5;
                ctx.setLineDash([10, 8]);
                ctx.beginPath();
                ctx.moveTo(ent.x, ent.y);
                ctx.arc(ent.x, ent.y, huntRange, ent.facingAngle - huntHalfAngle, ent.facingAngle + huntHalfAngle);
                ctx.closePath();
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }

            for (const z of gameState.zones) {
                ctx.save();
                const alpha = Math.min(1, z.life / 0.4) * 0.45;
                if (z.type === "frost_attack") {
                    const grad = ctx.createRadialGradient(z.x, z.y, 12, z.x, z.y, z.radius);
                    grad.addColorStop(0, `rgba(103, 232, 249, ${alpha * 1.1})`);
                    grad.addColorStop(1, "rgba(6, 182, 212, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.moveTo(z.x, z.y);
                    ctx.arc(z.x, z.y, z.radius, z.angle - z.spread / 2, z.angle + z.spread / 2);
                    ctx.closePath();
                    ctx.fill();
                } else if (z.type === "frost_ult") {
                    ctx.fillStyle = `rgba(165, 243, 252, ${alpha * 0.7})`;
                    ctx.beginPath();
                    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 1.8})`;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
                    ctx.stroke();
                }
                ctx.restore();
            }
        }

        function drawGems() {
            for (const g of gameState.gems) {
                const bob = Math.sin(g.bobPhase) * 3.5;
                ctx.save();
                ctx.translate(g.x, g.y + bob);

                // 足元の影
                ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
                ctx.beginPath();
                ctx.ellipse(0, 10 - bob, 9, 4.5, 0, 0, Math.PI * 2);
                ctx.fill();

                // 光のオーラ
                const glow = ctx.createRadialGradient(0, -4, 2, 0, -4, 18);
                glow.addColorStop(0, "rgba(34, 211, 238, 0.65)");
                glow.addColorStop(1, "rgba(34, 211, 238, 0)");
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(0, -4, 18, 0, Math.PI * 2);
                ctx.fill();

                // ダイヤモンド本体
                ctx.fillStyle = "#22d3ee";
                ctx.strokeStyle = "#cffafe";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -14);
                ctx.lineTo(9, -4);
                ctx.lineTo(0, 6);
                ctx.lineTo(-9, -4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.restore();
            }
        }

        function getAimRayDistance(startX, startY, angle, maxDist) {
            const step = 12;
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            for (let d = step; d <= maxDist; d += step) {
                const cx = startX + cosA * d;
                const cy = startY + sinA * d;
                const col = Math.floor(cx / TILE_SIZE);
                const row = Math.floor(cy / TILE_SIZE);
                if (row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) {
                    return Math.max(0, d - step);
                }
                const tile = gameState.map[row][col];
                if (tile === 1 || tile === 5) {
                    return Math.max(0, d - step * 0.5);
                }
            }
            return maxDist;
        }

        function drawPlayerAimGuide() {
            const player = getPlayer();
            if (!player || player.dead || gameState.status !== "playing") return;

            const isAimingAttack = (input.attackStick.active && !input.attackStick.isCanceled) || input.mouseCharge.active;
            const isAimingUlt = input.ultStick.active && !input.ultStick.isCanceled && player.ultCharge >= 100;
            if (!isAimingAttack && !isAimingUlt) return;

            let angle = player.facingAngle;
            let aimRatio = 1.0;

            if (isAimingUlt) {
                if (input.ultStick.maxMovedDist >= 16) {
                    angle = Math.atan2(input.ultStick.dy, input.ultStick.dx);
                    aimRatio = Math.min(1, input.ultStick.dragDist / input.ultStick.radius);
                } else {
                    const auto = getAutoAimData(player);
                    angle = auto.angle;
                    aimRatio = Math.min(1, auto.dist / 600);
                }
            } else if (input.attackStick.active) {
                if (input.attackStick.maxMovedDist >= 16) {
                    angle = Math.atan2(input.attackStick.dy, input.attackStick.dx);
                    aimRatio = Math.min(1, input.attackStick.dragDist / input.attackStick.radius);
                } else {
                    const auto = getAutoAimData(player);
                    angle = auto.angle;
                    aimRatio = Math.min(1, auto.dist / player.range);
                }
            } else if (input.mouseCharge.active && input.mouse.active) {
                const wx = input.mouse.x - viewWidth / 2 + gameState.camera.x;
                const wy = input.mouse.y - viewHeight / 2 + gameState.camera.y;
                angle = Math.atan2(wy - player.y, wx - player.x);
                aimRatio = Math.min(1, Math.hypot(wx - player.x, wy - player.y) / player.range);
            }

            const fwdX = Math.cos(angle);
            const fwdY = Math.sin(angle);
            const perpX = -fwdY;
            const perpY = fwdX;

            ctx.save();

            // サッカーボール所持中のシュートエイムガイド（壁に当たると反射軌道を予測表示）
            if (gameState.soccer.active && gameState.soccer.ball.holderId === player.id) {
                const maxLen = isAimingUlt ? 540 : 340;
                const ballR = gameState.soccer.ball.radius || 15;
                const step = 6;
                const maxBounces = 4;

                const isSolidForAim = (px, py) => {
                    // 上下コート境界
                    if (py < TILE_SIZE + ballR || py > MAP_HEIGHT - TILE_SIZE - ballR) return true;
                    // ゴール枠外の左右境界
                    const inGoalY = py >= 5.0 * TILE_SIZE && py <= 13.0 * TILE_SIZE;
                    if (!inGoalY && (px < TILE_SIZE + ballR || px > MAP_WIDTH - TILE_SIZE - ballR)) return true;

                    const col = Math.floor(px / TILE_SIZE);
                    const row = Math.floor(py / TILE_SIZE);
                    if (row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) return true;
                    const tile = gameState.map[row][col];
                    if (tile === 1 || tile === 3 || tile === 5) {
                        const isOuter = (row === 0 || row === MAP_ROWS - 1 || col === 0 || col === MAP_COLS - 1);
                        // ウルトシュートの壁破壊・貫通をオフ（常に壁として反射する）
                        return true;
                    }
                    return false;
                };
                let curX = player.x;
                let curY = player.y;
                let dirX = fwdX;
                let dirY = fwdY;
                let traveled = 0;
                let bounces = 0;
                const points = [{ x: curX, y: curY, bounce: false }];

                while (traveled < maxLen) {
                    const nextX = curX + dirX * step;
                    const nextY = curY + dirY * step;

                    // ゴールラインを超えたらそこで軌道表示終了
                    const inGoalY = nextY >= 5.0 * TILE_SIZE && nextY <= 13.0 * TILE_SIZE;
                    if (inGoalY && (nextX <= TILE_SIZE * 1.1 || nextX >= MAP_WIDTH - TILE_SIZE * 1.1)) {
                        points.push({ x: nextX, y: nextY, bounce: false });
                        break;
                    }

                    if (isSolidForAim(nextX, nextY)) {
                        if (bounces >= maxBounces) {
                            points.push({ x: curX, y: curY, bounce: true });
                            break;
                        }
                        const hitX = isSolidForAim(curX + dirX * step, curY);
                        const hitY = isSolidForAim(curX, curY + dirY * step);
                        if (hitX) dirX = -dirX;
                        if (hitY) dirY = -dirY;
                        if (!hitX && !hitY) {
                            dirX = -dirX;
                            dirY = -dirY;
                        }
                        points.push({ x: curX, y: curY, bounce: true });
                        bounces++;
                        traveled += step;
                        continue;
                    }

                    curX = nextX;
                    curY = nextY;
                    traveled += step;
                }
                points.push({ x: curX, y: curY, bounce: false });

                // 折れ線エイムガイド描画
                ctx.strokeStyle = isAimingUlt ? "rgba(250, 204, 21, 0.88)" : "rgba(52, 211, 153, 0.85)";
                ctx.lineWidth = isAimingUlt ? 9 : 6;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.setLineDash([12, 8]);
                ctx.beginPath();
                ctx.moveTo(points[0].x, points[0].y);
                for (let i = 1; i < points.length; i++) {
                    ctx.lineTo(points[i].x, points[i].y);
                }
                ctx.stroke();
                ctx.setLineDash([]);

                // 反射ポイント＆終点マーカー
                for (let i = 1; i < points.length; i++) {
                    const pt = points[i];
                    if (pt.bounce) {
                        ctx.fillStyle = "#ffffff";
                        ctx.strokeStyle = isAimingUlt ? "#facc15" : "#34d399";
                        ctx.lineWidth = 2.5;
                        ctx.beginPath();
                        ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();
                    }
                }
                const lastPt = points[points.length - 1];
                ctx.fillStyle = isAimingUlt ? "#facc15" : "#34d399";
                ctx.beginPath();
                ctx.arc(lastPt.x, lastPt.y, isAimingUlt ? 8 : 6, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
                return;
            }

            if (isAimingUlt) {
                if (player.role === "blaze") {
                    // ブレイズウルト：前方高速ダッシュ軌道（約170px）
                    const dashLen = getAimRayDistance(player.x, player.y, angle, 180);
                    const ex = player.x + fwdX * dashLen;
                    const ey = player.y + fwdY * dashLen;
                    ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
                    ctx.lineWidth = 42;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(251, 146, 60, 0.95)";
                    ctx.lineWidth = 4;
                    ctx.setLineDash([10, 6]);
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.fillStyle = "#facc15";
                    ctx.beginPath();
                    ctx.arc(ex, ey, 9, 0, Math.PI * 2);
                    ctx.fill();
                } else if (player.role === "viper") {
                    // ヴァイパーウルト：ハートブレイク・キャノン（超長距離・壁貫通なし）
                    const startX = player.x + fwdX * 28;
                    const startY = player.y + fwdY * 28;
                    const dist = getAimRayDistance(startX, startY, angle, 820);
                    const ex = startX + fwdX * dist;
                    const ey = startY + fwdY * dist;

                    ctx.strokeStyle = "rgba(244, 114, 182, 0.28)";
                    ctx.lineWidth = 30;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(startX, startY);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
                    ctx.lineWidth = 4;
                    ctx.setLineDash([14, 8]);
                    ctx.beginPath();
                    ctx.moveTo(startX, startY);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    // 先端レティクル
                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
                    ctx.stroke();
                } else if (player.role === "titan") {
                    // タイタンウルト：自身中心の半径200px円形ノヴァ範囲
                    ctx.fillStyle = "rgba(192, 132, 252, 0.18)";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, 200, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 3;
                    ctx.setLineDash([12, 8]);
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, 200, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                } else if (player.role === "saital") {
                    // サイタルウルト：自身中心の半径230px円形回復範囲
                    ctx.fillStyle = "rgba(52, 211, 153, 0.18)";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, 230, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 3;
                    ctx.setLineDash([12, 8]);
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, 230, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                } else if (player.role === "frost") {
                    const dist = Math.max(60, aimRatio * 600);
                    const tx = player.x + fwdX * dist;
                    const ty = player.y + fwdY * dist;
                    ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
                    ctx.lineWidth = 3;
                    ctx.setLineDash([8, 6]);
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(tx, ty);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.fillStyle = "rgba(34, 211, 238, 0.22)";
                    ctx.beginPath();
                    ctx.arc(tx, ty, 215, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = "#facc15";
                    ctx.stroke();
                } else if (player.role === "pom") {
                    const tx = player.x + fwdX * 55;
                    const ty = player.y + fwdY * 55;
                    ctx.fillStyle = "rgba(217, 70, 239, 0.25)";
                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(tx, ty, 34, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                } else if (player.role === "centaur") {
                    const dist = 480; // 15m突撃距離
                    const ex = player.x + fwdX * dist;
                    const ey = player.y + fwdY * dist;
                    ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
                    ctx.lineWidth = 56;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                } else if (player.role === "rearn") {
                    // レアーンウルト：自身中心の半径210pxブラッドムーン領域ガイド
                    const r = player.rearnZoneRadius || 210;
                    ctx.fillStyle = "rgba(15, 5, 12, 0.55)";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = "#f43f5e";
                    ctx.lineWidth = 3.5;
                    ctx.setLineDash([12, 8]);
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                } else if (player.role === "forever") {
                    // フォーエバーウルト：毎秒15の速度で前方ダッシュ軌道（約216px）
                    const dashLen = getAimRayDistance(player.x, player.y, angle, 216);
                    const ex = player.x + fwdX * dashLen;
                    const ey = player.y + fwdY * dashLen;
                    ctx.strokeStyle = "rgba(250, 204, 21, 0.42)";
                    ctx.lineWidth = 40;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "#fde047";
                    ctx.lineWidth = 3.5;
                    ctx.setLineDash([10, 6]);
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);
                } else if (player.role === "eric") {
                    // エリックウルト：長い距離の突進ライン（壁は貫通しない）
                    const maxUltDist = 420;
                    const dashLen = getAimRayDistance(player.x, player.y, angle, maxUltDist);
                    const ex = player.x + fwdX * dashLen;
                    const ey = player.y + fwdY * dashLen;

                    ctx.strokeStyle = "rgba(250, 204, 21, 0.34)";
                    ctx.lineWidth = 34;
                    ctx.lineCap = "butt";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "#fde047";
                    ctx.lineWidth = 3.5;
                    ctx.setLineDash([12, 6]);
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    // 到達地点のマーカー
                    ctx.fillStyle = "#facc15";
                    ctx.beginPath();
                    ctx.arc(ex, ey, 6, 0, Math.PI * 2);
                    ctx.fill();
                } else if (player.role === "magnarts") {
                    // マグナーツウルト：自分を中心とした磁石のような円形範囲（N極・赤 / S極・青）
                    const magRadius = 420;

                    // 半円ずつ赤（N極）と青（S極）の磁力フィールド
                    ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.arc(player.x, player.y, magRadius, angle - Math.PI / 2, angle + Math.PI / 2);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = "rgba(59, 130, 246, 0.16)";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.arc(player.x, player.y, magRadius, angle + Math.PI / 2, angle + Math.PI * 1.5);
                    ctx.closePath();
                    ctx.fill();

                    // 外周リング（赤・青のツートン）
                    ctx.lineWidth = 4;
                    ctx.strokeStyle = "#ef4444";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, magRadius, angle - Math.PI / 2, angle + Math.PI / 2);
                    ctx.stroke();

                    ctx.strokeStyle = "#3b82f6";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, magRadius, angle + Math.PI / 2, angle + Math.PI * 1.5);
                    ctx.stroke();

                    // 内側の磁力波紋リング
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
                    ctx.lineWidth = 1.8;
                    ctx.setLineDash([8, 8]);
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, magRadius * 0.58, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);
                } else {
                    const len = player.role === "eric" ? 400 : 220;
                    const ex = player.x + fwdX * len;
                    const ey = player.y + fwdY * len;
                    ctx.strokeStyle = "rgba(250, 204, 21, 0.6)";
                    ctx.lineWidth = 36;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                }
                ctx.restore();
                return;
            }

            // 通常攻撃エイムガイド
            if (player.role === "blaze") {
                // ブレイズ：横に並んだ3つの火球（-24, 0, +24）それぞれの軌道線
                const offsets = [-24, 0, 24];
                offsets.forEach((offset, idx) => {
                    const fOff = idx === 1 ? 26 : 20;
                    const sx = player.x + fwdX * fOff + perpX * offset;
                    const sy = player.y + fwdY * fOff + perpY * offset;
                    const dist = getAimRayDistance(sx, sy, angle, player.range);
                    const ex = sx + fwdX * dist;
                    const ey = sy + fwdY * dist;

                    ctx.strokeStyle = "rgba(251, 146, 60, 0.26)";
                    ctx.lineWidth = 14;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(254, 240, 138, 0.82)";
                    ctx.lineWidth = 2.5;
                    ctx.setLineDash([10, 7]);
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.fillStyle = "#fde047";
                    ctx.beginPath();
                    ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
                    ctx.fill();
                });
            } else if (player.role === "titan") {
                // タイタン：横に並んだ5つのエネルギー弾（-36, -18, 0, +18, +36）それぞれの軌道線
                const offsets = [-36, -18, 0, 18, 36];
                offsets.forEach((offset, idx) => {
                    const fOff = idx === 2 ? 26 : (idx === 1 || idx === 3 ? 22 : 18);
                    const sx = player.x + fwdX * fOff + perpX * offset;
                    const sy = player.y + fwdY * fOff + perpY * offset;
                    const dist = getAimRayDistance(sx, sy, angle, player.range);
                    const ex = sx + fwdX * dist;
                    const ey = sy + fwdY * dist;

                    ctx.strokeStyle = "rgba(168, 85, 247, 0.24)";
                    ctx.lineWidth = 11;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(233, 213, 255, 0.85)";
                    ctx.lineWidth = 2;
                    ctx.setLineDash([8, 6]);
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.fillStyle = "#d8b4fe";
                    ctx.beginPath();
                    ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
                    ctx.fill();
                });
            } else if (player.role === "viper") {
                // ヴァイパー：超長射程の細く鋭いスナイパーレーザー照準線＋先端レティクル
                const sx = player.x + fwdX * 26;
                const sy = player.y + fwdY * 26;
                const dist = getAimRayDistance(sx, sy, angle, player.range);
                const ex = sx + fwdX * dist;
                const ey = sy + fwdY * dist;

                ctx.strokeStyle = "rgba(244, 114, 182, 0.25)";
                ctx.lineWidth = 10;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex, ey);
                ctx.stroke();

                ctx.strokeStyle = "rgba(252, 231, 243, 0.92)";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex, ey);
                ctx.stroke();

                // スナイパー照準レティクル
                ctx.strokeStyle = "#f472b6";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(ex, ey, 9, 0, Math.PI * 2);
                ctx.moveTo(ex - 13, ey);
                ctx.lineTo(ex + 13, ey);
                ctx.moveTo(ex, ey - 13);
                ctx.lineTo(ex, ey + 13);
                ctx.stroke();
            } else if (player.role === "saital") {
                // サイタル：外側2本(-22, +22)＋中央太め高火力1本(0)の3連貫通ライン
                const lanes = [
                    { offset: -22, bandW: 11, lineW: 2, color: "rgba(167, 243, 208, 0.78)" },
                    { offset: 22, bandW: 11, lineW: 2, color: "rgba(167, 243, 208, 0.78)" },
                    { offset: 0, bandW: 17, lineW: 3.2, color: "rgba(52, 211, 153, 0.95)" }
                ];
                lanes.forEach((lane) => {
                    const sx = player.x + fwdX * 20 + perpX * lane.offset;
                    const sy = player.y + fwdY * 20 + perpY * lane.offset;
                    const dist = getAimRayDistance(sx, sy, angle, player.range);
                    const ex = sx + fwdX * dist;
                    const ey = sy + fwdY * dist;

                    ctx.strokeStyle = lane.offset === 0 ? "rgba(52, 211, 153, 0.3)" : "rgba(110, 231, 183, 0.18)";
                    ctx.lineWidth = lane.bandW;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = lane.color;
                    ctx.lineWidth = lane.lineW;
                    ctx.setLineDash(lane.offset === 0 ? [] : [8, 6]);
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    // 先端の菱形マーカー
                    const mSize = lane.offset === 0 ? 6 : 4;
                    ctx.fillStyle = lane.offset === 0 ? "#ecfdf5" : "#6ee7b7";
                    ctx.beginPath();
                    ctx.moveTo(ex + fwdX * mSize, ey + fwdY * mSize);
                    ctx.lineTo(ex + perpX * mSize, ey + perpY * mSize);
                    ctx.lineTo(ex - fwdX * mSize, ey - fwdY * mSize);
                    ctx.lineTo(ex - perpX * mSize, ey - perpY * mSize);
                    ctx.closePath();
                    ctx.fill();
                });
            } else if (player.role === "pom") {
                const dist = Math.max(40, aimRatio * player.range);
                const tx = player.x + fwdX * dist;
                const ty = player.y + fwdY * dist;

                ctx.strokeStyle = "rgba(217, 70, 239, 0.85)";
                ctx.lineWidth = 3;
                ctx.setLineDash([8, 6]);
                ctx.beginPath();
                ctx.moveTo(player.x, player.y);
                ctx.lineTo(tx, ty);
                ctx.stroke();
                ctx.setLineDash([]);

                // 着弾範囲サークル（拡大済み半径65px）
                ctx.fillStyle = "rgba(217, 70, 239, 0.22)";
                ctx.beginPath();
                ctx.arc(tx, ty, 65, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#e879f9";
                ctx.lineWidth = 2.5;
                ctx.stroke();
            } else if (player.role === "frost") {
                const spread = Math.PI / 4;
                ctx.fillStyle = "rgba(103, 232, 249, 0.22)";
                ctx.strokeStyle = "rgba(34, 211, 238, 0.8)";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(player.x, player.y);
                ctx.arc(player.x, player.y, player.range, angle - spread / 2, angle + spread / 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else if (player.role === "centaur") {
                const chargeRatio = Math.min(1, (player.axeChargeTimer || 0) / 5.0);
                const spreadDeg = 35 + 135 * chargeRatio;
                const halfSpread = (Math.PI * spreadDeg) / 360;
                ctx.fillStyle = chargeRatio >= 0.95 ? "rgba(250, 204, 21, 0.28)" : "rgba(56, 189, 248, 0.22)";
                ctx.strokeStyle = chargeRatio >= 0.95 ? "#facc15" : "#38bdf8";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(player.x, player.y);
                ctx.arc(player.x, player.y, player.range, angle - halfSpread, angle + halfSpread);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
        } else if (player.role === "rearn") {
                // レアーン通常攻撃：左右に弧を描く2本の壁貫通ホーミングカーブガイド（紫カラー）
                const ex = player.x + fwdX * player.range;
                const ey = player.y + fwdY * player.range;
                [-1, 1].forEach((side) => {
                    const ctrlX = player.x + fwdX * (player.range * 0.45) + perpX * (side * 120);
                    const ctrlY = player.y + fwdY * (player.range * 0.45) + perpY * (side * 120);

                    ctx.strokeStyle = "rgba(168, 85, 247, 0.28)";
                    ctx.lineWidth = 12;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(243, 232, 255, 0.9)";
                    ctx.lineWidth = 2.2;
                    ctx.setLineDash([9, 6]);
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);
                });
                ctx.fillStyle = "#a855f7";
                ctx.beginPath();
                ctx.arc(ex, ey, 6, 0, Math.PI * 2);
                ctx.fill();
            } else if (player.role === "eric") {
                // エリック通常攻撃：短めの距離の四角形（壁は貫通しない）
                const maxDist = Math.min(player.range || 165, 165);
                const dist = getAimRayDistance(player.x, player.y, angle, maxDist);
                const halfWidth = 34;

                const p1x = player.x + perpX * halfWidth;
                const p1y = player.y + perpY * halfWidth;
                const p2x = player.x - perpX * halfWidth;
                const p2y = player.y - perpY * halfWidth;
                const p3x = p2x + fwdX * dist;
                const p3y = p2y + fwdY * dist;
                const p4x = p1x + fwdX * dist;
                const p4y = p1y + fwdY * dist;

                ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
                ctx.strokeStyle = "rgba(253, 224, 71, 0.9)";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(p1x, p1y);
                ctx.lineTo(p2x, p2y);
                ctx.lineTo(p3x, p3y);
                ctx.lineTo(p4x, p4y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
  } else if (player.role === "magnarts") {
                const isUltBuffed = player.magnartsUltTimer > 0;

                if (isUltBuffed) {
                    // ウルト強化中：自分を中心とした半径70の丸いエイム表示のみ
                    const orbRadius = 70;

                    ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.arc(player.x, player.y, orbRadius, -Math.PI / 2, Math.PI / 2);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = "rgba(59, 130, 246, 0.22)";
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.arc(player.x, player.y, orbRadius, Math.PI / 2, Math.PI * 1.5);
                    ctx.closePath();
                    ctx.fill();

                    ctx.lineWidth = 3.5;
                    ctx.strokeStyle = "#ef4444";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, orbRadius, -Math.PI / 2, Math.PI / 2);
                    ctx.stroke();

                    ctx.strokeStyle = "#3b82f6";
                    ctx.beginPath();
                    ctx.arc(player.x, player.y, orbRadius, Math.PI / 2, Math.PI * 1.5);
                    ctx.stroke();
          } else {
                    // 通常時：20発以上で3方向ガイドを表示
                    const range = player.range || 420;
                    const hits = player.magnartsHitCount || 0;
                    const spreadAngles = hits >= 20 ? [-0.24, 0, 0.24] : [0];

                    for (const offset of spreadAngles) {
                        const rayAng = angle + offset;
                        const rFwdX = Math.cos(rayAng);
                        const rFwdY = Math.sin(rayAng);
                        const dist = getAimRayDistance(player.x, player.y, rayAng, range);
                        const ex = player.x + rFwdX * dist;
                        const ey = player.y + rFwdY * dist;

                        ctx.strokeStyle = offset === 0 ? "rgba(255, 255, 255, 0.25)" : "rgba(245, 158, 11, 0.22)";
                        ctx.lineWidth = offset === 0 ? 18 : 12;
                        ctx.lineCap = "round";
                        ctx.beginPath();
                        ctx.moveTo(player.x, player.y);
                        ctx.lineTo(ex, ey);
                        ctx.stroke();

                        ctx.strokeStyle = offset === 0 ? "rgba(255, 255, 255, 0.85)" : "rgba(253, 224, 71, 0.85)";
                        ctx.lineWidth = offset === 0 ? 4 : 2.5;
                        ctx.beginPath();
                        ctx.moveTo(player.x, player.y);
                        ctx.lineTo(ex, ey);
                        ctx.stroke();

                        ctx.fillStyle = "#ef4444";
                        ctx.beginPath();
                        ctx.arc(ex, ey, 5, 0, Math.PI, false);
                        ctx.fill();
                        ctx.fillStyle = "#3b82f6";
                        ctx.beginPath();
                        ctx.arc(ex, ey, 5, 0, Math.PI, true);
                        ctx.fill();
                    }

                    // 中央ラインの赤と青の交差曲線
                    const dist = getAimRayDistance(player.x, player.y, angle, range);
                    const ex = player.x + fwdX * dist;
                    const ey = player.y + fwdY * dist;
                    const spread = 46;

                    const redCtrlX = player.x + fwdX * (dist * 0.5) + perpX * spread;
                    const redCtrlY = player.y + fwdY * (dist * 0.5) + perpY * spread;
                    ctx.strokeStyle = "rgba(254, 202, 202, 0.92)";
                    ctx.lineWidth = 2;
                    ctx.setLineDash([8, 6]);
                    ctx.beginPath();
                    ctx.moveTo(player.x - perpX * 12, player.y - perpY * 12);
                    ctx.quadraticCurveTo(redCtrlX, redCtrlY, ex, ey);
                    ctx.stroke();

                    const blueCtrlX = player.x + fwdX * (dist * 0.5) - perpX * spread;
                    const blueCtrlY = player.y + fwdY * (dist * 0.5) - perpY * spread;
                    ctx.strokeStyle = "rgba(191, 219, 254, 0.92)";
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(player.x + perpX * 12, player.y + perpY * 12);
                    ctx.quadraticCurveTo(blueCtrlX, blueCtrlY, ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            } else if (player.role === "forever") {
                if (player.foreverUltTimer > 0) {
                    // ウルト中の5秒間：ケンタウロス最大チャージと同等の170度超広角ガイド
                    const halfSpread = (Math.PI * 170) / 360;
                    ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
                    ctx.strokeStyle = "#facc15";
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(player.x, player.y);
                    ctx.arc(player.x, player.y, 165, angle - halfSpread, angle + halfSpread);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                } else {
                    // 通常スナイプエイム線（HP1/3以下の敵探知時は壁貫通のためフル射程表示）
                    const sx = player.x + fwdX * 26;
                    const sy = player.y + fwdY * 26;
                    const dist = player.foreverHuntActive ? player.range : getAimRayDistance(sx, sy, angle, player.range);
                    const ex = sx + fwdX * dist;
                    const ey = sy + fwdY * dist;
                    const isSuper = player.foreverChargedShot;

                    ctx.strokeStyle = isSuper ? "rgba(250, 204, 21, 0.35)" : "rgba(253, 224, 71, 0.22)";
                    ctx.lineWidth = isSuper ? 16 : 9;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();

                    ctx.strokeStyle = player.foreverHuntActive ? "#fb7185" : (isSuper ? "#fef08a" : "#fde047");
                    ctx.lineWidth = isSuper ? 3 : 2;
                    if (player.foreverHuntActive) ctx.setLineDash([12, 6]);
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(ex, ey);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.strokeStyle = isSuper ? "#facc15" : "#fde047";
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(ex, ey, isSuper ? 11 : 8, 0, Math.PI * 2);
                    ctx.stroke();
                }
            } else {
                const guideW = player.role === "eric" ? 36 : 32;
                const ex = player.x + fwdX * player.range;
                const ey = player.y + fwdY * player.range;
                ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
                ctx.lineWidth = guideW;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(player.x, player.y);
                ctx.lineTo(ex, ey);
                ctx.stroke();
            }

            ctx.restore();
        }

        function drawEffects() {
            // 残像
            for (const aiImg of gameState.afterimages) {
                const alpha = (aiImg.life / aiImg.maxLife) * 0.45;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = aiImg.type === "blaze_ult"
                    ? "#f97316"
                    : aiImg.type === "centaur_ult"
                    ? "#38bdf8"
                    : aiImg.type === "forever_ult"
                    ? "#facc15"
                    : "#94a3b8";
                ctx.beginPath();
                ctx.arc(aiImg.x, aiImg.y - 10, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // 衝撃波リング
            for (const sw of gameState.shockwaves) {
                const progress = 1 - (sw.life / sw.maxLife);
                const r = sw.maxRadius * progress;
                const alpha = 1 - progress;
                ctx.save();
                ctx.strokeStyle = sw.color;
                ctx.globalAlpha = alpha * 0.85;
                ctx.lineWidth = 5 * (1 - progress * 0.5);
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // パーティクル
            for (const pt of gameState.particles) {
                const alpha = Math.max(0, pt.life / pt.maxLife);
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = pt.color;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y - 6, pt.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // ダメージ・回復フローティングテキスト
            for (const ft of gameState.floatingTexts) {
                const alpha = Math.min(1, ft.life / (ft.maxLife * 0.5));
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.font = "900 13px Inter, sans-serif";
                ctx.textAlign = "center";
                ctx.strokeStyle = "rgba(2, 6, 23, 0.9)";
                ctx.lineWidth = 3.5;
                ctx.strokeText(ft.text, ft.x, ft.y);
                ctx.fillStyle = ft.color;
                ctx.fillText(ft.text, ft.x, ft.y);
                ctx.restore();
            }
        }

        function drawTile25D(r, c, tile) {
            const x = c * TILE_SIZE;
            const y = r * TILE_SIZE;

            if (tile === 1) {
                // 2.5D 石壁
                const wallH = 22;
                ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
                ctx.fillRect(x + 4, y + 6, TILE_SIZE, TILE_SIZE);

                // 正面壁面
                ctx.fillStyle = "#1e1b2e";
                ctx.fillRect(x, y - wallH + 14, TILE_SIZE, TILE_SIZE + wallH - 14);

                // 上面天板
                ctx.fillStyle = "#332e4d";
                ctx.fillRect(x, y - wallH, TILE_SIZE, TILE_SIZE - 12);

                ctx.strokeStyle = "#4c4570";
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x + 0.75, y - wallH + 0.75, TILE_SIZE - 1.5, TILE_SIZE - 13.5);
} else if (tile === 2) {
                // ダークブッシュ（草むら・立体レイヤー＋葉先ディテール）
                const player = getPlayer();
                const cx = x + TILE_SIZE / 2;
                const cy = y + TILE_SIZE / 2;
                const playerNear = player && !player.dead && Math.hypot(player.x - cx, player.y - cy) < 90;

                ctx.save();
                if (playerNear) ctx.globalAlpha = 0.5;

                // タイルごとに揺れタイミングをずらす
                const sway = Math.sin(gameState.time * 2.2 + r * 1.3 + c * 1.7) * 2.2;
                const sway2 = Math.cos(gameState.time * 1.8 + r * 0.9 + c * 2.1) * 1.5;

                // 1. 地面のドロップシャドウ（立体感の土台）
                ctx.fillStyle = "rgba(2, 6, 23, 0.55)";
                ctx.beginPath();
                ctx.ellipse(cx, y + TILE_SIZE - 4, TILE_SIZE * 0.48, TILE_SIZE * 0.24, 0, 0, Math.PI * 2);
                ctx.fill();

                // 2. 一番奥の暗い茂みベース（角を丸めた重なり）
                ctx.fillStyle = "#022c22";
                ctx.beginPath();
                ctx.arc(x + TILE_SIZE * 0.28, y + TILE_SIZE * 0.62, TILE_SIZE * 0.28, 0, Math.PI * 2);
                ctx.arc(x + TILE_SIZE * 0.72, y + TILE_SIZE * 0.62, TILE_SIZE * 0.28, 0, Math.PI * 2);
                ctx.arc(cx, y + TILE_SIZE * 0.48, TILE_SIZE * 0.34, 0, Math.PI * 2);
                ctx.fill();

                // 3. 外側に飛び出すシャープな葉っぱ（ブレード）
                ctx.fillStyle = "#064e3b";
                const drawBlade = (bx, by, len, w, angle) => {
                    ctx.save();
                    ctx.translate(bx, by);
                    ctx.rotate(angle);
                    ctx.beginPath();
                    ctx.moveTo(-w, 0);
                    ctx.quadraticCurveTo(0, -len, 0, -len);
                    ctx.quadraticCurveTo(w, -len * 0.5, w, 0);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                };
                drawBlade(x + TILE_SIZE * 0.18, y + TILE_SIZE * 0.55, 16, 6, -0.7 + sway * 0.03);
                drawBlade(x + TILE_SIZE * 0.82, y + TILE_SIZE * 0.55, 16, 6, 0.7 - sway * 0.03);
                drawBlade(x + TILE_SIZE * 0.32, y + TILE_SIZE * 0.32, 18, 6.5, -0.35 + sway2 * 0.04);
                drawBlade(x + TILE_SIZE * 0.68, y + TILE_SIZE * 0.32, 18, 6.5, 0.35 - sway2 * 0.04);
                drawBlade(cx, y + TILE_SIZE * 0.28, 20, 7, sway * 0.035);

                // 4. 中間のボリューム層（深緑）
                ctx.fillStyle = "#047857";
                ctx.beginPath();
                ctx.arc(x + TILE_SIZE * 0.3 + sway * 0.6, y + TILE_SIZE * 0.52, TILE_SIZE * 0.22, 0, Math.PI * 2);
                ctx.arc(x + TILE_SIZE * 0.7 - sway * 0.6, y + TILE_SIZE * 0.54, TILE_SIZE * 0.21, 0, Math.PI * 2);
                ctx.arc(cx + sway2 * 0.5, y + TILE_SIZE * 0.4, TILE_SIZE * 0.26, 0, Math.PI * 2);
                ctx.arc(cx, y + TILE_SIZE * 0.66, TILE_SIZE * 0.22, 0, Math.PI * 2);
                ctx.fill();

                // 5. 手前の明るい葉の房（エメラルド）
                ctx.fillStyle = "#059669";
                ctx.beginPath();
                ctx.arc(x + TILE_SIZE * 0.34 + sway * 0.8, y + TILE_SIZE * 0.42, TILE_SIZE * 0.14, 0, Math.PI * 2);
                ctx.arc(x + TILE_SIZE * 0.66 - sway * 0.8, y + TILE_SIZE * 0.45, TILE_SIZE * 0.13, 0, Math.PI * 2);
                ctx.arc(cx + sway2 * 0.6, y + TILE_SIZE * 0.31, TILE_SIZE * 0.16, 0, Math.PI * 2);
                ctx.fill();

                // 6. 上部のハイライト（光のツヤ・立体感の仕上げ）
                ctx.fillStyle = "#34d399";
                ctx.beginPath();
                ctx.ellipse(x + TILE_SIZE * 0.36 + sway, y + TILE_SIZE * 0.36, 5.5, 3, -0.4, 0, Math.PI * 2);
                ctx.ellipse(x + TILE_SIZE * 0.62 - sway, y + TILE_SIZE * 0.38, 4.5, 2.5, 0.4, 0, Math.PI * 2);
                ctx.ellipse(cx + sway2, y + TILE_SIZE * 0.24, 6, 3.2, 0, 0, Math.PI * 2);
                ctx.fill();

                // 7. ダークマップになじむ微細な光の粒（たまにキラッと光る）
                const sparkle = Math.sin(gameState.time * 3.5 + r * 5 + c * 7);
                if (sparkle > 0.7) {
                    ctx.fillStyle = `rgba(167, 243, 208, ${(sparkle - 0.7) * 2.5})`;
                    ctx.beginPath();
                    ctx.arc(cx + sway2 * 2, y + TILE_SIZE * 0.38, 2, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.restore();
            } else if (tile === 3) {
                // 壊せる骨箱
                const lift = 12;
                ctx.fillStyle = "#475569";
                ctx.fillRect(x + 6, y - lift + 10, TILE_SIZE - 12, TILE_SIZE - 10);
                ctx.fillStyle = "#64748b";
                ctx.fillRect(x + 6, y - lift, TILE_SIZE - 12, TILE_SIZE - 18);
                ctx.strokeStyle = "#cbd5e1";
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x + 6, y - lift, TILE_SIZE - 12, TILE_SIZE - 18);

                // 骸骨マーク
                ctx.fillStyle = "#f8fafc";
                ctx.beginPath();
                ctx.arc(x + TILE_SIZE / 2, y + 16, 6, 0, Math.PI * 2);
                ctx.fill();
            } else if (tile === 5) {
                // 松明の石柱＋炎
                const cx = x + TILE_SIZE / 2;
                const cy = y + TILE_SIZE / 2;
                ctx.fillStyle = "#27233a";
                ctx.fillRect(cx - 12, cy - 22, 24, 34);
                ctx.fillStyle = "#3f395c";
                ctx.beginPath();
                ctx.arc(cx, cy - 22, 13, 0, Math.PI * 2);
                ctx.fill();

                const flicker = Math.sin(gameState.time * 18 + r) * 2.5;
                ctx.fillStyle = "#f97316";
                ctx.beginPath();
                ctx.arc(cx, cy - 28, 8 + flicker * 0.4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.arc(cx, cy - 27, 4.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function drawSoccerBall() {
            if (!gameState.soccer.active) return;
            const ball = gameState.soccer.ball;
            ctx.save();
            ctx.translate(ball.x, ball.y);

            // 影
            ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
            ctx.beginPath();
            ctx.ellipse(0, 7, ball.radius * 0.95, ball.radius * 0.48, 0, 0, Math.PI * 2);
            ctx.fill();

            if (ball.superShot) {
                const grad = ctx.createRadialGradient(0, -4, 4, 0, -4, ball.radius * 2.1);
                grad.addColorStop(0, "rgba(250, 204, 21, 0.9)");
                grad.addColorStop(1, "rgba(250, 204, 21, 0)");
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, -4, ball.radius * 2.1, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.translate(0, -4);
            ctx.rotate(ball.spin);
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // サッカーボールの五角形模様
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const a = (i * Math.PI * 2) / 5;
                const px = Math.cos(a) * 6;
                const py = Math.sin(a) * 6;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();

            ctx.restore();
        }

        function renderHomeMenuStage() {
            // バトル中（プレイ中）は絶対にホーム画面のステージ＆プレビューを描かない
            if (gameState.isPlaying && !gameState.isLobby) return;

            ctx.fillStyle = "#09080f";
            ctx.fillRect(0, 0, viewWidth, viewHeight);
            // （以下そのまま）
            const cx = viewWidth / 2;
            const cy = viewHeight * 0.53;

            // ステージの魔法陣＆スポットライト
            const spot = ctx.createRadialGradient(cx, cy, 15, cx, cy, Math.min(viewWidth, viewHeight) * 0.45);
            spot.addColorStop(0, "rgba(251, 191, 36, 0.22)");
            spot.addColorStop(0.55, "rgba(88, 28, 135, 0.14)");
            spot.addColorStop(1, "rgba(9, 8, 15, 0)");
            ctx.fillStyle = spot;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.min(viewWidth, viewHeight) * 0.45, 0, Math.PI * 2);
            ctx.fill();

            // 台座リング
            ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cx, cy + 28, 86, 30, 0, 0, Math.PI * 2);
            ctx.stroke();

            const sel = getSelectedBrawlerData();
            const previewEnt = {
                role: sel.id,
                isPreview: true, 
                radius: 22,
                facingAngle: gameState.time * 1.15,
                walkAnim: gameState.time * 2.5,
                capePhase: gameState.time * 6.0,
                hurtFlash: 0,
                axeChargeTimer: 0,
                axeSwingAnim: 0
            };
            drawBrawlerModelOnly(ctx, previewEnt, cx, cy + 12, 2.35);

            // キャラ選択モーダル内のミニプレビューキャンバス更新
            const modalEl = document.getElementById("startModal");
            const heroCanvas = document.getElementById("heroPreviewCanvas");
            if (modalEl && !modalEl.classList.contains("hidden") && heroCanvas) {
                const hCtx = heroCanvas.getContext("2d");
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                const rect = heroCanvas.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    heroCanvas.width = Math.floor(rect.width * dpr);
                    heroCanvas.height = Math.floor(rect.height * dpr);
                    hCtx.save();
                    hCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    const hw = rect.width;
                    const hh = rect.height;
                    hCtx.clearRect(0, 0, hw, hh);

                    hCtx.strokeStyle = "rgba(251, 191, 36, 0.4)";
                    hCtx.lineWidth = 2;
                    hCtx.beginPath();
                    hCtx.ellipse(hw / 2, hh * 0.82, 44, 15, 0, 0, Math.PI * 2);
                    hCtx.stroke();

                    drawBrawlerModelOnly(hCtx, previewEnt, hw / 2, hh * 0.76, 1.45);
                    hCtx.restore();
                }
            }
        }

        function renderGame() {
            if (gameState.status === "menu") {
                renderHomeMenuStage();
                return;
            }

            ctx.fillStyle = "#09080f";
            ctx.fillRect(0, 0, viewWidth, viewHeight);

            ctx.save();
            const shakeX = gameState.camera.shake > 0 ? (Math.random() - 0.5) * gameState.camera.shake : 0;
            const shakeY = gameState.camera.shake > 0 ? (Math.random() - 0.5) * gameState.camera.shake : 0;
            ctx.translate(
                Math.round(viewWidth / 2 - gameState.camera.x + shakeX),
                Math.round(viewHeight / 2 - gameState.camera.y + shakeY)
            );

            // 1. 床・危険地帯サークル・サッカーコート描画
            drawArenaFloor();

            // 2. 滞留エリア・ジェム・エイムガイド描画
            drawZones();
            drawGems();
            drawPlayerAimGuide();

            if (gameState.siege && gameState.siege.active) {
                if (typeof drawSiege === "function") drawSiege(ctx);
            }

            // 3. Y座標ソートによる2.5Dオブジェクト（壁・草むら・骨箱・松明・キャラ・ボール）描画
            const renderables = [];
            const startCol = Math.max(0, Math.floor((gameState.camera.x - viewWidth / 2) / TILE_SIZE) - 1);
            const endCol = Math.min(MAP_COLS - 1, Math.ceil((gameState.camera.x + viewWidth / 2) / TILE_SIZE) + 1);
            const startRow = Math.max(0, Math.floor((gameState.camera.y - viewHeight / 2) / TILE_SIZE) - 1);
            const endRow = Math.min(MAP_ROWS - 1, Math.ceil((gameState.camera.y + viewHeight / 2) / TILE_SIZE) + 1);
            
                for (let r = startRow; r <= endRow; r++) {
                for (let c = startCol; c <= endCol; c++) {
                    const tile = gameState.map[r][c];
                    if (tile === 1 || tile === 2 || tile === 3 || tile === 5) {
                        renderables.push({
                            sortY: (r + 1) * TILE_SIZE,
                            draw: () => drawTile25D(r, c, tile)
                        });
                    }
                }
            }

            for (const ent of gameState.entities) {
                if (ent.dead) continue;
                renderables.push({
                    sortY: ent.y + ent.radius * 0.5,
                    draw: () => drawBrawler25D(ent)
                });
            }

            if (gameState.soccer.active) {
                renderables.push({
                    sortY: gameState.soccer.ball.y + 6,
                    draw: () => drawSoccerBall()
                });
            }

            renderables.sort((a, b) => a.sortY - b.sortY);
            for (const item of renderables) {
                item.draw();
            }

            // 4. 弾丸・エフェクト・松明光源
            drawProjectiles();
            drawEffects();
            drawTorchLights();

            ctx.restore();

            // 5. 画面ビネット ＆ バーチャルスティックUI
            drawDarkVignette();
            if (gameState.status === "playing") {
                drawVirtualSticks();
            }
        }

        // ----------------------------------------------------------------------------
        // 11. マッチ初期化 ＆ 6人顔ポートレート紹介カットイン ＆ メインアニメーションループ
        // ----------------------------------------------------------------------------
        function showMatchStartLineup(entities, onComplete) {
            gameState.status = "intro";
            const introOverlay = document.getElementById("matchIntroOverlay");
            const blueGrid = document.getElementById("introBlueGrid");
            const redGrid = document.getElementById("introRedGrid");

            const blueTeam = entities.filter((e) => e.team === "blue");
            const redTeam = entities.filter((e) => e.team === "red");

            const buildCardHtml = (ent, idx, isBlue) => {
                const borderClass = isBlue
                    ? "border-sky-400/70 bg-gradient-to-b from-sky-950/90 to-slate-950"
                    : "border-rose-500/70 bg-gradient-to-b from-rose-950/90 to-slate-950";
                const nameColor = ent.isPlayer
                    ? "text-amber-300"
                    : (isBlue ? "text-sky-200" : "text-rose-200");
                const roleData = BRAWLER_ROSTER.find((b) => b.id === ent.role);
                const roleLabel = roleData ? roleData.name : "ダークナイト";

                return `
                    <div class="rounded-2xl border-2 ${borderClass} p-2 sm:p-3 flex flex-col items-center shadow-xl">
                        <div class="w-full h-24 sm:h-32 rounded-xl bg-slate-900/90 border border-slate-700/70 overflow-hidden flex items-center justify-center mb-1.5">
                            <canvas id="portraitCanvas_${ent.id}" class="w-full h-full block"></canvas>
                        </div>
                        <div class="text-xs sm:text-base font-black ${nameColor} truncate w-full text-center">${ent.name}</div>
                        <div class="text-[10px] text-slate-400 font-bold">${roleLabel}</div>
                    </div>
                `;
            };

            blueGrid.innerHTML = blueTeam.map((e, i) => buildCardHtml(e, i, true)).join("");
            redGrid.innerHTML = redTeam.map((e, i) => buildCardHtml(e, i, false)).join("");

            introOverlay.classList.remove("hidden");

            // 各キャンバスに実物と全く同じ描画関数(drawBrawlerModelOnly)で大きな顔アップを描画
            requestAnimationFrame(() => {
                entities.forEach((ent) => {
                    const pCanvas = document.getElementById(`portraitCanvas_${ent.id}`);
                    if (!pCanvas) return;
                    const pCtx = pCanvas.getContext("2d");
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);
                    const rect = pCanvas.getBoundingClientRect();
                    pCanvas.width = Math.max(120, Math.floor(rect.width * dpr));
                    pCanvas.height = Math.max(100, Math.floor(rect.height * dpr));

                    pCtx.save();
                    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    const w = pCanvas.width / dpr;
                    const h = pCanvas.height / dpr;

                    // 背景スポットライト
                    const bgGrad = pCtx.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, w * 0.6);
                    bgGrad.addColorStop(0, ent.team === "blue" ? "rgba(56, 189, 248, 0.25)" : "rgba(244, 63, 94, 0.25)");
                    bgGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
                    pCtx.fillStyle = bgGrad;
                    pCtx.fillRect(0, 0, w, h);

                    // 正面を向いた実物モデルを顔アップ中心に大きく拡大描画
                    const portraitEnt = {
                        ...ent,
                        facingAngle: Math.PI * 0.5, // 正面カメラ向き
                        walkAnim: 0,
                        hurtFlash: 0,
                        inBush: false
                    };
                    drawBrawlerModelOnly(pCtx, portraitEnt, w / 2, h * 1.18, 2.55);
                    pCtx.restore();
                });
            });

            setTimeout(() => {
                introOverlay.classList.add("hidden");
                onComplete();
            }, 2400);
        }

        function initMatch() {
            gameState.status = "intro"; // ← 追加：1戦目の "ended" 状態をリセット
            if (typeof updateMyPresence === "function") updateMyPresence("in_match");
            resizeCanvas();             // ← 追加：2戦目以降もキャンバスサイズを確実に再計算
          
            const isSoccer = selectedGameMode === "kickoff_soccer";
            const isDanger = selectedGameMode === "danger_zone";
            const isKnockout = selectedGameMode === "knockout";
            const isSiege = selectedGameMode === "siege"; // ← ★ 追加
            gameState.map = isSoccer
                ? createSoccerArenaMap()
                : isDanger
                ? createDangerZoneArenaMap()
                : isKnockout
                ? createKnockoutArenaMap()
                : isSiege
                ? (typeof createSiegeArenaMap === "function" ? createSiegeArenaMap() : createArenaMap()) // ← ★ 追加
                : createArenaMap();
            gameState.entities = [];
            gameState.projectiles = [];
            gameState.zones = []; // ゾーン初期化追加
            gameState.gems = [];
            gameState.particles = [];
            gameState.shockwaves = [];
            gameState.floatingTexts = [];
            gameState.afterimages = [];
            gameState.gemSpawnerTimer = 1.5;
            gameState.blueGems = 0;
            gameState.redGems = 0;
            gameState.countdownTimer = 15.0;
            gameState.countdownTeam = null;
            gameState.stats = { kills: 0, damage: 0 };

            const ov = document.getElementById("respawnOverlay");
            if (ov) {
                ov.classList.add("hidden");
                ov.innerHTML = `撃破された！復活まで <span id="respawnSec" class="text-white text-lg">3</span> 秒...`;
            }

            // ノックアウト状態初期化
            gameState.knockout = {
                active: isKnockout,
                blueRounds: 0,
                redRounds: 0,
                currentRound: 1,
                roundResetTimer: 0,
                lastRoundWinner: null
            };

            // 危険地帯状態初期化
            gameState.dangerZone = {
                active: isDanger,
                x: MAP_WIDTH / 2,
                y: MAP_HEIGHT / 2,
                radius: 175,
                blueProgress: 0,
                redProgress: 0,
                bluePresent: false,
                redPresent: false,
                contested: false
            };

            // サッカー状態初期化
            gameState.soccer.active = isSoccer;
            gameState.soccer.blueGoals = 0;
            gameState.soccer.redGoals = 0;
            gameState.soccer.matchTimer = 60.0;
            gameState.soccer.suddenDeath = false;
            gameState.soccer.goalResetTimer = 0;
            gameState.soccer.lastConcedingTeam = null;
            gameState.soccer.ball = {
                x: MAP_WIDTH / 2,
                y: MAP_HEIGHT / 2,
                vx: 0,
                vy: 0,
                radius: 15,
                holderId: null,
                lastKickerId: null,
                lastKickerTeam: null,
                pickupCooldown: 0,
                superShot: false,
                spin: 0
            };

            // ★ フォートレス状態初期化（gameState.siege が無い場合でも自動で作成する）
            if (!gameState.siege) {
                gameState.siege = {
                    active: false,
                    phase: "build",
                    phaseTimer: 60,
                    resourceTimer: 0,
                    resources: [],
                    structures: [],
                    castles: { blue: null, red: null },
                    teamMaterials: {
                        blue: { wood: 0, stone: 0, labradorite: 0 },
                        red: { wood: 0, stone: 0, labradorite: 0 }
                    },
                    recipes: {
                        cheapWall: { wood: 1, stone: 0, labradorite: 0, hp: 10 },
                        ironWall: { wood: 0, stone: 3, labradorite: 0, hp: Infinity },
                        turret: { wood: 3, stone: 3, labradorite: 0, hp: 15 },
                        trap: { wood: 0, stone: 3, labradorite: 0, hp: 3 },
                        castleShield: { wood: 5, stone: 5, labradorite: 1 }
                    }
                };
            }

            if (isSiege) {
                try {
                    if (typeof initSiegeMode === "function") initSiegeMode();
                } catch (e) {
                    console.error("initSiegeMode error:", e);
                    alert("フォートレス起動エラー: " + e.message);
                }
            } else {
                if (gameState.siege) gameState.siege.active = false;
            }

            // 上部HUDの表示切り替え（ダイヤ or サッカータイマー or 危険地帯 or ノックアウト or フォートレス）
            document.getElementById("blueGemCount").textContent = isDanger ? "0%" : (isSiege ? "100k" : "0"); // ← ★ 変更
            document.getElementById("redGemCount").textContent = isDanger ? "0%" : (isSiege ? "100k" : "0");  // ← ★ 変更
            if (isSoccer) {
                document.getElementById("hudDiamondIcon").classList.add("hidden");
                document.getElementById("hudSoccerClock").classList.remove("hidden");
                document.getElementById("hudSoccerClock").textContent = "01:00";
                document.getElementById("hudObjectiveLabel").textContent = "FIRST TO 2 GOALS";
            } else if (isDanger) {
                document.getElementById("hudDiamondIcon").classList.add("hidden");
                document.getElementById("hudSoccerClock").classList.remove("hidden");
                document.getElementById("hudSoccerClock").textContent = "ZONE";
                document.getElementById("hudObjectiveLabel").textContent = "CAPTURE 100%";
            } else if (isKnockout) {
                document.getElementById("hudDiamondIcon").classList.add("hidden");
                document.getElementById("hudSoccerClock").classList.remove("hidden");
                document.getElementById("hudSoccerClock").textContent = "ROUND 1";
                document.getElementById("hudObjectiveLabel").textContent = "FIRST TO 3 WINS";
            } else if (isSiege) { // ← ★ 追加
                document.getElementById("hudDiamondIcon").classList.add("hidden");
                document.getElementById("hudSoccerClock").classList.remove("hidden");
                document.getElementById("hudSoccerClock").textContent = "BUILD";
                document.getElementById("hudObjectiveLabel").textContent = "DESTROY CASTLE";
            } else {
                document.getElementById("hudDiamondIcon").classList.remove("hidden");
                document.getElementById("hudSoccerClock").classList.add("hidden");
                document.getElementById("hudObjectiveLabel").textContent = "10 DIAMONDS";
            }

            const selectedData = getSelectedBrawlerData();
            const catMeta = getCategoryMeta(selectedData.category);

            // 左上HUDを選択キャラに合わせて更新
            document.getElementById("hudCharIcon").innerHTML = selectedData.svgMini;
            document.getElementById("hudCharName").textContent = `${selectedData.enName} (${selectedData.name})`;
            const hudCatEl = document.getElementById("hudCharCategory");
            hudCatEl.textContent = catMeta.name;
            hudCatEl.className = `px-1.5 py-0.5 rounded text-[9px] font-bold border ${catMeta.badgeClass}`;

// ==========================================
            // ボット用ランダム名前プール（重複なしで選出）
            // ==========================================
            const BOT_NAME_POOL = [
                // 日本語・カタカナ系
                "カイト", "レオン", "ユズキ", "ソラ", "リク", "ハルキ", "アオイ", "レン", "ミナト", "ユイ",
                "コウタ", "ミユ", "タクミ", "ヒナタ", "サクラ", "ツバサ", "クロガネ", "ハヤテ", "ミコト", "シオン",
                "クリムゾン", "ベノム", "シャドウ", "アーク", "ルナ", "ライガ", "ゼノ", "ファルコン", "ヴァイス", "ノヴァ",
                "ジン", "メイ", "カエデ", "ホムラ", "スバル", "セイラ", "ガイア", "ロキ", "ユウ", "ナギ", "センターオブジアース大好き", "山田孝之", "星街瓜", "野獣先輩", "服に染み付いた", "音町ウナ", "ガイジ",
                "ジジイ", "上原一生", "こなお", "バナナ", "死ね", "ぶっ殺す", "フリーレン", "シャイな冒険家", "リンター", "みなさんーこんにちは", "6", "ドクター", "ドゥーム", "ヴィンス", "アイドルです！",
                "神", "ブレイズ", "ヴァイパー", "タイタン", "サイタル", "エリック", "フロスト", "ケンタウロス", "レアーン", "フォーエバー", "マグナーツ", "クロノス", "🤓に負けるとか弱すぎぃ", "ハッカーやまちゃん",
                "あんぐりーぺーぱー", "abcjg141", "かい", "終わってる奴", "サンタクロース", "貧乏", "い", "ねこふんじゃった", "サナ", "公園いきたい", "3月23日ライブするよ", " ", " ",
                "猫ミーム好き", "縺薙ｓ縺ｫ縺｡縺ｯ蜈千脂逶ｴ莠ｺ縺ｧ縺吶ゅ％繧薙�繧薙�縺ｯ縺ｫ縺ｻ縺ｸ縺ｨ縺�ｍ縺ｯ縺倥ｃ縺ｽ繧灘恚縺�縺�☆縺�", "772", "おさるのジョージ", "黄色い帽子のおじさん", "世界一のプレイヤーになる", "あちゃぴ@0から無料プロ道", "世界一のプレイヤーになる",
                // 英字・ゲームプレイヤー風
                "Kaito", "Leon_JP", "Sora77", "RenX", "Shadow", "Nova", "Zephyr", "BlazeKing",
                "Vortex", "Kuro", "Aoi_09", "Riku_pro", "Momo", "Zero", "Ace", "Yuki", "may", "shaan", "code:pan", "scp404", "RIP", "ssk", "hatasu", "aakomann", "got", "gat", "bag", "good", "xena", "ZETA_TAROU", "FL_BATEKU", "code:yotapin", "ccccccccccccccccccccccccccccccç", "!", "backrooms", "I Love You!", "My name is Kosia", "gg gaming", "minecraft", "piapiapiai", "Arat"
            ];

            const usedBotNames = new Set();
            const pickBotName = () => {
                const available = BOT_NAME_POOL.filter(n => !usedBotNames.has(n));
                const list = available.length > 0 ? available : BOT_NAME_POOL;
                const name = list[Math.floor(Math.random() * list.length)];
                usedBotNames.add(name);
                return name;
            };

            // プレイ可能なキャラID一覧を BRAWLER_ROSTER から自動取得
            const playableRoles = (Array.isArray(window.BRAWLER_ROSTER) && window.BRAWLER_ROSTER.length > 0)
                ? window.BRAWLER_ROSTER.filter(b => b && b.id && b.playable !== false).map(b => b.id)
                : ["blaze", "titan", "viper", "saital", "eric", "knight"];

            // 配列をシャッフルする簡易ヘルパー
            const shuffleArray = (arr) => {
                const a = [...arr];
                for (let i = a.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [a[i], a[j]] = [a[j], a[i]];
                }
                return a;
            };

            // 自分と被りにくいようにシャッフルしたキャラ候補プールを作成
            const pickRandomRoles = (count, excludeIds = []) => {
                const pool = shuffleArray(playableRoles.filter(id => !excludeIds.includes(id)));
                const fallback = shuffleArray(playableRoles);
                const result = [];
                for (let i = 0; i < count; i++) {
                    if (pool.length > 0) {
                        result.push(pool.shift());
                    } else {
                        result.push(fallback[i % fallback.length]);
                    }
                }
                return result;
            };

            // 青チーム（左陣地）：ソロなら味方ボット2体、協力マルチなら自分＋フレンド＋味方ボット1体
            const blueSpawnX = 2.5 * TILE_SIZE;
            if (window.coopState && window.coopState.active && window.coopState.roomData) {
                const rData = window.coopState.roomData;
                const isHost = window.coopState.role === "host";
                const myInfo = isHost ? rData.host : rData.guest;
                const friendInfo = isHost ? rData.guest : rData.host;

                const myEntity = createBrawler(1, `${myInfo.name} (YOU)`, "blue", myInfo.charId, true, blueSpawnX, MAP_HEIGHT * 0.35);
                const friendEntity = createBrawler(2, `${friendInfo.name} (FRIEND)`, "blue", friendInfo.charId, false, blueSpawnX, MAP_HEIGHT * 0.65);
                friendEntity.isCoopFriend = true; // AIに動かさせず通信座標で動かす印

                const [allyRole2] = pickRandomRoles(1, [myInfo.charId, friendInfo.charId]);
                const botEntity = createBrawler(3, pickBotName(), "blue", allyRole2, false, blueSpawnX, MAP_HEIGHT * 0.5);

                gameState.entities.push(myEntity, friendEntity, botEntity);
            } else {
                const [allyRole1, allyRole2] = pickRandomRoles(2, [selectedData.id]);

                gameState.entities.push(
                    createBrawler(1, `${selectedData.name} (YOU)`, "blue", selectedData.id, true, blueSpawnX, MAP_HEIGHT * 0.5),
                    createBrawler(2, pickBotName(), "blue", allyRole1, false, blueSpawnX, MAP_HEIGHT * 0.3),
                    createBrawler(3, pickBotName(), "blue", allyRole2, false, blueSpawnX, MAP_HEIGHT * 0.7)
                );
            }

            // 赤チーム（右陣地）：毎回ランダムなキャラ＆重複なしの名前で敵ボット3体
            const redSpawnX = MAP_WIDTH - 2.5 * TILE_SIZE;
            const [enemyRole1, enemyRole2, enemyRole3] = pickRandomRoles(3);
            gameState.entities.push(
                createBrawler(4, pickBotName(), "red", enemyRole1, false, redSpawnX, MAP_HEIGHT * 0.5),
                createBrawler(5, pickBotName(), "red", enemyRole2, false, redSpawnX, MAP_HEIGHT * 0.28),
                createBrawler(6, pickBotName(), "red", enemyRole3, false, redSpawnX, MAP_HEIGHT * 0.72)
            );

            // 初期ジェムを中央に2個配置（ダイヤハント系のみ）
            if (!isSoccer && !isDanger && !isKnockout) {
                spawnGem(MAP_WIDTH / 2 - 20, MAP_HEIGHT / 2, false);
                spawnGem(MAP_WIDTH / 2 + 20, MAP_HEIGHT / 2, false);
            }

            gameState.camera.x = blueSpawnX + 180;
            gameState.camera.y = MAP_HEIGHT * 0.5;

            document.getElementById("homeLobbyOverlay").classList.add("hidden");
            document.getElementById("startModal").classList.add("hidden");
            document.getElementById("modeSelectModal").classList.add("hidden");
            document.getElementById("resultModal").classList.add("hidden");
            document.getElementById("countdownBanner").classList.add("hidden");

            // 6人の顔画像＆名前カットイン画面を表示してからバトル開始
            showMatchStartLineup(gameState.entities, () => {
                gameState.status = "playing";
                if (window.coopState && window.coopState.active && typeof window.startCoopBattleSync === "function") {
                    window.startCoopBattleSync();
                }
                document.getElementById("hudLayer").classList.remove("hidden");
                if (isSoccer) {
                    showToast(`${selectedData.name}でキックオフ！先に2点決めて勝利しろ！`);
                } else if (isDanger) {
                    showToast(`${selectedData.name}で出撃！中央の危険地帯を100%まで踏め！`);
                } else if (isKnockout) {
                    showToast(`ROUND 1 START！死んだらアウト、先に3本取れ！`);
                } else {
                    showToast(`${selectedData.name}で出撃！中央のダイヤモンドを10個集めろ！`);
                }
            });
        }

        function returnToCharacterSelect() {
            gameState.status = "menu";
            document.getElementById("resultModal").classList.add("hidden");
            document.getElementById("hudLayer").classList.add("hidden");
            document.getElementById("respawnOverlay").classList.add("hidden");
            document.getElementById("matchIntroOverlay").classList.add("hidden");
            document.getElementById("startModal").classList.add("hidden");
            document.getElementById("modeSelectModal").classList.add("hidden");
            document.getElementById("homeLobbyOverlay").classList.remove("hidden");
            updateHomeLobbyUI();
        }

        // ホーム画面・モーダルUIボタンイベントバインド
        document.getElementById("openModeSelectBtn").addEventListener("click", () => {
            renderModeSelectModal();
            document.getElementById("modeSelectModal").classList.remove("hidden");
        });

        document.getElementById("closeModeSelectBtn").addEventListener("click", () => {
            document.getElementById("modeSelectModal").classList.add("hidden");
        });

        document.getElementById("openBrawlerSelectBtn").addEventListener("click", () => {
            renderCharacterSelectUI();
            document.getElementById("startModal").classList.remove("hidden");
        });

        document.getElementById("closeBrawlerSelectBtn").addEventListener("click", () => {
            updateHomeLobbyUI();
            document.getElementById("startModal").classList.add("hidden");
        });

        document.getElementById("startBattleBtn").addEventListener("click", () => {
            updateHomeLobbyUI();
            document.getElementById("startModal").classList.add("hidden");
        });

        document.getElementById("homePlayBtn").addEventListener("click", async () => {
            await sound.init();
            initMatch();
        });

        const playAgainEl = document.getElementById("playAgainBtn");
        if (playAgainEl) {
            playAgainEl.addEventListener("click", async () => {
                await sound.init();
                initMatch();
            });
        }

        const backToSelectEl = document.getElementById("backToSelectBtn");
        if (backToSelectEl) backToSelectEl.addEventListener("click", returnToCharacterSelect);
        document.getElementById("menuReturnBtn").addEventListener("click", returnToCharacterSelect);

        function toggleSoundUI() {
            const isOn = sound.toggle();
            document.getElementById("soundOnIcon").classList.toggle("hidden", !isOn);
            document.getElementById("soundOffIcon").classList.toggle("hidden", isOn);
            const homeBtn = document.getElementById("homeSoundBtn");
            if (homeBtn) homeBtn.innerHTML = `<span class="text-base">${isOn ? "🔊" : "🔇"}</span>`;
        }

        document.getElementById("soundToggleBtn").addEventListener("click", async () => {
            await sound.init();
            toggleSoundUI();
        });

        document.getElementById("homeSoundBtn").addEventListener("click", async () => {
            await sound.init();
            toggleSoundUI();
        });

        // メインループ（requestAnimationFrame）
        let lastFrameTime = performance.now();
        function gameLoop(now) {
            const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
            lastFrameTime = now;

            updateGame(dt);
            renderGame();

            requestAnimationFrame(gameLoop);
        }

        function bootGame() {
            renderCharacterSelectUI();
            updateHomeLobbyUI();
            selectGameMode(selectedGameMode, false);
            resizeCanvas();
            updateDefaultStickPositions();
            lastFrameTime = performance.now();
            requestAnimationFrame(gameLoop);
        }

        if (document.readyState === "complete") {
            bootGame();
        } else {
            window.addEventListener("load", bootGame);
        }
