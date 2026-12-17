        /**
         * キャラクター本体モデル描画（バトル場＆ホーム回転プレビュー共通）
         */
        function drawBrawlerModelOnly(targetCtx, ent, x, y, scale) {
            targetCtx.save();
            targetCtx.translate(x, y);
            targetCtx.scale(scale, scale);

            const bobY = Math.abs(Math.sin(ent.walkAnim)) * -3.5;
            const isFlashing = ent.hurtFlash > 0;
            const sinA = Math.sin(ent.facingAngle);
            const cosA = Math.cos(ent.facingAngle);
            const isFacingBack = sinA < -0.25;

            // 足元影
            targetCtx.fillStyle = "rgba(0, 0, 0, 0.5)";
            targetCtx.beginPath();
            targetCtx.ellipse(0, 8, ent.radius * 0.95, ent.radius * 0.48, 0, 0, Math.PI * 2);
            targetCtx.fill();

            targetCtx.translate(0, bobY);

　　　　if (String((ent && (ent.role || ent.id || ent.brawlerId)) || "").toLowerCase() === "magnarts") {
      var phaseTime = (ent.capePhase || (performance.now() * 0.0025)) * 0.55;
      var cycle = phaseTime - Math.floor(phaseTime);
      var hoverLift = 0;
      var poseExtend = 0;
      var landSquash = 0;

      if (cycle < 0.45) {
        var tUp = cycle / 0.45;
        var easeUp = 1 - Math.pow(1 - tUp, 2.4);
        hoverLift = easeUp * 11.5;
        poseExtend = easeUp;
      } else if (cycle < 0.72) {
        var tHold = (cycle - 0.45) / 0.27;
        hoverLift = 11.5 + Math.sin(tHold * Math.PI) * 1.4;
        poseExtend = 1.0;
      } else if (cycle < 0.92) {
        var tFall = (cycle - 0.72) / 0.20;
        var easeFall = tFall * tFall;
        hoverLift = 11.5 * (1 - easeFall);
        poseExtend = Math.max(0.25, 1 - easeFall * 0.75);
      } else {
        var tLand = (cycle - 0.92) / 0.08;
        hoverLift = 0;
        poseExtend = 0.25;
        landSquash = Math.sin(tLand * Math.PI) * 2.2;
      }

      var pulse = 0.75 + Math.sin((ent.capePhase || (performance.now() * 0.003)) * 1.8) * 0.25;
      var hullDark = isFlashing ? "#ffffff" : "#172033";
      var hullMid = isFlashing ? "#ffffff" : "#27354f";
      var magnetSteel = isFlashing ? "#ffffff" : "#94a3b8";
      var poleRed = isFlashing ? "#ffffff" : "#ef4444";
      var poleBlue = isFlashing ? "#ffffff" : "#3b82f6";

      // 足元の反発磁力リング（浮遊中に発生）
      if (hoverLift > 0.5 && !isFlashing) {
        var ringAlpha = Math.min(0.7, (hoverLift / 11.5) * 0.7);
        var ringRadius = 11 + (hoverLift / 11.5) * 6.5;
        targetCtx.save();
        targetCtx.strokeStyle = "rgba(56, 189, 248, " + ringAlpha + ")";
        targetCtx.lineWidth = 1.7;
        targetCtx.beginPath();
        targetCtx.ellipse(0, 5, ringRadius, ringRadius * 0.34, 0, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.restore();
      }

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
      var airLegSpread = (hoverLift / 11.5) * 1.8;
      var legH = Math.max(9.5, 13 - landSquash * 1.1);
      targetCtx.fillStyle = hullDark;
      targetCtx.strokeStyle = "#090d16";
      targetCtx.lineWidth = 1.2;
      targetCtx.fillRect(-11 - airLegSpread * 0.4, -7 - legSwing * 0.3 + landSquash * 0.5, 8.5, legH);
      targetCtx.strokeRect(-11 - airLegSpread * 0.4, -7 - legSwing * 0.3 + landSquash * 0.5, 8.5, legH);
      targetCtx.fillRect(2.5 + airLegSpread * 0.4, -7 + legSwing * 0.3 + landSquash * 0.5, 8.5, legH);
      targetCtx.strokeRect(2.5 + airLegSpread * 0.4, -7 + legSwing * 0.3 + landSquash * 0.5, 8.5, legH);

      // 胴体
      targetCtx.fillStyle = hullMid;
      targetCtx.beginPath();
      if (targetCtx.roundRect) targetCtx.roundRect(-13.5, -24, 27, 17, 4);
      else targetCtx.rect(-13.5, -24, 27, 17);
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

      // 右手（N極アーム）：前方へ突き出し＋赤磁力リング
      targetCtx.save();
      targetCtx.translate(-15.5, -19);
      targetCtx.rotate(0.28 + poseExtend * 0.35);
      var rThrustLen = 13 + poseExtend * 6.5;
      targetCtx.fillStyle = hullDark;
      targetCtx.strokeStyle = "#090d16";
      targetCtx.lineWidth = 1.2;
      targetCtx.beginPath();
      if (targetCtx.roundRect) targetCtx.roundRect(-4.2, 0, 8.4, rThrustLen, 3.2);
      else targetCtx.rect(-4.2, 0, 8.4, rThrustLen);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.fillStyle = poleRed;
      targetCtx.fillRect(-4.0, rThrustLen - 4.2, 8.0, 3.8);
      if (poseExtend > 0.65 && !isFlashing) {
        targetCtx.strokeStyle = "rgba(248, 113, 113, " + ((poseExtend - 0.65) * 2.2) + ")";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.arc(0, rThrustLen + 1.5, 4.5 + poseExtend * 2.5, 0, Math.PI * 2);
        targetCtx.stroke();
      }
      targetCtx.restore();

      // 左手（S極アーム）：真上へ突き上げ＋青白い磁力スパーク
      targetCtx.save();
      targetCtx.translate(15.5, -19);
      targetCtx.rotate(-0.35 - poseExtend * 2.52);
      var lRaiseLen = 13 + poseExtend * 5.0;
      targetCtx.fillStyle = hullDark;
      targetCtx.strokeStyle = "#090d16";
      targetCtx.lineWidth = 1.2;
      targetCtx.beginPath();
      if (targetCtx.roundRect) targetCtx.roundRect(-4.2, 0, 8.4, lRaiseLen, 3.2);
      else targetCtx.rect(-4.2, 0, 8.4, lRaiseLen);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.fillStyle = poleBlue;
      targetCtx.fillRect(-4.0, lRaiseLen - 4.2, 8.0, 3.8);
      if (poseExtend > 0.55 && !isFlashing) {
        targetCtx.strokeStyle = "rgba(56, 189, 248, " + ((poseExtend - 0.55) * 2.0) + ")";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.moveTo(-4, lRaiseLen + 1);
        targetCtx.lineTo(0, lRaiseLen + 5.5);
        targetCtx.lineTo(4, lRaiseLen + 1);
        targetCtx.stroke();
      }
      targetCtx.restore();

      // 頭部＆U字磁石ホーン
      var hx = lookX * 0.35;
      var hy = -33 + lookY * 0.25 - poseExtend * 1.2;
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
      targetCtx.lineTo(hx, hy + 2.2 * Math.sin(phaseTime * 6));
      targetCtx.lineTo(hx + 6.5, hy + 1);
      targetCtx.stroke();

      targetCtx.fillStyle = hullDark;
      targetCtx.strokeStyle = "#475569";
      targetCtx.lineWidth = 1.2;
      targetCtx.beginPath();
      if (targetCtx.roundRect) targetCtx.roundRect(hx - 11.5, hy + 1.5, 23, 13.5, 3.5);
      else targetCtx.rect(hx - 11.5, hy + 1.5, 23, 13.5);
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

      targetCtx.restore();
      return;
    }
    if (ent.role === "blaze") {
                // ====================================================================
                // ブレイズ（王族の骸骨王）：ホーム・選択・プロフィール共通 / バトル中 別モーション
                // ====================================================================
                const nowSec = performance.now() * 0.001;
                const gs = (typeof gameState !== "undefined" && gameState) ? gameState : window.gameState;

                const isInBattlePlay = Boolean(
                    gs &&
                    gs.isPlaying === true &&
                    !gs.isLobby &&
                    !gs.isBattleCard &&
                    !gs.showBattleCard &&
                    !gs.gameOver &&
                    ent.isPreview !== true &&
                    ent.isLobby !== true
                );
                // バトル中のキャラクター（ent.isPreview がなく、移動・HP等を持っている実戦エンティティ）だけバトル用にする
                const isLobbyOrSelect = Boolean(
                    ent.isPreview === true ||
                    ent.isLobby === true ||
                    (gs && (gs.isLobby === true || gs.isBattleCard === true || gs.showBattleCard === true || gs.gameOver === true))
                );
                const isInBattlePlay = !isLobbyOrSelect;

                // 骸骨の腕（上腕＋肘曲げ前腕）と、5本すべての指を外側に大きく広げて描画する関数
                const drawSkeletonArm5Fingers = (
                    shoulderX,
                    shoulderY,
                    upperArmAngle,
                    upperArmLen,
                    elbowBend,
                    forearmLen,
                    handAngle,
                    spread,
                    flipThumb,
                    flash
                ) => {
                    targetCtx.save();
                    targetCtx.translate(shoulderX, shoulderY);
                    targetCtx.rotate(upperArmAngle);

                    const boneMain = flash ? "#ffffff" : "#f8fafc";
                    const boneSub = flash ? "#ffffff" : "#cbd5e1";
                    const boneOutline = flash ? "#ffffff" : "#0f172a";

                    // 肩関節
                    targetCtx.fillStyle = boneSub;
                    targetCtx.strokeStyle = boneOutline;
                    targetCtx.lineWidth = 0.8;
                    targetCtx.beginPath();
                    targetCtx.arc(0, 0, 2.3, 0, Math.PI * 2);
                    targetCtx.fill();
                    targetCtx.stroke();

                    // 上腕（肩 → 肘）
                    targetCtx.lineCap = "round";
                    targetCtx.strokeStyle = boneOutline;
                    targetCtx.lineWidth = 3.8;
                    targetCtx.beginPath();
                    targetCtx.moveTo(0, 0);
                    targetCtx.lineTo(0, upperArmLen);
                    targetCtx.stroke();

                    targetCtx.strokeStyle = boneMain;
                    targetCtx.lineWidth = 2.4;
                    targetCtx.beginPath();
                    targetCtx.moveTo(0, 0);
                    targetCtx.lineTo(0, upperArmLen);
                    targetCtx.stroke();

                    // 肘関節に移動して elbowBend だけ曲げる
                    targetCtx.translate(0, upperArmLen);
                    targetCtx.fillStyle = boneSub;
                    targetCtx.strokeStyle = boneOutline;
                    targetCtx.lineWidth = 0.8;
                    targetCtx.beginPath();
                    targetCtx.arc(0, 0, 2.0, 0, Math.PI * 2);
                    targetCtx.fill();
                    targetCtx.stroke();

                    targetCtx.rotate(elbowBend);

                    // 前腕（肘 → 手首）
                    targetCtx.strokeStyle = boneOutline;
                    targetCtx.lineWidth = 3.5;
                    targetCtx.beginPath();
                    targetCtx.moveTo(0, 0);
                    targetCtx.lineTo(0, forearmLen);
                    targetCtx.stroke();

                    targetCtx.strokeStyle = boneMain;
                    targetCtx.lineWidth = 2.2;
                    targetCtx.beginPath();
                    targetCtx.moveTo(0, 0);
                    targetCtx.lineTo(0, forearmLen);
                    targetCtx.stroke();

                    // 手首・手の甲
                    targetCtx.translate(0, forearmLen);
                    targetCtx.rotate(handAngle);

                    targetCtx.fillStyle = boneMain;
                    targetCtx.strokeStyle = boneOutline;
                    targetCtx.lineWidth = 0.9;
                    targetCtx.beginPath();
                    targetCtx.roundRect(-4.2, -1.5, 8.4, 3.6, 1.5);
                    targetCtx.fill();
                    targetCtx.stroke();

                    // 5本すべての指（親指・人差し指・中指・薬指・小指）を放射状に大きく外側へ広げる
                    // flipThumb=true（右手）は親指が内側(+X)、小指が外側(-X)
                    // flipThumb=false（左手）は親指が内側(-X)、小指が外側(+X)
                    const allFingers = flipThumb
                        ? [
                            { bx: 4.0, by: 0.4, ang: 0 * spread, len: 4.6 },  // 親指（内側へ大きく開く）
                            { bx: 3.1, by: 1.8, ang: -0.36 * spread, len: 5.8 },  // 人差し指
                            { bx: 1.0, by: 2.0, ang: 0 * spread, len: 6.6 },  // 中指
                            { bx: -1.3, by: 1.9, ang: 0.26 * spread, len: 6.0 }, // 薬指
                            { bx: -3.5, by: 1.4, ang: 0.43 * spread, len: 4.9 }  // 小指（外側へ大きく開く）
                        ]
                        : [
                            { bx: -4.0, by: 0.4, ang: 0 * spread, len: 4.6 }, // 親指（内側へ大きく開く）
                            { bx: -3.1, by: 1.8, ang: 0.26 * spread, len: 5.8 }, // 人差し指
                            { bx: -1.0, by: 2.0, ang: 0 * spread, len: 6.6 }, // 中指
                            { bx: 1.3, by: 1.9, ang: -0.38 * spread, len: 6.0 },   // 薬指
                            { bx: 3.5, by: 1.4, ang: -0.42 * spread, len: 4.9 }    // 小指（外側へ大きく開く）
                        ];

                    for (let i = 0; i < allFingers.length; i++) {
                        const f = allFingers[i];
                        targetCtx.save();
                        targetCtx.translate(f.bx, f.by);
                        targetCtx.rotate(f.ang);

                        // 指と指の境界が潰れないよう細くシャープな黒縁＋白骨で描画
                        targetCtx.strokeStyle = boneOutline;
                        targetCtx.lineWidth = 1.75;
                        targetCtx.beginPath();
                        targetCtx.moveTo(0, 0);
                        targetCtx.lineTo(0, f.len);
                        targetCtx.stroke();

                        targetCtx.strokeStyle = boneMain;
                        targetCtx.lineWidth = 0.95;
                        targetCtx.beginPath();
                        targetCtx.moveTo(0, 0);
                        targetCtx.lineTo(0, f.len);
                        targetCtx.stroke();

                        targetCtx.restore();
                    }

                    targetCtx.restore();
                };

                // --------------------------------------------------------------------
                // 【A】ホーム・キャラ選択・プロフィール画面：右手肘曲げ突き出し→左手5本指炎→高笑い
                // --------------------------------------------------------------------
                if (isLobbyOrSelect) {
                    targetCtx.translate(0, -bobY);

                    const cycle = (nowSec % 4.2) / 4.2;

                    // 1. 右手（画面左）：外側から上げつつ、肘のところで少し内側に曲げて「っは！」と突き出す
                    let rightArmRaise = 0;
                    if (cycle >= 0.06 && cycle < 0.20) {
                        const p = (cycle - 0.06) / 0.14;
                        rightArmRaise = 1 - Math.pow(1 - p, 3);
                    } else if (cycle >= 0.20 && cycle < 0.82) {
                        rightArmRaise = 1.0;
                    } else if (cycle >= 0.82 && cycle < 0.94) {
                        rightArmRaise = 1 - (cycle - 0.82) / 0.12;
                    }

                    // 2. 左手（画面右）：体の少し前（外側寄り）に出し、5本指を上に突き出して火を出す
                    let leftArmCast = 0;
                    if (cycle >= 0.26 && cycle < 0.42) {
                        const p = (cycle - 0.26) / 0.16;
                        leftArmCast = 1 - Math.pow(1 - p, 2.5);
                    } else if (cycle >= 0.42 && cycle < 0.84) {
                        leftArmCast = 1.0;
                    } else if (cycle >= 0.84 && cycle < 0.96) {
                        leftArmCast = 1 - (cycle - 0.84) / 0.12;
                    }

                    // 3. 炎を出したあとに顎を大きく動かして高笑いする
                    const isLaughing = (cycle >= 0.44 && cycle < 0.84);
                    const laughWave = isLaughing ? Math.abs(Math.sin(nowSec * 22)) : 0;
                    const jawOpenY = laughWave * 3.8;
                    const bodyShakeY = isLaughing ? (-laughWave * 1.8) : (Math.sin(nowSec * 2.5) * 1.4);
                    const headTilt = isLaughing ? (Math.sin(nowSec * 22) * 0.06) : (-rightArmRaise * 0.03);
                    const capeWave = Math.sin(nowSec * 3.5) * 3.5 + (isLaughing ? laughWave * 2.5 : 0);

                    targetCtx.save();
                    targetCtx.translate(0, bodyShakeY);

                    // 背面マント（前向き時）
                    if (!isFacingBack) {
                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#b91c1c";
                        targetCtx.beginPath();
                        targetCtx.moveTo(-13, -18);
                        targetCtx.lineTo(13, -18);
                        targetCtx.lineTo(19 + capeWave, 8);
                        targetCtx.lineTo(0, 4.5 + capeWave * 0.45);
                        targetCtx.lineTo(-19 - capeWave, 8);
                        targetCtx.closePath();
                        targetCtx.fill();

                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#dc2626";
                        targetCtx.beginPath();
                        targetCtx.moveTo(-10, -18);
                        targetCtx.lineTo(10, -18);
                        targetCtx.lineTo(14 + capeWave * 0.65, 6);
                        targetCtx.lineTo(-14 - capeWave * 0.65, 6);
                        targetCtx.closePath();
                        targetCtx.fill();
                    }

                    // 骸骨の肋骨ボディ
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#e2e8f0";
                    targetCtx.beginPath();
                    targetCtx.roundRect(-7, -16, 14, 14, 4);
                    targetCtx.fill();

                    // 右腕＆5本指（画面左側 x = -12 の外側から上腕を出し、肘で少し内側へ曲げる）
                    const rightShoulderX = -12.0 - rightArmRaise * 1.8;
                    const rightShoulderY = -14;
                    const rightUpperAngle = 0.22 + rightArmRaise * 1.92;
                    const rightElbowBend = rightArmRaise * 0.48;
                    drawSkeletonArm5Fingers(
                        rightShoulderX,
                        rightShoulderY,
                        rightUpperAngle,
                        6.8,
                        rightElbowBend,
                        6.8 + rightArmRaise * 1.2,
                        0,
                        0.95 + rightArmRaise * 0.25,
                        true,
                        isFlashing
                    );

                    // 後ろ向き時のマント
                    if (isFacingBack) {
                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#dc2626";
                        targetCtx.beginPath();
                        targetCtx.moveTo(-13, -18);
                        targetCtx.lineTo(13, -18);
                        targetCtx.lineTo(19 + capeWave, 8);
                        targetCtx.lineTo(0, 4.5 + capeWave * 0.45);
                        targetCtx.lineTo(-19 - capeWave, 8);
                        targetCtx.closePath();
                        targetCtx.fill();
                    }

                    // 頭部グループ
                    targetCtx.save();
                    targetCtx.translate(lookX * 0.35, -26 + lookY * 0.35);
                    targetCtx.rotate(headTilt);

                    // 骸骨の頭蓋骨
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f8fafc";
                    targetCtx.beginPath();
                    targetCtx.arc(0, 0, 12, 0, Math.PI * 2);
                    targetCtx.fill();
                    targetCtx.strokeStyle = "#cbd5e1";
                    targetCtx.lineWidth = 1.2;
                    targetCtx.stroke();

                    // 前向き時のみ：顎（首パーツ）・笑い口・眼窩・瞳を描画（後ろ向き時は消す）
                    if (!isFacingBack) {
                        if (jawOpenY > 0.4) {
                            targetCtx.fillStyle = "#0f172a";
                            targetCtx.beginPath();
                            targetCtx.roundRect(-4.5 + lookX * 0.15, 6.5, 9, 3.5 + jawOpenY, 1.5);
                            targetCtx.fill();
                        }

                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f1f5f9";
                        targetCtx.beginPath();
                        targetCtx.roundRect(-6 + lookX * 0.15, 7 + jawOpenY, 12, 5.5, 2);
                        targetCtx.fill();
                        targetCtx.strokeStyle = "#cbd5e1";
                        targetCtx.lineWidth = 0.9;
                        targetCtx.stroke();

                        targetCtx.fillStyle = "#0f172a";
                        if (isLaughing) {
                            targetCtx.beginPath();
                            targetCtx.ellipse(-4 + lookX * 0.65, -1 + lookY * 0.65, 3.2, 2.0, -0.18, 0, Math.PI * 2);
                            targetCtx.ellipse(4 + lookX * 0.65, -1 + lookY * 0.65, 3.2, 2.0, 0.18, 0, Math.PI * 2);
                            targetCtx.fill();
                        } else {
                            targetCtx.beginPath();
                            targetCtx.arc(-4 + lookX * 0.65, -1 + lookY * 0.65, 3.0, 0, Math.PI * 2);
                            targetCtx.arc(4 + lookX * 0.65, -1 + lookY * 0.65, 3.0, 0, Math.PI * 2);
                            targetCtx.fill();
                        }

                        targetCtx.fillStyle = leftArmCast > 0.6 ? "#facc15" : "#ef4444";
                        targetCtx.beginPath();
                        targetCtx.arc(-4 + lookX * 0.65, -1 + lookY * 0.65, 1.6, 0, Math.PI * 2);
                        targetCtx.arc(4 + lookX * 0.65, -1 + lookY * 0.65, 1.6, 0, Math.PI * 2);
                        targetCtx.fill();
                    }

                    // 黄色い王冠
                    targetCtx.save();
                    targetCtx.translate(0, -10);
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#facc15";
                    targetCtx.strokeStyle = "#a16207";
                    targetCtx.lineWidth = 1.3;
                    targetCtx.beginPath();
                    targetCtx.moveTo(-10, 2);
                    targetCtx.lineTo(-11, -7);
                    targetCtx.lineTo(-5, -2);
                    targetCtx.lineTo(0, -9);
                    targetCtx.lineTo(5, -2);
                    targetCtx.lineTo(11, -7);
                    targetCtx.lineTo(10, 2);
                    targetCtx.closePath();
                    targetCtx.fill();
                    targetCtx.stroke();

                    if (!isFacingBack) {
                        targetCtx.fillStyle = "#ef4444";
                        targetCtx.beginPath();
                        targetCtx.arc(0, -1.5, 1.8, 0, Math.PI * 2);
                        targetCtx.fill();
                    }
                    targetCtx.restore();

                    targetCtx.restore(); // 頭部終了

                    // 左腕＆5本指（体の前方・少し外側に出し、肘を少し曲げて5本指を真上に広げて炎を出す）
                    const leftShoulderX = 11.5 + leftArmCast * 2.5;
                    const leftShoulderY = -13.5 - leftArmCast * 1.2;
                    const leftUpperAngle = -0.22 - leftArmCast * 0.72;
                    const leftElbowBend = -leftArmCast * 0.35;
                    const leftHandAngle = -leftArmCast * 2.07;
                    const leftUpperLen = 6.2;
                    const leftForearmLen = 6.2 + leftArmCast * 1.0;

                    drawSkeletonArm5Fingers(
                        leftShoulderX,
                        leftShoulderY,
                        leftUpperAngle,
                        leftUpperLen,
                        leftElbowBend,
                        leftForearmLen,
                        leftHandAngle,
                        1.0 + leftArmCast * 0.22,
                        false,
                        isFlashing
                    );

                    // 広げた5本指のすぐ上に灯る炎エフェクト
                    if (leftArmCast > 0.55 && !isFacingBack) {
                        const flameIntensity = Math.min(1, (leftArmCast - 0.55) / 0.45);
                        const elbowX = leftShoulderX - Math.sin(leftUpperAngle) * leftUpperLen;
                        const elbowY = leftShoulderY + Math.cos(leftUpperAngle) * leftUpperLen;
                        const forearmAng = leftUpperAngle + leftElbowBend;
                        const wristX = elbowX - Math.sin(forearmAng) * leftForearmLen;
                        const wristY = elbowY + Math.cos(forearmAng) * leftForearmLen;
                        const totalHandAngle = forearmAng + leftHandAngle;
                        const fireX = wristX - Math.sin(totalHandAngle) * 11.5;
                        const fireY = wristY + Math.cos(totalHandAngle) * 11.5 - 2.0 + Math.sin(nowSec * 12) * 1.0;
                        const baseR = (6.0 + Math.sin(nowSec * 22) * 1.4) * flameIntensity;

                        // 外側の炎オーラ
                        targetCtx.fillStyle = "rgba(249, 115, 22, 0.35)";
                        targetCtx.beginPath();
                        targetCtx.arc(fireX, fireY, baseR + 4.0, 0, Math.PI * 2);
                        targetCtx.fill();

                        // 燃え上がる炎の舌（3本）
                        for (let f = -1; f <= 1; f++) {
                            const tongueH = (8.5 + Math.sin(nowSec * 26 + f * 2) * 2.8) * flameIntensity;
                            targetCtx.fillStyle = f === 0 ? "#facc15" : "#f97316";
                            targetCtx.beginPath();
                            targetCtx.moveTo(fireX + f * 2.8 - 2.3, fireY + 2);
                            targetCtx.lineTo(fireX + f * 1.8 + Math.sin(nowSec * 18 + f) * 1.8, fireY - tongueH);
                            targetCtx.lineTo(fireX + f * 2.8 + 2.3, fireY + 2);
                            targetCtx.closePath();
                            targetCtx.fill();
                        }

                        // 中心の白熱コア
                        targetCtx.fillStyle = "#fef9c3";
                        targetCtx.beginPath();
                        targetCtx.arc(fireX, fireY + 1, baseR * 0.45, 0, Math.PI * 2);
                        targetCtx.fill();

                        // 舞い上がる火の粉パーティクル
                        for (let p = 0; p < 3; p++) {
                            const py = fireY - 5 - ((nowSec * 24 + p * 8) % 15);
                            const px = fireX + Math.sin(nowSec * 10 + p * 2.1) * 4.5;
                            targetCtx.fillStyle = p % 2 === 0 ? "#fb923c" : "#fde047";
                            targetCtx.beginPath();
                            targetCtx.arc(px, py, 1.25 * flameIntensity, 0, Math.PI * 2);
                            targetCtx.fill();
                        }
                    }

                    targetCtx.restore();

                // --------------------------------------------------------------------
                // 【B】バトル中：前傾疾走・炎残像・ウルトダッシュ火球戦闘モーション
                // --------------------------------------------------------------------
                } else {
                    const moveSpeed = Math.hypot(ent.vx || 0, ent.vy || 0);
                    const isDashing = (ent.dashTimer && ent.dashTimer > 0);
                    const isMoving = isDashing || moveSpeed > 0.35;
                    const isSpecialActive = Boolean(
                        ent.isPlayer &&
                        window.activeSpecialSkillEffect &&
                        window.activeSpecialSkillEffect.isActive &&
                        window.activeSpecialSkillEffect.charId === "blaze"
                    );
                    const isAttacking = Boolean(
                        isDashing ||
                        isSpecialActive ||
                        (ent.attackAnim && ent.attackAnim > 0) ||
                        (ent.shootTimer && ent.shootTimer > 0)
                    );

                    const leanAngle = isDashing ? (cosA * 0.32) : (isMoving ? (cosA * 0.18) : 0);
                    const flutter = Math.sin((ent.capePhase || nowSec * 10) * (isMoving ? 1.8 : 1.0)) * (isMoving ? 5.8 : 3.2);

                    if (isDashing || isMoving) {
                        const trailCount = isDashing ? 4 : 2;
                        for (let k = 1; k <= trailCount; k++) {
                            const alpha = (isDashing ? 0.38 : 0.22) - k * 0.06;
                            if (alpha <= 0) continue;
                            targetCtx.fillStyle = isDashing
                                ? `rgba(249, 115, 22, ${alpha})`
                                : `rgba(220, 38, 38, ${alpha})`;
                            targetCtx.beginPath();
                            targetCtx.arc(-cosA * k * 7.5, -sinA * k * 7.5 - 10, 12 - k * 1.8, 0, Math.PI * 2);
                            targetCtx.fill();
                        }
                    }

                    targetCtx.save();
                    targetCtx.rotate(leanAngle);

                    if (!isFacingBack) {
                        const backPullX = -cosA * (isMoving ? 6.5 : 1.5);
                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#b91c1c";
                        targetCtx.beginPath();
                        targetCtx.moveTo(-13, -18);
                        targetCtx.lineTo(13, -18);
                        targetCtx.lineTo(19 + flutter + backPullX, 7);
                        targetCtx.lineTo(backPullX, 4 + flutter * 0.5);
                        targetCtx.lineTo(-19 - flutter + backPullX, 7);
                        targetCtx.closePath();
                        targetCtx.fill();

                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#dc2626";
                        targetCtx.beginPath();
                        targetCtx.moveTo(-10, -18);
                        targetCtx.lineTo(10, -18);
                        targetCtx.lineTo(14 + flutter * 0.6 + backPullX * 0.7, 5);
                        targetCtx.lineTo(-14 - flutter * 0.6 + backPullX * 0.7, 5);
                        targetCtx.closePath();
                        targetCtx.fill();
                    }

                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#e2e8f0";
                    targetCtx.beginPath();
                    targetCtx.roundRect(-7, -16, 14, 14, 4);
                    targetCtx.fill();

                    if (isFacingBack) {
                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#dc2626";
                        targetCtx.beginPath();
                        targetCtx.moveTo(-13, -18);
                        targetCtx.lineTo(13, -18);
                        targetCtx.lineTo(19 + flutter, 7);
                        targetCtx.lineTo(0, 4 + flutter * 0.5);
                        targetCtx.lineTo(-19 - flutter, 7);
                        targetCtx.closePath();
                        targetCtx.fill();
                    }

                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f8fafc";
                    targetCtx.beginPath();
                    targetCtx.arc(lookX * 0.4, -26 + lookY * 0.4, 12, 0, Math.PI * 2);
                    targetCtx.fill();
                    targetCtx.strokeStyle = "#cbd5e1";
                    targetCtx.lineWidth = 1.2;
                    targetCtx.stroke();

                    if (!isFacingBack) {
                        targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f1f5f9";
                        targetCtx.beginPath();
                        targetCtx.roundRect(-6 + lookX * 0.55, -19 + lookY * 0.55, 12, 6, 2);
                        targetCtx.fill();

                        targetCtx.fillStyle = "#0f172a";
                        targetCtx.beginPath();
                        targetCtx.arc(-4 + lookX, -27 + lookY, 3, 0, Math.PI * 2);
                        targetCtx.arc(4 + lookX, -27 + lookY, 3, 0, Math.PI * 2);
                        targetCtx.fill();

                        targetCtx.fillStyle = (isDashing || isSpecialActive) ? "#facc15" : "#ef4444";
                        targetCtx.beginPath();
                        targetCtx.arc(-4 + lookX, -27 + lookY, (isDashing || isSpecialActive) ? 2.1 : 1.7, 0, Math.PI * 2);
                        targetCtx.arc(4 + lookX, -27 + lookY, (isDashing || isSpecialActive) ? 2.1 : 1.7, 0, Math.PI * 2);
                        targetCtx.fill();
                    }

                    targetCtx.save();
                    targetCtx.translate(lookX * 0.4, -36 + lookY * 0.4);
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#facc15";
                    targetCtx.strokeStyle = "#a16207";
                    targetCtx.lineWidth = 1.3;
                    targetCtx.beginPath();
                    targetCtx.moveTo(-10, 2);
                    targetCtx.lineTo(-11, -7);
                    targetCtx.lineTo(-5, -2);
                    targetCtx.lineTo(0, -9);
                    targetCtx.lineTo(5, -2);
                    targetCtx.lineTo(11, -7);
                    targetCtx.lineTo(10, 2);
                    targetCtx.closePath();
                    targetCtx.fill();
                    targetCtx.stroke();

                    if (!isFacingBack) {
                        targetCtx.fillStyle = "#ef4444";
                        targetCtx.beginPath();
                        targetCtx.arc(0, -1.5, 1.8, 0, Math.PI * 2);
                        targetCtx.fill();
                    }
                    targetCtx.restore();

                    if (isAttacking) {
                        const fx = cosA * 18;
                        const fy = -12 + sinA * 12;
                        const flameR = (isDashing || isSpecialActive ? 8.0 : 5.5) + Math.sin(nowSec * 28) * 1.5;
                        targetCtx.fillStyle = "rgba(249, 115, 22, 0.85)";
                        targetCtx.beginPath();
                        targetCtx.arc(fx, fy, flameR, 0, Math.PI * 2);
                        targetCtx.fill();

                        targetCtx.fillStyle = "#fef08a";
                        targetCtx.beginPath();
                        targetCtx.arc(fx, fy, flameR * 0.48, 0, Math.PI * 2);
                        targetCtx.fill();
                    }

                    targetCtx.restore();
                }

            } else if (ent.role === "viper") {
                // ====================================================================
                // ヴァイパー（スナイパー）：ピンク髪の可愛い女の子スナイパー
                // ====================================================================
                const flutter = Math.sin(ent.capePhase) * 3;
                const lookX = cosA * 5;
                const lookY = sinA * 2.5;

                // ふわふわピンクのツインテール（左右）
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f472b6";
                targetCtx.strokeStyle = "#db2777";
                targetCtx.lineWidth = 1.2;
                // 左ツインテール
                targetCtx.beginPath();
                targetCtx.moveTo(-10, -25);
                targetCtx.quadraticCurveTo(-21 - flutter, -12, -16 - flutter * 0.6, 4);
                targetCtx.quadraticCurveTo(-10, 0, -9, -15);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();
                // 右ツインテール
                targetCtx.beginPath();
                targetCtx.moveTo(10, -25);
                targetCtx.quadraticCurveTo(21 + flutter, -12, 16 + flutter * 0.6, 4);
                targetCtx.quadraticCurveTo(10, 0, 9, -15);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // 可愛いフリルスカート＆トップス
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#9d174d";
                targetCtx.beginPath();
                targetCtx.moveTo(-9, -15);
                targetCtx.lineTo(9, -15);
                targetCtx.lineTo(14, 6);
                targetCtx.lineTo(-14, 6);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.strokeStyle = "#f472b6";
                targetCtx.lineWidth = 1.2;
                targetCtx.stroke();

                // 頭部ベース（肌色）
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#ffe4e6";
                targetCtx.beginPath();
                targetCtx.arc(lookX * 0.3, -25 + lookY * 0.3, 11.5, 0, Math.PI * 2);
                targetCtx.fill();

                if (isFacingBack) {
                    // 後ろ向き時はピンク色の後頭部の髪全体を描画
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f472b6";
                    targetCtx.beginPath();
                    targetCtx.arc(lookX * 0.3, -25 + lookY * 0.3, 12, 0, Math.PI * 2);
                    targetCtx.fill();
                } else {
                    // ピンクの前髪
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f472b6";
                    targetCtx.beginPath();
                    targetCtx.arc(lookX * 0.3, -26 + lookY * 0.3, 12, Math.PI, Math.PI * 2);
                    targetCtx.lineTo(12 + lookX * 0.3, -22 + lookY * 0.3);
                    targetCtx.quadraticCurveTo(4 + lookX * 0.5, -28 + lookY * 0.5, lookX * 0.5, -23 + lookY * 0.5);
                    targetCtx.quadraticCurveTo(-4 + lookX * 0.5, -28 + lookY * 0.5, -12 + lookX * 0.3, -22 + lookY * 0.3);
                    targetCtx.closePath();
                    targetCtx.fill();

                    // キラキラした大きな瞳
                    targetCtx.fillStyle = "#be185d";
                    targetCtx.beginPath();
                    targetCtx.ellipse(-4 + lookX, -23 + lookY, 2.1, 2.7, 0, 0, Math.PI * 2);
                    targetCtx.ellipse(4 + lookX, -23 + lookY, 2.1, 2.7, 0, 0, Math.PI * 2);
                    targetCtx.fill();

                    // 瞳のハイライト
                    targetCtx.fillStyle = "#ffffff";
                    targetCtx.beginPath();
                    targetCtx.arc(-4.6 + lookX, -23.8 + lookY, 0.9, 0, Math.PI * 2);
                    targetCtx.arc(3.4 + lookX, -23.8 + lookY, 0.9, 0, Math.PI * 2);
                    targetCtx.fill();

                    // ピンクのほっぺ
                    targetCtx.fillStyle = "rgba(251, 113, 133, 0.65)";
                    targetCtx.beginPath();
                    targetCtx.ellipse(-6.5 + lookX, -20.5 + lookY, 1.8, 1, 0, 0, Math.PI * 2);
                    targetCtx.ellipse(6.5 + lookX, -20.5 + lookY, 1.8, 1, 0, 0, Math.PI * 2);
                    targetCtx.fill();
                }

                // ツインテール根元の赤いリボン
                targetCtx.fillStyle = "#fb7185";
                targetCtx.beginPath();
                targetCtx.arc(-10, -29, 3, 0, Math.PI * 2);
                targetCtx.arc(10, -29, 3, 0, Math.PI * 2);
                targetCtx.fill();

                // 構えたラブリー・スナイパーライフル
                targetCtx.save();
                targetCtx.translate(0, -12);
                targetCtx.rotate(ent.facingAngle);
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#334155";
                targetCtx.fillRect(-6, -2.5, 34, 5);
                targetCtx.fillStyle = "#f472b6";
                targetCtx.fillRect(4, -5.5, 11, 3);
                targetCtx.fillStyle = "#fde047";
                targetCtx.beginPath();
                targetCtx.arc(28, 0, 3, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.restore();

            } else if (ent.role === "titan") {
                // ====================================================================
                // タイタン（ヘビー）：多面体ダーク装甲＆薄紫スパイク＆バイザーの重装巨兵
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2;
                const armSwing = Math.sin(ent.walkAnim) * 2.5;

                const darkArmor = isFlashing ? "#ffffff" : "#1e192b";
                const midArmor = isFlashing ? "#ffffff" : "#2f2842";
                const shoulderLight = isFlashing ? "#ffffff" : "#786b94";
                const shoulderDark = isFlashing ? "#ffffff" : "#423959";
                const accentLavender = isFlashing ? "#ffffff" : "#d8cce8";

                // 1. 四角く重厚な左右の脚部
                targetCtx.fillStyle = darkArmor;
                targetCtx.strokeStyle = "#0e0b16";
                targetCtx.lineWidth = 1.2;
                // 左脚
                targetCtx.fillRect(-12, -8 - armSwing * 0.4, 9.5, 14);
                targetCtx.strokeRect(-12, -8 - armSwing * 0.4, 9.5, 14);
                // 右脚
                targetCtx.fillRect(2.5, -8 + armSwing * 0.4, 9.5, 14);
                targetCtx.strokeRect(2.5, -8 + armSwing * 0.4, 9.5, 14);

                if (!isFacingBack) {
                    // 膝の薄紫アクセントプレート
                    targetCtx.fillStyle = accentLavender;
                    targetCtx.fillRect(-10, -3 - armSwing * 0.4, 5.5, 2.5);
                    targetCtx.fillRect(4.5, -3 + armSwing * 0.4, 5.5, 2.5);
                }

                // 2. 逆台形の重厚な胴体アーマー
                targetCtx.fillStyle = darkArmor;
                targetCtx.beginPath();
                targetCtx.moveTo(-15, -26);
                targetCtx.lineTo(15, -26);
                targetCtx.lineTo(11, -8);
                targetCtx.lineTo(-11, -8);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // 胸中央の立体的な菱形クリスタルコア（正面時）
                if (!isFacingBack) {
                    const cxCore = lookX * 0.5;
                    const cyCore = -17 + lookY * 0.4;
                    targetCtx.fillStyle = accentLavender;
                    targetCtx.beginPath();
                    targetCtx.moveTo(cxCore, cyCore - 4.5);
                    targetCtx.lineTo(cxCore + 6.5, cyCore);
                    targetCtx.lineTo(cxCore - 6.5, cyCore);
                    targetCtx.closePath();
                    targetCtx.fill();

                    targetCtx.fillStyle = shoulderLight;
                    targetCtx.beginPath();
                    targetCtx.moveTo(cxCore - 6.5, cyCore);
                    targetCtx.lineTo(cxCore + 6.5, cyCore);
                    targetCtx.lineTo(cxCore, cyCore + 4.5);
                    targetCtx.closePath();
                    targetCtx.fill();
                }

                // 3. 左右の多面体ショルダーアーマー＆四角前腕＆スパイク突起
                [-1, 1].forEach((side) => {
                    const sx = side * 17.5;
                    const sy = -22 + (side === -1 ? armSwing : -armSwing);

                    // 前腕ブロック
                    targetCtx.fillStyle = darkArmor;
                    targetCtx.fillRect(sx - 4.5, sy + 4, 9, 13);
                    targetCtx.strokeRect(sx - 4.5, sy + 4, 9, 13);
                    if (!isFacingBack) {
                        targetCtx.fillStyle = accentLavender;
                        targetCtx.fillRect(sx - 3, sy + 12.5, 6, 2.2);
                    }

                    // 肩の薄紫スパイク突起
                    targetCtx.fillStyle = accentLavender;
                    targetCtx.beginPath();
                    targetCtx.moveTo(sx + side * 1, sy - 11);
                    targetCtx.lineTo(sx + side * 6.5, sy - 6);
                    targetCtx.lineTo(sx + side * 2, sy - 3);
                    targetCtx.lineTo(sx - side * 2.5, sy - 6);
                    targetCtx.closePath();
                    targetCtx.fill();

                    // 六角形・多面体の肩アーマー本体（2面シェーディングでローポリ感）
                    targetCtx.fillStyle = shoulderLight;
                    targetCtx.beginPath();
                    targetCtx.moveTo(sx, sy - 7);
                    targetCtx.lineTo(sx + side * 7.5, sy - 2);
                    targetCtx.lineTo(sx + side * 6.5, sy + 5);
                    targetCtx.lineTo(sx - side * 4.5, sy + 5);
                    targetCtx.lineTo(sx - side * 5.5, sy - 2);
                    targetCtx.closePath();
                    targetCtx.fill();
                    targetCtx.stroke();

                    targetCtx.fillStyle = shoulderDark;
                    targetCtx.beginPath();
                    targetCtx.moveTo(sx, sy - 7);
                    targetCtx.lineTo(sx + side * 7.5, sy - 2);
                    targetCtx.lineTo(sx + side * 6.5, sy + 5);
                    targetCtx.lineTo(sx, sy + 3);
                    targetCtx.closePath();
                    targetCtx.fill();
                });

                // 4. 多面体ヘルメット頭部＆頭頂部スパイク＆薄紫バイザー
                const hx = lookX * 0.35;
                const hy = -35 + lookY * 0.3;

                // 頭頂部の尖った薄紫スパイク
                targetCtx.fillStyle = accentLavender;
                targetCtx.beginPath();
                targetCtx.moveTo(hx, hy - 16);
                targetCtx.lineTo(hx + 3.2, hy - 9);
                targetCtx.lineTo(hx - 3.2, hy - 9);
                targetCtx.closePath();
                targetCtx.fill();

                // 六角多面体ヘルメット
                targetCtx.fillStyle = midArmor;
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 8, hy - 9.5);
                targetCtx.lineTo(hx + 8, hy - 9.5);
                targetCtx.lineTo(hx + 12.5, hy - 2);
                targetCtx.lineTo(hx + 8.5, hy + 6.5);
                targetCtx.lineTo(hx - 8.5, hy + 6.5);
                targetCtx.lineTo(hx - 12.5, hy - 2);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // ヘルメット下部の陰影ファセット
                targetCtx.fillStyle = darkArmor;
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 12.5, hy - 2);
                targetCtx.lineTo(hx + 12.5, hy - 2);
                targetCtx.lineTo(hx + 8.5, hy + 6.5);
                targetCtx.lineTo(hx - 8.5, hy + 6.5);
                targetCtx.closePath();
                targetCtx.fill();

                if (!isFacingBack) {
                    // 横一文字の発光薄紫バイザー
                    targetCtx.fillStyle = accentLavender;
                    targetCtx.fillRect(hx - 7.5 + lookX * 0.55, hy - 3 + lookY * 0.4, 15, 3.2);
                }

            } else if (ent.role === "saital") {
                // ====================================================================
                // サイタル（サポーター）：ミント帽子＆単眼鏡＆菱形ケープのエルフ魔導士
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2.2;
                const legSwing = Math.sin(ent.walkAnim) * 2.5;

                const mintMain = isFlashing ? "#ffffff" : "#78d9b8";
                const mintDark = isFlashing ? "#ffffff" : "#42a888";
                const creamCloth = isFlashing ? "#ffffff" : "#ede6c8";
                const silverHair = isFlashing ? "#ffffff" : "#e2e8f0";

                // 1. クリーム色の四角い脚部
                targetCtx.fillStyle = creamCloth;
                targetCtx.strokeStyle = "#142621";
                targetCtx.lineWidth = 1.2;
                targetCtx.fillRect(-8, -6 - legSwing * 0.5, 6.5, 13);
                targetCtx.strokeRect(-8, -6 - legSwing * 0.5, 6.5, 13);
                targetCtx.fillRect(1.5, -6 + legSwing * 0.5, 6.5, 13);
                targetCtx.strokeRect(1.5, -6 + legSwing * 0.5, 6.5, 13);

                // 2. ミントグリーンの裾広がりローブ
                targetCtx.fillStyle = mintMain;
                targetCtx.beginPath();
                targetCtx.moveTo(-10, -20);
                targetCtx.lineTo(10, -20);
                targetCtx.lineTo(14.5, 1);
                targetCtx.lineTo(-14.5, 1);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // 3. 左右の袖と手
                [-1, 1].forEach((side) => {
                    const ax = side * 12.5;
                    const ay = -19 + (side === -1 ? legSwing * 0.3 : -legSwing * 0.3);
                    targetCtx.fillStyle = mintMain;
                    targetCtx.beginPath();
                    targetCtx.roundRect(ax - 3, ay, 6, 11, 2);
                    targetCtx.fill();
                    targetCtx.stroke();

                    targetCtx.fillStyle = silverHair;
                    targetCtx.beginPath();
                    targetCtx.arc(ax, ay + 11.5, 2.3, 0, Math.PI * 2);
                    targetCtx.fill();
                });

                // 4. クリーム色のケープ＆中央のミント菱形紋章
                targetCtx.fillStyle = creamCloth;
                targetCtx.beginPath();
                targetCtx.moveTo(-11, -24);
                targetCtx.lineTo(11, -24);
                targetCtx.lineTo(14.5, -13);
                targetCtx.lineTo(-14.5, -13);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                if (!isFacingBack) {
                    const cxGem = lookX * 0.45;
                    targetCtx.fillStyle = mintDark;
                    targetCtx.beginPath();
                    targetCtx.moveTo(cxGem, -21);
                    targetCtx.lineTo(cxGem + 4, -18.5);
                    targetCtx.lineTo(cxGem, -16);
                    targetCtx.lineTo(cxGem - 4, -18.5);
                    targetCtx.closePath();
                    targetCtx.fill();
                }

                // 5. 頭部（銀白髪＆尖ったエルフ耳）
                const hx = lookX * 0.3;
                const hy = -33 + lookY * 0.25;

                // 左右の尖ったエルフ耳
                targetCtx.fillStyle = silverHair;
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 10, hy - 1);
                targetCtx.lineTo(hx - 17, hy - 3.5);
                targetCtx.lineTo(hx - 10, hy + 2.5);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                targetCtx.beginPath();
                targetCtx.moveTo(hx + 10, hy - 1);
                targetCtx.lineTo(hx + 17, hy - 3.5);
                targetCtx.lineTo(hx + 10, hy + 2.5);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // 丸い頭部
                targetCtx.fillStyle = silverHair;
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 11.5, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();

                if (!isFacingBack) {
                    // 顔の陰影・前髪ライン
                    targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f8fafc";
                    targetCtx.beginPath();
                    targetCtx.arc(hx, hy - 2.5, 11, Math.PI, Math.PI * 2);
                    targetCtx.fill();

                    // 両サイドの垂れた白髪束
                    targetCtx.fillStyle = "#ffffff";
                    targetCtx.fillRect(hx - 10.5, hy - 3, 3, 13);
                    targetCtx.strokeRect(hx - 10.5, hy - 3, 3, 13);
                    targetCtx.fillRect(hx + 7.5, hy - 3, 3, 13);
                    targetCtx.strokeRect(hx + 7.5, hy - 3, 3, 13);

                    // 右目：穏やかな閉じ線
                    targetCtx.strokeStyle = "#1e293b";
                    targetCtx.lineWidth = 1.6;
                    targetCtx.beginPath();
                    targetCtx.moveTo(hx - 5.5 + lookX * 0.5, hy - 1 + lookY * 0.4);
                    targetCtx.lineTo(hx - 1.5 + lookX * 0.5, hy - 1 + lookY * 0.4);
                    targetCtx.stroke();

                    // 左目：金縁のミントグリーン単眼鏡（モノクル）
                    const mx = hx + 4 + lookX * 0.5;
                    const my = hy - 1.5 + lookY * 0.4;
                    targetCtx.fillStyle = mintMain;
                    targetCtx.beginPath();
                    targetCtx.arc(mx, my, 3.6, 0, Math.PI * 2);
                    targetCtx.fill();
                    targetCtx.strokeStyle = creamCloth;
                    targetCtx.lineWidth = 1.6;
                    targetCtx.stroke();

                    // 小さな笑顔の口
                    targetCtx.strokeStyle = "#1e293b";
                    targetCtx.lineWidth = 1.5;
                    targetCtx.beginPath();
                    targetCtx.arc(hx + lookX * 0.5, hy + 3.2 + lookY * 0.4, 2, 0.1 * Math.PI, 0.9 * Math.PI);
                    targetCtx.stroke();
                }

                // 6. ミントグリーンのとんがり魔導士ハット
                targetCtx.fillStyle = mintDark;
                targetCtx.beginPath();
                targetCtx.ellipse(hx, hy - 9.5, 17, 4, 0, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.strokeStyle = "#142621";
                targetCtx.lineWidth = 1.2;
                targetCtx.stroke();

                targetCtx.fillStyle = mintMain;
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 10, hy - 9.5);
                targetCtx.lineTo(hx, hy - 26);
                targetCtx.lineTo(hx + 10, hy - 9.5);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // 7. 菱形クリスタル付きの魔導杖
                targetCtx.save();
                targetCtx.translate(14, -12);
                targetCtx.rotate(0.22);
                targetCtx.fillStyle = "#d6c896";
                targetCtx.fillRect(-1.5, -16, 3, 28);
                targetCtx.strokeRect(-1.5, -16, 3, 28);

                targetCtx.fillStyle = mintMain;
                targetCtx.beginPath();
                targetCtx.moveTo(0, -23);
                targetCtx.lineTo(5.5, -17.5);
                targetCtx.lineTo(0, -12);
                targetCtx.lineTo(-5.5, -17.5);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();
                targetCtx.restore();

            } else if (ent.role === "eric") {
                // ====================================================================
                // エリック（キラー）：黒忍者装束、紅蓮マフラー、額当て、刀
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2.2;
                const legSwing = Math.sin(ent.walkAnim) * 2.5;
                const flutter = Math.sin(ent.capePhase) * 3;

                const ninjaBlack = isFlashing ? "#ffffff" : "#0f172a";
                const ninjaDark = isFlashing ? "#ffffff" : "#1e293b";
                const scarfRed = isFlashing ? "#ffffff" : "#be123c";
                const skinColor = isFlashing ? "#ffffff" : "#fcd34d";

                // 1. 脚部
                targetCtx.fillStyle = ninjaBlack;
                targetCtx.fillRect(-7, -6 - legSwing * 0.5, 5, 12);
                targetCtx.fillRect(2, -6 + legSwing * 0.5, 5, 12);

                // 2. 胴体（黒忍者装束）
                targetCtx.fillStyle = ninjaDark;
                targetCtx.beginPath();
                targetCtx.moveTo(-11, -22);
                targetCtx.lineTo(11, -22);
                targetCtx.lineTo(13, 2);
                targetCtx.lineTo(-13, 2);
                targetCtx.closePath();
                targetCtx.fill();
                
                // 背負い刀（後ろ向きの時のみ見える）
                if (isFacingBack) {
                    targetCtx.save();
                    targetCtx.translate(0, -12);
                    targetCtx.rotate(Math.PI / 4);
                    targetCtx.fillStyle = "#334155";
                    targetCtx.fillRect(-2, -18, 4, 36);
                    targetCtx.fillStyle = "#94a3b8";
                    targetCtx.fillRect(-3, -20, 6, 2);
                    targetCtx.fillStyle = "#cbd5e1";
                    targetCtx.fillRect(-1.5, -34, 3, 14);
                    targetCtx.restore();
                }

                // 3. なびく紅蓮マフラー（背面部）
                targetCtx.fillStyle = scarfRed;
                targetCtx.beginPath();
                targetCtx.moveTo(-8, -20);
                targetCtx.lineTo(6, -22);
                targetCtx.lineTo(12 + flutter, -4);
                targetCtx.lineTo(5 + flutter * 0.5, -4);
                targetCtx.closePath();
                targetCtx.fill();

                // 4. 頭部
                const hx = lookX * 0.3;
                const hy = -32 + lookY * 0.25;

                targetCtx.fillStyle = skinColor;
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 10.5, 0, Math.PI * 2);
                targetCtx.fill();

                // 頭巾（目元以外を覆う）
                if (isFacingBack) {
                    targetCtx.fillStyle = ninjaBlack;
                    targetCtx.beginPath();
                    targetCtx.arc(hx, hy, 11, 0, Math.PI * 2);
                    targetCtx.fill();
                } else {
                    targetCtx.fillStyle = ninjaBlack;
                    targetCtx.beginPath();
                    targetCtx.arc(hx, hy, 11, Math.PI * 1.1, Math.PI * 2.9);
                    targetCtx.fill();

                    targetCtx.fillStyle = ninjaBlack;
                    targetCtx.fillRect(hx - 11, hy + 2, 22, 9);
                }

                if (!isFacingBack) {
                    // 金属額当て
                    targetCtx.fillStyle = "#cbd5e1";
                    targetCtx.fillRect(hx - 8, hy - 8, 16, 4.5);
                    targetCtx.fillStyle = "#64748b";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 6, hy - 5.7, 0.8, 0, Math.PI * 2);
                    targetCtx.arc(hx + 6, hy - 5.7, 0.8, 0, Math.PI * 2);
                    targetCtx.fill();

                    // 目
                    targetCtx.fillStyle = "#1e293b";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 4 + lookX * 0.3, hy - 1 + lookY * 0.3, 1.8, 0, Math.PI * 2);
                    targetCtx.arc(hx + 4 + lookX * 0.3, hy - 1 + lookY * 0.3, 1.8, 0, Math.PI * 2);
                    targetCtx.fill();
                }

                // 5. 紅蓮マフラー（首回り・前面）
                targetCtx.fillStyle = scarfRed;
                targetCtx.beginPath();
                targetCtx.ellipse(hx, hy + 10, 13, 4.5, 0, 0, Math.PI * 2);
                targetCtx.fill();

                // 6. 手と抜身の小太刀
                [-1, 1].forEach((side) => {
                    const ax = side * 13;
                    const ay = -16 + (side === -1 ? legSwing * 0.4 : -legSwing * 0.4);
                    
                    targetCtx.fillStyle = ninjaBlack;
                    targetCtx.beginPath();
                    targetCtx.arc(ax, ay, 4, 0, Math.PI * 2);
                    targetCtx.fill();

                    // 右手に刀
                    if (side === 1 && !isFacingBack) {
                        targetCtx.save();
                    targetCtx.translate(ax, ay);
                    targetCtx.rotate(ent.facingAngle + Math.PI / 4);
                    targetCtx.fillStyle = "#334155";
                    targetCtx.fillRect(-1.5, -6, 3, 12);
                    targetCtx.fillStyle = "#cbd5e1";
                    targetCtx.fillRect(-1, 6, 2, 16); // 刀身
                    targetCtx.restore();
                }
            });

            } else if (ent.role === "frost") {
                // ====================================================================
                // フロスト（コントローラー）：氷のローブと王冠を被った氷結の帝王
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2.2;
                const legSwing = Math.sin(ent.walkAnim) * 2.5;

                // 足（ローブの下）
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#0891b2";
                targetCtx.fillRect(-7, -6 - legSwing * 0.5, 5, 12);
                targetCtx.fillRect(2, -6 + legSwing * 0.5, 5, 12);

                // 氷のローブ
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#06b6d4";
                targetCtx.beginPath();
                targetCtx.moveTo(-12, -22);
                targetCtx.lineTo(12, -22);
                targetCtx.lineTo(15, 4);
                targetCtx.lineTo(-15, 4);
                targetCtx.closePath();
                targetCtx.fill();

                // 首元の白いファー
                targetCtx.fillStyle = "#f1f5f9";
                targetCtx.beginPath();
                targetCtx.ellipse(0, -22, 14, 6, 0, 0, Math.PI*2);
                targetCtx.fill();

                // 顔（青白い肌）
                const hx = lookX * 0.3;
                const hy = -30 + lookY * 0.25;
                targetCtx.fillStyle = "#e0f2fe";
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 10, 0, Math.PI*2);
                targetCtx.fill();

                if (!isFacingBack) {
                    // 光るシアン色の目
                    targetCtx.fillStyle = "#22d3ee";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 3.5 + lookX * 0.3, hy - 1 + lookY * 0.3, 2, 0, Math.PI*2);
                    targetCtx.arc(hx + 3.5 + lookX * 0.3, hy - 1 + lookY * 0.3, 2, 0, Math.PI*2);
                    targetCtx.fill();
                }

                // 氷の王冠
                targetCtx.fillStyle = "#67e8f9";
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 10, hy - 5);
                targetCtx.lineTo(hx - 12, hy - 15);
                targetCtx.lineTo(hx - 5, hy - 10);
                targetCtx.lineTo(hx, hy - 18);
                targetCtx.lineTo(hx + 5, hy - 10);
                targetCtx.lineTo(hx + 12, hy - 15);
                targetCtx.lineTo(hx + 10, hy - 5);
                targetCtx.closePath();
                targetCtx.fill();

            } else if (ent.role === "pom") {
                // ====================================================================
                // ポム＆リル（スロワー）：魔女の帽子とローブ
                // ====================================================================
                const lookX = cosA * 4;
                const lookY = sinA * 2;
                const legSwing = Math.sin(ent.walkAnim) * 2.5;

                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#4c1d95";
                targetCtx.fillRect(-6, -6 - legSwing * 0.5, 4, 12);
                targetCtx.fillRect(2, -6 + legSwing * 0.5, 4, 12);

                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#7e22ce";
                targetCtx.beginPath();
                targetCtx.moveTo(-11, -20);
                targetCtx.lineTo(11, -20);
                targetCtx.lineTo(14, 2);
                targetCtx.lineTo(-14, 2);
                targetCtx.closePath();
                targetCtx.fill();

                const hx = lookX * 0.3;
                const hy = -28 + lookY * 0.25;
                targetCtx.fillStyle = "#fde68a";
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 10, 0, Math.PI * 2);
                targetCtx.fill();

                if (!isFacingBack) {
                    targetCtx.fillStyle = "#4c1d95";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 3, hy - 1, 1.5, 0, Math.PI * 2);
                    targetCtx.arc(hx + 3, hy - 1, 1.5, 0, Math.PI * 2);
                    targetCtx.fill();
                }

                targetCtx.fillStyle = "#581c87";
                targetCtx.beginPath();
                targetCtx.ellipse(hx, hy - 8, 15, 4, 0, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 9, hy - 8);
                targetCtx.lineTo(hx + 4, -35);
                targetCtx.lineTo(hx + 9, hy - 8);
                targetCtx.closePath();
                targetCtx.fill();
            } else if (ent.role === "lil") {
                // ====================================================================
                // リル（使い魔）：小さなスライム的なモンスター
                // ====================================================================
                const lookX = cosA * 2;
                const lookY = sinA * 1.5;
                const bounce = Math.abs(Math.sin(ent.walkAnim * 1.5)) * 4;

                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#d946ef";
                targetCtx.beginPath();
                targetCtx.ellipse(0, -6 - bounce, 12, 10, 0, 0, Math.PI*2);
                targetCtx.fill();
                
                targetCtx.fillStyle = "#fdf4ff";
                targetCtx.beginPath();
                targetCtx.arc(-4 + lookX, -8 - bounce + lookY, 2, 0, Math.PI*2);
                targetCtx.arc(4 + lookX, -8 - bounce + lookY, 2, 0, Math.PI*2);
                targetCtx.fill();
            } else if (ent.role === "centaur") {
                // ====================================================================
                // ケンタウロス（スピーダー・TEST）：半人半馬の疾風戦斧戦士
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2.2;
                const gallop = Math.sin(ent.walkAnim * 1.4) * 4;
                const horseBrown = isFlashing ? "#ffffff" : "#78350f";
                const horseDark = isFlashing ? "#ffffff" : "#451a03";
                const armorCyan = isFlashing ? "#ffffff" : "#06b6d4";

                // 4本の馬の脚（駆ける動き）
                targetCtx.fillStyle = horseDark;
                targetCtx.fillRect(-14, -4 + gallop * 0.5, 4.5, 11);
                targetCtx.fillRect(-7, -4 - gallop * 0.5, 4.5, 11);
                targetCtx.fillRect(4, -4 - gallop * 0.5, 4.5, 11);
                targetCtx.fillRect(10, -4 + gallop * 0.5, 4.5, 11);

                // 馬の胴体
                targetCtx.fillStyle = horseBrown;
                targetCtx.strokeStyle = horseDark;
                targetCtx.lineWidth = 1.4;
                targetCtx.beginPath();
                targetCtx.ellipse(-2, -9, 17, 9, 0, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();

                // なびく尻尾
                targetCtx.strokeStyle = "#fef3c7";
                targetCtx.lineWidth = 3;
                targetCtx.beginPath();
                targetCtx.moveTo(-18, -10);
                targetCtx.quadraticCurveTo(-26, -6 + gallop * 0.6, -24, 2);
                targetCtx.stroke();

                // 人間の上半身＆シアン装甲
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#d97706";
                targetCtx.beginPath();
                targetCtx.roundRect(-7 + lookX * 0.2, -28, 16, 17, 4);
                targetCtx.fill();

                targetCtx.fillStyle = armorCyan;
                targetCtx.fillRect(-9 + lookX * 0.2, -28, 20, 5);

                // 頭部＆疾風の兜
                const hx = 1 + lookX * 0.35;
                const hy = -35 + lookY * 0.25;
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#fed7aa";
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 8.5, 0, Math.PI * 2);
                targetCtx.fill();

                // 兜＆羽飾り
                targetCtx.fillStyle = armorCyan;
                targetCtx.beginPath();
                targetCtx.arc(hx, hy - 2, 9, Math.PI, Math.PI * 2);
                targetCtx.fill();
                targetCtx.fillStyle = "#facc15";
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 2, hy - 10);
                targetCtx.lineTo(hx + 2, hy - 18);
                targetCtx.lineTo(hx + 6, hy - 10);
                targetCtx.closePath();
                targetCtx.fill();

                if (!isFacingBack) {
                    targetCtx.fillStyle = "#0f172a";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 2.5 + lookX * 0.3, hy + lookY * 0.2, 1.5, 0, Math.PI * 2);
                    targetCtx.arc(hx + 3 + lookX * 0.3, hy + lookY * 0.2, 1.5, 0, Math.PI * 2);
                    targetCtx.fill();
                }

                // 構えた大戦斧（チャージ中は黄金に輝く）
                const chargeRatio = Math.min(1, (ent.axeChargeTimer || 0) / 5.0);
                targetCtx.save();
                targetCtx.translate(10, -20);
                targetCtx.rotate(-0.4 - chargeRatio * 0.9);
                targetCtx.fillStyle = "#94a3b8";
                targetCtx.fillRect(-1.8, -18, 3.6, 26);
                targetCtx.fillStyle = chargeRatio >= 0.95 ? "#facc15" : "#38bdf8";
                targetCtx.strokeStyle = "#ffffff";
                targetCtx.lineWidth = 1;
                targetCtx.beginPath();
                targetCtx.moveTo(1, -18);
                targetCtx.quadraticCurveTo(15, -14, 10, -4);
                targetCtx.lineTo(1, -9);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();
                targetCtx.restore();

                // 斧を振った時の斬撃アークエフェクト
                if (ent.axeSwingAnim && ent.axeSwingAnim > 0) {
                    const alpha = ent.axeSwingAnim / 0.28;
                    targetCtx.save();
                    targetCtx.rotate(ent.axeSwingAngle);
                    targetCtx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
                    targetCtx.lineWidth = 8 * alpha;
                    targetCtx.beginPath();
                    targetCtx.arc(0, 0, 120, -0.95, 0.95);
                    targetCtx.stroke();
                    targetCtx.restore();
                }
            } else if (ent.role === "rearn") {
                // ====================================================================
                // レアーン（アタックディーラー）：両手を横に広げた紫衣の呪い操り人形
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2;
                const sway = Math.sin(ent.walkAnim) * 2.5;
                const isPuppetBlack = ent.isPuppet;
                const dollSkin = isPuppetBlack ? "#09080f" : (isFlashing ? "#ffffff" : "#f3e8ff");
                const dollOutfit = isPuppetBlack ? "#09080f" : (isFlashing ? "#ffffff" : "#581c87");
                const dollTrim = isPuppetBlack ? "#a855f7" : (isFlashing ? "#ffffff" : "#9333ea");
                const accentPurple = isFlashing ? "#ffffff" : "#c084fc";
                const deepPurple = isFlashing ? "#ffffff" : "#3b0764";

                // 1. 頭上の紫木製十字架（操りバー）＆光る紫の操作糸
                targetCtx.save();
                targetCtx.strokeStyle = "rgba(216, 180, 254, 0.72)";
                targetCtx.lineWidth = 1.1;
                targetCtx.beginPath();
                // 頭・両手へつながる操り糸
                targetCtx.moveTo(0, -49);
                targetCtx.lineTo(lookX * 0.3, -34);
                targetCtx.moveTo(-14, -49);
                targetCtx.lineTo(-22, -18 + sway * 0.4);
                targetCtx.moveTo(14, -49);
                targetCtx.lineTo(22, -18 - sway * 0.4);
                targetCtx.stroke();

                // 紫の操作バー
                targetCtx.strokeStyle = isPuppetBlack ? "#3b0764" : "#7e22ce";
                targetCtx.lineWidth = 3.2;
                targetCtx.lineCap = "round";
                targetCtx.beginPath();
                targetCtx.moveTo(-16, -49);
                targetCtx.lineTo(16, -49);
                targetCtx.stroke();
                targetCtx.restore();

                // 2. 関節のある人形の脚（紫ブーツ付き）
                targetCtx.fillStyle = dollSkin;
                targetCtx.strokeStyle = isPuppetBlack ? "#a855f7" : "#6b21a8";
                targetCtx.lineWidth = 1.2;
                targetCtx.fillRect(-7, -6 - sway * 0.5, 4.5, 13);
                targetCtx.strokeRect(-7, -6 - sway * 0.5, 4.5, 13);
                targetCtx.fillRect(2.5, -6 + sway * 0.5, 4.5, 13);
                targetCtx.strokeRect(2.5, -6 + sway * 0.5, 4.5, 13);

                targetCtx.fillStyle = deepPurple;
                targetCtx.fillRect(-7, 2 - sway * 0.5, 4.5, 5);
                targetCtx.fillRect(2.5, 2 + sway * 0.5, 4.5, 5);

                // 3. 両手を横に大きく広げたポーズ（紫の袖＆球体関節）
                targetCtx.strokeStyle = dollSkin;
                targetCtx.lineWidth = 5;
                targetCtx.lineCap = "round";
                targetCtx.beginPath();
                targetCtx.moveTo(-23, -18 + sway * 0.4);
                targetCtx.lineTo(23, -18 - sway * 0.4);
                targetCtx.stroke();

                // 紫のパフ袖
                targetCtx.fillStyle = dollTrim;
                targetCtx.beginPath();
                targetCtx.arc(-11, -18 + sway * 0.15, 4.2, 0, Math.PI * 2);
                targetCtx.arc(11, -18 - sway * 0.15, 4.2, 0, Math.PI * 2);
                targetCtx.fill();

                // 肘・手首の紫球体関節
                targetCtx.fillStyle = accentPurple;
                targetCtx.beginPath();
                targetCtx.arc(-16, -18 + sway * 0.25, 2.3, 0, Math.PI * 2);
                targetCtx.arc(16, -18 - sway * 0.25, 2.3, 0, Math.PI * 2);
                targetCtx.arc(-23, -18 + sway * 0.4, 2.8, 0, Math.PI * 2);
                targetCtx.arc(23, -18 - sway * 0.4, 2.8, 0, Math.PI * 2);
                targetCtx.fill();

                // 4. 紫ゴシック人形の胴体ドレス
                targetCtx.fillStyle = dollOutfit;
                targetCtx.strokeStyle = accentPurple;
                targetCtx.lineWidth = 1.4;
                targetCtx.beginPath();
                targetCtx.moveTo(-9, -22);
                targetCtx.lineTo(9, -22);
                targetCtx.lineTo(13.5, -3);
                targetCtx.lineTo(-13.5, -3);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.stroke();

                // 胸の鮮やかな紫リボン
                if (!isFacingBack) {
                    targetCtx.fillStyle = accentPurple;
                    targetCtx.beginPath();
                    targetCtx.moveTo(0, -18);
                    targetCtx.lineTo(-5.5, -21.5);
                    targetCtx.lineTo(-5.5, -14.5);
                    targetCtx.closePath();
                    targetCtx.moveTo(0, -18);
                    targetCtx.lineTo(5.5, -21.5);
                    targetCtx.lineTo(5.5, -14.5);
                    targetCtx.closePath();
                    targetCtx.fill();
                }

                // 5. 操り人形の頭部（紫の髪＆ゴシックリボン）
                const hx = lookX * 0.3;
                const hy = -31 + lookY * 0.25;
                targetCtx.fillStyle = dollSkin;
                targetCtx.strokeStyle = isPuppetBlack ? "#a855f7" : "#6b21a8";
                targetCtx.lineWidth = 1.3;
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 10.5, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();

                // 紫のボブヘア・前髪
                targetCtx.fillStyle = isPuppetBlack ? "#1e1b2e" : "#6b21a8";
                targetCtx.beginPath();
                if (isFacingBack) {
                    targetCtx.arc(hx, hy, 11, 0, Math.PI * 2);
                } else {
                    targetCtx.arc(hx, hy - 1, 11, Math.PI, Math.PI * 2);
                    targetCtx.lineTo(hx + 11, hy + 2);
                    targetCtx.lineTo(hx + 7, hy - 4);
                    targetCtx.lineTo(hx, hy - 6);
                    targetCtx.lineTo(hx - 7, hy - 4);
                    targetCtx.lineTo(hx - 11, hy + 2);
                    targetCtx.closePath();
                }
                targetCtx.fill();

                // 頭頂の紫リボン飾り
                targetCtx.fillStyle = accentPurple;
                targetCtx.beginPath();
                targetCtx.ellipse(hx - 5, hy - 10, 4.5, 2.5, -0.3, 0, Math.PI * 2);
                targetCtx.ellipse(hx + 5, hy - 10, 4.5, 2.5, 0.3, 0, Math.PI * 2);
                targetCtx.fill();

                if (!isFacingBack) {
                    // 紫に怪しく光るボタン目
                    targetCtx.fillStyle = "#a855f7";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 3.8 + lookX * 0.35, hy - 0.5 + lookY * 0.25, 2.5, 0, Math.PI * 2);
                    targetCtx.arc(hx + 3.8 + lookX * 0.35, hy - 0.5 + lookY * 0.25, 2.5, 0, Math.PI * 2);
                    targetCtx.fill();

                    targetCtx.fillStyle = "#f5d0fe";
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 4.3 + lookX * 0.35, hy - 1.2 + lookY * 0.25, 0.9, 0, Math.PI * 2);
                    targetCtx.arc(hx + 3.3 + lookX * 0.35, hy - 1.2 + lookY * 0.25, 0.9, 0, Math.PI * 2);
                    targetCtx.fill();

                    // 人形の継ぎ目口
                    targetCtx.strokeStyle = isPuppetBlack ? "#c084fc" : "#4c1d95";
                    targetCtx.lineWidth = 1.4;
                    targetCtx.beginPath();
                    targetCtx.moveTo(hx - 4.2 + lookX * 0.35, hy + 4.8 + lookY * 0.25);
                    targetCtx.lineTo(hx + 4.2 + lookX * 0.35, hy + 4.8 + lookY * 0.25);
                    targetCtx.stroke();
                }
            } else if (ent.role === "forever") {
                // ====================================================================
                // フォーエバー（スナイパー）：黄金の蜂スナイパー（羽・縞模様・触角・針ランス）
                // ====================================================================
                const lookX = cosA * 4.5;
                const lookY = sinA * 2.2;
                const wingFlap = Math.sin(gameState.time * 36) * 5;
                const legSwing = Math.sin(ent.walkAnim) * 2.5;
                const beeYellow = isFlashing ? "#ffffff" : "#facc15";
                const beeBlack = isFlashing ? "#ffffff" : "#0f172a";

                // 1. 高速で羽ばたく半透明の蜂の羽（背面左右）
                targetCtx.save();
                targetCtx.fillStyle = "rgba(224, 242, 254, 0.72)";
                targetCtx.strokeStyle = "#38bdf8";
                targetCtx.lineWidth = 1.2;
                // 左羽
                targetCtx.beginPath();
                targetCtx.ellipse(-14, -22 + wingFlap * 0.4, 11, 5.5, -0.45 - wingFlap * 0.04, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();
                // 右羽
                targetCtx.beginPath();
                targetCtx.ellipse(14, -22 + wingFlap * 0.4, 11, 5.5, 0.45 + wingFlap * 0.04, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();
                targetCtx.restore();

                // 2. 脚部（黒ブーツ）
                targetCtx.fillStyle = beeBlack;
                targetCtx.fillRect(-7, -6 - legSwing * 0.5, 4.5, 12);
                targetCtx.fillRect(2.5, -6 + legSwing * 0.5, 4.5, 12);

                // 3. 黒×黄ストライプの蜂ボディ＆お尻の針
                targetCtx.fillStyle = beeYellow;
                targetCtx.strokeStyle = beeBlack;
                targetCtx.lineWidth = 1.4;
                targetCtx.beginPath();
                targetCtx.ellipse(0, -13, 11, 12, 0, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();

                // 黒い縞模様
                targetCtx.fillStyle = beeBlack;
                targetCtx.fillRect(-10, -17, 20, 3.5);
                targetCtx.fillRect(-9.5, -10, 19, 3.5);

                // 後ろ向き時はお尻の鋭い針が見える
                if (isFacingBack) {
                    targetCtx.fillStyle = "#e2e8f0";
                    targetCtx.beginPath();
                    targetCtx.moveTo(-3, -3);
                    targetCtx.lineTo(3, -3);
                    targetCtx.lineTo(0, 6);
                    targetCtx.closePath();
                    targetCtx.fill();
                }

                // 4. 頭部＆触角＆スナイパーゴーグル
                const hx = lookX * 0.3;
                const hy = -29 + lookY * 0.25;

                // 触角（左右）
                targetCtx.strokeStyle = beeBlack;
                targetCtx.lineWidth = 2;
                targetCtx.beginPath();
                targetCtx.moveTo(hx - 4, hy - 8);
                targetCtx.quadraticCurveTo(hx - 9, hy - 18, hx - 13, hy - 14);
                targetCtx.moveTo(hx + 4, hy - 8);
                targetCtx.quadraticCurveTo(hx + 9, hy - 18, hx + 13, hy - 14);
                targetCtx.stroke();
                targetCtx.fillStyle = beeYellow;
                targetCtx.beginPath();
                targetCtx.arc(hx - 13, hy - 14, 2.2, 0, Math.PI * 2);
                targetCtx.arc(hx + 13, hy - 14, 2.2, 0, Math.PI * 2);
                targetCtx.fill();

                // 頭部ベース
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#fde047";
                targetCtx.strokeStyle = beeBlack;
                targetCtx.lineWidth = 1.3;
                targetCtx.beginPath();
                targetCtx.arc(hx, hy, 10, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.stroke();

                if (!isFacingBack) {
                    // クールな黒スナイパーゴーグル＆光るシアン／赤レンズ
                    targetCtx.fillStyle = beeBlack;
                    targetCtx.beginPath();
                    targetCtx.roundRect(hx - 8.5 + lookX * 0.3, hy - 3.5 + lookY * 0.2, 17, 6.5, 3);
                    targetCtx.fill();

                    const eyeGlow = ent.foreverHuntActive ? "#ef4444" : (ent.foreverChargedShot ? "#facc15" : "#38bdf8");
                    targetCtx.fillStyle = eyeGlow;
                    targetCtx.beginPath();
                    targetCtx.arc(hx - 3.8 + lookX * 0.35, hy - 0.2 + lookY * 0.2, 2.2, 0, Math.PI * 2);
                    targetCtx.arc(hx + 3.8 + lookX * 0.35, hy - 0.2 + lookY * 0.2, 2.2, 0, Math.PI * 2);
                    targetCtx.fill();
                }

                // 5. 構えた蜂針スナイパーランス（1500強化時は先端が黄金に輝く）
                targetCtx.save();
                targetCtx.translate(0, -12);
                targetCtx.rotate(ent.facingAngle);
                targetCtx.fillStyle = beeBlack;
                targetCtx.fillRect(-4, -2.5, 22, 5);
                targetCtx.fillStyle = ent.foreverChargedShot ? "#facc15" : "#fef08a";
                targetCtx.beginPath();
                targetCtx.moveTo(18, -4.5);
                targetCtx.lineTo(35, 0);
                targetCtx.lineTo(18, 4.5);
                targetCtx.closePath();
                targetCtx.fill();
                targetCtx.restore();

                // 6. ウルト中の超広角600ダメージ攻撃エフェクト
                if (ent.foreverSwingAnim && ent.foreverSwingAnim > 0) {
                    const alpha = ent.foreverSwingAnim / 0.24;
                    targetCtx.save();
                    targetCtx.rotate(ent.foreverSwingAngle);
                    targetCtx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
                    targetCtx.lineWidth = 10 * alpha;
                    targetCtx.beginPath();
                    targetCtx.arc(0, 0, 145, -1.48, 1.48);
                    targetCtx.stroke();
                    targetCtx.restore();
                }
            } else if (ent.role === "knight") {
                // ダークナイト（AI用）
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#1e3a8a";
                targetCtx.beginPath();
                targetCtx.roundRect(-14, -24, 28, 28, 8);
                targetCtx.fill();

                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#94a3b8";
                targetCtx.beginPath();
                targetCtx.arc(0, -28, 12, 0, Math.PI * 2);
                targetCtx.fill();

                targetCtx.fillStyle = "#38bdf8";
                targetCtx.fillRect(-7, -30, 14, 3.5);
            } else if (ent.role === "witch") {
                // シャドウウィッチ（AI用）
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#581c87";
                targetCtx.beginPath();
                targetCtx.moveTo(-14, 6);
                targetCtx.lineTo(0, -24);
                targetCtx.lineTo(14, 6);
                targetCtx.closePath();
                targetCtx.fill();

                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#f3e8ff";
                targetCtx.beginPath();
                targetCtx.arc(0, -24, 10, 0, Math.PI * 2);
                targetCtx.fill();

                // 魔女ハット
                targetCtx.fillStyle = isFlashing ? "#ffffff" : "#3b0764";
                targetCtx.beginPath();
                targetCtx.ellipse(0, -31, 16, 4.5, 0, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.beginPath();
                targetCtx.moveTo(-10, -31);
                targetCtx.lineTo(0, -47);
                targetCtx.lineTo(10, -31);
                targetCtx.closePath();
                targetCtx.fill();
            }

            targetCtx.restore();
        }
