function getCoopFb() {
const fb = window.firebaseExports || {};
  return {
    db: window._coopDb || fb.db,
    auth: window._coopAuth || fb.auth,
    doc: window._coopDoc || fb.doc,
    setDoc: window._coopSetDoc || fb.setDoc,
    updateDoc: window._coopUpdateDoc || fb.updateDoc,
    onSnapshot: window._coopOnSnapshot || fb.onSnapshot
  };
}

window.coopState = window.coopState || {
  active: false,
  roomId: null,
  role: null,
  roomData: null,
  unsubscribeRoom: null,
  syncTimer: null
};

window.handleIncomingCoopInvite = function(userData) {
  const invite = userData?.coopInvite;
  const banner = document.getElementById("coopInviteBanner");
  const textEl = document.getElementById("coopInviteText");
  if (!banner || !textEl) return;

  if (invite && invite.roomId && !window.coopState.active) {
    if (Date.now() - (invite.createdAt || 0) < 180000) {
      textEl.textContent = `${invite.fromName} さんから協力バトルの招待！`;
      banner.dataset.roomId = invite.roomId;
      banner.classList.remove("hidden");
      return;
    }
  }
  banner.classList.add("hidden");
};

function enterCoopRoom(roomId, role) {
  const { db, doc, onSnapshot } = getCoopFb();
  if (!db || !doc || !onSnapshot) return;

  if (typeof window.leaveCoopRoom === "function") {
    window.leaveCoopRoom(false);
  }
  window.coopState.active = true;
  window.coopState.roomId = roomId;
  window.coopState.role = role;
  window.coopState.matchStartedLocally = false;

  window.coopState.unsubscribeRoom = onSnapshot(doc(db, "rooms", roomId), (snap) => {
    if (!snap.exists()) {
      alert("ルームが解散されました。");
      if (typeof window.leaveCoopRoom === "function") window.leaveCoopRoom(false);
      return;
    }
    const data = snap.data();
    window.coopState.roomData = data;

    if (data.status === "closed") {
      alert("ホストがルームを解散しました。");
      if (typeof window.leaveCoopRoom === "function") window.leaveCoopRoom(false);
      return;
    }

    if (data.status === "playing" && !window.coopState.matchStartedLocally) {
      window.coopState.matchStartedLocally = true;
      if (typeof selectGameMode === "function") selectGameMode(data.mode, false);
      if (typeof startGame === "function") {
        startGame();
      } else {
        document.getElementById("homeScreen")?.classList.add("hidden");
        document.getElementById("hudLayer")?.classList.remove("hidden");
        if (typeof initMatch === "function") initMatch();
      }
      if (typeof window.startCoopBattleSync === "function") {
        window.startCoopBattleSync();
      }
    }

    if (data.status === "playing") {
      if (typeof applyRemoteCoopPacket === "function") {
        applyRemoteCoopPacket(data);
      }
    }
  });
}
// ============================================================================
// バトル中のリアルタイム完全同期エンジン（座標・弾・Bot AI・スコア・ボール）
// ============================================================================
window.coopPendingShots = [];
window._coopShotSeq = 0;

// 1. 自分が撃った弾データをコピーして送信キューへ
(function hookProjectilePush() {
  setInterval(() => {
    if (typeof gameState !== "undefined" && Array.isArray(gameState.projectiles) && !gameState.projectiles._coopHooked) {
      const origPush = gameState.projectiles.push;
      gameState.projectiles.push = function(...items) {
        if (window.coopState && window.coopState.active) {
          const me = gameState.entities ? gameState.entities.find((e) => e.isPlayer) : null;
          for (const p of items) {
            if (!p || p._isRemoteClone || !me) continue;

            const isOwnerMatch = (p.ownerId !== undefined && p.ownerId === me.id) || (p.owner === me);
            const isNearMe = (p.team === me.team || !p.team) &&
                             Math.hypot((p.x || 0) - me.x, (p.y || 0) - me.y) < 85;

            if (isOwnerMatch || isNearMe) {
              window._coopShotSeq = (window._coopShotSeq || 0) + 1;
              const rawProps = {};
              for (const key of Object.keys(p)) {
                const val = p[key];
                if (typeof val === "number" || typeof val === "string" || typeof val === "boolean") {
                  rawProps[key] = val;
                }
              }
              rawProps.seq = window._coopShotSeq;
              rawProps.x = Math.round(p.x || me.x);
              rawProps.y = Math.round(p.y || me.y);
              rawProps.vx = Math.round(p.vx || 0);
              rawProps.vy = Math.round(p.vy || 0);
              rawProps.role = p.role || me.role || "blaze";
              window.coopPendingShots.push(rawProps);
            }
          }
        }
        return origPush.apply(this, items);
      };
      gameState.projectiles._coopHooked = true;
    }
  }, 200);
})();

// 青チームのパートナー（isCoopFriend）を確実に特定・保証するヘルパー
function getOrAssignCoopFriendEntity() {
  if (typeof gameState === "undefined" || !Array.isArray(gameState.entities)) return null;
  let friend = gameState.entities.find((e) => e.isCoopFriend);
  if (!friend) {
    const me = gameState.entities.find((e) => e.isPlayer);
    const myTeam = me ? me.team : "blue";
    friend = gameState.entities.find((e) => !e.isPlayer && e.team === myTeam);
    if (friend) {
      friend.isCoopFriend = true;
    }
  }
  return friend || null;
}

// 2. ホスト（リーダー）が全試合データ（敵Bot・ボール・エメラルド・ホットゾーン）を送信、ゲストは自機のみ送信
window.startCoopBattleSync = function startCoopBattleSync() {
  if (window.coopState.syncTimer) clearInterval(window.coopState.syncTimer);
  window.coopState.lastRemoteShotSeq = 0;

  window.coopState.syncTimer = setInterval(async () => {
    if (!window.coopState.active || !window.coopState.roomId || typeof gameState === "undefined" || gameState.status === "ended") return;
    const me = gameState.entities.find((e) => e.isPlayer);
    if (!me) return;

    const { db, doc, updateDoc } = getCoopFb();
    if (!db || !doc || !updateDoc) return;

    const isHost = window.coopState.role === "host";
    const field = isHost ? "hostState" : "guestState";
    const shotsToSend = window.coopPendingShots.splice(0, 25);

    const payload = {
      [field]: {
        x: Math.round(me.x),
        y: Math.round(me.y),
        vx: Math.round(me.vx || 0),
        vy: Math.round(me.vy || 0),
        angle: Number((me.facingAngle || 0).toFixed(2)),
        hp: Math.round(me.hp),
        maxHp: Math.round(me.maxHp || 1000),
        dead: !!me.dead,
        gems: me.gems || 0,
        role: me.role || "blaze",
        shots: shotsToSend
      }
    };

    // リーダー（ホスト）側が試合の全権（マスターデータ）を送信
    if (isHost) {
      getOrAssignCoopFriendEntity();

      // 1) 敵Bot＆味方Botの位置・HP・エメラルド所持数
      payload.botsState = gameState.entities
        .filter((e) => !e.isPlayer && !e.isCoopFriend)
        .map((b) => ({
          id: b.id,
          team: b.team,
          role: b.role,
          x: Math.round(b.x),
          y: Math.round(b.y),
          vx: Math.round(b.vx || 0),
          vy: Math.round(b.vy || 0),
          angle: Number((b.facingAngle || 0).toFixed(2)),
          hp: Math.round(b.hp),
          maxHp: Math.round(b.maxHp || 1000),
          dead: !!b.dead,
          gems: b.gems || 0
        }));

      // 2) ボール・エメラルド個数・ホットゾーン進捗・タイマーをすべてリーダー基準で送信
      const rawBall = gameState.soccer?.ball || gameState.ball || null;
      let ballHolderRole = null; // "host" | "guest" | botId | null
      if (rawBall && rawBall.holder) {
        if (rawBall.holder.isPlayer) ballHolderRole = "host";
        else if (rawBall.holder.isCoopFriend) ballHolderRole = "guest";
        else ballHolderRole = rawBall.holder.id;
      } else if (rawBall && rawBall.holderId != null) {
        ballHolderRole = rawBall.holderId;
      }

      const rawGems = Array.isArray(gameState.gems)
        ? gameState.gems.slice(0, 30).map((g) => ({
            x: Math.round(g.x || 0),
            y: Math.round(g.y || 0),
            collected: !!g.collected
          }))
        : null;

      payload.matchMaster = {
        timeLeft: gameState.timeLeft ?? null,
        countdown: gameState.countdown ?? gameState.gemCountdown ?? null,
        // エメラルド個数
        blueGems: gameState.blueGems || 0,
        redGems: gameState.redGems || 0,
        hostGems: me.gems || 0,
        guestGems: gameState.entities.find((e) => e.isCoopFriend)?.gems || 0,
        fieldGems: rawGems,
        // サッカーゴール＆ボール位置
        blueGoals: gameState.soccer?.blueGoals || 0,
        redGoals: gameState.soccer?.redGoals || 0,
        ball: rawBall ? {
          x: Math.round(rawBall.x || 0),
          y: Math.round(rawBall.y || 0),
          vx: Math.round(rawBall.vx || 0),
          vy: Math.round(rawBall.vy || 0),
          radius: rawBall.radius || 16,
          holderRole: ballHolderRole
        } : null,
        // ホットゾーン（危険地帯）円を踏んだ進捗数
        blueZone: Number((gameState.dangerZone?.blueProgress ?? gameState.blueZoneProgress ?? 0).toFixed(2)),
        redZone: Number((gameState.dangerZone?.redProgress ?? gameState.redZoneProgress ?? 0).toFixed(2)),
        // ノックアウトラウンド
        blueRounds: gameState.knockout?.blueRounds || 0,
        redRounds: gameState.knockout?.redRounds || 0
      };
    }

    try {
      await updateDoc(doc(db, "rooms", window.coopState.roomId), payload);
    } catch (e) {}
  }, 55);
};

// 3. 受信した弾をローカル画面に描画
function spawnRemoteShotVisual(shooter, shot) {
  if (typeof gameState === "undefined" || !Array.isArray(gameState.projectiles)) return;

  const vx = Number(shot.vx) || 0;
  const vy = Number(shot.vy) || 0;
  const angle = Math.atan2(vy, vx || 1);
  if (shooter) {
    shooter.facingAngle = angle;
  }

  const lagComp = 0.06;
  const startX = (Number(shot.x) || 0) + vx * lagComp;
  const startY = (Number(shot.y) || 0) + vy * lagComp;
  const baseLife = Number(shot.life) || 0.75;
  const remainLife = Math.max(0.1, baseLife - lagComp);

  const clonedShot = Object.assign({}, shot, {
    _isRemoteClone: true,
    ownerId: shooter ? shooter.id : 2,
    owner: shooter || null,
    role: shot.role || (shooter ? shooter.role : "blaze"),
    team: "blue",
    x: startX,
    y: startY,
    startX: Number(shot.startX) || startX,
    startY: Number(shot.startY) || startY,
    vx: vx,
    vy: vy,
    angle: shot.angle !== undefined ? shot.angle : angle,
    rotation: shot.rotation !== undefined ? shot.rotation : angle,
    life: remainLife,
    maxLife: Number(shot.maxLife) || baseLife,
    hitIds: [],
    trail: [],
    particles: []
  });

  gameState.projectiles.push(clonedShot);
}

// 4. 受信パケットを保存（毎フレームの強制上書きエンジンへ渡す）
function applyRemoteCoopPacket(data) {
  if (typeof gameState === "undefined") return;
  const isHost = window.coopState.role === "host";
  const remote = isHost ? data.guestState : data.hostState;

  if (remote) {
    const friendEntity = getOrAssignCoopFriendEntity();
    if (friendEntity) {
      friendEntity.remoteState = remote;
      if (remote.role && friendEntity.role !== remote.role) {
        friendEntity.role = remote.role;
      }
      if (Array.isArray(remote.shots)) {
        for (const s of remote.shots) {
          if (s.seq === 1 && (window.coopState.lastRemoteShotSeq || 0) > 10) {
            window.coopState.lastRemoteShotSeq = 0;
          }
          if (s.seq > (window.coopState.lastRemoteShotSeq || 0)) {
            window.coopState.lastRemoteShotSeq = s.seq;
            spawnRemoteShotVisual(friendEntity, s);
          }
        }
      }
    }
  }

  if (!isHost) {
    if (Array.isArray(data.botsState)) {
      window.coopState.remoteBots = data.botsState;
    }
    if (data.matchMaster || data.matchScore) {
      window.coopState.remoteMaster = data.matchMaster || data.matchScore;
    }
  }
}

// 5. リーダー（ホスト）の敵位置・ボール位置・エメラルド個数・ホットゾーン進捗をゲスト側へ毎フレーム強制一致
function lockEntityToRemote(ent) {
  if (!ent || ent._coopPosLocked) return;
  ent._coopPosLocked = true;
  let lockedX = ent.x;
  let lockedY = ent.y;

  Object.defineProperty(ent, "x", {
    configurable: true,
    get() { return lockedX; },
    set(val) {
      if (ent._allowCoopWrite) lockedX = val;
    }
  });
  Object.defineProperty(ent, "y", {
    configurable: true,
    get() { return lockedY; },
    set(val) {
      if (ent._allowCoopWrite) lockedY = val;
    }
  });
}

function setEntityPosByCoop(ent, nx, ny) {
  if (!ent || typeof nx !== "number" || typeof ny !== "number") return;
  lockEntityToRemote(ent);
  ent._allowCoopWrite = true;
  ent.x = nx;
  ent.y = ny;
  ent._allowCoopWrite = false;
}

function enforceMasterMatchStateToGuest() {
  const m = window.coopState?.remoteMaster;
  if (!m || typeof gameState === "undefined") return;

  // 1) 残り時間・カウントダウン強制一致
  if (typeof m.timeLeft === "number") gameState.timeLeft = m.timeLeft;
  if (typeof m.countdown === "number") {
    if ("countdown" in gameState) gameState.countdown = m.countdown;
    if ("gemCountdown" in gameState) gameState.gemCountdown = m.countdown;
  }

  // 2) エメラルドの個数強制一致（チーム合計＋自分とリーダーの所持数＋フィールド上ジェム）
  if (typeof m.blueGems === "number") gameState.blueGems = m.blueGems;
  if (typeof m.redGems === "number") gameState.redGems = m.redGems;

  const me = gameState.entities?.find((e) => e.isPlayer);
  const friendEnt = getOrAssignCoopFriendEntity();
  if (me && typeof m.guestGems === "number") me.gems = m.guestGems;
  if (friendEnt && typeof m.hostGems === "number") friendEnt.gems = m.hostGems;

  if (Array.isArray(m.fieldGems) && Array.isArray(gameState.gems)) {
    m.fieldGems.forEach((fg, i) => {
      if (!gameState.gems[i]) {
        gameState.gems[i] = { x: fg.x, y: fg.y, collected: fg.collected };
      } else {
        gameState.gems[i].x = fg.x;
        gameState.gems[i].y = fg.y;
        gameState.gems[i].collected = fg.collected;
      }
    });
    if (gameState.gems.length > m.fieldGems.length) {
      gameState.gems.length = m.fieldGems.length;
    }
  }

  // 3) ホットゾーン（危険地帯）で円を踏んだ進捗数を強制一致
  if (typeof m.blueZone === "number") {
    if (gameState.dangerZone) gameState.dangerZone.blueProgress = m.blueZone;
    if ("blueZoneProgress" in gameState) gameState.blueZoneProgress = m.blueZone;
  }
  if (typeof m.redZone === "number") {
    if (gameState.dangerZone) gameState.dangerZone.redProgress = m.redZone;
    if ("redZoneProgress" in gameState) gameState.redZoneProgress = m.redZone;
  }

  // 4) サッカーゴール数＆ボール位置・所持者を強制一致
  if (gameState.soccer) {
    if (typeof m.blueGoals === "number") gameState.soccer.blueGoals = m.blueGoals;
    if (typeof m.redGoals === "number") gameState.soccer.redGoals = m.redGoals;
  }
  if (gameState.knockout) {
    if (typeof m.blueRounds === "number") gameState.knockout.blueRounds = m.blueRounds;
    if (typeof m.redRounds === "number") gameState.knockout.redRounds = m.redRounds;
  }

  if (m.ball) {
    const bData = m.ball;
    if (!gameState.soccer) {
      gameState.soccer = { blueGoals: 0, redGoals: 0, ball: null };
    }
    if (!gameState.soccer.ball) {
      gameState.soccer.ball = {
        x: bData.x,
        y: bData.y,
        vx: bData.vx,
        vy: bData.vy,
        radius: bData.radius || 16,
        holder: null,
        holderId: null
      };
    }
    const localBall = gameState.soccer.ball;
    lockEntityToRemote(localBall);
    setEntityPosByCoop(localBall, bData.x, bData.y);
    localBall.vx = bData.vx;
    localBall.vy = bData.vy;
    localBall.radius = bData.radius || localBall.radius || 16;

    // ボールを持っているキャラ（holder）もリーダーと一致させる
    let resolvedHolder = null;
    if (bData.holderRole === "host") {
      resolvedHolder = friendEnt;
    } else if (bData.holderRole === "guest") {
      resolvedHolder = me;
    } else if (bData.holderRole !== null && bData.holderRole !== undefined) {
      resolvedHolder = gameState.entities?.find((e) => e.id === bData.holderRole) || null;
    }
    localBall.holder = resolvedHolder;
    localBall.holderId = resolvedHolder ? resolvedHolder.id : null;
    gameState.ball = localBall;
  }
}

(function installCoopFrameSync() {
  if (window._coopRafInstalled) return;
  window._coopRafInstalled = true;

  function syncCoopFrame() {
    const isCoop = window.coopState && window.coopState.active;
    const isGuest = isCoop && window.coopState.role === "guest";

    if (isCoop && typeof gameState !== "undefined" && Array.isArray(gameState.entities)) {
      if (window.coopState.roomData?.status === "playing" && !window.coopState.syncTimer && typeof window.startCoopBattleSync === "function") {
        window.startCoopBattleSync();
      }

      const friendEnt = getOrAssignCoopFriendEntity();

      // パートナーの座標・HP・状態を同期
      if (friendEnt) {
        friendEnt.aiTimer = 999;
        friendEnt.attackCooldown = 999;
        friendEnt.superCooldown = 999;
        friendEnt.botShootTimer = 999;
        friendEnt.shootTimer = 999;

        if (friendEnt.remoteState) {
          lockEntityToRemote(friendEnt);
          const r = friendEnt.remoteState;
          friendEnt.vx = r.vx || 0;
          friendEnt.vy = r.vy || 0;
          friendEnt.facingAngle = r.angle ?? friendEnt.facingAngle;
          friendEnt.hp = r.hp ?? friendEnt.hp;
          if (r.maxHp) friendEnt.maxHp = r.maxHp;
          friendEnt.dead = !!r.dead;
          if (!isGuest) friendEnt.gems = r.gems ?? friendEnt.gems;

          if (typeof r.x === "number" && typeof r.y === "number") {
            const dist = Math.hypot(r.x - friendEnt.x, r.y - friendEnt.y);
            if (dist > 180) {
              setEntityPosByCoop(friendEnt, r.x, r.y);
            } else {
              setEntityPosByCoop(
                friendEnt,
                friendEnt.x + (r.x - friendEnt.x) * 0.8,
                friendEnt.y + (r.y - friendEnt.y) * 0.8
              );
            }
          }
        }
      }

      // ゲスト側：敵位置・味方Bot位置・ボール位置・エメラルド個数・ホットゾーン進捗を毎フレーム強制一致
      if (isGuest) {
        enforceMasterMatchStateToGuest();

        if (Array.isArray(window.coopState.remoteBots) && window.coopState.remoteBots.length > 0) {
          const localBots = gameState.entities.filter((e) => !e.isPlayer && !e.isCoopFriend);
          const localBlueBots = localBots.filter((e) => e.team === "blue");
          const localRedBots = localBots.filter((e) => e.team !== "blue");

          const remoteBlueBots = window.coopState.remoteBots.filter((b) => b.team === "blue");
          const remoteRedBots = window.coopState.remoteBots.filter((b) => b.team !== "blue");

          const syncBotGroup = (locals, remotes) => {
            locals.forEach((botEnt, idx) => {
              const rb = remotes[idx];
              if (!rb) return;

              lockEntityToRemote(botEnt);
              botEnt.aiTimer = 999;
              botEnt.attackCooldown = 999;
              botEnt.superCooldown = 999;
              botEnt.botShootTimer = 999;
              botEnt.shootTimer = 999;

              if (rb.role && botEnt.role !== rb.role) botEnt.role = rb.role;
              botEnt.vx = rb.vx || 0;
              botEnt.vy = rb.vy || 0;
              botEnt.facingAngle = rb.angle ?? botEnt.facingAngle;
              botEnt.hp = rb.hp ?? botEnt.hp;
              if (rb.maxHp) botEnt.maxHp = rb.maxHp;
              botEnt.dead = !!rb.dead;
              botEnt.gems = rb.gems ?? botEnt.gems;

              if (typeof rb.x === "number" && typeof rb.y === "number") {
                const dist = Math.hypot(rb.x - botEnt.x, rb.y - botEnt.y);
                if (dist > 140) {
                  setEntityPosByCoop(botEnt, rb.x, rb.y);
                } else {
                  setEntityPosByCoop(
                    botEnt,
                    botEnt.x + (rb.x - botEnt.x) * 0.9,
                    botEnt.y + (rb.y - botEnt.y) * 0.9
                  );
                }
              }
            });
          };

          syncBotGroup(localBlueBots, remoteBlueBots);
          syncBotGroup(localRedBots, remoteRedBots);
        }
      }
    }

    requestAnimationFrame(syncCoopFrame);
  }

  requestAnimationFrame(syncCoopFrame);
})();
function setEntityPosByCoop(ent, nx, ny) {
  if (!ent || typeof nx !== "number" || typeof ny !== "number") return;
  lockEntityToRemote(ent);
  ent._allowCoopWrite = true;
  ent.x = nx;
  ent.y = ny;
  ent._allowCoopWrite = false;
}

(function installCoopFrameSync() {
  if (window._coopRafInstalled) return;
  window._coopRafInstalled = true;

  function syncCoopFrame() {
    const isCoop = window.coopState && window.coopState.active;
    const isGuest = isCoop && window.coopState.role === "guest";

    if (isCoop && typeof gameState !== "undefined" && Array.isArray(gameState.entities)) {
      // 同期タイマーが万が一未起動なら即起動
      if (window.coopState.roomData?.status === "playing" && !window.coopState.syncTimer && typeof window.startCoopBattleSync === "function") {
        window.startCoopBattleSync();
      }

      const friendEnt = getOrAssignCoopFriendEntity();

      // パートナー（ホスト側からはゲスト、ゲスト側からはホスト）の同期
      if (friendEnt) {
        friendEnt.aiTimer = 999;
        friendEnt.attackCooldown = 999;
        friendEnt.superCooldown = 999;
        friendEnt.botShootTimer = 999;
        friendEnt.shootTimer = 999;

        if (friendEnt.remoteState) {
          lockEntityToRemote(friendEnt);
          const r = friendEnt.remoteState;
          friendEnt.vx = r.vx || 0;
          friendEnt.vy = r.vy || 0;
          friendEnt.facingAngle = r.angle ?? friendEnt.facingAngle;
          friendEnt.hp = r.hp ?? friendEnt.hp;
          if (r.maxHp) friendEnt.maxHp = r.maxHp;
          friendEnt.dead = !!r.dead;
          friendEnt.gems = r.gems ?? friendEnt.gems;

          if (typeof r.x === "number" && typeof r.y === "number") {
            const dist = Math.hypot(r.x - friendEnt.x, r.y - friendEnt.y);
            if (dist > 180) {
              setEntityPosByCoop(friendEnt, r.x, r.y);
            } else {
              setEntityPosByCoop(
                friendEnt,
                friendEnt.x + (r.x - friendEnt.x) * 0.75,
                friendEnt.y + (r.y - friendEnt.y) * 0.75
              );
            }
          }
        }
      }

      // ゲスト側：味方Bot＆敵Botをチーム別（青チーム順・赤チーム順）でホストと1対1同期
      if (isGuest && Array.isArray(window.coopState.remoteBots) && window.coopState.remoteBots.length > 0) {
        const localBots = gameState.entities.filter((e) => !e.isPlayer && !e.isCoopFriend);
        const localBlueBots = localBots.filter((e) => e.team === "blue");
        const localRedBots = localBots.filter((e) => e.team !== "blue");

        const remoteBlueBots = window.coopState.remoteBots.filter((b) => b.team === "blue");
        const remoteRedBots = window.coopState.remoteBots.filter((b) => b.team !== "blue");

        const syncBotGroup = (locals, remotes) => {
          locals.forEach((botEnt, idx) => {
            const rb = remotes[idx];
            if (!rb) return;

            lockEntityToRemote(botEnt);
            botEnt.aiTimer = 999;
            botEnt.attackCooldown = 999;
            botEnt.superCooldown = 999;
            botEnt.botShootTimer = 999;
            botEnt.shootTimer = 999;

            if (rb.role && botEnt.role !== rb.role) botEnt.role = rb.role;
            botEnt.vx = rb.vx || 0;
            botEnt.vy = rb.vy || 0;
            botEnt.facingAngle = rb.angle ?? botEnt.facingAngle;
            botEnt.hp = rb.hp ?? botEnt.hp;
            if (rb.maxHp) botEnt.maxHp = rb.maxHp;
            botEnt.dead = !!rb.dead;
            botEnt.gems = rb.gems ?? botEnt.gems;

            if (typeof rb.x === "number" && typeof rb.y === "number") {
              const dist = Math.hypot(rb.x - botEnt.x, rb.y - botEnt.y);
              if (dist > 140) {
                setEntityPosByCoop(botEnt, rb.x, rb.y);
              } else {
                setEntityPosByCoop(
                  botEnt,
                  botEnt.x + (rb.x - botEnt.x) * 0.85,
                  botEnt.y + (rb.y - botEnt.y) * 0.85
                );
              }
            }
          });
        };

        syncBotGroup(localBlueBots, remoteBlueBots);
        syncBotGroup(localRedBots, remoteRedBots);
      }
    }

    requestAnimationFrame(syncCoopFrame);
  }

  requestAnimationFrame(syncCoopFrame);
})();
function getSelectedBrawlerInfo(fallbackId = "blaze", fallbackName = "ブレイズ") {
  if (typeof window._detectMyCurrentBrawler === "function") {
    const detected = window._detectMyCurrentBrawler(null);
    if (detected && detected.id) return detected;
  }
  const data = window.selectedData || (typeof selectedData !== "undefined" ? selectedData : null);
  if (data && data.id) {
    return { id: data.id, name: data.name || data.id };
  }
  const id = window.selectedCharId || (typeof selectedCharId !== "undefined" ? selectedCharId : fallbackId);
  return { id, name: fallbackName };
}

window.inviteFriendToCoop = async function(friendUid, friendName) {
  const { db, auth, doc, setDoc, updateDoc } = getCoopFb();
  const user = auth?.currentUser || window.currentUser;
  if (!user || !db || !doc || !setDoc || !updateDoc) {
    alert("ログイン情報または通信の準備ができていません。数秒後にお試しください。");
    return;
  }
  try {
    const roomId = `coop_${user.uid}_${Date.now()}`;
    const stats = window.playerStats || (typeof playerStats !== "undefined" ? playerStats : {});
    const myName = stats.username || "プレイヤー";
    const myChar = getSelectedBrawlerInfo("blaze", "ブレイズ");
    const myTrophy = typeof window.getBrawlerTrophy === "function" ? window.getBrawlerTrophy(myChar.id) : 0;
    const mode = window.selectedGameMode || (typeof selectedGameMode !== "undefined" ? selectedGameMode : "diamond_hunt");

    window._hostReadyInitialized = false;

    await setDoc(doc(db, "rooms", roomId), {
      status: "lobby",
      mode: mode,
      host: {
        uid: user.uid,
        name: myName,
        charId: myChar.id,
        charName: myChar.name,
        trophy: myTrophy,
        ready: false
      },
      guest: {
        uid: friendUid,
        name: friendName,
        charId: "saital",
        charName: "ミコト",
        trophy: 0,
        joined: false,
        ready: false
      },
      hostState: null,
      guestState: null,
      updatedAt: Date.now()
    });

    await updateDoc(doc(db, "users", friendUid), {
      coopInvite: {
        roomId: roomId,
        fromUid: user.uid,
        fromName: myName,
        createdAt: Date.now()
      }
    });

    document.getElementById("friendsModal")?.classList.add("hidden");
    enterCoopRoom(roomId, "host");
  } catch (err) {
    console.error(err);
    alert("招待送信エラー: " + err.message);
  }
};

document.addEventListener("click", async (e) => {
  // 招待に参加する
  if (e.target.closest("#acceptCoopInviteBtn")) {
    const banner = document.getElementById("coopInviteBanner");
    const roomId = banner?.dataset.roomId;
    const { db, auth, doc, updateDoc } = getCoopFb();
    const user = auth?.currentUser || window.currentUser;
    if (!roomId || !user || !db) return;

    try {
      banner.classList.add("hidden");
      await updateDoc(doc(db, "users", user.uid), { coopInvite: null });

      const myChar = getSelectedBrawlerInfo("saital", "ミコト");
      const myTrophy = typeof window.getBrawlerTrophy === "function" ? window.getBrawlerTrophy(myChar.id) : 0;

      await updateDoc(doc(db, "rooms", roomId), {
        "guest.joined": true,
        "guest.ready": false,
        "guest.charId": myChar.id,
        "guest.charName": myChar.name,
        "guest.trophy": myTrophy,
        updatedAt: Date.now()
      });

      enterCoopRoom(roomId, "guest");
    } catch (err) {
      alert("ルーム参加エラー: " + err.message);
    }
    return;
  }

  // 招待を拒否する
  if (e.target.closest("#declineCoopInviteBtn")) {
    const banner = document.getElementById("coopInviteBanner");
    if (banner) banner.classList.add("hidden");
    const { db, auth, doc, updateDoc } = getCoopFb();
    const user = auth?.currentUser || window.currentUser;
    if (user && db) {
      await updateDoc(doc(db, "users", user.uid), { coopInvite: null });
    }
    return;
  }
});

// ============================================================================
// 7. 元の「プレイ」ボタンを「準備完了」に統合＋頭上トロフィー＆リーダー王冠(👑)＆味方タップでプロフ閲覧
// ============================================================================
(function installBrawlStyleCoopLobby() {
  if (window._brawlStyleCoopLobbyInstalled) return;
  window._brawlStyleCoopLobbyInstalled = true;

  let spinAngle = 0;
  let lastFrame = performance.now();
  let lastSentCharId = null;
  let lastSentMode = null;
  let originalPlayBtnHtml = null;
  let matchLaunching = false;

  // 味方キャラ＆参加待ちコメント枠専用のキャンバス（タップで味方のプロフィール表示も可能）
  function getMateOverlayCanvas() {
    let c = document.getElementById("coopMateOverlayCanvas");
    if (!c) {
      c = document.createElement("canvas");
      c.id = "coopMateOverlayCanvas";
      c.style.cssText = "position:fixed; left:calc(50% + 36px); top:calc(50% - 140px); width:180px; height:260px; pointer-events:auto; cursor:pointer; z-index:25; display:none;";
      c.title = "タップでフレンドのプロフィールを見る";
      c.onclick = () => {
        if (!window.coopState || !window.coopState.active || !window.coopState.roomData) return;
        const isHost = window.coopState.role === "host";
        const rData = window.coopState.roomData;
        const mate = isHost ? rData.guest : rData.host;
        const mateUid = isHost ? (rData.guestUid || (mate && mate.uid)) : (rData.hostUid || (mate && mate.uid));
        const mateName = (mate && mate.name) || (isHost ? "ゲスト" : "ホスト");
        if (mateUid && typeof window.openPlayerProfileModal === "function") {
          window.openPlayerProfileModal(mateUid, mateName);
        }
      };
      document.body.appendChild(c);
    }
    return c;
  }

  // 自分のキャラの頭上用キャンバス（ソロでもチームでも「王冠・トロフィー・準備状態」を表示）
  function getSelfOverlayCanvas() {
    let c = document.getElementById("coopSelfOverlayCanvas");
    if (!c) {
      c = document.createElement("canvas");
      c.id = "coopSelfOverlayCanvas";
      c.style.cssText = "position:fixed; left:calc(50% - 100px); top:calc(50% - 180px); width:200px; height:120px; pointer-events:none; z-index:25; display:none;";
      document.body.appendChild(c);
    }
    return c;
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawLeaderCrown(ctx, cx, y) {
    ctx.save();
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(250, 204, 21, 0.95)";
    ctx.shadowBlur = 12;
    ctx.fillText("👑", cx, y);
    ctx.restore();
  }

  function drawHeadTrophyPill(ctx, cx, y, trophyCount) {
    const label = `🏆 ${trophyCount}`;
    ctx.save();
    ctx.font = "900 12px sans-serif";
    const textW = ctx.measureText(label).width;
    const pillW = Math.max(68, textW + 22);
    const pillH = 22;
    drawRoundRect(ctx, cx - pillW / 2, y, pillW, pillH, 11);
    ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#f59e0b";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(label, cx, y + 15);
    ctx.restore();
  }

  function getHomePlayButton() {
    const byId = document.getElementById("playBtn") || document.getElementById("startBtn") || document.getElementById("battleBtn");
    if (byId) return byId;
    const btns = Array.from(document.querySelectorAll("#homeScreen button, button"));
    return btns.find((b) => {
      const t = (b.textContent || "").trim();
      return t.includes("プレイ") || t.toUpperCase().includes("PLAY") || t.includes("バトル開始") || t.includes("準備完了");
    }) || null;
  }

  function detectMyCurrentBrawler(clickedEl) {
    let foundId = null;

    if (clickedEl && typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) {
      const card = clickedEl.closest("[data-brawler], [data-char], [data-id], button, .cursor-pointer") || clickedEl;
      const rawAttr = card.getAttribute("data-brawler") || card.getAttribute("data-char") || card.getAttribute("data-id") || "";
      const cardText = (card.textContent || "").trim();

      for (const b of BRAWLER_ROSTER) {
        if (
          rawAttr.toLowerCase() === b.id.toLowerCase() ||
          cardText.includes(b.name) ||
          cardText.toUpperCase().includes(b.id.toUpperCase())
        ) {
          foundId = b.id;
          break;
        }
      }
    }

    if (!foundId) {
      if (window.selectedData && window.selectedData.id) foundId = window.selectedData.id;
      else if (typeof selectedData !== "undefined" && selectedData && selectedData.id) foundId = selectedData.id;
      else if (typeof selectedBrawler !== "undefined" && selectedBrawler) foundId = typeof selectedBrawler === "string" ? selectedBrawler : selectedBrawler.id;
      else if (typeof currentBrawler !== "undefined" && currentBrawler) foundId = typeof currentBrawler === "string" ? currentBrawler : currentBrawler.id;
      else if (typeof selectedRole !== "undefined" && selectedRole) foundId = selectedRole;
    }

    if (!foundId && typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) {
      const els = document.querySelectorAll("#homeScreen h1, #homeScreen h2, #homeScreen h3, #homeScreen div, #homeScreen span");
      for (const el of els) {
        if (el.children.length > 0) continue;
        const txt = (el.textContent || "").trim();
        if (!txt || txt.length > 35) continue;
        for (const b of BRAWLER_ROSTER) {
          if (txt === b.name || txt.includes(b.name) || txt.toUpperCase() === b.id.toUpperCase()) {
            foundId = b.id;
            break;
          }
        }
        if (foundId) break;
      }
    }

    if (!foundId) return null;
    const rosterObj = (typeof BRAWLER_ROSTER !== "undefined") ? BRAWLER_ROSTER.find((b) => b.id === foundId) : null;
    if (rosterObj) window.selectedData = rosterObj;
    return {
      id: foundId,
      name: (rosterObj && rosterObj.name) || (typeof selectedData !== "undefined" && selectedData && selectedData.name) || foundId
    };
  }

  window._detectMyCurrentBrawler = detectMyCurrentBrawler;

  async function pushMyCharToRoom(force, clickedEl) {
    if (!window.coopState || !window.coopState.active || !window.coopState.roomId) return;
    const { db, doc, updateDoc } = getCoopFb();
    if (!db || !doc || !updateDoc) return;

    const cur = detectMyCurrentBrawler(clickedEl || null);
    if (!cur || !cur.id) return;
    if (!force && cur.id === lastSentCharId) return;

    lastSentCharId = cur.id;
    const isHost = window.coopState.role === "host";
    const myTrophy = typeof window.getBrawlerTrophy === "function" ? window.getBrawlerTrophy(cur.id) : 0;

    if (window.coopState.roomData) {
      const target = isHost ? window.coopState.roomData.host : window.coopState.roomData.guest;
      if (target) {
        target.charId = cur.id;
        target.charName = cur.name;
        target.trophy = myTrophy;
      }
    }

    try {
      await updateDoc(doc(db, "rooms", window.coopState.roomId), {
        [isHost ? "host.charId" : "guest.charId"]: cur.id,
        [isHost ? "host.charName" : "guest.charName"]: cur.name,
        [isHost ? "host.trophy" : "guest.trophy"]: myTrophy,
        updatedAt: Date.now()
      });
    } catch (e) {}
  }

  document.addEventListener("click", (e) => {
    if (window.coopState && window.coopState.active) {
      const target = e.target;
      pushMyCharToRoom(false, target);
      setTimeout(() => pushMyCharToRoom(false, null), 80);
      setTimeout(() => pushMyCharToRoom(false, null), 300);
    }
  }, true);

  function ensureLeaveControl() {
    let box = document.getElementById("coopCleanFloatControls");
    if (!box) {
      box = document.createElement("div");
      box.id = "coopCleanFloatControls";
      box.style.cssText = "position:fixed; right:16px; bottom:96px; z-index:9999; display:none; flex-direction:column; gap:6px; align-items:flex-end; pointer-events:auto;";
      box.innerHTML = `
        <button id="coopCleanLeaveBtn" type="button" style="background:rgba(15,23,42,0.88); color:#fda4af; font-weight:800; font-size:11px; padding:6px 12px; border-radius:10px; border:1px solid rgba(244,63,94,0.6); cursor:pointer;">チーム退出</button>
      `;
      document.body.appendChild(box);

      document.getElementById("coopCleanLeaveBtn").onclick = () => {
        if (typeof window.leaveCoopRoom === "function") {
          window.leaveCoopRoom(true);
        }
      };
    }
    return box;
  }

  function drawReadyStatusBadge(ctx, cx, y, isReady) {
    ctx.textAlign = "center";
    if (isReady) {
      const badgeW = 92;
      const badgeH = 24;
      const badgeX = cx - badgeW / 2;

      drawRoundRect(ctx, badgeX, y, badgeW, badgeH, 12);
      ctx.fillStyle = "#16a34a";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#86efac";
      ctx.stroke();

      ctx.font = "bold 12px sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("✔ 準備完了！", cx, y + 16);
    } else {
      const badgeW = 74;
      const badgeH = 20;
      const badgeX = cx - badgeW / 2;

      drawRoundRect(ctx, badgeX, y + 4, badgeW, badgeH, 10);
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.6)";
      ctx.stroke();

      ctx.font = "bold 10px sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("準備中...", cx, y + 18);
    }
  }

  function renderLobbyMate(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    spinAngle += dt * 2.0;

    const isCoop = !!(window.coopState && window.coopState.active);
    const isPlaying = typeof gameState !== "undefined" && (gameState.status === "playing" || gameState.status === "intro");
    const authScreen = document.getElementById("authScreen");
    const isAuthVisible = authScreen && !authScreen.classList.contains("hidden") && authScreen.style.display !== "none";

    const hasBlockingModal = Array.from(document.querySelectorAll(".fixed.inset-0")).some((m) => {
      if (m.id === "coopRoomModal" || m.id === "authScreen") return false;
      if (m.classList.contains("hidden") || m.style.display === "none") return false;
      return m.offsetParent !== null;
    });

    const overlayCanvas = getMateOverlayCanvas();
    const selfCanvas = getSelfOverlayCanvas();

    if (!isPlaying && !isAuthVisible && !hasBlockingModal) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const isHost = isCoop && window.coopState.role === "host";
      const rData = (isCoop && window.coopState.roomData) ? window.coopState.roomData : {};
      const meData = isHost ? rData.host : rData.guest;
      const mate = isHost ? rData.guest : rData.host;
      const mateJoined = !isHost || !!(mate && mate.joined);

      // 1. 自分の頭上表示
      selfCanvas.style.display = "block";
      const sw = 200;
      const sh = 120;
      if (selfCanvas.width !== sw * dpr || selfCanvas.height !== sh * dpr) {
        selfCanvas.width = sw * dpr;
        selfCanvas.height = sh * dpr;
      }
      const sCtx = selfCanvas.getContext("2d");
      sCtx.save();
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sCtx.clearRect(0, 0, sw, sh);

      const curChar = detectMyCurrentBrawler(null);
      const myTrophyVal = (curChar && typeof window.getBrawlerTrophy === "function")
        ? window.getBrawlerTrophy(curChar.id)
        : 0;

      if (isCoop) {
        if (isHost) {
          drawLeaderCrown(sCtx, sw * 0.5, 24);
        }
        drawReadyStatusBadge(sCtx, sw * 0.5, 34, !!(meData && meData.ready));
        drawHeadTrophyPill(sCtx, sw * 0.5, 66, myTrophyVal);
      } else {
        drawHeadTrophyPill(sCtx, sw * 0.5, 62, myTrophyVal);
      }
      sCtx.restore();

      // 2. 右隣の表示（チーム中のみ）
      if (isCoop) {
        overlayCanvas.style.display = "block";
        const w = 180;
        const h = 260;
        if (overlayCanvas.width !== w * dpr || overlayCanvas.height !== h * dpr) {
          overlayCanvas.width = w * dpr;
          overlayCanvas.height = h * dpr;
        }

        const ctx = overlayCanvas.getContext("2d");
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * 0.64;

        if (isHost && !mateJoined) {
          const invitedName = (mate && mate.name) ? mate.name : "フレンド";
          const dots = ".".repeat((Math.floor(now / 450) % 3) + 1);

          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(cx, cy + 36, 32, 12, 0, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "rgba(148, 163, 184, 0.7)";
          ctx.stroke();
          ctx.restore();

          const boxW = 156;
          const boxH = 54;
          const boxX = cx - boxW / 2;
          const boxY = cy - 46;

          drawRoundRect(ctx, boxX, boxY, boxW, boxH, 12);
          ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#38bdf8";
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx - 7, boxY + boxH);
          ctx.lineTo(cx + 7, boxY + boxH);
          ctx.lineTo(cx, boxY + boxH + 8);
          ctx.closePath();
          ctx.fillStyle = "#38bdf8";
          ctx.fill();

          ctx.textAlign = "center";
          ctx.font = "bold 13px sans-serif";
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(invitedName, cx, boxY + 22);

          ctx.font = "bold 11px sans-serif";
          ctx.fillStyle = "#38bdf8";
          ctx.fillText(`参加待ち${dots}`, cx, boxY + 41);
        } else if (mate) {
          const mateCharId = mate.charId || "blaze";
          const mateCharName = mate.charName || "ブレイズ";
          const mateName = mate.name || (isHost ? "ゲスト" : "ホスト");
          const isReady = !!mate.ready;
          const mateTrophy = typeof mate.trophy === "number" ? mate.trophy : 0;

          ctx.beginPath();
          ctx.ellipse(cx, cy + 36, 34, 13, 0, 0, Math.PI * 2);
          ctx.fillStyle = isReady ? "rgba(34, 197, 94, 0.28)" : "rgba(56, 189, 248, 0.22)";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = isReady ? "#22c55e" : "#38bdf8";
          ctx.stroke();

          if (typeof drawBrawlerModelOnly === "function") {
            const fakeMateEnt = {
              id: 2,
              role: mateCharId,
              team: "blue",
              facingAngle: spinAngle,
              walkAnim: 0,
              hurtFlash: 0,
              inBush: false,
              dead: false
            };
            drawBrawlerModelOnly(ctx, fakeMateEnt, cx, cy, 1.35);
          }

          ctx.textAlign = "center";
          ctx.font = "bold 13px sans-serif";
          ctx.fillStyle = "#f8fafc";
          ctx.fillText(mateName, cx, cy - 52);

          ctx.font = "bold 11px sans-serif";
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText(mateCharName, cx, cy - 38);

          drawHeadTrophyPill(ctx, cx, cy - 82, mateTrophy);
          drawReadyStatusBadge(ctx, cx, cy - 112, isReady);

          if (!isHost) {
            drawLeaderCrown(ctx, cx, cy - 122);
          }
        }
        ctx.restore();
      } else {
        overlayCanvas.style.display = "none";
      }
    } else {
      overlayCanvas.style.display = "none";
      selfCanvas.style.display = "none";
    }

    requestAnimationFrame(renderLobbyMate);
  }
  requestAnimationFrame(renderLobbyMate);

  setInterval(async () => {
    const roomModal = document.getElementById("coopRoomModal");
    if (roomModal && !roomModal.classList.contains("hidden")) {
      roomModal.classList.add("hidden");
    }

    const isCoop = window.coopState && window.coopState.active;
    const isPlaying = typeof gameState !== "undefined" && (gameState.status === "playing" || gameState.status === "intro");
    const leaveBox = ensureLeaveControl();
    const playBtn = getHomePlayButton();

    if (!isCoop || !window.coopState.roomId) {
      lastSentCharId = null;
      lastSentMode = null;
      matchLaunching = false;
      leaveBox.style.display = "none";
      if (playBtn && originalPlayBtnHtml !== null) {
        playBtn.innerHTML = originalPlayBtnHtml;
        playBtn.style.filter = "";
        originalPlayBtnHtml = null;
      }
      return;
    }

    const isHost = window.coopState.role === "host";
    const rData = window.coopState.roomData || {};
    const { db, doc, updateDoc } = getCoopFb();

    if (isHost && rData.status === "lobby" && rData.host && rData.host.ready === true && !window._hostReadyInitialized) {
      window._hostReadyInitialized = true;
      if (db && doc && updateDoc) {
        try {
          await updateDoc(doc(db, "rooms", window.coopState.roomId), { "host.ready": false });
        } catch (e) {}
      }
    }

    if (!isPlaying) {
      const friendsModal = document.getElementById("friendsModal");
      if (friendsModal) friendsModal.classList.add("hidden");

      leaveBox.style.display = "flex";
      const lBtn = document.getElementById("coopCleanLeaveBtn");
      if (lBtn) lBtn.textContent = isHost ? "チーム解散" : "チーム退出";

      const myReady = isHost ? !!(rData.host && rData.host.ready) : !!(rData.guest && rData.guest.ready);
      const guestJoined = !!(rData.guest && rData.guest.joined);
      const guestReady = !!(rData.guest && rData.guest.ready);
      const hostReady = !!(rData.host && rData.host.ready);

      if (playBtn) {
        if (originalPlayBtnHtml === null) {
          originalPlayBtnHtml = playBtn.innerHTML;
        }

        if (!playBtn._brawlCoopHooked) {
          playBtn._brawlCoopHooked = true;
          playBtn.addEventListener("click", async (e) => {
            if (window.coopState && window.coopState.active && window.coopState.roomId) {
              e.preventDefault();
              e.stopImmediatePropagation();

              const fb = getCoopFb();
              if (!fb.db || !fb.doc || !fb.updateDoc) return;

              const h = window.coopState.role === "host";
              const curData = window.coopState.roomData || {};
              const curReady = h ? !!(curData.host && curData.host.ready) : !!(curData.guest && curData.guest.ready);
              const nextReady = !curReady;

              if (h && curData.host) curData.host.ready = nextReady;
              if (!h && curData.guest) curData.guest.ready = nextReady;

              await pushMyCharToRoom(true, null);
              try {
                await fb.updateDoc(fb.doc(fb.db, "rooms", window.coopState.roomId), {
                  [h ? "host.ready" : "guest.ready"]: nextReady,
                  updatedAt: Date.now()
                });
              } catch (err) {}
            }
          }, true);
        }

        if (!guestJoined) {
          playBtn.innerHTML = myReady ? "✅ 準備完了（参加待ち...）" : "準備完了";
          playBtn.style.filter = myReady ? "hue-rotate(90deg) brightness(1.1)" : "";
        } else if (myReady) {
          playBtn.innerHTML = "✅ 準備完了（相手待ち...）";
          playBtn.style.filter = "hue-rotate(90deg) brightness(1.1)";
        } else {
          playBtn.innerHTML = "準備完了";
          playBtn.style.filter = "";
        }
      }

      if (isHost && rData.status === "lobby" && guestJoined && hostReady && guestReady && !matchLaunching) {
        matchLaunching = true;
        await pushMyCharToRoom(true, null);
        if (db && doc && updateDoc) {
          try {
            await updateDoc(doc(db, "rooms", window.coopState.roomId), {
              status: "playing",
              startedAt: Date.now()
            });
          } catch (e) {
            matchLaunching = false;
          }
        }
      }

      await pushMyCharToRoom(false, null);

      const curMode = (isHost && typeof selectedGameMode !== "undefined") ? selectedGameMode : null;
      if (isHost && curMode && curMode !== lastSentMode) {
        lastSentMode = curMode;
        if (db && doc && updateDoc) {
          try {
            await updateDoc(doc(db, "rooms", window.coopState.roomId), { mode: curMode });
          } catch (e) {}
        }
      }
      return;
    }

    leaveBox.style.display = "none";
    matchLaunching = false;

    if (typeof gameState !== "undefined" && Array.isArray(gameState.entities) && window.coopState.roomData) {
      const myCharId = isHost ? (rData.host && rData.host.charId) : (rData.guest && rData.guest.charId);
      const mateCharId = isHost ? (rData.guest && rData.guest.charId) : (rData.host && rData.host.charId);

      const me = gameState.entities.find((e) => e.isPlayer);
      if (me && myCharId && me.role !== myCharId) {
        me.role = myCharId;
        const bInfo = (typeof BRAWLER_ROSTER !== "undefined") ? BRAWLER_ROSTER.find((b) => b.id === myCharId) : null;
        if (bInfo && bInfo.hp) { me.maxHp = bInfo.hp; me.hp = bInfo.hp; }
      }

      const friend = gameState.entities.find((e) => e.isCoopFriend);
      if (friend && mateCharId && friend.role !== mateCharId) {
        friend.role = mateCharId;
        const bInfo = (typeof BRAWLER_ROSTER !== "undefined") ? BRAWLER_ROSTER.find((b) => b.id === mateCharId) : null;
        if (bInfo && bInfo.hp) { friend.maxHp = bInfo.hp; friend.hp = bInfo.hp; }
      }

      if (!isHost && rData.mode === "kickoff_soccer" && gameState.mode !== "kickoff_soccer") {
        gameState.mode = "kickoff_soccer";
      }
    }
  }, 200);
})();

// ============================================================================
// 8. キャラクター別トロフィー＆連勝ボーナスシステム（アカウントUID別完全分離）
// ============================================================================
(function installBrawlerTrophySystem() {
  if (window._brawlerTrophySystemInstalled) return;
  window._brawlerTrophySystemInstalled = true;

  const BASE_STORAGE_KEY = "shadowBrawl_brawlerTrophies_v3";
  const BASE_STREAK_KEY = "shadowBrawl_winStreak_v1";

  let currentUid = null;
  let trophyMap = {};
  let winStreak = 0;
  let matchStatePhase = "idle";
  let activeMatchCharId = null;
  let serverSyncCompleted = false;

  const oldTopBar = document.getElementById("alwaysVisibleTrophyBar");
  if (oldTopBar) oldTopBar.remove();

  function getScopedStorageKey(baseKey, uid) {
    return uid ? `${baseKey}_${uid}` : `${baseKey}_guest`;
  }

  function ensureAllRosterEntries() {
    if (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) {
      for (const b of BRAWLER_ROSTER) {
        if (typeof trophyMap[b.id] !== "number" || Number.isNaN(trophyMap[b.id]) || trophyMap[b.id] < 0) {
          trophyMap[b.id] = 0;
        }
      }
    }
  }

  function resetLocalMemoryState(uid) {
    trophyMap = {};
    winStreak = 0;
    matchStatePhase = "idle";
    activeMatchCharId = null;
    serverSyncCompleted = false;

    try {
      const saved = localStorage.getItem(getScopedStorageKey(BASE_STORAGE_KEY, uid));
      if (saved) trophyMap = JSON.parse(saved) || {};
      const savedStreak = localStorage.getItem(getScopedStorageKey(BASE_STREAK_KEY, uid));
      if (savedStreak !== null) winStreak = Math.max(0, parseInt(savedStreak, 10) || 0);
    } catch (e) {}

    ensureAllRosterEntries();
  }

  resetLocalMemoryState(null);

  function calcWinTrophyGain(newStreak) {
    if (newStreak <= 1) return 8;
    const bonus = Math.min(9, newStreak - 1);
    return 8 + bonus;
  }

  function getTotalTrophies() {
    ensureAllRosterEntries();
    let sum = 0;
    if (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) {
      for (const b of BRAWLER_ROSTER) {
        sum += Number(trophyMap[b.id]) || 0;
      }
    } else {
      for (const k of Object.keys(trophyMap)) {
        sum += Number(trophyMap[k]) || 0;
      }
    }
    return sum;
  }

  window.getBrawlerTrophy = function(charId) {
    ensureAllRosterEntries();
    return Number(trophyMap[charId]) || 0;
  };
  window.getAllBrawlerTrophies = function() {
    ensureAllRosterEntries();
    return Object.assign({}, trophyMap);
  };
  window.getTotalBrawlerTrophies = getTotalTrophies;
  window.getCurrentWinStreak = function() {
    return winStreak;
  };

  async function saveTrophiesAndStreak(forceServerWrite = false) {
    ensureAllRosterEntries();
    const uid = (typeof coopAuth !== "undefined" && coopAuth.currentUser) ? coopAuth.currentUser.uid : currentUid;
    try {
      localStorage.setItem(getScopedStorageKey(BASE_STORAGE_KEY, uid), JSON.stringify(trophyMap));
      localStorage.setItem(getScopedStorageKey(BASE_STREAK_KEY, uid), String(winStreak));
    } catch (e) {}

    if (!serverSyncCompleted && !forceServerWrite) return;

    try {
      if (typeof coopDb !== "undefined" && typeof coopAuth !== "undefined" && coopAuth.currentUser) {
        const userRef = coopDoc(coopDb, "users", coopAuth.currentUser.uid);
        const payload = {
          brawlerTrophies: Object.assign({}, trophyMap),
          totalTrophies: getTotalTrophies(),
          winStreak: winStreak,
          updatedAt: Date.now()
        };
        if (typeof coopSetDoc === "function") {
          await coopSetDoc(userRef, payload, { merge: true });
        } else {
          await coopUpdateDoc(userRef, payload);
        }
      }
    } catch (e) {}
  }

  // アカウント切り替え時に前のアカウントのデータを一切引き継がず、新アカウントのデータを復元する
  async function switchAndLoadAccount(user) {
    const nextUid = (user && user.uid) ? user.uid : null;
    if (nextUid !== currentUid) {
      currentUid = nextUid;
      resetLocalMemoryState(nextUid);
      if (typeof window._onAccountChangedForProfile === "function") {
        window._onAccountChangedForProfile(nextUid);
      }
      if (typeof window._onAccountChangedForDarkAward === "function") {
        window._onAccountChangedForDarkAward(nextUid);
      }
    }

    if (!nextUid || serverSyncCompleted) return;

    try {
      if (typeof coopDb === "undefined" || typeof coopGetDoc !== "function") return;
      const snap = await coopGetDoc(coopDoc(coopDb, "users", nextUid));

      // 通信中に別アカウントへ切り替わっていたら破棄
      if (currentUid !== nextUid) return;

      if (snap.exists()) {
        const d = snap.data() || {};
        const serverMap = d.brawlerTrophies || {};

        // サーバーのデータが存在する場合はサーバー値を正として採用（他アカウントの残骸混入防止）
        trophyMap = {};
        for (const k of Object.keys(serverMap)) {
          trophyMap[k] = Math.max(0, Number(serverMap[k]) || 0);
        }
        ensureAllRosterEntries();

        winStreak = (typeof d.winStreak === "number" && d.winStreak >= 0) ? d.winStreak : 0;
        try {
          localStorage.setItem(getScopedStorageKey(BASE_STORAGE_KEY, nextUid), JSON.stringify(trophyMap));
          localStorage.setItem(getScopedStorageKey(BASE_STREAK_KEY, nextUid), String(winStreak));
        } catch (e) {}

        if (typeof window._restoreEquippedTitleFromServer === "function") {
          await window._restoreEquippedTitleFromServer(d, trophyMap, nextUid);
        }
        if (typeof window._restoreDarkAwardFromServer === "function") {
          window._restoreDarkAwardFromServer(d, nextUid);
        }
      } else {
        // 新規アカウントは完全に0からスタート
        trophyMap = {};
        ensureAllRosterEntries();
        winStreak = 0;
        if (typeof window._restoreEquippedTitleFromServer === "function") {
          await window._restoreEquippedTitleFromServer({}, trophyMap, nextUid);
        }
        if (typeof window._restoreDarkAwardFromServer === "function") {
          window._restoreDarkAwardFromServer({}, nextUid);
        }
      }

      serverSyncCompleted = true;
      await saveTrophiesAndStreak(true);
    } catch (e) {
      serverSyncCompleted = true;
    }
  }

  setInterval(() => {
    const authUser = (typeof coopAuth !== "undefined" && coopAuth.currentUser) ? coopAuth.currentUser : null;
    const authUid = authUser ? authUser.uid : null;
    if (authUid !== currentUid || (authUid && !serverSyncCompleted)) {
      switchAndLoadAccount(authUser);
    }
  }, 250);

  function getCurrentSelectedCharId() {
    if (typeof window._detectMyCurrentBrawler === "function") {
      const detected = window._detectMyCurrentBrawler(null);
      if (detected && detected.id) return detected.id;
    }
    if (typeof selectedData !== "undefined" && selectedData && selectedData.id) return selectedData.id;
    if (typeof selectedBrawler !== "undefined" && selectedBrawler) return typeof selectedBrawler === "string" ? selectedBrawler : selectedBrawler.id;
    if (typeof currentBrawler !== "undefined" && currentBrawler) return typeof currentBrawler === "string" ? currentBrawler : currentBrawler.id;
    if (typeof selectedRole !== "undefined" && selectedRole) return selectedRole;
    return "blaze";
  }

  function getCurrentSelectedCharName(charId) {
    if (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) {
      const found = BRAWLER_ROSTER.find((b) => b.id === charId);
      if (found && found.name) return found.name;
    }
    if (typeof selectedData !== "undefined" && selectedData && selectedData.name) return selectedData.name;
    return charId;
  }

  function checkMatchResultAndAwardTrophy() {
    if (typeof gameState === "undefined") return;

    if (gameState.status === "playing") {
      matchStatePhase = "playing";
      const me = Array.isArray(gameState.entities) ? gameState.entities.find((e) => e.isPlayer) : null;
      if (me && me.role) {
        activeMatchCharId = me.role;
      } else if (!activeMatchCharId) {
        activeMatchCharId = getCurrentSelectedCharId();
      }
      return;
    }

    if (gameState.status === "home" || gameState.status === "menu" || gameState.status === "lobby") {
      matchStatePhase = "idle";
      activeMatchCharId = null;
      return;
    }

    if (matchStatePhase !== "playing") return;

    const isEnded =
      gameState.status === "gameover" ||
      gameState.status === "ended" ||
      gameState.status === "result" ||
      gameState.status === "finished";

    if (!isEnded) return;

    const me = Array.isArray(gameState.entities) ? gameState.entities.find((e) => e.isPlayer) : null;
    const myTeam = (me && me.team) || "blue";

    let didWin = null;
    const curMode = String(gameState.mode || gameState.gameMode || "").toLowerCase();
    const isDangerMode = curMode.includes("danger") || curMode.includes("zone") || curMode.includes("危険");

    if (typeof gameState.winner === "string") {
      if (gameState.winner === "draw" || gameState.winner === "tie") {
        didWin = "draw";
      } else {
        didWin = (gameState.winner === myTeam || gameState.winner === "player" || gameState.winner === "win");
      }
    } else if (typeof gameState.isVictory === "boolean") {
      didWin = gameState.isVictory;
    } else if (typeof gameState.result === "string") {
      didWin = gameState.result === "win" || gameState.result === "victory";
    } else if (
      gameState.dangerZone &&
      (isDangerMode || (gameState.dangerZone.blueProgress || 0) > 0 || (gameState.dangerZone.redProgress || 0) > 0)
    ) {
      const bScore = gameState.dangerZone.blueProgress || 0;
      const rScore = gameState.dangerZone.redProgress || 0;
      if (bScore !== rScore) {
        didWin = (myTeam === "blue") ? (bScore > rScore) : (rScore > bScore);
      } else {
        didWin = "draw";
      }
    } else {
      const bScore = (gameState.soccer && gameState.soccer.blueGoals) || gameState.blueGems || (gameState.knockout && gameState.knockout.blueRounds) || 0;
      const rScore = (gameState.soccer && gameState.soccer.redGoals) || gameState.redGems || (gameState.knockout && gameState.knockout.redRounds) || 0;
      if (bScore !== rScore) {
        didWin = (myTeam === "blue") ? (bScore > rScore) : (rScore > bScore);
      } else {
        didWin = "draw";
      }
    }

    matchStatePhase = "awarded";

    const usedCharId = activeMatchCharId || (me && me.role) || getCurrentSelectedCharId();
    ensureAllRosterEntries();

    const prevTrophy = Number(trophyMap[usedCharId]) || 0;
    let delta = 0;

    if (didWin === "draw") {
      delta = 0;
    } else if (didWin === true) {
      winStreak += 1;
      delta = calcWinTrophyGain(winStreak);
    } else {
      winStreak = 0;
      delta = -4;
    }

    const nextTrophy = Math.max(0, prevTrophy + delta);
    trophyMap[usedCharId] = nextTrophy;
    saveTrophiesAndStreak(true);

    const charName = getCurrentSelectedCharName(usedCharId);
    showResultTrophyBanner({
      charName,
      delta,
      newTotal: nextTrophy,
      streak: winStreak,
      didWin
    });
  }

  function showResultTrophyBanner(info) {
    let banner = document.getElementById("brawlerTrophyResultBanner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "brawlerTrophyResultBanner";
      banner.style.cssText = "position:fixed; left:50%; top:18%; transform:translateX(-50%); z-index:10000; pointer-events:none; text-align:center; transition:opacity 0.3s;";
      document.body.appendChild(banner);
    }

    const isPlus = info.delta > 0;
    const isMinus = info.delta < 0;
    const deltaStr = isPlus ? `+${info.delta}` : (isMinus ? `${info.delta}` : "±0");
    const color = isPlus ? "#4ade80" : (isMinus ? "#fb7185" : "#cbd5e1");
    const border = isPlus ? "#22c55e" : (isMinus ? "#f43f5e" : "#64748b");

    let streakHtml = "";
    if (info.didWin === true && info.streak >= 2) {
      const bonusVal = info.delta - 8;
      streakHtml = `<div style="margin-top:2px; font-size:12px; font-weight:900; color:#fb923c; background:rgba(234,88,12,0.22); border:1px solid #f97316; padding:2px 10px; border-radius:999px;">🔥 ${info.streak}連勝ボーナス (+${bonusVal})</div>`;
    } else if (info.didWin === false) {
      streakHtml = `<div style="margin-top:2px; font-size:11px; font-weight:800; color:#94a3b8;">連勝リセット</div>`;
    }

    banner.innerHTML = `
      <div style="background:rgba(15,23,42,0.95); border:2.5px solid ${border}; border-radius:18px; padding:12px 24px; box-shadow:0 10px 30px rgba(0,0,0,0.65); display:inline-flex; flex-direction:column; align-items:center; gap:4px;">
        <div style="font-size:12px; font-weight:800; color:#94a3b8;">${info.charName} トロフィー</div>
        <div style="font-size:26px; font-weight:900; color:${color}; text-shadow:0 2px 8px rgba(0,0,0,0.6);">🏆 ${info.newTotal} <span style="font-size:20px;">(${deltaStr})</span></div>
        ${streakHtml}
      </div>
    `;
    banner.style.display = "block";
    banner.style.opacity = "1";

    setTimeout(() => {
      if (banner) banner.style.opacity = "0";
      setTimeout(() => {
        if (banner) banner.style.display = "none";
      }, 350);
    }, 6500);
  }

  function injectTrophiesIntoRosterCards() {
    if (typeof BRAWLER_ROSTER === "undefined" || !Array.isArray(BRAWLER_ROSTER)) return;
    ensureAllRosterEntries();

    const allEls = document.querySelectorAll("button, [data-brawler], [data-char], [data-id], .cursor-pointer, [class*='grid'] > div, [class*='brawler'], [class*='roster'] > div");
    for (const el of allEls) {
      if (el.id === "coopCleanLeaveBtn" || el.closest("#coopCleanFloatControls") || el.closest("#playerProfileModal") || el.id === "openMyProfileBtn") continue;
      if (el.offsetParent === null) continue;

      const attrId = (el.getAttribute("data-brawler") || el.getAttribute("data-char") || el.getAttribute("data-id") || "").toLowerCase();
      const clone = el.cloneNode(true);
      clone.querySelectorAll(".brawler-card-trophy-badge").forEach((n) => n.remove());
      const cleanText = (clone.textContent || "").trim();
      if (!cleanText || cleanText.length > 90) continue;

      let matched = null;
      for (const b of BRAWLER_ROSTER) {
        if (
          (attrId && attrId === b.id.toLowerCase()) ||
          cleanText.includes(b.name) ||
          cleanText.toUpperCase().includes(b.id.toUpperCase())
        ) {
          const otherMatch = BRAWLER_ROSTER.some((other) => other.id !== b.id && cleanText.includes(other.name));
          if (!otherMatch) {
            matched = b;
            break;
          }
        }
      }
      if (!matched) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width < 48 || rect.height < 48 || rect.height > 340) continue;
      if (el.parentElement && el.parentElement.querySelector(":scope > .brawler-card-trophy-badge")) continue;

      if (getComputedStyle(el).position === "static") {
        el.style.position = "relative";
      }

      let tag = el.querySelector(":scope > .brawler-card-trophy-badge");
      if (!tag) {
        tag = document.createElement("div");
        tag.className = "brawler-card-trophy-badge";
        tag.style.cssText = [
          "position:absolute",
          "top:5px",
          "right:5px",
          "background:rgba(15,23,42,0.92)",
          "border:1.5px solid #f59e0b",
          "color:#fbbf24",
          "font-weight:900",
          "font-size:11px",
          "line-height:1.2",
          "padding:2px 7px",
          "border-radius:999px",
          "box-shadow:0 2px 6px rgba(0,0,0,0.5)",
          "pointer-events:none",
          "z-index:10"
        ].join(";");
        el.appendChild(tag);
      }

      const realVal = Number(trophyMap[matched.id]) || 0;
      const nextText = `🏆 ${realVal}`;
      if (tag.textContent !== nextText) {
        tag.textContent = nextText;
      }
    }
  }

  setInterval(() => {
    checkMatchResultAndAwardTrophy();
    injectTrophiesIntoRosterCards();
  }, 150);

  document.addEventListener("click", () => {
    setTimeout(() => {
      injectTrophiesIntoRosterCards();
    }, 40);
  }, true);
})();

// ============================================================================
// 9. プロフィール機能（アカウントUID別完全分離 ＋ ドット絵アイコン選択 ＋ 管理者称号）
// ============================================================================
(function installPlayerProfileSystem() {
  if (window._playerProfileSystemInstalled) return;
  window._playerProfileSystemInstalled = true;

  const BASE_EQUIPPED_KEY = "shadowBrawl_equippedTitleCharId_v2";
  const BASE_ICON_KEY = "shadowBrawl_profileIconId_v2";
  const ADMIN_ACCOUNT_NAME = "あるぱか";
  const ADMIN_SPECIAL_ID = "__admin_code_ship_brawl__";
  const ADMIN_SPECIAL_TITLE = "Code. Ship. Brawl!";

  let profileUid = null;
  let equippedTitleCharId = "";
  let equippedIconId = "default_sword";
  let cachedServerAccountName = "";

  function getTitleKey(uid) {
    return uid ? `${BASE_EQUIPPED_KEY}_${uid}` : `${BASE_EQUIPPED_KEY}_guest`;
  }
  function getIconKey(uid) {
    return uid ? `${BASE_ICON_KEY}_${uid}` : `${BASE_ICON_KEY}_guest`;
  }

  // ドット絵アイコン定義（10x10 SVG・本家風の濃い黒枠＋ビビッド配色）
  const PROFILE_ICONS = [
    {
      id: "default_sword",
      name: "アビスソード",
      bg: "linear-gradient(180deg,#2fb6ff,#0d6fc9)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="7" y="1" width="2" height="2" fill="#e2e8f0"/>
        <rect x="6" y="2" width="2" height="2" fill="#f8fafc"/>
        <rect x="5" y="3" width="2" height="2" fill="#cbd5e1"/>
        <rect x="4" y="4" width="2" height="2" fill="#94a3b8"/>
        <rect x="2" y="4" width="2" height="1" fill="#facc15"/>
        <rect x="5" y="7" width="1" height="2" fill="#facc15"/>
        <rect x="3" y="5" width="2" height="2" fill="#ca8a04"/>
        <rect x="2" y="7" width="2" height="2" fill="#78350f"/>
      </svg>`
    },
    {
      id: "blaze",
      name: "ブレイズ",
      bg: "linear-gradient(180deg,#fb923c,#dc2626)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="4" y="1" width="2" height="2" fill="#fef08a"/>
        <rect x="3" y="3" width="4" height="2" fill="#f97316"/>
        <rect x="2" y="5" width="6" height="3" fill="#ef4444"/>
        <rect x="3" y="8" width="4" height="1" fill="#b91c1c"/>
        <rect x="4" y="5" width="2" height="2" fill="#fde047"/>
      </svg>`
    },
    {
      id: "frost",
      name: "フロスト",
      bg: "linear-gradient(180deg,#67e8f9,#0284c7)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="4" y="1" width="2" height="8" fill="#e0f2fe"/>
        <rect x="1" y="4" width="8" height="2" fill="#e0f2fe"/>
        <rect x="2" y="2" width="2" height="2" fill="#7dd3fc"/>
        <rect x="6" y="2" width="2" height="2" fill="#7dd3fc"/>
        <rect x="2" y="6" width="2" height="2" fill="#7dd3fc"/>
        <rect x="6" y="6" width="2" height="2" fill="#7dd3fc"/>
        <rect x="4" y="4" width="2" height="2" fill="#38bdf8"/>
      </svg>`
    },
    {
      id: "titan",
      name: "タイタン",
      bg: "linear-gradient(180deg,#94a3b8,#334155)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="2" y="1" width="6" height="2" fill="#cbd5e1"/>
        <rect x="1" y="3" width="8" height="4" fill="#64748b"/>
        <rect x="2" y="7" width="6" height="2" fill="#475569"/>
        <rect x="3" y="4" width="4" height="1" fill="#38bdf8"/>
        <rect x="4" y="2" width="2" height="1" fill="#facc15"/>
      </svg>`
    },
    {
      id: "viper",
      name: "ヴァイパー",
      bg: "linear-gradient(180deg,#f472b6,#9333ea)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="4" y="1" width="2" height="2" fill="#fde047"/>
        <rect x="3" y="3" width="4" height="2" fill="#fde047"/>
        <rect x="1" y="4" width="8" height="2" fill="#facc15"/>
        <rect x="3" y="6" width="4" height="2" fill="#eab308"/>
        <rect x="2" y="8" width="2" height="1" fill="#ca8a04"/>
        <rect x="6" y="8" width="2" height="1" fill="#ca8a04"/>
      </svg>`
    },
    {
      id: "gem_crown",
      name: "クラウン",
      bg: "linear-gradient(180deg,#fde047,#ca8a04)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="1" y="3" width="2" height="4" fill="#fef08a"/>
        <rect x="4" y="1" width="2" height="6" fill="#fef08a"/>
        <rect x="7" y="3" width="2" height="4" fill="#fef08a"/>
        <rect x="1" y="6" width="8" height="3" fill="#eab308"/>
        <rect x="4" y="7" width="2" height="1" fill="#38bdf8"/>
      </svg>`
    },
    {
      id: "skull",
      name: "ノックアウト",
      bg: "linear-gradient(180deg,#a855f7,#4c1d95)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="2" y="1" width="6" height="5" fill="#f8fafc"/>
        <rect x="1" y="2" width="8" height="3" fill="#f8fafc"/>
        <rect x="3" y="6" width="4" height="2" fill="#e2e8f0"/>
        <rect x="2" y="3" width="2" height="2" fill="#090d16"/>
        <rect x="6" y="3" width="2" height="2" fill="#090d16"/>
        <rect x="4" y="5" width="2" height="1" fill="#090d16"/>
      </svg>`
    },
    {
      id: "diamond",
      name: "ダイヤ",
      bg: "linear-gradient(180deg,#c084fc,#6d28d9)",
      svg: `<svg viewBox="0 0 10 10" width="38" height="38" shape-rendering="crispEdges" style="image-rendering:pixelated;">
        <rect x="4" y="1" width="2" height="1" fill="#f5d0fe"/>
        <rect x="3" y="2" width="4" height="2" fill="#e879f9"/>
        <rect x="2" y="4" width="6" height="2" fill="#c026d3"/>
        <rect x="3" y="6" width="4" height="2" fill="#a21caf"/>
        <rect x="4" y="8" width="2" height="1" fill="#701a75"/>
      </svg>`
    }
  ];

  function getIconDef(iconId) {
    return PROFILE_ICONS.find(i => i.id === iconId) || PROFILE_ICONS[0];
  }

  window._onAccountChangedForProfile = function(nextUid) {
    profileUid = nextUid;
    equippedTitleCharId = "";
    equippedIconId = "default_sword";
    cachedServerAccountName = "";
    if (typeof playerStats !== "undefined" && playerStats) {
      playerStats.catchphrase = "";
    }
    try {
      equippedTitleCharId = localStorage.getItem(getTitleKey(nextUid)) || "";
      equippedIconId = localStorage.getItem(getIconKey(nextUid)) || "default_sword";
    } catch (e) {
      equippedTitleCharId = "";
      equippedIconId = "default_sword";
    }
    updateProfileButtonBadge();
  };

  function ensureSpecialTitleStyles() {
    if (document.getElementById("adminSpecialTitleStyle")) return;
    const style = document.createElement("style");
    style.id = "adminSpecialTitleStyle";
    style.textContent = `
      @keyframes adminTitleShimmer {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      .admin-special-title-text {
        background: linear-gradient(90deg, #ff6b6b, #ffd93d, #6bcb77, #4d96ff, #c77dff, #ff6b6b);
        background-size: 300% 300%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent !important;
        animation: adminTitleShimmer 3.2s ease infinite;
        text-shadow: 0 0 12px rgba(255, 217, 61, 0.35);
        font-weight: 900;
      }
      .ppm-bs-bg {
        background-color: #2f23a8;
        background-image:
          radial-gradient(circle at 20% 20%, rgba(124,58,237,0.45), transparent 55%),
          radial-gradient(circle at 80% 80%, rgba(37,99,235,0.45), transparent 55%),
          repeating-linear-gradient(-35deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 26px, transparent 26px, transparent 62px);
      }
      .ppm-outline-sm {
        text-shadow:
          -1.5px -1.5px 0 #090d16,
           1.5px -1.5px 0 #090d16,
          -1.5px  1.5px 0 #090d16,
           1.5px  1.5px 0 #090d16,
           0px    2px   0 #090d16;
      }
    `;
    document.head.appendChild(style);
  }
  ensureSpecialTitleStyles();

  const BRAWLER_TITLES = [
    { keys: ["blaze"], name: "ブレイズ", title: "灼熱の実力者" },
    { keys: ["viper"], name: "ヴァイパー", title: "超銀河系アイドル" },
    { keys: ["titan"], name: "タイタン", title: "不滅の兵器" },
    { keys: ["saital", "mikoto"], name: "サイタル", title: "光の魔道士" },
    { keys: ["eric", "erik"], name: "エリック", title: "音なき暗殺者" },
    { keys: ["frost"], name: "フロスト", title: "永久凍土の覇者" },
    { keys: ["pom", "pom_lil", "pomandlil", "pom&lil"], name: "ポム&リル", title: "邪悪な道化師" },
    { keys: ["centaur", "centaurus", "kentauros"], name: "ケンタウロス", title: "迷宮の斧使い" },
    { keys: ["rearn", "lean", "leahn", "raen"], name: "レアーン", title: "糸に踊る者" },
    { keys: ["forever"], name: "フォーエバー", title: "誇り高き一指し" },
    { keys: ["magnarts"], name: "マグナーツ", title: "反発" }
  ];

  function isAdminTestUser(name) {
    const s = String(name || "").trim();
    return s === ADMIN_ACCOUNT_NAME || s.includes(ADMIN_ACCOUNT_NAME);
  }

  function getCurrentMyName() {
    if (cachedServerAccountName) return cachedServerAccountName;
    if (typeof playerStats !== "undefined" && playerStats) {
      if (playerStats.username) return String(playerStats.username).trim();
      if (playerStats.name) return String(playerStats.name).trim();
    }
    if (typeof currentUserData !== "undefined" && currentUserData) {
      if (currentUserData.username) return String(currentUserData.username).trim();
      if (currentUserData.name) return String(currentUserData.name).trim();
    }
    if (typeof coopAuth !== "undefined" && coopAuth && coopAuth.currentUser) {
      if (coopAuth.currentUser.displayName) return String(coopAuth.currentUser.displayName).trim();
      if (coopAuth.currentUser.email) {
        const prefix = coopAuth.currentUser.email.split("@")[0];
        if (prefix) return decodeURIComponent(prefix);
      }
    }
    const homeEl = document.getElementById("homeScreen") || document.body;
    if (homeEl && homeEl.textContent && homeEl.textContent.includes(ADMIN_ACCOUNT_NAME)) {
      return ADMIN_ACCOUNT_NAME;
    }
    return "プレイヤー";
  }

  function getTitleEntriesWithCurrentTrophies(trophyDict, accountName = "") {
    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) ? BRAWLER_ROSTER : [];
    const list = [];

    if (isAdminTestUser(accountName)) {
      list.push({
        id: ADMIN_SPECIAL_ID,
        fallbackKey: ADMIN_SPECIAL_ID,
        name: "ADMIN SPECIAL",
        title: ADMIN_SPECIAL_TITLE,
        trophy: 500,
        unlocked: true,
        isSpecial: true
      });
    }

    BRAWLER_TITLES.forEach((item, idx) => {
      let matchedId = item.keys[0];
      let displayName = item.name;

      for (const b of roster) {
        const bIdLow = String(b.id || "").toLowerCase();
        const bName = String(b.name || "");
        if (item.keys.includes(bIdLow) || bName.includes(item.name) || item.name.includes(bName)) {
          matchedId = b.id;
          displayName = b.name || item.name;
          break;
        }
      }

      const trophy = Number(trophyDict && trophyDict[matchedId]) || 0;
      list.push({
        id: matchedId,
        fallbackKey: `title_${idx}`,
        name: displayName,
        title: item.title,
        trophy: trophy,
        unlocked: trophy >= 500,
        isSpecial: false
      });
    });

    return list;
  }

  function resolveActiveCatchphraseInfo(charId, trophyDict, accountName = "") {
    if (isAdminTestUser(accountName) && (!charId || charId === ADMIN_SPECIAL_ID)) {
      return { id: ADMIN_SPECIAL_ID, title: ADMIN_SPECIAL_TITLE, isSpecial: true };
    }
    if (!charId) return null;

    const list = getTitleEntriesWithCurrentTrophies(trophyDict, accountName);
    const found = list.find(
      (e) => e.id === charId || e.fallbackKey === charId || String(e.id).toLowerCase() === String(charId).toLowerCase()
    );
    if (found && found.unlocked) {
      return { id: found.id, title: found.title, isSpecial: !!found.isSpecial };
    }
    return null;
  }

  window._restoreEquippedTitleFromServer = async function(serverUserData, mergedTrophyDict, uid) {
    profileUid = uid;
    const serverName = (serverUserData && (serverUserData.username || serverUserData.name)) || "";
    if (serverName) cachedServerAccountName = String(serverName).trim();

    if (serverUserData && serverUserData.profileIconId) {
      equippedIconId = serverUserData.profileIconId;
      try { localStorage.setItem(getIconKey(uid), equippedIconId); } catch (e) {}
    } else {
      try { equippedIconId = localStorage.getItem(getIconKey(uid)) || equippedIconId; } catch (e) {}
    }

    const effectiveName = cachedServerAccountName || getCurrentMyName();
    const serverEquipped = (serverUserData && typeof serverUserData.equippedTitleCharId === "string")
      ? serverUserData.equippedTitleCharId
      : "";

    let candidateId = serverEquipped;
    if (isAdminTestUser(effectiveName) && !candidateId) {
      candidateId = ADMIN_SPECIAL_ID;
    }

    const resolved = resolveActiveCatchphraseInfo(candidateId, mergedTrophyDict, effectiveName);
    equippedTitleCharId = resolved ? resolved.id : "";
    try { localStorage.setItem(getTitleKey(uid), equippedTitleCharId); } catch (e) {}

    if (typeof playerStats !== "undefined" && playerStats) {
      playerStats.catchphrase = resolved ? resolved.title : "";
    }

    if (resolved && resolved.id !== serverEquipped) {
      await equipCatchphraseByCharId(resolved.id, true);
    }
    updateProfileButtonBadge();
  };

  async function equipProfileIconById(iconId) {
    const def = getIconDef(iconId);
    equippedIconId = def.id;
    const uid = (typeof coopAuth !== "undefined" && coopAuth.currentUser) ? coopAuth.currentUser.uid : profileUid;

    try {
      localStorage.setItem(getIconKey(uid), equippedIconId);
    } catch (e) {}

    try {
      if (typeof coopDb !== "undefined" && typeof coopAuth !== "undefined" && coopAuth.currentUser) {
        const userRef = coopDoc(coopDb, "users", coopAuth.currentUser.uid);
        const payload = { profileIconId: equippedIconId, updatedAt: Date.now() };
        if (typeof coopSetDoc === "function") {
          await coopSetDoc(userRef, payload, { merge: true });
        } else {
          await coopUpdateDoc(userRef, payload);
        }
      }
    } catch (e) {}

    updateProfileButtonBadge();
    renderProfileIconPreview();
  }

  async function equipCatchphraseByCharId(charId, skipLocalCheck = false) {
    const myName = getCurrentMyName();
    const myTrophies = typeof window.getAllBrawlerTrophies === "function" ? window.getAllBrawlerTrophies() : {};
    const resolved = skipLocalCheck && charId
      ? resolveActiveCatchphraseInfo(charId, myTrophies, myName) || { id: charId, title: charId === ADMIN_SPECIAL_ID ? ADMIN_SPECIAL_TITLE : "", isSpecial: charId === ADMIN_SPECIAL_ID }
      : resolveActiveCatchphraseInfo(charId, myTrophies, myName);

    equippedTitleCharId = resolved ? resolved.id : "";
    const validTitle = resolved ? resolved.title : "";
    const uid = (typeof coopAuth !== "undefined" && coopAuth.currentUser) ? coopAuth.currentUser.uid : profileUid;

    try {
      localStorage.setItem(getTitleKey(uid), equippedTitleCharId);
    } catch (e) {}

    if (typeof playerStats !== "undefined" && playerStats) {
      playerStats.catchphrase = validTitle;
    }

    try {
      if (typeof coopDb !== "undefined" && typeof coopAuth !== "undefined" && coopAuth.currentUser) {
        const userRef = coopDoc(coopDb, "users", coopAuth.currentUser.uid);
        const payload = {
          equippedTitleCharId: equippedTitleCharId,
          catchphrase: validTitle,
          profileIconId: equippedIconId,
          totalTrophies: typeof window.getTotalBrawlerTrophies === "function" ? window.getTotalBrawlerTrophies() : 0,
          brawlerTrophies: myTrophies,
          updatedAt: Date.now()
        };
        if (typeof coopSetDoc === "function") {
          await coopSetDoc(userRef, payload, { merge: true });
        } else {
          await coopUpdateDoc(userRef, payload);
        }
      }
    } catch (e) {}
    updateProfileButtonBadge();
  }

  function renderProfileIconPreview() {
    const def = getIconDef(equippedIconId);
    const bigSlot = document.getElementById("ppmAvatarSlot");
    if (bigSlot) {
      bigSlot.style.background = def.bg;
      bigSlot.innerHTML = def.svg;
    }
    const btnIcon = document.getElementById("profileBtnIconBox");
    if (btnIcon) {
      btnIcon.style.background = def.bg;
      btnIcon.innerHTML = def.svg.replace(/width="38" height="38"/g, 'width="24" height="24"');
    }
  }

  function ensureProfileTriggerButton() {
    let btn = document.getElementById("openMyProfileBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "openMyProfileBtn";
      btn.type = "button";
      btn.style.cssText = [
        "position:fixed",
        "top:12px",
        "right:14px",
        "z-index:9998",
        "display:flex",
        "align-items:center",
        "gap:8px",
        "background:rgba(15,23,42,0.92)",
        "border:2px solid #38bdf8",
        "border-radius:14px",
        "padding:5px 12px 5px 6px",
        "color:#f8fafc",
        "font-weight:900",
        "font-size:12px",
        "box-shadow:0 4px 14px rgba(0,0,0,0.5)",
        "cursor:pointer",
        "backdrop-filter:blur(6px)"
      ].join(";");
      btn.innerHTML = `
        <div id="profileBtnIconBox" style="width:30px; height:30px; border:2px solid #090d16; border-radius:7px; display:flex; align-items:center; justify-content:center; flex-shrink:0;"></div>
        <div style="display:flex; flex-direction:column; align-items:flex-start; line-height:1.2;">
          <span id="profileBtnName" style="font-size:12px; color:#f8fafc;">プロフィール</span>
          <span id="profileBtnPhrase" style="font-size:10px; color:#94a3b8; max-width:140px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">称号なし</span>
        </div>
      `;
      btn.onclick = () => window.openPlayerProfileModal(null);
      document.body.appendChild(btn);
    } else {
      btn.style.left = "auto";
      btn.style.right = "14px";
      btn.style.top = "12px";
    }
    return btn;
  }

  function updateProfileButtonBadge() {
    const btn = ensureProfileTriggerButton();
    const isPlaying = typeof gameState !== "undefined" && (gameState.status === "playing" || gameState.status === "intro");
    const authScreen = document.getElementById("authScreen");
    const isAuthVisible = authScreen && !authScreen.classList.contains("hidden") && authScreen.style.display !== "none";

    if (isPlaying || isAuthVisible) {
      btn.style.display = "none";
      return;
    }
    btn.style.display = "flex";

    renderProfileIconPreview();

    const myName = getCurrentMyName();
    const myTrophies = typeof window.getAllBrawlerTrophies === "function" ? window.getAllBrawlerTrophies() : {};

    if (isAdminTestUser(myName) && !equippedTitleCharId) {
      equippedTitleCharId = ADMIN_SPECIAL_ID;
      try { localStorage.setItem(getTitleKey(profileUid), ADMIN_SPECIAL_ID); } catch (e) {}
      equipCatchphraseByCharId(ADMIN_SPECIAL_ID, true);
    }

    const activeInfo = resolveActiveCatchphraseInfo(equippedTitleCharId, myTrophies, myName);

    const nameEl = document.getElementById("profileBtnName");
    const phraseEl = document.getElementById("profileBtnPhrase");
    if (nameEl && nameEl.textContent !== myName) nameEl.textContent = myName;

    if (phraseEl) {
      if (activeInfo && activeInfo.isSpecial) {
        const sText = `✦ ${activeInfo.title}`;
        if (phraseEl.textContent !== sText) phraseEl.textContent = sText;
        phraseEl.classList.add("admin-special-title-text");
        btn.style.borderColor = "#ffd93d";
      } else if (activeInfo) {
        const pText = `「${activeInfo.title}」`;
        if (phraseEl.textContent !== pText) phraseEl.textContent = pText;
        phraseEl.classList.remove("admin-special-title-text");
        phraseEl.style.color = "#fbbf24";
        btn.style.borderColor = "#38bdf8";
      } else {
        const nText = "称号なし（500🏆で解放）";
        if (phraseEl.textContent !== nText) phraseEl.textContent = nText;
        phraseEl.classList.remove("admin-special-title-text");
        phraseEl.style.color = "#94a3b8";
        btn.style.borderColor = "#38bdf8";
      }
    }
  }

// ドット絵の歯車アイコン（12x12）を描画するヘルパー
  function drawPixelGearIcon(canvas, pixelSize = 2) {
    if (!canvas) return;
    const palette = {
      ".": null,
      "G": "#facc15",
      "D": "#ca8a04",
      "C": "#1e1b2e"
    };
    const grid = [
      "....GGGG....",
      ".G..GGGG..G.",
      ".GGGGGGGGGG.",
      "..GGCCCCGG..",
      "GGGCC..CCGGG",
      "GGGC....CGGG",
      "GGGC....CGGG",
      "GGGCC..CCGGG",
      "..GGDDDDGG..",
      ".DDDDDDDDDD.",
      ".D..DDDD..D.",
      "....DDDD...."
    ];
    canvas.width = grid[0].length * pixelSize;
    canvas.height = grid.length * pixelSize;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const col = palette[grid[r][c]];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(c * pixelSize, r * pixelSize, pixelSize, pixelSize);
        }
      }
    }
  }

  // ① ドット絵アイコン描画ヘルパー（背景色 ic.bg・キャラSVG・滲み防止に完全対応）
  function renderAnyPixelIconToCanvas(canvas, iconId, size = 56) {
    if (!canvas) return;
    if (typeof window.renderAnyPixelIconToCanvas === "function" && window.renderAnyPixelIconToCanvas !== renderAnyPixelIconToCanvas) {
      return window.renderAnyPixelIconToCanvas(canvas, iconId, size);
    }

    const list = (typeof window.getAllPixelIconsList === "function") ? window.getAllPixelIconsList() : [];
    const targetId = String(iconId || "").trim();
    const ic = list.find((item) => String(item.id || "").trim() === targetId);
    if (!ic) return;

    const bgColor = ic.bg || ic.background || "#0f172a";
    canvas.style.background = bgColor;
    canvas.style.imageRendering = "pixelated";

    // エンブレムアイコン（12x12原寸描画で滲みを防止）
    if (ic.grid && ic.palette) {
      const rows = ic.grid.length;
      const cols = ic.grid[0].length;
      canvas.width = cols;
      canvas.height = rows;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, cols, rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ch = ic.grid[r][c];
          const color = ic.palette[ch];
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(c, r, 1, 1);
          }
        }
      }
      return;
    }

    // キャラクター限定アイコン（data URI で SVG を描画）
    const portraitFn = (typeof window.buildPixelPortraitSvg === "function")
      ? window.buildPixelPortraitSvg
      : ((typeof buildPixelPortraitSvg === "function") ? buildPixelPortraitSvg : null);

    if (ic.charId && portraitFn) {
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, size, size);

      let svgStr = portraitFn(ic.charId);
      if (svgStr && !svgStr.includes("xmlns=")) {
        svgStr = svgStr.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const img = new Image();
      img.onload = function() {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, size, size);
        if (ic.isNeonOutline) {
          ctx.shadowColor = ic.neonColor || "#38bdf8";
          ctx.shadowBlur = 6;
        }
        ctx.drawImage(img, 0, 0, size, size);
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgStr);
    }
  }

  // ② プロフィール画面のアイコン表示（選択画面と同じ renderAnyPixelIconToCanvas を使用）
  function renderProfileIconPreview() {
    const equippedId =
      window._forcedEquippedIconId ||
      ((typeof getEquippedPixelIcon === "function") ? getEquippedPixelIcon() : (typeof equippedIconId !== "undefined" ? equippedIconId : ""));

    // playerProfileModal 側のスロット
    const bigSlot = document.getElementById("ppmAvatarSlot");
    if (bigSlot) {
      if (equippedId) {
        bigSlot.innerHTML = `<canvas id="ppmAvatarCanvas" width="56" height="56" style="width:100%; height:100%; image-rendering:pixelated; display:block;"></canvas>`;
        renderAnyPixelIconToCanvas(document.getElementById("ppmAvatarCanvas"), equippedId, 56);
      } else if (typeof getIconDef === "function") {
        const def = getIconDef(equippedId);
        bigSlot.style.background = def.bg;
        bigSlot.innerHTML = def.svg;
      }
    }

    // 右上のミニバッジ
    const btnIcon = document.getElementById("profileBtnIconBox");
    if (btnIcon) {
      if (equippedId) {
        btnIcon.innerHTML = `<canvas id="profileBtnIconCanvas" width="26" height="26" style="width:100%; height:100%; image-rendering:pixelated; display:block;"></canvas>`;
        renderAnyPixelIconToCanvas(document.getElementById("profileBtnIconCanvas"), equippedId, 26);
      } else if (typeof getIconDef === "function") {
        const def = getIconDef(equippedId);
        btnIcon.style.background = def.bg;
        btnIcon.innerHTML = def.svg.replace(/width="38" height="38"/g, 'width="24" height="24"');
      }
    }

    // bsCustomProfileOverlay 右上のアイコン枠（新しいIDに直接描画）
    const bannerCanvas = document.getElementById("bsProfileCustomIconCanvas");
    if (bannerCanvas && equippedId) {
      renderAnyPixelIconToCanvas(bannerCanvas, equippedId, 40);
    }
  }

  // ③ アイコン選択グリッド（重複を1本化し、背景色と renderAnyPixelIconToCanvas で統一）
  function renderProfileIconGrid() {
    const gridEl = document.getElementById("ppmIconGrid");
    if (!gridEl) return;

    const hasSystem10 = (typeof window.getAllPixelIconsList === "function");
    const equippedId =
      window._forcedEquippedIconId ||
      ((typeof getEquippedPixelIcon === "function") ? getEquippedPixelIcon() : (typeof equippedIconId !== "undefined" ? equippedIconId : ""));

    if (hasSystem10) {
      const list = window.getAllPixelIconsList();
      gridEl.innerHTML = list.map((ic) => {
        const selected = ic.id === equippedId;
        const bgColor = ic.bg || ic.background || "#0f172a";
        return `
          <button type="button" data-pick-icon="${ic.id}" style="
            display:flex; flex-direction:column; align-items:center; gap:4px;
            background:${selected ? "linear-gradient(180deg,#fde047,#d97706)" : "linear-gradient(180deg,#2fb6ff,#0d6fc9)"};
            border:3px solid ${selected ? "#fef08a" : "#090d16"};
            box-shadow:0 3px 0 #090d16;
            border-radius:10px;
            padding:6px 4px;
            cursor:pointer;
          ">
            <canvas data-preview-icon="${ic.id}" width="44" height="44" style="width:44px; height:44px; border:2px solid #090d16; border-radius:6px; image-rendering:pixelated; background:${bgColor};"></canvas>
            <span class="ppm-outline-sm" style="font-size:10px; font-weight:900; color:#fff;">${ic.name || ic.id}</span>
            ${selected ? `<span style="font-size:9px; font-weight:900; background:#16a34a; color:#fff; border:1.5px solid #090d16; border-radius:4px; padding:0 5px;">選択中</span>` : ""}
          </button>
        `;
      }).join("");

      gridEl.querySelectorAll("canvas[data-preview-icon]").forEach(c => {
        renderAnyPixelIconToCanvas(c, c.getAttribute("data-preview-icon"), 44);
      });
    } else if (typeof PROFILE_ICONS !== "undefined") {
      gridEl.innerHTML = PROFILE_ICONS.map((ic) => {
        const selected = ic.id === equippedId;
        return `
          <button type="button" data-pick-icon="${ic.id}" style="
            display:flex; flex-direction:column; align-items:center; gap:4px;
            background:${selected ? "linear-gradient(180deg,#fde047,#d97706)" : "linear-gradient(180deg,#2fb6ff,#0d6fc9)"};
            border:3px solid ${selected ? "#fef08a" : "#090d16"};
            box-shadow:0 3px 0 #090d16;
            border-radius:10px;
            padding:6px 4px;
            cursor:pointer;
          ">
            <div style="width:46px; height:46px; background:${ic.bg}; border:2px solid #090d16; border-radius:6px; display:flex; align-items:center; justify-content:center;">
              ${ic.svg}
            </div>
            <span class="ppm-outline-sm" style="font-size:10px; font-weight:900; color:#fff;">${ic.name}</span>
            ${selected ? `<span style="font-size:9px; font-weight:900; background:#16a34a; color:#fff; border:1.5px solid #090d16; border-radius:4px; padding:0 5px;">選択中</span>` : ""}
          </button>
        `;
      }).join("");
    }

    gridEl.querySelectorAll("[data-pick-icon]").forEach(btn => {
      btn.onclick = async () => {
        const nextId = btn.getAttribute("data-pick-icon");
        window._forcedEquippedIconId = String(nextId || "").trim();
        if (typeof setEquippedPixelIcon === "function") {
          setEquippedPixelIcon(nextId);
        }
        if (typeof equipProfileIconById === "function") {
          await equipProfileIconById(nextId);
        }
        renderProfileIconPreview();
        renderProfileIconGrid();
      };
    });
  }

  // ④ プロフィールモーダル生成
  function ensureProfileModal() {
    let modal = document.getElementById("playerProfileModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "playerProfileModal";
      modal.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:10050",
        "display:none",
        "align-items:center",
        "justify-content:center",
        "background:rgba(2,6,23,0.82)",
        "backdrop-filter:blur(6px)",
        "padding:16px"
      ].join(";");

      modal.innerHTML = `
        <div class="ppm-bs-bg" style="width:100%; max-width:520px; max-height:90vh; overflow-y:auto; border:3px solid #090d16; box-shadow:0 8px 0 #090d16, 0 20px 50px rgba(0,0,0,0.75); border-radius:20px; padding:18px; color:#f8fafc;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div id="ppmHeaderTitle" class="ppm-outline-sm" style="font-size:19px; font-weight:900; color:#fff;">プロフィール</div>
            <button id="ppmCloseBtn" type="button" style="background:linear-gradient(180deg,#ef4444,#b91c1c); border:2.5px solid #090d16; box-shadow:0 3px 0 #090d16; color:#fff; font-weight:900; font-size:12px; padding:5px 14px; border-radius:8px; cursor:pointer;">閉じる</button>
          </div>

          <div id="ppmWideBanner" style="
            position:relative;
            width:100%;
            min-height:112px;
            background:linear-gradient(180deg,#2fb6ff 0%,#168be8 55%,#0d6fc9 100%);
            border:3px solid #090d16;
            border-radius:14px;
            box-shadow:0 5px 0 #090d16;
            padding:12px 14px;
            box-sizing:border-box;
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:12px;
            margin-bottom:12px;
          ">
            <button id="ppmEditGearBtn" type="button" title="称号・アイコンを変更" style="
              position:absolute;
              top:8px;
              left:8px;
              width:32px;
              height:32px;
              background:#1e1b2e;
              border:2.5px solid #facc15;
              border-radius:6px;
              box-shadow:2px 2px 0 #000;
              display:flex;
              align-items:center;
              justify-content:center;
              cursor:pointer;
              padding:0;
              z-index:2;
            ">
              <canvas id="ppmGearCanvas" style="width:20px; height:20px; image-rendering:pixelated;"></canvas>
            </button>

            <div style="display:flex; align-items:center; gap:12px; margin-left:32px;">
              <div id="ppmAvatarSlot" style="width:62px; height:62px; border:3px solid #090d16; box-shadow:0 3px 0 #090d16; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; overflow:hidden; background:#0f172a;"></div>
              <div style="font-size:11px; color:#f8fafc; font-family:monospace;">
                <div id="ppmPlayerUid" class="ppm-outline-sm">ID: ---</div>
                <div id="ppmStreakLine" class="ppm-outline-sm" style="font-weight:900; color:#fde047; margin-top:2px;"></div>
              </div>
            </div>

            <div style="text-align:right; background:rgba(9,13,22,0.5); border:2.5px solid #090d16; border-radius:10px; padding:6px 12px;">
              <div style="font-size:10px; font-weight:900; color:#fde047;">総トロフィー</div>
              <div id="ppmTotalTrophy" class="ppm-outline-sm" style="font-size:18px; font-weight:900; color:#fbbf24;">🏆 0</div>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:4px; margin-bottom:14px; padding:0 4px;">
            <div id="ppmPlayerName" class="ppm-outline-sm" style="font-size:22px; font-weight:900; color:#ffffff; letter-spacing:0.03em;">プレイヤー</div>
            <div id="ppmCatchphraseBox" style="display:inline-flex; align-items:center; gap:6px; width:fit-content; padding:4px 10px; background:rgba(9,13,22,0.65); border:2px solid #090d16; border-left:4px solid #fbbf24; border-radius:8px;">
              <span style="font-size:10px; font-weight:800; color:#cbd5e1;">称号</span>
              <span id="ppmCatchphraseDisplay" style="font-size:14px; font-weight:900; color:#fbbf24;">（なし）</span>
            </div>
          </div>

          <div id="ppmEditPanel" style="display:none; background:rgba(9,13,22,0.45); border:3px solid #090d16; border-radius:14px; padding:12px; margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <span class="ppm-outline-sm" style="font-size:13px; font-weight:900; color:#fde047;">アイコン変更</span>
            </div>
            <div id="ppmIconGrid" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:14px;"></div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span class="ppm-outline-sm" style="font-size:13px; font-weight:900; color:#fde047;">称号一覧（🏆500で解放）</span>
              <button id="ppmUnequipBtn" type="button" style="display:none; background:rgba(148,163,184,0.22); border:2px solid #090d16; color:#f8fafc; font-size:10px; font-weight:900; padding:2px 8px; border-radius:6px; cursor:pointer;">称号を外す</button>
            </div>
            <div id="ppmTitlesList" style="display:flex; flex-direction:column; gap:6px;"></div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
              <span class="ppm-outline-sm" style="font-size:13px; font-weight:900; color:#fff;">キャラクター別トロフィー</span>
              <span id="ppmBestCharBadge" class="ppm-outline-sm" style="font-size:11px; font-weight:900; color:#fde047;"></span>
            </div>
            <div id="ppmBrawlerGrid" style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;"></div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      drawPixelGearIcon(document.getElementById("ppmGearCanvas"), 2);

      document.getElementById("ppmEditGearBtn").onclick = () => {
        const panel = document.getElementById("ppmEditPanel");
        if (!panel) return;
        const willOpen = panel.style.display === "none";
        panel.style.display = willOpen ? "block" : "none";
        if (willOpen) renderProfileIconGrid();
      };

      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.style.display = "none";
      });
      document.getElementById("ppmCloseBtn").onclick = () => {
        modal.style.display = "none";
      };
      document.getElementById("ppmUnequipBtn").onclick = async () => {
        if (typeof equipCatchphraseByCharId === "function") await equipCatchphraseByCharId("");
        if (typeof window.openPlayerProfileModal === "function") window.openPlayerProfileModal(null);
      };
    }
    renderProfileIconPreview();
    renderProfileIconGrid();
    return modal;
  }

  function applyCatchphraseDisplayStyle(dispEl, boxEl, activeInfo, emptyText) {
    if (!dispEl) return;
    dispEl.classList.remove("admin-special-title-text");
    if (activeInfo && activeInfo.isSpecial) {
      dispEl.textContent = `✦ ${activeInfo.title} ✦`;
      dispEl.classList.add("admin-special-title-text");
      if (boxEl) {
        boxEl.style.borderLeftColor = "#ffd93d";
        boxEl.style.background = "linear-gradient(90deg, rgba(255,107,107,0.18), rgba(77,150,255,0.18), rgba(199,125,255,0.18))";
      }
    } else if (activeInfo) {
      dispEl.textContent = `「${activeInfo.title}」`;
      dispEl.style.color = "#fbbf24";
      if (boxEl) {
        boxEl.style.borderLeftColor = "#fbbf24";
        boxEl.style.background = "rgba(9,13,22,0.65)";
      }
    } else {
      dispEl.textContent = emptyText;
      dispEl.style.color = "#cbd5e1";
      if (boxEl) {
        boxEl.style.borderLeftColor = "#64748b";
        boxEl.style.background = "rgba(9,13,22,0.65)";
      }
    }
  }

  function renderProfileTitlesList(trophyDict, isSelf, activeCharId, accountName = "") {
    const listEl = document.getElementById("ppmTitlesList");
    const unequipBtn = document.getElementById("ppmUnequipBtn");
    if (!listEl) return;

    const entries = (typeof getTitleEntriesWithCurrentTrophies === "function")
      ? getTitleEntriesWithCurrentTrophies(trophyDict, accountName)
      : [];
    if (unequipBtn) {
      unequipBtn.style.display = (isSelf && activeCharId) ? "inline-block" : "none";
    }

    listEl.innerHTML = entries.map((item) => {
      const isEquipped = item.unlocked && (activeCharId === item.id || activeCharId === item.fallbackKey);
      const remain = Math.max(0, 500 - item.trophy);

      const borderCol = "#090d16";
      const bgCol = item.isSpecial
        ? "linear-gradient(90deg, rgba(255,107,107,0.28), rgba(77,150,255,0.28), rgba(199,125,255,0.28))"
        : (isEquipped ? "linear-gradient(180deg,#22c55e,#15803d)" : (item.unlocked ? "linear-gradient(180deg,#fde047,#d97706)" : "rgba(15,23,42,0.75)"));

      const titleClass = item.isSpecial ? "admin-special-title-text" : "ppm-outline-sm";
      const titleCol = item.isSpecial ? "" : (item.unlocked ? "#fff" : "#94a3b8");
      const subLabel = item.isSpecial ? "👑 管理者特別限定称号" : `${item.name}（🏆${item.trophy}/500）`;

      let actionBadge = "";
      if (isEquipped) {
        actionBadge = `<span style="background:#14532d; color:#86efac; border:2px solid #090d16; font-size:10px; font-weight:900; padding:2px 8px; border-radius:6px;">装備中</span>`;
      } else if (item.unlocked) {
        actionBadge = isSelf
          ? `<span style="background:#0ea5e9; color:#fff; border:2px solid #090d16; font-size:10px; font-weight:900; padding:2px 8px; border-radius:6px;">装備する</span>`
          : `<span style="color:#4ade80; font-size:10px; font-weight:800;">解放済</span>`;
      } else {
        actionBadge = `<span style="color:#94a3b8; font-size:10px; font-weight:800;">🔒 あと ${remain}🏆</span>`;
      }

      return `
        <div class="ppm-title-row" data-char-id="${item.id}" data-unlocked="${item.unlocked ? "1" : "0"}"
          style="display:flex; justify-content:space-between; align-items:center; background:${bgCol}; border:2.5px solid ${borderCol}; box-shadow:0 3px 0 #090d16; border-radius:10px; padding:7px 11px; cursor:${(isSelf && item.unlocked) ? "pointer" : "default"};">
          <div style="display:flex; flex-direction:column;">
            <span style="font-size:10px; font-weight:800; color:${item.isSpecial ? "#fde68a" : (item.unlocked ? "#090d16" : "#94a3b8")};">${subLabel}</span>
            <span class="${titleClass}" style="font-size:14px; font-weight:900; color:${titleCol};">「${item.title}」</span>
          </div>
          <div>${actionBadge}</div>
        </div>
      `;
    }).join("");

    if (isSelf) {
      listEl.querySelectorAll(".ppm-title-row").forEach((row) => {
        if (row.dataset.unlocked === "1") {
          row.onclick = async () => {
            if (typeof equipCatchphraseByCharId === "function") await equipCatchphraseByCharId(row.dataset.charId);
            if (typeof window.openPlayerProfileModal === "function") window.openPlayerProfileModal(null);
          };
        }
      });
    }
  }

  // ⑤ 本物のデータ・関数を最優先で継承するヘルパー
  function getProfileDisplayBrawlerId() {
    if (typeof window.getProfileDisplayBrawlerId === "function" && window.getProfileDisplayBrawlerId !== getProfileDisplayBrawlerId) {
      return window.getProfileDisplayBrawlerId();
    }
    try {
      return localStorage.getItem("bs_profile_display_brawler_id") || "blaze";
    } catch (e) {
      return "blaze";
    }
  }
  function setProfileDisplayBrawlerId(id) {
    if (typeof window.setProfileDisplayBrawlerId === "function" && window.setProfileDisplayBrawlerId !== setProfileDisplayBrawlerId) {
      return window.setProfileDisplayBrawlerId(id);
    }
    try {
      localStorage.setItem("bs_profile_display_brawler_id", String(id || "blaze"));
    } catch (e) {}
  }

  function getVisualTheme(brawler) {
    if (typeof window.getVisualTheme === "function" && window.getVisualTheme !== getVisualTheme) {
      return window.getVisualTheme(brawler);
    }
    const col = String(brawler?.themeColor || "amber").toLowerCase();
    const map = {
      amber:  { accent: "#f59e0b", glow: "rgba(245,158,11,0.45)", cardBg: "linear-gradient(135deg,#78350f,#451a03)" },
      blue:   { accent: "#3b82f6", glow: "rgba(59,130,246,0.45)", cardBg: "linear-gradient(135deg,#1e3a8a,#172554)" },
      cyan:   { accent: "#06b6d4", glow: "rgba(6,182,212,0.45)",  cardBg: "linear-gradient(135deg,#164e63,#083344)" },
      red:    { accent: "#ef4444", glow: "rgba(239,68,68,0.45)",  cardBg: "linear-gradient(135deg,#7f1d1d,#450a0a)" },
      green:  { accent: "#22c55e", glow: "rgba(34,197,94,0.45)",  cardBg: "linear-gradient(135deg,#14532d,#052e16)" },
      purple: { accent: "#a855f7", glow: "rgba(168,85,247,0.45)", cardBg: "linear-gradient(135deg,#581c87,#3b0764)" },
      pink:   { accent: "#ec4899", glow: "rgba(236,72,153,0.45)", cardBg: "linear-gradient(135deg,#831843,#500724)" }
    };
    return map[col] || map.amber;
  }

  function getSyncedTrophyMap() {
    if (typeof window.getSyncedTrophyMap === "function" && window.getSyncedTrophyMap !== getSyncedTrophyMap) {
      return window.getSyncedTrophyMap();
    }
    if (typeof trophyMap !== "undefined" && trophyMap && Object.keys(trophyMap).length) return trophyMap;
    if (window.trophyMap && Object.keys(window.trophyMap).length) return window.trophyMap;
    if (window.brawlerTrophies && Object.keys(window.brawlerTrophies).length) return window.brawlerTrophies;
    if (window.playerData?.trophies) return window.playerData.trophies;
    try {
      const keys = ["brawler_trophies", "bs_trophies", "brawlerTrophies", "trophyMap", "abyss_trophies"];
      for (const k of keys) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && Object.keys(parsed).length) return parsed;
        }
      }
    } catch (e) {}
    return {};
  }

  function getSyncedTotalTrophies() {
    if (typeof window.getSyncedTotalTrophies === "function" && window.getSyncedTotalTrophies !== getSyncedTotalTrophies) {
      return window.getSyncedTotalTrophies();
    }
    const m = getSyncedTrophyMap();
    return Object.values(m).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }

  function getAccountPlayerName() {
    if (typeof window.getAccountPlayerName === "function" && window.getAccountPlayerName !== getAccountPlayerName) {
      return window.getAccountPlayerName();
    }
    try {
      return window.currentPlayerName ||
             window.playerName ||
             window.playerData?.name ||
             localStorage.getItem("bs_player_name") ||
             localStorage.getItem("playerName") ||
             localStorage.getItem("userName") ||
             "プレイヤー";
    } catch (e) {
      return "プレイヤー";
    }
  }

  function getBrawlerMainSvgHtml(brawler) {
    if (typeof window.getBrawlerMainSvgHtml === "function" && window.getBrawlerMainSvgHtml !== getBrawlerMainSvgHtml) {
      return window.getBrawlerMainSvgHtml(brawler);
    }
    const portraitFn = (typeof window.buildPixelPortraitSvg === "function")
      ? window.buildPixelPortraitSvg
      : ((typeof buildPixelPortraitSvg === "function") ? buildPixelPortraitSvg : null);
    if (portraitFn && brawler?.id) {
      return `<div style="width:96px; height:96px;">${portraitFn(brawler.id)}</div>`;
    }
    return `<div style="width:72px; height:72px; border-radius:16px; background:rgba(255,255,255,0.12); display:flex; align-items:center; justify-content:center; font-size:36px;">⚔️</div>`;
  }

  // === renderCustomProfile 用の安全ヘルパーまとめ ===
  const ADMIN_EXCLUSIVE_TITLE = window.ADMIN_EXCLUSIVE_TITLE || "Code. Ship. Brawl!";

  function getProfileDisplayBrawlerId() {
    try {
      return localStorage.getItem("bs_profile_display_brawler_id") || "blaze";
    } catch (e) {
      return "blaze";
    }
  }
  function setProfileDisplayBrawlerId(id) {
    try {
      localStorage.setItem("bs_profile_display_brawler_id", String(id || "blaze"));
    } catch (e) {}
  }

  function getVisualTheme(brawler) {
    const col = String(brawler?.themeColor || "amber").toLowerCase();
    const map = {
      amber:  { accent: "#f59e0b", glow: "rgba(245,158,11,0.45)", cardBg: "linear-gradient(135deg,#78350f,#451a03)" },
      blue:   { accent: "#3b82f6", glow: "rgba(59,130,246,0.45)", cardBg: "linear-gradient(135deg,#1e3a8a,#172554)" },
      cyan:   { accent: "#06b6d4", glow: "rgba(6,182,212,0.45)",  cardBg: "linear-gradient(135deg,#164e63,#083344)" },
      red:    { accent: "#ef4444", glow: "rgba(239,68,68,0.45)",  cardBg: "linear-gradient(135deg,#7f1d1d,#450a0a)" },
      green:  { accent: "#22c55e", glow: "rgba(34,197,94,0.45)",  cardBg: "linear-gradient(135deg,#14532d,#052e16)" },
      purple: { accent: "#a855f7", glow: "rgba(168,85,247,0.45)", cardBg: "linear-gradient(135deg,#581c87,#3b0764)" },
      pink:   { accent: "#ec4899", glow: "rgba(236,72,153,0.45)", cardBg: "linear-gradient(135deg,#831843,#500724)" }
    };
    return map[col] || map.amber;
  }

  function getSyncedTrophyMap() {
    try {
      if (typeof trophyMap !== "undefined" && trophyMap) return trophyMap;
      if (window.trophyMap) return window.trophyMap;
      const raw = localStorage.getItem("brawler_trophies") || localStorage.getItem("bs_trophies");
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function getSyncedTotalTrophies() {
    const m = getSyncedTrophyMap();
    return Object.values(m).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }

  function getAccountPlayerName() {
    try {
      return localStorage.getItem("bs_player_name") ||
             localStorage.getItem("playerName") ||
             window.currentPlayerName ||
             "プレイヤー";
    } catch (e) {
      return "プレイヤー";
    }
  }

  function getEquippedTitle() {
    try {
      return localStorage.getItem("bs_equipped_title") || "";
    } catch (e) {
      return "";
    }
  }
  function setEquippedTitle(phrase) {
    try {
      localStorage.setItem("bs_equipped_title", String(phrase || ""));
    } catch (e) {}
  }

  function getBrawler500Title(brawler) {
    return brawler?.title || `${brawler?.name || "ファイター"}の達人`;
  }

  function getBrawlerMainSvgHtml(brawler) {
    if (typeof buildPixelPortraitSvg === "function" && brawler?.id) {
      return `<div style="width:96px; height:96px;">${buildPixelPortraitSvg(brawler.id)}</div>`;
    }
    return `<div style="width:72px; height:72px; border-radius:16px; background:rgba(255,255,255,0.12); display:flex; align-items:center; justify-content:center; font-size:36px;">⚔️</div>`;
  }
  
  function renderCustomProfile(overrideIconId = "") {
    const overlay = document.getElementById("bsCustomProfileOverlay");
    if (!overlay) return;

    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) ? BRAWLER_ROSTER : [];
    const showcaseId = getProfileDisplayBrawlerId();
    const showcaseBrawler = roster.find((b) => String(b.id).toLowerCase() === String(showcaseId).toLowerCase()) || roster[0] || { id: "blaze", name: "ブレイズ", themeColor: "amber" };
    const theme = getVisualTheme(showcaseBrawler);

    const allTrophies = getSyncedTrophyMap();
    const totalTrophies = getSyncedTotalTrophies();
    const accountName = getAccountPlayerName();
    const equippedPhrase = getEquippedTitle();

    if (overrideIconId) {
      window._forcedEquippedIconId = String(overrideIconId).trim();
    }

    if (!document.getElementById("selfProfShieldGridStyle")) {
      const st = document.createElement("style");
      st.id = "selfProfShieldGridStyle";
      st.textContent = `
        .bs-profile-split {
          position: relative;
          z-index: 10;
          flex: 1;
          min-height: 0;
          display: grid;
          grid-template-columns: 340px 1fr;
          gap: 14px;
          padding: 14px;
          box-sizing: border-box;
          overflow: hidden;
        }
        @media (max-width: 760px) {
          .bs-profile-split {
            grid-template-columns: 1fr;
            overflow-y: auto;
          }
        }
        .self-shield-grid {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 7px;
          padding-top: 26px;
        }
        .self-shield-card {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 5px 2px 6px;
          border-radius: 10px 10px 16px 16px;
          cursor: pointer;
          user-select: none;
          transition: transform 0.12s ease;
        }
        .self-shield-card:active {
          transform: scale(0.94);
        }
        .self-shield-speech {
          position: absolute;
          bottom: calc(100% + 6px);
          left: 50%;
          transform: translateX(-50%) translateY(4px);
          background: #0f172a;
          color: #ffffff;
          border: 1.5px solid #38bdf8;
          border-radius: 8px;
          padding: 4px 8px;
          font-size: 10px;
          font-weight: 900;
          line-height: 1.25;
          white-space: nowrap;
          text-align: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.75);
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.15s ease, transform 0.15s ease;
          z-index: 15;
        }
        .self-shield-speech::after {
          content: "";
          position: absolute;
          top: 100%;
          left: 50%;
          margin-left: -5px;
          border-width: 5px;
          border-style: solid;
          border-color: #38bdf8 transparent transparent transparent;
        }
        .self-shield-card.show-speech .self-shield-speech {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
      `;
      document.head.appendChild(st);
    }

    const getSelfShieldRankStyle = (trophy) => {
      const t = Number(trophy) || 0;
      if (t >= 500) {
        return {
          bg: "linear-gradient(180deg, rgba(88,28,135,0.65), rgba(59,7,100,0.92))",
          border: "#c084fc",
          glow: "0 0 10px rgba(192,132,252,0.5)",
          textColor: "#f3e8ff"
        };
      }
      if (t >= 300) {
        return {
          bg: "linear-gradient(180deg, rgba(161,98,7,0.55), rgba(113,63,18,0.92))",
          border: "#facc15",
          glow: "0 0 8px rgba(250,204,21,0.38)",
          textColor: "#fef08a"
        };
      }
      if (t >= 200) {
        return {
          bg: "linear-gradient(180deg, rgba(71,85,105,0.6), rgba(30,41,59,0.94))",
          border: "#cbd5e1",
          glow: "none",
          textColor: "#f1f5f9"
        };
      }
      if (t >= 100) {
        return {
          bg: "linear-gradient(180deg, rgba(154,52,18,0.58), rgba(67,20,7,0.94))",
          border: "#d97706",
          glow: "none",
          textColor: "#fed7aa"
        };
      }
      return {
        bg: "linear-gradient(180deg, rgba(92,64,51,0.65), rgba(45,30,22,0.95))",
        border: "#8d6e63",
        glow: "none",
        textColor: "#d7ccc8"
      };
    };

    overlay.innerHTML = `
      <div style="position:relative; z-index:40; display:flex; align-items:center; justify-content:space-between; padding:8px 16px; background:#090d16; border-bottom:2px solid rgba(251,191,36,0.35); flex-shrink:0;">
        <div style="display:flex; align-items:center; gap:10px;">
          <button id="bsProfileCloseBtn" type="button" style="background:linear-gradient(180deg,#334155,#0f172a); border:1.5px solid #94a3b8; color:#ffffff; font-weight:900; font-size:12px; padding:7px 14px; border-radius:10px; cursor:pointer;">
            ◀ 戻る
          </button>
          <span style="font-size:16px; font-weight:900; color:#ffffff;">プレイヤープロフィール</span>
        </div>

        <div style="background:rgba(245,158,11,0.18); border:1.5px solid #f59e0b; border-radius:10px; padding:4px 12px; font-size:13px; font-weight:900; color:#fbbf24;">
          🏆 総トロ: ${totalTrophies}
        </div>
      </div>

      <div class="bs-profile-split">
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:10px; background:radial-gradient(circle at 50% 45%, #1e293b 0%, #090d16 80%); border:2px solid ${theme.accent}; border-radius:22px; padding:14px; position:relative; z-index:30; overflow-y:auto; box-shadow:0 12px 32px rgba(0,0,0,0.65);">
          <div style="position:absolute; inset:0; background:${theme.cardBg}; opacity:0.28; pointer-events:none;"></div>

          <div style="position:relative; z-index:2; width:100%;">
            <div style="
              position:relative;
              width:100%;
              height:190px;
              background:radial-gradient(circle at 50% 55%, ${theme.glow}, rgba(15,23,42,0.95) 68%), linear-gradient(135deg, #2b1a4f 0%, #0f172a 100%);
              border:2.5px solid ${theme.accent};
              border-radius:18px;
              box-shadow:0 6px 0 rgba(0,0,0,0.55), inset 0 0 28px ${theme.glow};
              overflow:hidden;
              display:flex;
              flex-direction:column;
              align-items:center;
              justify-content:center;
              box-sizing:border-box;
            ">
              <button id="bsProfileGearBtn" type="button" title="アイコン・称号・キャラを変更" style="
                position:absolute;
                top:10px;
                left:10px;
                z-index:10;
                width:36px;
                height:36px;
                background:#1e1b2e;
                border:2.5px solid #facc15;
                border-radius:6px;
                box-shadow:2px 2px 0 #000;
                display:flex;
                align-items:center;
                justify-content:center;
                cursor:pointer;
                padding:0;
              ">
                <canvas id="bsProfileGearCanvas" style="width:24px; height:24px; image-rendering:pixelated;"></canvas>
              </button>

              <div style="position:absolute; top:10px; right:10px; z-index:8; width:40px; height:40px; border-radius:10px; overflow:hidden; border:2px solid ${theme.accent}; background:#0f172a; display:flex; align-items:center; justify-content:center; box-shadow:0 3px 10px rgba(0,0,0,0.6);">
                <canvas id="bsProfileCustomIconCanvas" width="40" height="40" style="display:block; width:100%; height:100%; border-radius:8px; image-rendering:pixelated;"></canvas>
              </div>

              <div style="position:relative; z-index:2; display:flex; flex-direction:column; align-items:center; justify-content:center; transform:scale(0.88); transform-origin:center center;">
                <div class="bs-spinning-hero" style="animation:none !important; transform:none !important; overflow:visible !important;">
                  ${getBrawlerMainSvgHtml(showcaseBrawler)}
                </div>
                <div style="width:120px; height:20px; margin-top:-10px; border-radius:999px; border:2px solid ${theme.accent}; background:radial-gradient(ellipse at center, ${theme.glow}, rgba(2,6,23,0.85)); box-shadow:0 0 18px ${theme.glow}; animation:bsPedestalPulse 2.4s ease-in-out infinite;"></div>
              </div>
            </div>

            <div id="bsProfileEditDrawer" style="display:none; position:relative; z-index:35; margin-top:8px; background:rgba(2,6,23,0.95); border:1.5px dashed #facc15; border-radius:12px; padding:10px; gap:6px; flex-wrap:wrap; align-items:center; justify-content:center;">
              <button id="bsCycleShowcaseBrawlerBtn" type="button" style="flex:1; min-width:110px; background:linear-gradient(180deg,#a855f7,#7e22ce); border:1.5px solid #d8b4fe; color:#ffffff; font-size:11px; font-weight:900; padding:7px 8px; border-radius:8px; cursor:pointer;">
                🔄 キャラ変更 (${showcaseBrawler.name})
              </button>
              <button id="bsChangeProfileIconBtn" type="button" style="flex:1; min-width:100px; background:linear-gradient(180deg,#3b82f6,#1d4ed8); border:1.5px solid #93c5fd; color:#ffffff; font-size:11px; font-weight:900; padding:7px 8px; border-radius:8px; cursor:pointer;">
                🖼️ アイコン変更
              </button>
              <button id="bsFocusTitlesBtn" type="button" style="flex:1; min-width:90px; background:linear-gradient(180deg,#f59e0b,#b45309); border:1.5px solid #fde047; color:#090d16; font-size:11px; font-weight:900; padding:7px 8px; border-radius:8px; cursor:pointer;">
                ✨ 称号変更
              </button>
              ${equippedPhrase ? `<button id="bsUnequipTitleBtn" type="button" style="background:rgba(148,163,184,0.2); border:1px solid #64748b; color:#cbd5e1; font-size:10px; font-weight:900; padding:6px 10px; border-radius:8px; cursor:pointer;">称号を外す</button>` : ""}
            </div>

            <div style="margin-top:10px; padding:0 4px; display:flex; flex-direction:column; gap:5px; text-align:center;">
              <div style="font-size:22px; font-weight:900; color:#ffffff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 2px 6px rgba(0,0,0,0.8);">
                ${accountName}
              </div>
              <div style="display:inline-flex; align-items:center; justify-content:center; align-self:center; padding:4px 14px; border-radius:999px; background:${equippedPhrase ? "rgba(245,158,11,0.22)" : "rgba(15,23,42,0.75)"}; border:1.5px solid ${equippedPhrase ? "#fbbf24" : "rgba(148,163,184,0.35)"};">
                <span style="font-size:13px; font-weight:900; color:${equippedPhrase ? "#fde047" : "#94a3b8"};">
                  ${equippedPhrase ? `「${equippedPhrase}」` : "称号未装備"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div id="bsTitlesRightPanel" style="position:relative; z-index:5; display:flex; flex-direction:column; min-height:0; background:#090d16; border:1.5px solid rgba(255,255,255,0.16); border-radius:22px; overflow:hidden; transition:box-shadow 0.25s ease;">
          <div style="padding:10px 16px; background:rgba(15,23,42,0.95); border-bottom:1px solid rgba(255,255,255,0.12); display:flex; align-items:center; justify-content:space-between; flex-shrink:0;">
            <span style="font-size:14px; font-weight:900; color:#ffffff;">🏆 キャラクター別トロフィー ＆ 称号</span>
            <span style="font-size:11px; font-weight:800; color:#94a3b8;">タップで吹き出し＆装備</span>
          </div>

          <div style="flex:1; overflow-y:auto; padding:10px 12px; display:flex; flex-direction:column; gap:10px;">
            <div class="bs-profile-title-row" data-phrase="${ADMIN_EXCLUSIVE_TITLE}" data-unlocked="1"
              style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; border-radius:14px; background:linear-gradient(90deg, rgba(245,158,11,0.22), rgba(15,23,42,0.95)); border:2px solid ${equippedPhrase === ADMIN_EXCLUSIVE_TITLE ? "#4ade80" : "#facc15"}; cursor:pointer;">
              <div>
                <div style="font-size:10px; font-weight:900; color:#facc15;">👑 管理者特別限定称号</div>
                <div style="font-size:15px; font-weight:900; color:#ffffff; margin-top:2px;">「${ADMIN_EXCLUSIVE_TITLE}」</div>
              </div>
              <span style="background:${equippedPhrase === ADMIN_EXCLUSIVE_TITLE ? "#22c55e" : "#facc15"}; color:${equippedPhrase === ADMIN_EXCLUSIVE_TITLE ? "#ffffff" : "#090d16"}; font-size:11px; font-weight:900; padding:4px 10px; border-radius:999px; flex-shrink:0;">
                ${equippedPhrase === ADMIN_EXCLUSIVE_TITLE ? "装備中" : "装備する"}
              </span>
            </div>

            <div class="self-shield-grid">
              ${roster.map((b) => {
                const tVal = Number(allTrophies[b.id]) || 0;
                const rank = getSelfShieldRankStyle(tVal);
                const phrase = getBrawler500Title(b);
                const isUnlocked = tVal >= 500;
                const isEquippedPhrase = equippedPhrase === phrase;

                const finalBorder = isEquippedPhrase ? "#22c55e" : rank.border;
                const finalGlow = isEquippedPhrase ? "0 0 12px rgba(34,197,94,0.7)" : rank.glow;

                return `
                  <div class="bs-profile-title-row self-shield-card"
                    data-phrase="${phrase}"
                    data-name="${b.name}"
                    data-trophy="${tVal}"
                    data-unlocked="${isUnlocked ? "1" : "0"}"
                    style="background:${rank.bg}; border:2px solid ${finalBorder}; box-shadow:${finalGlow};">
                    <div class="self-shield-speech">
                      <div>${b.name} (${tVal}/500)</div>
                      <div style="color:${isUnlocked ? "#fde047" : "#94a3b8"}; font-size:9px;">
                        ${isUnlocked ? `「${phrase}」` : `🔒「${phrase}」`}
                      </div>
                    </div>
                    ${isEquippedPhrase ? `<div style="position:absolute; top:-6px; right:-4px; background:#22c55e; color:#fff; font-size:8px; font-weight:900; padding:1px 4px; border-radius:999px; box-shadow:0 2px 4px rgba(0,0,0,0.5);">装備</div>` : ""}
                    <div style="width:36px; height:36px; border-radius:8px; overflow:hidden; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; margin-bottom:3px; padding:1px; box-sizing:border-box;">
                      ${(typeof window.buildPixelPortraitSvg === "function") ? window.buildPixelPortraitSvg(b.id) : ((typeof buildPixelPortraitSvg === "function") ? buildPixelPortraitSvg(b.id) : `<span style="font-size:11px;font-weight:900;color:#fde047;">${String(b.name || b.id || "?").slice(0, 2)}</span>`)}
                    </div>
                    <div style="font-size:10px; font-weight:900; color:${rank.textColor}; line-height:1; letter-spacing:-0.3px;">
                      🏆${tVal}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    drawPixelGearIcon(document.getElementById("bsProfileGearCanvas"), 2);

    const equippedIdForDraw =
      window._forcedEquippedIconId ||
      ((typeof getEquippedPixelIcon === "function") ? getEquippedPixelIcon() : "");
    const profileIconCanvas = document.getElementById("bsProfileCustomIconCanvas");
    if (profileIconCanvas && equippedIdForDraw && typeof renderAnyPixelIconToCanvas === "function") {
      renderAnyPixelIconToCanvas(profileIconCanvas, equippedIdForDraw, 40);
    }

    document.getElementById("bsProfileCloseBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof closeCustomProfileModal === "function") {
        closeCustomProfileModal();
      } else {
        overlay.style.display = "none";
      }
    });

    document.getElementById("bsProfileGearBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const drawer = document.getElementById("bsProfileEditDrawer");
      if (!drawer) return;
      drawer.style.display = (drawer.style.display === "none") ? "flex" : "none";
    });

    document.getElementById("bsCycleShowcaseBrawlerBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!roster.length) return;
      const curIdx = roster.findIndex((b) => String(b.id).toLowerCase() === String(showcaseBrawler.id).toLowerCase());
      const nextBrawler = roster[(curIdx + 1) % roster.length];
      setProfileDisplayBrawlerId(nextBrawler.id);
      renderCustomProfile();
    });

    document.getElementById("bsChangeProfileIconBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.openFullScreenIconPickerModal === "function") {
        const unlocked = (typeof getUnlockedPixelIcons === "function")
          ? new Set(getUnlockedPixelIcons())
          : new Set(window.getAllPixelIconsList ? window.getAllPixelIconsList().map((i) => i.id) : []);
        const equipped =
          window._forcedEquippedIconId ||
          ((typeof getEquippedPixelIcon === "function") ? getEquippedPixelIcon() : "");

        window.openFullScreenIconPickerModal({
          unlockedSet: unlocked,
          equippedIconId: equipped,
          rarities: (typeof RARITIES !== "undefined") ? RARITIES : [],
          renderIconFn: (typeof renderAnyPixelIconToCanvas === "function")
            ? renderAnyPixelIconToCanvas
            : ((typeof window.renderAnyPixelIconToCanvas === "function") ? window.renderAnyPixelIconToCanvas : null),
          onSelectIcon: (iconId) => {
            window._forcedEquippedIconId = String(iconId || "").trim();
            if (typeof setEquippedPixelIcon === "function") {
              setEquippedPixelIcon(iconId);
            }
            renderCustomProfile(iconId);
          }
        });
      } else if (typeof openSystem10IconPickerModal === "function") {
        openSystem10IconPickerModal();
      } else {
        alert("icons.js の openFullScreenIconPickerModal が読み込まれていません。");
      }
    });

    document.getElementById("bsFocusTitlesBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const rightPanel = document.getElementById("bsTitlesRightPanel");
      if (rightPanel) {
        rightPanel.style.boxShadow = "0 0 0 3px #facc15, 0 0 24px rgba(250,204,21,0.5)";
        rightPanel.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => {
          rightPanel.style.boxShadow = "none";
        }, 1200);
      }
    });

    const unequipBtn = document.getElementById("bsUnequipTitleBtn");
    if (unequipBtn) {
      unequipBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setEquippedTitle("");
        renderCustomProfile();
      });
    }

    overlay.querySelectorAll(".bs-profile-title-row").forEach((row) => {
      row.addEventListener("click", (e) => {
        e.stopPropagation();

        if (row.classList.contains("self-shield-card")) {
          const wasShown = row.classList.contains("show-speech");
          overlay.querySelectorAll(".self-shield-card.show-speech").forEach((el) => {
            el.classList.remove("show-speech");
          });
          if (!wasShown) {
            row.classList.add("show-speech");
          }
        }

        const phrase = row.dataset.phrase;
        const unlocked = row.dataset.unlocked === "1";
        if (!unlocked) {
          return;
        }
        if (phrase && equippedPhrase !== phrase) {
          setEquippedTitle(phrase);
          renderCustomProfile();
        }
      });
    });
  }

  window.openCustomProfileModal = function() {
    let overlay = document.getElementById("bsCustomProfileOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "bsCustomProfileOverlay";
      overlay.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:10050",
        "display:flex",
        "flex-direction:column",
        "background:#05080f",
        "overflow:hidden"
      ].join(";");
      document.body.appendChild(overlay);
    }
    overlay.style.display = "flex";
    renderCustomProfile();
  };

  // トロフィー数に応じたランクスタイル（木・銅・銀・金・紫）を返す
  function getTrophyRankStyle(trophies) {
    const tr = Number(trophies) || 0;
    if (tr >= 500) {
      // 500以上：紫
      return {
        bg: "linear-gradient(145deg, rgba(88,28,135,0.92), rgba(59,7,100,0.96))",
        border: "#c084fc",
        glow: "0 0 10px rgba(192,132,252,0.55)",
        textColor: "#f3e8ff"
      };
    } else if (tr >= 300) {
      // 300〜499：金
      return {
        bg: "linear-gradient(145deg, rgba(161,98,7,0.92), rgba(113,63,18,0.96))",
        border: "#facc15",
        glow: "0 0 9px rgba(250,204,21,0.5)",
        textColor: "#fef9c3"
      };
    } else if (tr >= 200) {
      // 200〜299：銀
      return {
        bg: "linear-gradient(145deg, rgba(71,85,105,0.92), rgba(30,41,59,0.96))",
        border: "#e2e8f0",
        glow: "0 0 8px rgba(226,232,240,0.4)",
        textColor: "#f8fafc"
      };
    } else if (tr >= 100) {
      // 100〜199：銅
      return {
        bg: "linear-gradient(145deg, rgba(154,52,18,0.92), rgba(124,45,18,0.96))",
        border: "#fb923c",
        glow: "0 0 7px rgba(251,146,60,0.35)",
        textColor: "#ffedd5"
      };
    } else {
      // 0〜99：木
      return {
        bg: "linear-gradient(145deg, rgba(92,64,51,0.92), rgba(62,39,35,0.96))",
        border: "#a1887f",
        glow: "none",
        textColor: "#efebe9"
      };
    }
  }

  function ensureProfileGridStyles() {
    if (document.getElementById("profileBrawlerGridCustomStyle")) return;
    const st = document.createElement("style");
    st.id = "profileBrawlerGridCustomStyle";
    st.textContent = `
      #ppmBrawlerGrid.prof-brawler-grid-6col {
        display: grid !important;
        grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
        gap: 6px !important;
        padding-top: 28px !important;
        overflow-y: auto !important;
        align-content: start !important;
      }
      .prof-brawler-card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        border-radius: 10px;
        padding: 4px 2px 5px;
        cursor: pointer;
        user-select: none;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .prof-brawler-card:active {
        transform: scale(0.94);
      }
      .prof-brawler-speech {
        position: absolute;
        bottom: calc(100% + 6px);
        left: 50%;
        transform: translateX(-50%) translateY(4px);
        background: #0f172a;
        color: #f8fafc;
        border: 1.5px solid #38bdf8;
        border-radius: 8px;
        padding: 3px 8px;
        font-size: 11px;
        font-weight: 900;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        z-index: 60;
        box-shadow: 0 4px 10px rgba(0,0,0,0.65);
        transition: opacity 0.15s ease, transform 0.15s ease;
      }
      .prof-brawler-speech::after {
        content: "";
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        border-width: 5px;
        border-style: solid;
        border-color: #38bdf8 transparent transparent transparent;
      }
      .prof-brawler-card.show-speech .prof-brawler-speech {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(st);
  }

  function renderProfileBrawlerGrid(trophyDict) {
    ensureProfileGridStyles();

    const grid = document.getElementById("ppmBrawlerGrid");
    const bestBadge = document.getElementById("ppmBestCharBadge");
    if (!grid) return;

    grid.classList.add("prof-brawler-grid-6col");
    grid.innerHTML = "";

    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) ? BRAWLER_ROSTER : [];
    let bestName = "";
    let bestVal = -1;

    roster.forEach((b) => {
      const val = Number(trophyDict && trophyDict[b.id]) || 0;
      if (val > bestVal) {
        bestVal = val;
        bestName = b.name;
      }

      const rank = getTrophyRankStyle(val);
      const iconSrc = b.icon || b.img || b.image || `./${b.id}.png`;

      const card = document.createElement("div");
      card.className = "prof-brawler-card";
      card.style.background = rank.bg;
      card.style.border = `2px solid ${rank.border}`;
      card.style.boxShadow = rank.glow;

      card.innerHTML = `
        <div class="prof-brawler-speech">${b.name}</div>
        <div style="width:36px; height:36px; border-radius:8px; overflow:hidden; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; margin-bottom:3px;">
          <img src="${iconSrc}" alt="${b.name}" style="width:100%; height:100%; object-fit:cover;" onerror="this.style.display='none'; this.parentElement.textContent='👤';" />
        </div>
        <div style="font-size:10px; font-weight:900; color:${rank.textColor}; line-height:1; letter-spacing:-0.3px;">
          🏆${val}
        </div>
      `;

      // タップ・クリックで上にキャラ名の吹き出しを表示
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        const wasShown = card.classList.contains("show-speech");
        grid.querySelectorAll(".prof-brawler-card.show-speech").forEach((el) => {
          el.classList.remove("show-speech");
        });
        if (!wasShown) {
          card.classList.add("show-speech");
        }
      });

      grid.appendChild(card);
    });

    if (bestBadge) {
      bestBadge.textContent = bestVal > 0 ? `最多: ${bestName} (🏆${bestVal})` : "";
    }
  }

  window.openPlayerProfileModal = async function(targetUid, fallbackName = "フレンド") {
    const modal = ensureProfileModal();
    const headerTitle = document.getElementById("ppmHeaderTitle");
    const nameEl = document.getElementById("ppmPlayerName");
    const uidEl = document.getElementById("ppmPlayerUid");
    const streakEl = document.getElementById("ppmStreakLine");
    const totalEl = document.getElementById("ppmTotalTrophy");
    const phraseDisp = document.getElementById("ppmCatchphraseDisplay");
    const phraseBox = document.getElementById("ppmCatchphraseBox");

    modal.style.display = "flex";

    const myUid = (typeof coopAuth !== "undefined" && coopAuth.currentUser) ? coopAuth.currentUser.uid : null;
    if (!targetUid || targetUid === myUid) {
      const myName = getCurrentMyName();
      const myTrophies = typeof window.getAllBrawlerTrophies === "function" ? window.getAllBrawlerTrophies() : {};
      const myTotal = typeof window.getTotalBrawlerTrophies === "function" ? window.getTotalBrawlerTrophies() : 0;
      const myStreak = typeof window.getCurrentWinStreak === "function" ? window.getCurrentWinStreak() : 0;
      const activeInfo = resolveActiveCatchphraseInfo(equippedTitleCharId, myTrophies, myName);

      if (headerTitle) headerTitle.textContent = "🪪 マイプロフィール";
      if (nameEl) nameEl.textContent = myName;
      if (uidEl) uidEl.textContent = `ID: ${myUid || "ローカル"}`;
      if (streakEl) streakEl.textContent = myStreak >= 2 ? `🔥 現在の連勝: ${myStreak}連勝中` : "";
      if (totalEl) totalEl.textContent = `🏆 ${myTotal}`;

      applyCatchphraseDisplayStyle(phraseDisp, phraseBox, activeInfo, "（なし — 500🏆到達で解放）");
      renderProfileTitlesList(myTrophies, true, activeInfo ? activeInfo.id : "", myName);
      renderProfileBrawlerGrid(myTrophies);
      return;
    }

    if (headerTitle) headerTitle.textContent = "👤 フレンドプロフィール";
    if (nameEl) nameEl.textContent = fallbackName;
    if (uidEl) uidEl.textContent = `ID: ${targetUid}`;
    if (streakEl) streakEl.textContent = "";
    if (totalEl) totalEl.textContent = "読込中...";
    applyCatchphraseDisplayStyle(phraseDisp, phraseBox, null, "読込中...");
    renderProfileTitlesList({}, false, "", fallbackName);
    renderProfileBrawlerGrid({});

    try {
      if (typeof coopDb !== "undefined" && typeof coopGetDoc === "function") {
        const snap = await coopGetDoc(coopDoc(coopDb, "users", targetUid));
        if (snap.exists()) {
          const d = snap.data() || {};
          const fName = d.username || d.name || fallbackName;
          const fMap = d.brawlerTrophies || {};
          const fStreak = Number(d.winStreak) || 0;
          const fEquippedId = d.equippedTitleCharId || "";
          const fActiveInfo = resolveActiveCatchphraseInfo(fEquippedId, fMap, fName);
          const fTotal = typeof d.totalTrophies === "number"
            ? d.totalTrophies
            : Object.values(fMap).reduce((s, v) => s + (Number(v) || 0), 0);

          if (nameEl) nameEl.textContent = fName;
          if (streakEl) streakEl.textContent = fStreak >= 2 ? `🔥 現在の連勝: ${fStreak}連勝中` : "";
          if (totalEl) totalEl.textContent = `🏆 ${fTotal}`;

          applyCatchphraseDisplayStyle(phraseDisp, phraseBox, fActiveInfo, "（なし）");
          renderProfileTitlesList(fMap, false, fActiveInfo ? fActiveInfo.id : "", fName);
          renderProfileBrawlerGrid(fMap);
        } else {
          if (totalEl) totalEl.textContent = "🏆 0";
          applyCatchphraseDisplayStyle(phraseDisp, phraseBox, null, "（なし）");
        }
      }
    } catch (e) {
      if (totalEl) totalEl.textContent = "取得エラー";
      applyCatchphraseDisplayStyle(phraseDisp, phraseBox, null, "（取得できませんでした）");
    }
  };

function injectFriendProfileButtons() {
    const friendsModal = document.getElementById("friendsModal");
    if (!friendsModal || friendsModal.classList.contains("hidden")) return;

    // 1. まずボタン（招待・削除・承認など）からUIDが取れる行があればそこから取得
    const allBtns = friendsModal.querySelectorAll("button");
    for (const btn of allBtns) {
      if (btn.dataset.profileInjected || btn.classList.contains("friend-prof-open-btn")) continue;
      const onclickStr = btn.getAttribute("onclick") || "";
      const match = onclickStr.match(/(?:inviteFriendToCoop|removeFriend|deleteFriend|acceptFriendRequest|rejectFriendRequest|declineFriendRequest|openPlayerProfileModal)\s*\(\s*['"]([^'"]+)['"](?:\s*,\s*['"]([^'"]*)['"])?/);
      if (match && match[1]) {
        btn.dataset.profileInjected = "1";
        const fUid = match[1];
        const rowEl = btn.closest("div.flex, li, [data-uid], [data-friend-uid]") || btn.parentElement;
        if (rowEl && rowEl.querySelector(".friend-prof-open-btn")) continue;

        const nameGuess = match[2] || "フレンド";
        const infoBtn = document.createElement("button");
        infoBtn.type = "button";
        infoBtn.className = "friend-prof-open-btn";
        infoBtn.textContent = "👤 プロフ";
        infoBtn.style.cssText = "background:rgba(56,189,248,0.22); border:1.5px solid #38bdf8; color:#7dd3fc; font-weight:900; font-size:11px; padding:4px 9px; border-radius:8px; margin-right:6px; cursor:pointer; white-space:nowrap;";
        infoBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.openPlayerProfileModal(fUid, nameGuess);
        };
        btn.parentElement.insertBefore(infoBtn, btn);
      }
    }

    // 2. ボタンが無い行（オフライン時など）でも、フレンド一覧の「あなた」以外の全行に必ず表示する
    const friendsListEl = document.getElementById("friendsList");
    const candidateRows = friendsListEl
      ? Array.from(friendsListEl.children)
      : Array.from(friendsModal.querySelectorAll("div")).filter((el) => {
          const txt = el.textContent || "";
          return (txt.includes("オンライン") || txt.includes("オフライン")) && txt.includes("勝利:") && el.children.length >= 2;
        });

    for (const row of candidateRows) {
      if (row.querySelector(".friend-prof-open-btn")) continue;
      const fullText = row.textContent || "";
      // 「あなた」の行には出さない
      if (fullText.includes("あなた")) continue;
      if (!fullText.includes("オンライン") && !fullText.includes("オフライン")) continue;

      // 行のテキストからフレンド名を抽出（例: "#2 あるぱか2 オフライン | 勝利: 0 🏆 0" → "あるぱか2"）
      const cleaned = fullText
        .replace(/#\d+/g, "")
        .replace(/👑/g, "")
        .replace(/オンライン|オフライン/g, "")
        .replace(/勝利:\s*\d+/g, "")
        .replace(/🏆\s*\d+/g, "")
        .replace(/\|/g, "")
        .trim();
      const friendName = cleaned.split(/\s+/)[0] || "フレンド";

      // data属性や playerStats.friends からUIDを探し、見つからなければ名前（"name:ユーザー名"）を渡す
      let fUid = row.dataset.uid || row.dataset.friendUid || "";
      if (!fUid && Array.isArray(window.playerStats?.friends)) {
        const found = window.playerStats.friends.find((f) => {
          if (!f || typeof f !== "object") return false;
          return (f.username === friendName || f.name === friendName);
        });
        if (found) fUid = found.uid || found.id || "";
      }
      const targetKey = fUid || `name:${friendName}`;

      const infoBtn = document.createElement("button");
      infoBtn.type = "button";
      infoBtn.className = "friend-prof-open-btn";
      infoBtn.textContent = "👤 プロフ";
      infoBtn.style.cssText = "background:rgba(56,189,248,0.22); border:1.5px solid #38bdf8; color:#7dd3fc; font-weight:900; font-size:11px; padding:5px 10px; border-radius:8px; margin-left:8px; margin-right:8px; cursor:pointer; white-space:nowrap; flex-shrink:0;";
      infoBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.openPlayerProfileModal(targetKey, friendName);
      };

      // 右端のトロフィー表示（🏆 0）のすぐ左隣に挿入
      const rightSide = row.lastElementChild;
      if (rightSide && rightSide !== row.firstElementChild) {
        row.insertBefore(infoBtn, rightSide);
      } else {
        row.appendChild(infoBtn);
      }
    }
  }

  setInterval(() => {
    if (typeof updateProfileButtonBadge === "function") updateProfileButtonBadge();
    injectFriendProfileButtons();
  }, 250);
})();

// ============================================================================
// 10 & 11. ダークアワード（バックパック＆アイコン）＋ キャラ選択 ＆ プロフィール統合版
// ============================================================================
(function installDarkAwardAndRosterSystem() {
  if (window._darkAwardAndRosterInstalled) return;
  window._darkAwardAndRosterInstalled = true;

  // ==========================================================================
  // PART A: ダークアワード・バックパック・12x12ドット絵プレイヤーアイコンシステム
  // ==========================================================================
  const BASE_AWARD_KEY = "shadowBrawl_darkAwardState_v1";

  const RARITIES = [
    { id: "common",    name: "コモン",       color: "#94a3b8", glow: "rgba(148,163,184,0.5)", starTop: "#1e293b", starBot: "#475569", bgA: "#1e293b", bgB: "#334155", bgAccent: "#64748b" },
    { id: "uncommon",  name: "アンコモン",   color: "#4ade80", glow: "rgba(74,222,128,0.6)",  starTop: "#064e3b", starBot: "#10b981", bgA: "#052e16", bgB: "#14532d", bgAccent: "#22c55e" },
    { id: "rare",      name: "レア",         color: "#38bdf8", glow: "rgba(56,189,248,0.65)", starTop: "#0c4a6e", starBot: "#0284c7", bgA: "#082f49", bgB: "#0369a1", bgAccent: "#38bdf8" },
    { id: "epic",      name: "エピック",     color: "#c084fc", glow: "rgba(192,132,252,0.7)", starTop: "#3b0764", starBot: "#7e22ce", bgA: "#2e1065", bgB: "#581c87", bgAccent: "#c084fc" },
    { id: "legendary", name: "レジェンダリー", color: "#facc15", glow: "rgba(250,204,21,0.75)", starTop: "#713f12", starBot: "#eab308", bgA: "#422006", bgB: "#854d0e", bgAccent: "#fde047" },
    { id: "mythic",    name: "メシック",     color: "#fb7185", glow: "rgba(251,113,133,0.8)", starTop: "#881337", starBot: "#e11d48", bgA: "#4c0519", bgB: "#9f1239", bgAccent: "#fb7185" },
    { id: "ultimate",  name: "アルティメット", color: "#22d3ee", glow: "rgba(34,211,238,0.9)",  starTop: "#164e63", starBot: "#06b6d4", bgA: "#083344", bgB: "#1e1b4b", bgAccent: "#67e8f9" },
    { id: "nemesis",   name: "ネメシス",     color: "#f43f5e", glow: "rgba(244,63,94,0.95)",  starTop: "#090d16", starBot: "#9f1239", bgA: "#020617", bgB: "#4c0519", bgAccent: "#f43f5e" }
  ];

const PIXEL_ICONS = (typeof window.getAllPixelIconsList === "function") ? window.getAllPixelIconsList() : [];
const GACHA_ICONS_100 = (typeof window.getGachaOnlyPixelIconsList === "function") ? window.getGachaOnlyPixelIconsList() : [];

  // ==========================================================================
  // Web Audio API サウンド合成エンジン
  // ==========================================================================
  let sharedAudioCtx = null;
  function getAudioCtx() {
    if (!sharedAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) sharedAudioCtx = new AC();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playDarkAwardSound(type, intensity = 0) {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === "tap") {
        const baseFreq = 180 + intensity * 75;
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(baseFreq, now);
        osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.16);
        gain1.gain.setValueAtTime(0.32, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.23);

        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(110, now);
        sub.frequency.exponentialRampToValueAtTime(38, now + 0.18);
        subGain.gain.setValueAtTime(0.42, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        sub.connect(subGain);
        subGain.connect(ctx.destination);
        sub.start(now);
        sub.stop(now + 0.21);
      } else if (type === "upgrade") {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          const t = now + idx * 0.045;
          osc.frequency.setValueAtTime(freq + intensity * 40, t);
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.25);
        });
      } else if (type === "open") {
        const boom = ctx.createOscillator();
        const boomGain = ctx.createGain();
        boom.type = "sawtooth";
        boom.frequency.setValueAtTime(130, now);
        boom.frequency.exponentialRampToValueAtTime(32, now + 0.45);
        boomGain.gain.setValueAtTime(0.35, now);
        boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        boom.connect(boomGain);
        boomGain.connect(ctx.destination);
        boom.start(now);
        boom.stop(now + 0.5);

        const chord = intensity >= 4
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
          : [440, 554.37, 659.25, 880];
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          const t = now + 0.05 + idx * 0.055;
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.58);
        });
      }
    } catch (e) {}
  }

  function triggerScreenShakeAndFlash(power = 1, flashColor = "rgba(96,165,250,0.35)") {
    const target = document.getElementById("darkAwardOpenModal") || document.body;
    const mag = Math.min(26, 6 + power * 4);
    const steps = [
      `translate3d(${mag}px, ${-mag * 0.7}px, 0) rotate(${power * 0.4}deg)`,
      `translate3d(${-mag * 0.9}px, ${mag * 0.8}px, 0) rotate(${-power * 0.4}deg)`,
      `translate3d(${mag * 0.6}px, ${mag * 0.5}px, 0) rotate(${power * 0.25}deg)`,
      `translate3d(${-mag * 0.4}px, ${-mag * 0.4}px, 0) rotate(0deg)`,
      "translate3d(0, 0, 0) rotate(0deg)"
    ];
    if (target.animate) {
      target.animate(steps.map((t) => ({ transform: t })), {
        duration: 280 + power * 30,
        easing: "cubic-bezier(0.36, 0.07, 0.19, 0.97)"
      });
    }

    if (flashColor) {
      const flash = document.createElement("div");
      flash.style.cssText = `position:fixed; inset:0; z-index:10095; pointer-events:none; background:${flashColor}; opacity:0.85; transition:opacity 0.35s ease-out;`;
      document.body.appendChild(flash);
      requestAnimationFrame(() => {
        flash.style.opacity = "0";
        setTimeout(() => flash.remove(), 380);
      });
    }
  }

  let awardUid = null;
  let state = {
    pendingAwards: 0,
    peakMilestones: {},
    unlockedIconIds: [],
    equippedIconId: ""
  };

  function getCurrentActiveUid() {
    try {
      if (typeof coopAuth !== "undefined" && coopAuth && coopAuth.currentUser && coopAuth.currentUser.uid) {
        return coopAuth.currentUser.uid;
      }
    } catch (e) {}
    return awardUid || null;
  }

  function getAwardKey(uid) {
    return uid ? `${BASE_AWARD_KEY}_${uid}` : `${BASE_AWARD_KEY}_guest`;
  }

  function resetAndLoadAwardState(uid) {
    awardUid = uid;
    state = {
      pendingAwards: 0,
      peakMilestones: {},
      unlockedIconIds: [],
      equippedIconId: ""
    };

    try {
      const raw = localStorage.getItem(getAwardKey(uid));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state.pendingAwards = Math.max(0, Number(parsed.pendingAwards) || 0);
          state.peakMilestones = parsed.peakMilestones || {};
          state.unlockedIconIds = Array.isArray(parsed.unlockedIconIds) ? parsed.unlockedIconIds : [];
          state.equippedIconId = typeof parsed.equippedIconId === "string" ? parsed.equippedIconId : "";
        }
      }
    } catch (e) {}

    updateBackpackButton();
    syncPixelIconToProfileBadge(true);
  }

  window._onAccountChangedForDarkAward = function(nextUid) {
    resetAndLoadAwardState(nextUid);
    checkTrophyMilestonesForDarkAwards();
  };

  window._restoreDarkAwardFromServer = function(serverData, uid) {
    if (uid !== awardUid) resetAndLoadAwardState(uid);
    const s = (serverData && serverData.darkAwardState) || {};
    // ローカルの方が進んでいる場合はマージして保護
    const mergedMilestones = Object.assign({}, s.peakMilestones || {}, state.peakMilestones || {});
    const mergedUnlocked = Array.from(new Set([...(Array.isArray(s.unlockedIconIds) ? s.unlockedIconIds : []), ...(state.unlockedIconIds || [])]));
    state = {
      pendingAwards: Math.max(Number(s.pendingAwards) || 0, Number(state.pendingAwards) || 0),
      peakMilestones: mergedMilestones,
      unlockedIconIds: mergedUnlocked,
      equippedIconId: state.equippedIconId || (typeof s.equippedIconId === "string" ? s.equippedIconId : (serverData.equippedPixelIconId || ""))
    };
    try {
      localStorage.setItem(getAwardKey(uid), JSON.stringify(state));
    } catch (e) {}
    updateBackpackButton();
    syncPixelIconToProfileBadge(true);
    checkTrophyMilestonesForDarkAwards();
  };

  resetAndLoadAwardState(getCurrentActiveUid());

  async function saveAwardState() {
    const uid = getCurrentActiveUid();
    try {
      localStorage.setItem(getAwardKey(uid), JSON.stringify(state));
    } catch (e) {}

    try {
      if (typeof coopDb !== "undefined" && typeof coopAuth !== "undefined" && coopAuth.currentUser) {
        const userRef = coopDoc(coopDb, "users", coopAuth.currentUser.uid);
        const payload = {
          darkAwardState: state,
          equippedPixelIconId: state.equippedIconId,
          updatedAt: Date.now()
        };
        if (typeof coopSetDoc === "function") {
          await coopSetDoc(userRef, payload, { merge: true });
        } else {
          await coopUpdateDoc(userRef, payload);
        }
      }
    } catch (e) {}
  }

  function drawRarityPixelBackground(ctx, sizePx, rObj) {
    const step = sizePx / 12;
    const bgGrad = ctx.createLinearGradient(0, 0, sizePx, sizePx);
    bgGrad.addColorStop(0, rObj.bgA);
    bgGrad.addColorStop(1, rObj.bgB);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, sizePx, sizePx);

    if (rObj.id === "common" || rObj.id === "uncommon") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      for (let gy = 0; gy < 12; gy++) {
        for (let gx = 0; gx < 12; gx++) {
          if ((gx + gy) % 2 === 0) {
            ctx.fillRect(Math.floor(gx * step), Math.floor(gy * step), Math.ceil(step), Math.ceil(step));
          }
        }
      }
      ctx.fillStyle = rObj.bgAccent;
      for (const [cx, cy] of [[1, 1], [10, 1], [1, 10], [10, 10]]) {
        ctx.fillRect(Math.floor(cx * step), Math.floor(cy * step), Math.ceil(step), Math.ceil(step));
      }
    } else if (rObj.id === "rare" || rObj.id === "epic" || rObj.id === "legendary") {
      const center = sizePx / 2;
      const rad = ctx.createRadialGradient(center, center, 1, center, center, sizePx * 0.65);
      rad.addColorStop(0, rObj.glow);
      rad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, sizePx, sizePx);

      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      for (let i = 0; i < 12; i++) {
        ctx.fillRect(Math.floor(i * step), Math.floor(i * step), Math.ceil(step), Math.ceil(step));
        ctx.fillRect(Math.floor((11 - i) * step), Math.floor(i * step), Math.ceil(step), Math.ceil(step));
        ctx.fillRect(Math.floor(5.5 * step), Math.floor(i * step), Math.ceil(step), Math.ceil(step));
        ctx.fillRect(Math.floor(i * step), Math.floor(5.5 * step), Math.ceil(step), Math.ceil(step));
      }
      ctx.fillStyle = "#ffffff";
      for (const [sx, sy] of [[2, 2], [9, 3], [2, 9], [10, 8]]) {
        ctx.fillRect(Math.floor(sx * step), Math.floor(sy * step), Math.ceil(step * 0.7), Math.ceil(step * 0.7));
      }
    } else {
      const center = sizePx / 2;
      const rad = ctx.createRadialGradient(center, center, 2, center, center, sizePx * 0.62);
      rad.addColorStop(0, rObj.bgAccent);
      rad.addColorStop(0.55, rObj.glow);
      rad.addColorStop(1, "rgba(2, 6, 23, 0.9)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, sizePx, sizePx);

      ctx.fillStyle = rObj.color;
      for (let i = 1; i < 11; i += 2) {
        ctx.fillRect(Math.floor(i * step), 0, Math.ceil(step), Math.ceil(step * 0.8));
        ctx.fillRect(Math.floor(i * step), Math.floor(11.2 * step), Math.ceil(step), Math.ceil(step * 0.8));
        ctx.fillRect(0, Math.floor(i * step), Math.ceil(step * 0.8), Math.ceil(step));
        ctx.fillRect(Math.floor(11.2 * step), Math.floor(i * step), Math.ceil(step * 0.8), Math.ceil(step));
      }
      ctx.fillStyle = "#ffffff";
      for (const [sx, sy] of [[1, 2], [10, 2], [2, 10], [9, 9], [5, 1], [6, 10]]) {
        ctx.fillRect(Math.floor(sx * step), Math.floor(sy * step), Math.ceil(step * 0.75), Math.ceil(step * 0.75));
      }
    }

    const gloss = ctx.createLinearGradient(0, 0, 0, sizePx * 0.45);
    gloss.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    gloss.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, sizePx, sizePx * 0.45);
  }

function renderPixelIconToCanvas(canvas, iconId, sizePx = 36) {
    if (!canvas) return;
    const icon = PIXEL_ICONS.find((i) => i.id === iconId);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = sizePx * dpr;
    canvas.height = sizePx * dpr;
    canvas.style.width = sizePx + "px";
    canvas.style.height = sizePx + "px";

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, sizePx, sizePx);

    if (!icon) {
      drawRarityPixelBackground(ctx, sizePx, RARITIES[2]);
      ctx.fillStyle = "#e0f2fe";
      ctx.font = `bold ${Math.floor(sizePx * 0.55)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", sizePx / 2, sizePx / 2 + 1);
      return;
    }

    if (icon.charId && typeof PIXEL_ART_DEFS !== "undefined" && PIXEL_ART_DEFS[icon.charId]) {
      const def = PIXEL_ART_DEFS[icon.charId];
      const rows = def.rows;
      const pad = sizePx * 0.08;
      const cell = (sizePx - pad * 2) / 16;

      if (icon.isNeonOutline) {
        ctx.fillStyle = "#070f2b";
        ctx.fillRect(0, 0, sizePx, sizePx);

        const neon = icon.neonColor || "#38bdf8";
        const isFilled = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && rows[y][x] !== ".";

        ctx.save();
        ctx.shadowColor = neon;
        ctx.shadowBlur = Math.max(6, sizePx * 0.16);
        ctx.fillStyle = neon;

        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (!isFilled(x, y)) continue;
            if (!isFilled(x - 1, y) || !isFilled(x + 1, y) || !isFilled(x, y - 1) || !isFilled(x, y + 1)) {
              ctx.fillRect(Math.floor(pad + x * cell), Math.floor(pad + y * cell), Math.ceil(cell), Math.ceil(cell));
            }
          }
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (!isFilled(x, y)) continue;
            if (!isFilled(x - 1, y) || !isFilled(x + 1, y) || !isFilled(x, y - 1) || !isFilled(x, y + 1)) {
              ctx.fillRect(Math.floor(pad + x * cell + cell * 0.25), Math.floor(pad + y * cell + cell * 0.25), Math.max(1, Math.ceil(cell * 0.5)), Math.max(1, Math.ceil(cell * 0.5)));
            }
          }
        }
        ctx.restore();
      } else {
        drawRarityPixelBackground(ctx, sizePx, RARITIES[2]);
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            const ch = rows[y][x];
            if (ch !== "." && def.palette[ch]) {
              ctx.fillStyle = def.palette[ch];
              ctx.fillRect(Math.floor(pad + x * cell), Math.floor(pad + y * cell), Math.ceil(cell), Math.ceil(cell));
            }
          }
        }
      }
      return;
    }

    const rObj = RARITIES.find((r) => r.id === icon.rarity) || RARITIES[0];
    drawRarityPixelBackground(ctx, sizePx, rObj);

    const pad = sizePx * 0.1;
    const cell = (sizePx - pad * 2) / 12;

    for (let y = 0; y < 12; y++) {
      const row = icon.grid[y] || "";
      for (let x = 0; x < 12; x++) {
        const ch = row[x];
        if (ch && ch !== "." && icon.palette[ch]) {
          ctx.fillStyle = icon.palette[ch];
          ctx.fillRect(Math.floor(pad + x * cell), Math.floor(pad + y * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  }
  window.renderPixelIconToCanvas = renderPixelIconToCanvas;
  window.getEquippedPixelIconId = () => state.equippedIconId;

  function syncPixelIconToProfileBadge(force = false) {
    const homeBadge = document.getElementById("homePlayerIconCanvas");
    if (homeBadge && (force || homeBadge.dataset.renderedIcon !== state.equippedIconId)) {
      homeBadge.dataset.renderedIcon = state.equippedIconId;
      renderPixelIconToCanvas(homeBadge, state.equippedIconId, 36);
    }
    const profileCvs = document.getElementById("bsProfileSystem10IconCanvas");
    if (profileCvs) {
      renderPixelIconToCanvas(profileCvs, state.equippedIconId, 52);
    }
  }

  // 全ソースから全キャラのトロフィーマップを確実に取得
  function getSyncedTrophyMap() {
    const map = {};
    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) ? BRAWLER_ROSTER : [];
    const validIds = new Set(roster.map((b) => String(b.id).toLowerCase()));

    const mergeObj = (obj) => {
      if (!obj || typeof obj !== "object") return;
      for (const [k, v] of Object.entries(obj)) {
        const keyLow = String(k).toLowerCase();
        if (validIds.has(keyLow)) {
          const num = (typeof v === "object" && v !== null) ? Number(v.trophies ?? v.trophy ?? 0) : Number(v);
          if (!Number.isNaN(num) && num > (Number(map[keyLow]) || 0)) {
            map[keyLow] = num;
          }
        } else if (v && typeof v === "object" && !Array.isArray(v)) {
          if (keyLow.includes("troph") || keyLow.includes("brawler") || keyLow.includes("char")) {
            mergeObj(v);
          }
        }
      }
    };

    try {
      if (typeof window.getAllBrawlerTrophies === "function") {
        mergeObj(window.getAllBrawlerTrophies());
      }
    } catch (e) {}

    const globals = [
      typeof brawlerTrophies !== "undefined" ? brawlerTrophies : null,
      window.brawlerTrophies,
      typeof playerData !== "undefined" ? playerData : null,
      window.playerData,
      typeof userData !== "undefined" ? userData : null,
      window.userData
    ];
    for (const g of globals) mergeObj(g);

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.startsWith("shadowBrawl_darkAwardState")) continue;
        const raw = localStorage.getItem(k);
        if (raw && raw.startsWith("{")) {
          try { mergeObj(JSON.parse(raw)); } catch (e) {}
        }
      }
    } catch (e) {}

    const result = {};
    for (const b of roster) {
      const idLow = String(b.id).toLowerCase();
      let val = Number(map[idLow]) || 0;
      try {
        if (typeof window.getBrawlerTrophy === "function") {
          const t = Number(window.getBrawlerTrophy(b.id));
          if (!Number.isNaN(t) && t > val) val = t;
        }
      } catch (e) {}
      result[b.id] = val;
    }
    return result;
  }

  function getSyncedTotalTrophies() {
    const map = getSyncedTrophyMap();
    const sum = Object.values(map).reduce((acc, v) => acc + (Number(v) || 0), 0);
    if (sum > 0) return sum;
    try {
      if (typeof window.getTotalBrawlerTrophies === "function") {
        const t = Number(window.getTotalBrawlerTrophies());
        if (!Number.isNaN(t) && t > 0) return t;
      }
    } catch (e) {}
    return 0;
  }

  // トロフィー10ごとにダークアワードを獲得しバックパックへ格納（確実に毎回チェック）
  function checkTrophyMilestonesForDarkAwards() {
    const activeUid = getCurrentActiveUid();
    if (activeUid !== awardUid) {
      resetAndLoadAwardState(activeUid);
    }

    const allTrophies = getSyncedTrophyMap();
    let gainedTotal = 0;

    for (const [charId, val] of Object.entries(allTrophies)) {
      const t = Math.max(0, Number(val) || 0);
      const currentStep = Math.floor(t / 10);
      const prevStep = Number(state.peakMilestones[charId]) || 0;

      if (currentStep > prevStep) {
        const diff = currentStep - prevStep;
        state.peakMilestones[charId] = currentStep;
        gainedTotal += diff;
      }
    }

let unlockedCharIcon = false;
    const charIconsList = (typeof PIXEL_ICONS !== "undefined" ? PIXEL_ICONS : []).filter((ic) => ic && ic.charId);
    for (const cIcon of charIconsList) {
      const curT = Number(allTrophies[cIcon.charId]) || 0;
      if (curT >= cIcon.reqTrophy && !state.unlockedIconIds.includes(cIcon.id)) {
        state.unlockedIconIds.push(cIcon.id);
        unlockedCharIcon = true;
      }
    }
    if (unlockedCharIcon) saveAwardState();

    if (gainedTotal > 0) {
      state.pendingAwards = Math.max(0, Number(state.pendingAwards) || 0) + gainedTotal;
      saveAwardState();
      updateBackpackButton();
    }
  }

  // 抽選＆インベントリ付与ヘルパー
  function rollSingleDarkAward() {
    const roll = Math.random() * 100;
    let targetIdx = 0;
    if (roll < 30) targetIdx = 0;
    else if (roll < 54) targetIdx = 1;
    else if (roll < 72) targetIdx = 2;
    else if (roll < 84) targetIdx = 3;
    else if (roll < 92) targetIdx = 4;
    else if (roll < 96.5) targetIdx = 5;
    else if (roll < 99) targetIdx = 6;
    else targetIdx = 7;

    const finalRarity = RARITIES[targetIdx];
    const pool = PIXEL_ICONS.filter((ic) => ic.rarity === finalRarity.id);
    const picked = pool[Math.floor(Math.random() * pool.length)] || PIXEL_ICONS[0];
    const isNew = !state.unlockedIconIds.includes(picked.id);
    if (isNew) {
      state.unlockedIconIds.push(picked.id);
      if (!state.equippedIconId) state.equippedIconId = picked.id;
    }
    return { rarityIdx: targetIdx, rarity: finalRarity, icon: picked, isNew };
  }

  // ==========================================================================
  // 右側：正方形（角丸）バックパックボタン
  // ==========================================================================
  function ensureBackpackSquareButton() {
    const oldBtn = document.getElementById("darkAwardTriggerBtn");
    if (oldBtn) oldBtn.remove();

    let btn = document.getElementById("rightBackpackSquareBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "rightBackpackSquareBtn";
      btn.type = "button";
      btn.style.cssText = [
        "position:fixed",
        "right:14px",
        "top:50%",
        "transform:translateY(-50%)",
        "z-index:9998",
        "width:74px",
        "height:74px",
        "border-radius:20px",
        "display:flex",
        "flex-direction:column",
        "align-items:center",
        "justify-content:center",
        "gap:3px",
        "background:linear-gradient(180deg, #1e293b 0%, #090d16 100%)",
        "border:2.5px solid #60a5fa",
        "box-shadow:0 8px 22px rgba(2, 6, 23, 0.75), inset 0 1px 0 rgba(255,255,255,0.18)",
        "color:#f8fafc",
        "cursor:pointer",
        "user-select:none",
        "padding:4px"
      ].join(";");

      if (!document.getElementById("darkAwardAnimStyle")) {
        const st = document.createElement("style");
        st.id = "darkAwardAnimStyle";
        st.textContent = `
          @keyframes backpackGlowPulse {
            0%, 100% { box-shadow: 0 0 12px rgba(59,130,246,0.6), 0 8px 20px rgba(0,0,0,0.75); }
            50% { box-shadow: 0 0 24px rgba(96,165,250,1), 0 8px 24px rgba(0,0,0,0.85); }
          }
          @keyframes darkStarShake {
            0% { transform: scale(1) rotate(0deg); }
            25% { transform: scale(1.18) rotate(-9deg); }
            50% { transform: scale(0.94) rotate(9deg); }
            75% { transform: scale(1.14) rotate(-5deg); }
            100% { transform: scale(1) rotate(0deg); }
          }
        `;
        document.head.appendChild(st);
      }

      btn.innerHTML = `
        <span id="bpCountBadge" style="display:none; position:absolute; top:-6px; right:-6px; min-width:24px; height:24px; padding:0 6px; border-radius:999px; background:linear-gradient(180deg,#3b82f6,#1d4ed8); border:2px solid #090d16; color:#ffffff; font-size:11px; font-weight:900; align-items:center; justify-content:center; box-shadow:0 2px 8px rgba(0,0,0,0.6);">0</span>
        <span style="font-size:26px; line-height:1;">🎒</span>
        <span style="font-size:10px; font-weight:900; letter-spacing:-0.3px; color:#bfdbfe;">バックパック</span>
      `;
      btn.onclick = () => openBackpackModal();
      document.body.appendChild(btn);
    }
    return btn;
  }

  function updateBackpackButton() {
    const btn = ensureBackpackSquareButton();
    const isPlaying = typeof gameState !== "undefined" && (gameState.status === "playing" || gameState.status === "intro");
    const authScreen = document.getElementById("authScreen");
    const isAuthVisible = authScreen && !authScreen.classList.contains("hidden") && authScreen.style.display !== "none";

    if (isPlaying || isAuthVisible) {
      btn.style.display = "none";
      return;
    }

    btn.style.display = "flex";
    const badge = document.getElementById("bpCountBadge");
    if (state.pendingAwards > 0) {
      btn.style.borderColor = "#60a5fa";
      btn.style.animation = "backpackGlowPulse 1.8s infinite";
      if (badge) {
        badge.style.display = "flex";
        const nextText = String(state.pendingAwards);
        if (badge.textContent !== nextText) badge.textContent = nextText;
      }
    } else {
      btn.style.borderColor = "rgba(100,116,139,0.7)";
      btn.style.animation = "none";
      if (badge) badge.style.display = "none";
    }
  }

  // ==========================================================================
  // バックパックモーダル（1個ずつ／10個ずつ／全て開封）
  // ==========================================================================
  function openBackpackModal() {
    checkTrophyMilestonesForDarkAwards();
    let modal = document.getElementById("darkBackpackModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "darkBackpackModal";
      modal.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:10060",
        "display:none",
        "align-items:center",
        "justify-content:center",
        "background:rgba(2,6,23,0.85)",
        "backdrop-filter:blur(6px)",
        "padding:16px"
      ].join(";");
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.style.display = "none";
      });
      document.body.appendChild(modal);
    }

    const count = state.pendingAwards;
    modal.style.display = "flex";

    modal.innerHTML = `
      <div style="width:100%; max-width:420px; background:linear-gradient(180deg,#0f172a,#090d16); border:2px solid #3b82f6; border-radius:24px; padding:20px; color:#f8fafc; box-shadow:0 20px 50px rgba(0,0,0,0.8);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <div style="font-size:18px; font-weight:900; color:#60a5fa;">🎒 バックパック</div>
          <button id="bpCloseBtn" type="button" style="background:rgba(244,63,94,0.2); border:1px solid #f43f5e; color:#fda4af; font-weight:900; font-size:12px; padding:4px 12px; border-radius:10px; cursor:pointer;">閉じる</button>
        </div>

        <div style="background:radial-gradient(circle at top, #172554, #020617); border:2px solid #3b82f6; border-radius:20px; padding:18px; text-align:center; margin-bottom:14px; box-shadow:inset 0 0 24px rgba(59,130,246,0.25);">
          <div style="font-size:11px; font-weight:900; letter-spacing:1.5px; color:#93c5fd; margin-bottom:6px;">DARK AWARD / ダークスター</div>
          <canvas id="bpPreviewStarCanvas" style="margin:0 auto 8px auto; display:block;"></canvas>
          <div style="font-size:22px; font-weight:900; color:#ffffff; margin-bottom:4px;">所持数：<span style="color:#60a5fa;">${count}</span> 個</div>
          <div style="font-size:11px; color:#94a3b8;">キャラのトロフィーが10増えるごとに1個獲得！</div>
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          <button id="bpOpenOneBtn" type="button" ${count < 1 ? "disabled" : ""}
            style="width:100%; padding:12px; border-radius:14px; border:none; font-size:14px; font-weight:900; cursor:${count >= 1 ? "pointer" : "not-allowed"}; background:${count >= 1 ? "linear-gradient(90deg,#3b82f6,#1d4ed8)" : "#1e293b"}; color:${count >= 1 ? "#ffffff" : "#64748b"};">
            ✦ 1個開封する（タップ進化演出）
          </button>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button id="bpOpenTenBtn" type="button" ${count < 10 ? "disabled" : ""}
              style="padding:11px; border-radius:14px; border:none; font-size:13px; font-weight:900; cursor:${count >= 10 ? "pointer" : "not-allowed"}; background:${count >= 10 ? "linear-gradient(90deg,#8b5cf6,#6d28d9)" : "#1e293b"}; color:${count >= 10 ? "#ffffff" : "#64748b"};">
              ⚡ 10個まとめて開封
            </button>

            <button id="bpOpenAllBtn" type="button" ${count < 2 ? "disabled" : ""}
              style="padding:11px; border-radius:14px; border:none; font-size:13px; font-weight:900; cursor:${count >= 2 ? "pointer" : "not-allowed"}; background:${count >= 2 ? "linear-gradient(90deg,#f59e0b,#d97706)" : "#1e293b"}; color:${count >= 2 ? "#090d16" : "#64748b"};">
              🔥 全て開封 (${count}個)
            </button>
          </div>
        </div>
      </div>
    `;

    const starCvs = document.getElementById("bpPreviewStarCanvas");
    if (starCvs) {
      renderPixelIconToCanvas(starCvs, "px_dark_star", 64);
    }

    document.getElementById("bpCloseBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("bpOpenOneBtn").onclick = () => {
      if (state.pendingAwards < 1) return;
      modal.style.display = "none";
      openSingleDarkAwardModal();
    };
    document.getElementById("bpOpenTenBtn").onclick = () => {
      if (state.pendingAwards < 10) return;
      modal.style.display = "none";
      openMultiDarkAwardsModal(10);
    };
    document.getElementById("bpOpenAllBtn").onclick = () => {
      if (state.pendingAwards < 2) return;
      const allCount = state.pendingAwards;
      modal.style.display = "none";
      openMultiDarkAwardsModal(allCount);
    };
  }

// ==========================================================================
  // 高精細・漆黒のダークスター描画ヘルパー（周りの円なし・純粋な黒星＋発光）
  // ==========================================================================
  function drawHighResDarkStar(canvas, rObj, pulseLevel = 0, sizePx = 240) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = sizePx * dpr;
    canvas.height = sizePx * dpr;
    canvas.style.width = sizePx + "px";
    canvas.style.height = sizePx + "px";

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, sizePx, sizePx);

    const cx = sizePx / 2;
    const cy = sizePx / 2;

    // 1. 背後オーラ（円形の線リングは一切なし）
    const outerGlow = ctx.createRadialGradient(cx, cy, sizePx * 0.06, cx, cy, sizePx * 0.48);
    outerGlow.addColorStop(0, "#ffffff");
    outerGlow.addColorStop(0.24, rObj.color);
    outerGlow.addColorStop(0.6, rObj.glow);
    outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, sizePx * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // 2. 真ん中の「黒色の5芒星（★）」本体
    const spikes = 5;
    const outerR = sizePx * Math.min(0.42, 0.35 + pulseLevel * 0.008);
    const innerR = outerR * 0.45;

    ctx.save();
    ctx.translate(cx, cy);

    ctx.shadowColor = rObj.color;
    ctx.shadowBlur = Math.min(36, sizePx * 0.14);

    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    const blackStarGrad = ctx.createLinearGradient(0, -outerR, 0, outerR);
    blackStarGrad.addColorStop(0, "#1e293b");
    blackStarGrad.addColorStop(0.35, "#090d16");
    blackStarGrad.addColorStop(1, "#000000");
    ctx.fillStyle = blackStarGrad;
    ctx.fill();

    ctx.lineWidth = Math.max(2, sizePx * 0.017);
    ctx.strokeStyle = rObj.color;
    ctx.stroke();

    // 3. 内側の立体ハイライトエッジ
    ctx.shadowBlur = 0;
    const bevelR = outerR * 0.84;
    const bevelInnerR = innerR * 0.84;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? bevelR : bevelInnerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.lineWidth = Math.max(1, sizePx * 0.006);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.stroke();

    // 4. 中心コアの瞳
    const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, innerR * 0.42);
    coreGrad.addColorStop(0, "#ffffff");
    coreGrad.addColorStop(0.45, rObj.color);
    coreGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

// アイコン確率を下げ、100コイン・500コイン・高レア限定1000コイン・エメラルド10個を抽選
  function rollIconForSpecificRarity(baseRarityIdx) {
    const roll = Math.random() * 100;
    const rObj = RARITIES[baseRarityIdx] || RARITIES[0];
    const isHighRarity = baseRarityIdx >= 4; // レジェンダリー以上の高レアリティ判定

    // 10%：エメラルド10個
    if (roll < 10) {
      if (typeof window.addEmeraldBalance === "function") {
        window.addEmeraldBalance(10);
      }
      return {
        isEmerald: true,
        emeraldAmount: 10,
        rarityObj: rObj,
        icon: { id: "emerald_10", name: "💎 エメラルド ×10", rarity: rObj.id },
        isNew: true
      };
    }

    // コイン抽選枠（アイコン確率を下げた分をここに割り当て）
    let coinAmount = 0;
    if (isHighRarity) {
      // 高レアリティ時：15%で1000コイン、15%で500コイン、20%で100コイン（計50%がコイン）
      if (roll < 25) {
        coinAmount = 1000;
      } else if (roll < 40) {
        coinAmount = 500;
      } else if (roll < 60) {
        coinAmount = 100;
      }
    } else {
      // 通常〜中レアリティ時：35%で100コイン、10%で500コイン（計45%がコイン）
      if (roll < 45) {
        coinAmount = 100;
      } else if (roll < 55) {
        coinAmount = 500;
      }
    }

    if (coinAmount > 0) {
      if (typeof window.addCoinBalance === "function") {
        window.addCoinBalance(coinAmount);
      }
      return {
        isCoin: true,
        coinAmount: coinAmount,
        rarityObj: rObj,
        icon: { id: `coin_${coinAmount}`, name: `🪙 ${coinAmount} コイン`, rarity: rObj.id },
        isNew: true
      };
    }

    // 残り（40%〜45%）：アイコン抽選（同レア / 1個上 / 2個上）
    const iconRoll = Math.random() * 100;
    let targetIdx = baseRarityIdx;
    if (iconRoll < 65) {
      targetIdx = baseRarityIdx;
    } else if (iconRoll < 90) {
      targetIdx = Math.min(RARITIES.length - 1, baseRarityIdx + 1);
    } else {
      targetIdx = Math.min(RARITIES.length - 1, baseRarityIdx + 2);
    }

    const iconRarityObj = RARITIES[targetIdx] || RARITIES[0];
    const pool = (typeof GACHA_ICONS_100 !== "undefined" ? GACHA_ICONS_100 : PIXEL_ICONS)
      .filter((ic) => ic && !ic.charId && ic.rarity === iconRarityObj.id);
    const unowned = pool.filter((ic) => !state.unlockedIconIds.includes(ic.id));
    const candidates = unowned.length > 0 ? unowned : (pool.length > 0 ? pool : PIXEL_ICONS.filter((ic) => !ic.charId));
    const picked = candidates[Math.floor(Math.random() * candidates.length)] || PIXEL_ICONS[0];

    const isNew = !state.unlockedIconIds.includes(picked.id);
    if (isNew) {
      state.unlockedIconIds.push(picked.id);
    }

    return {
      isEmerald: false,
      isCoin: false,
      rarityObj: iconRarityObj,
      icon: picked,
      isNew
    };
  }

// ==========================================================================
  // 1個開封モーダル（ガチャ中は文字・ゲージ完全非表示／星と光のみ）
  // ==========================================================================
  function openSingleDarkAwardModal() {
    if (state.pendingAwards <= 0) return;
    getAudioCtx();

    let openModal = document.getElementById("darkAwardOpenModal");
    if (!openModal) {
      openModal = document.createElement("div");
      openModal.id = "darkAwardOpenModal";
      openModal.style.cssText = [
        "position:fixed",
        "inset:0",
        "width:100vw",
        "height:100vh",
        "height:100dvh",
        "z-index:10080",
        "display:none",
        "flex-direction:column",
        "align-items:center",
        "justify-content:center",
        "background:#020617",
        "user-select:none",
        "overflow:hidden",
        "touch-action:manipulation"
      ].join(";");
      document.body.appendChild(openModal);
    }

    let phase = "rarity"; // "rarity" | "split" | "done"
    let rarityIdx = 0;
    let rarityTaps = 0;
    let splitCount = 1;
    let splitTapsLeft = 2;

    openModal.style.display = "flex";

    function renderStage() {
      const curRarity = RARITIES[rarityIdx];
      openModal.style.cursor = "pointer";

      let starSize = 240;
      let gridCols = 1;
      if (splitCount === 2) { starSize = 160; gridCols = 2; }
      else if (splitCount === 4) { starSize = 125; gridCols = 2; }
      else if (splitCount === 8) { starSize = 86; gridCols = 4; }
      else if (splitCount >= 16) { starSize = 68; gridCols = 4; }

      const starsHtml = Array.from({ length: splitCount }, (_, i) => `
        <div style="display:flex; align-items:center; justify-content:center; animation:darkStarShake 0.4s ease;">
          <canvas class="da-stage-star-canvas" data-idx="${i}" style="display:block;"></canvas>
        </div>
      `).join("");

      // ガチャ中は文字・ゲージ・バッジを一切出さず、背景の光と黒星のみ表示
      openModal.innerHTML = `
        <div style="position:absolute; inset:0; background:radial-gradient(circle at 50% 50%, ${curRarity.bgB} 0%, ${curRarity.bgA} 55%, #020617 100%); pointer-events:none;"></div>
        <div style="position:absolute; inset:0; background:repeating-conic-gradient(from ${(rarityTaps + (2 - splitTapsLeft)) * 12}deg at 50% 50%, rgba(255,255,255,0.05) 0deg 10deg, transparent 10deg 20deg); pointer-events:none;"></div>

        <div style="position:relative; z-index:2; width:100%; height:100%; display:flex; align-items:center; justify-content:center; pointer-events:none;">
          <div style="display:grid; grid-template-columns:repeat(${gridCols}, auto); gap:${splitCount >= 8 ? "8px" : "14px"}; align-items:center; justify-content:center; max-width:95vw;">
            ${starsHtml}
          </div>
        </div>
      `;

      openModal.querySelectorAll(".da-stage-star-canvas").forEach((cvs) => {
        drawHighResDarkStar(cvs, curRarity, rarityTaps, starSize);
      });
    }

    function finishAndShowResults() {
      phase = "done";
      openModal.style.cursor = "default";
      openModal.onclick = null;

      state.pendingAwards = Math.max(0, state.pendingAwards - 1);
      const rewardList = [];
      for (let i = 0; i < splitCount; i++) {
        rewardList.push(rollIconForSpecificRarity(rarityIdx));
      }
      saveAwardState();
      updateBackpackButton();
      syncPixelIconToProfileBadge(true);

      const r = RARITIES[rarityIdx];
      playDarkAwardSound("open", rarityIdx);
      triggerScreenShakeAndFlash(rarityIdx + 4, r.glow);

      if (rewardList.length === 1) {
        const single = rewardList[0];
        const dispRarity = single.rarityObj || r;

        if (single.isEmerald) {
          openModal.innerHTML = `
            <div style="position:absolute; inset:0; background:radial-gradient(circle at 50% 42%, #065f46 0%, #022c22 58%, #020617 100%); pointer-events:none;"></div>
            <div style="position:relative; z-index:2; width:100%; max-width:440px; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:space-between; padding:34px 20px; box-sizing:border-box; text-align:center; color:#ffffff;">
              <div>
                <div style="display:inline-block; padding:5px 18px; border-radius:999px; background:#10b981; color:#022c22; font-size:13px; font-weight:900; margin-bottom:10px;">
                  EMERALD BONUS
                </div>
                <div style="font-size:clamp(26px, 4.5vw, 34px); font-weight:900; margin-bottom:4px; color:#6ee7b7;">💎 エメラルド +10</div>
                <div style="font-size:14px; font-weight:900; color:#a7f3d0;">
                  ショップで限定アイコンと交換しよう！
                </div>
              </div>

              <div style="width:176px; height:176px; border-radius:32px; border:4px solid #34d399; box-shadow:0 0 45px rgba(16,185,129,0.75); background:#090d16; display:flex; align-items:center; justify-content:center; font-size:84px;">
                💎
              </div>

              <div style="width:100%; display:flex; gap:10px;">
                <button id="daResultDoneBtn" type="button" style="flex:1; padding:14px; border-radius:16px; border:1.5px solid #34d399; background:linear-gradient(90deg,#10b981,#047857); color:#ffffff; font-size:15px; font-weight:900; cursor:pointer;">
                  受け取る (残:${state.pendingAwards})
                </button>
              </div>
            </div>
          `;

          document.getElementById("daResultDoneBtn").onclick = (e) => {
            e.stopPropagation();
            openModal.style.display = "none";
            if (state.pendingAwards > 0) openBackpackModal();
          };
          return;
        }

        openModal.innerHTML = `
          <div style="position:absolute; inset:0; background:radial-gradient(circle at 50% 42%, ${dispRarity.bgB} 0%, ${dispRarity.bgA} 58%, #020617 100%); pointer-events:none;"></div>
          <div style="position:relative; z-index:2; width:100%; max-width:440px; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:space-between; padding:34px 20px; box-sizing:border-box; text-align:center; color:#ffffff;">
            <div>
              <div style="display:inline-block; padding:5px 18px; border-radius:999px; background:${dispRarity.color}; color:#090d16; font-size:13px; font-weight:900; margin-bottom:10px;">
                ${dispRarity.name}
              </div>
              <div style="font-size:clamp(26px, 4.5vw, 34px); font-weight:900; margin-bottom:4px;">${single.icon.name}</div>
              <div style="font-size:14px; font-weight:900; color:${single.isNew ? "#fde047" : "#cbd5e1"};">
                ${single.isNew ? "✨ NEW！プレイヤーアイコン獲得！" : "獲得済みアイコン"}
              </div>
            </div>

            <div style="width:176px; height:176px; border-radius:32px; overflow:hidden; border:4px solid ${dispRarity.color}; box-shadow:0 0 45px ${dispRarity.glow}; background:#090d16;">
              <canvas id="daResultIconCanvas" style="display:block; image-rendering:pixelated;"></canvas>
            </div>

            <div style="width:100%; display:flex; gap:10px;">
              <button id="daEquipNowBtn" type="button" style="flex:1; padding:14px; border-radius:16px; border:none; background:linear-gradient(90deg,#22c55e,#15803d); color:#ffffff; font-size:15px; font-weight:900; cursor:pointer;">
                アイコンに装備
              </button>
              <button id="daResultDoneBtn" type="button" style="flex:1; padding:14px; border-radius:16px; border:1.5px solid #94a3b8; background:rgba(15,23,42,0.9); color:#ffffff; font-size:15px; font-weight:900; cursor:pointer;">
                閉じる (残:${state.pendingAwards})
              </button>
            </div>
          </div>
        `;

        const resCvs = document.getElementById("daResultIconCanvas");
        if (resCvs) {
          renderPixelIconToCanvas(resCvs, single.icon.id, 168);
          const ctx = resCvs.getContext("2d");
          if (ctx) ctx.imageSmoothingEnabled = false;
        }

        document.getElementById("daEquipNowBtn").onclick = (e) => {
          e.stopPropagation();
          state.equippedIconId = single.icon.id;
          saveAwardState();
          syncPixelIconToProfileBadge(true);
          openModal.style.display = "none";
        };
        document.getElementById("daResultDoneBtn").onclick = (e) => {
          e.stopPropagation();
          openModal.style.display = "none";
          if (state.pendingAwards > 0) openBackpackModal();
        };
      } else {
        openModal.innerHTML = `
          <div style="position:absolute; inset:0; background:radial-gradient(circle at 50% 42%, ${r.bgB} 0%, ${r.bgA} 58%, #020617 100%); pointer-events:none;"></div>
          <div style="position:relative; z-index:2; width:100%; max-width:560px; height:100%; display:flex; flex-direction:column; justify-content:space-between; padding:24px 16px; box-sizing:border-box; text-align:center; color:#ffffff;">
            <div>
              <div style="display:inline-block; padding:4px 16px; border-radius:999px; background:${r.color}; color:#090d16; font-size:12px; font-weight:900; margin-bottom:6px;">
                ${r.name} × ${rewardList.length}個 分裂獲得！
              </div>
              <div style="font-size:22px; font-weight:900;">⚡ ダークアワード開封結果 ⚡</div>
            </div>

            <div style="flex:1; overflow-y:auto; margin:12px 0; display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; align-content:center; padding:4px;">
              ${rewardList.map((item, idx) => `
                <div style="background:rgba(2,6,23,0.82); border:2px solid ${r.color}; border-radius:16px; padding:8px 4px; display:flex; flex-direction:column; align-items:center; gap:4px;">
                  <canvas class="da-split-res-cvs" data-idx="${idx}" style="border-radius:10px; image-rendering:pixelated;"></canvas>
                  <div style="font-size:10px; font-weight:900; color:#ffffff; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${item.icon.name}</div>
                  ${item.isNew ? `<span style="font-size:9px; font-weight:900; color:#fde047;">NEW!</span>` : `<span style="font-size:9px; color:#94a3b8;">GET</span>`}
                </div>
              `).join("")}
            </div>

            <button id="daSplitDoneBtn" type="button" style="width:100%; padding:14px; border-radius:16px; border:none; background:linear-gradient(90deg,#3b82f6,#1d4ed8); color:#ffffff; font-size:16px; font-weight:900; cursor:pointer;">
              受け取って閉じる (残:${state.pendingAwards})
            </button>
          </div>
        `;

        openModal.querySelectorAll(".da-split-res-cvs").forEach((cvs) => {
          const item = rewardList[Number(cvs.dataset.idx)];
          if (item) {
            renderPixelIconToCanvas(cvs, item.icon.id, 54);
            const ctx = cvs.getContext("2d");
            if (ctx) ctx.imageSmoothingEnabled = false;
          }
        });

        document.getElementById("daSplitDoneBtn").onclick = (e) => {
          e.stopPropagation();
          openModal.style.display = "none";
          if (state.pendingAwards > 0) openBackpackModal();
        };
      }
    }

    // 全画面どこをタップしてもフェーズ1 / フェーズ2が進行
    openModal.onclick = () => {
      if (phase === "done") return;

      if (phase === "rarity") {
        rarityTaps++;

        // 30%でフェーズ2へ移行
        if (Math.random() < 0.30) {
          phase = "split";
          splitTapsLeft = 2;
          playDarkAwardSound("tap", rarityIdx + 1);
          triggerScreenShakeAndFlash(3, "rgba(250,204,21,0.4)");
          renderStage();
          return;
        }

        // 残り70%の枠内で、+1, +2, +3... と2倍ずつ確率が下がる昇格抽選
        const rnd = Math.random();
        let jump = 1;
        let threshold = 0;
        for (let step = 1; step <= 7; step++) {
          threshold += Math.pow(0.5, step);
          if (rnd < threshold) {
            jump = step;
            break;
          }
        }

        if (rarityIdx < RARITIES.length - 1) {
          rarityIdx = Math.min(RARITIES.length - 1, rarityIdx + jump);
          const newR = RARITIES[rarityIdx];
          playDarkAwardSound("upgrade", rarityIdx);
          triggerScreenShakeAndFlash(rarityIdx + 2, newR.glow);

          if (rarityIdx >= RARITIES.length - 1) {
            phase = "split";
            splitTapsLeft = 2;
          }
          renderStage();
        } else {
          phase = "split";
          splitTapsLeft = 2;
          renderStage();
        }
        return;
      }

      if (phase === "split") {
        splitTapsLeft--;
        const r = Math.random();
        let mult = 1;
        if (r < 0.25) mult = 2;
        else if (r < 0.375) mult = 4;
        else if (r < 0.4375) mult = 8;
        else mult = 1;

        const prevCount = splitCount;
        splitCount = Math.min(16, splitCount * mult);
        const gained = splitCount - prevCount;

        if (gained > 0) {
          playDarkAwardSound("upgrade", Math.min(7, rarityIdx + 2));
          triggerScreenShakeAndFlash(4, "rgba(250,204,21,0.45)");
        } else {
          playDarkAwardSound("tap", 2);
          triggerScreenShakeAndFlash(2, RARITIES[rarityIdx].glow);
        }

        if (splitTapsLeft <= 0 || splitCount >= 16) {
          renderStage();
          openModal.onclick = null;
          setTimeout(() => {
            finishAndShowResults();
          }, 550);
        } else {
          renderStage();
        }
      }
    };

    renderStage();
  }
  // ==========================================================================
  // 複数まとめて開封モーダル（10個／全て開封）
  // ==========================================================================
  function openMultiDarkAwardsModal(openCount) {
    const actualCount = Math.min(state.pendingAwards, openCount);
    if (actualCount <= 0) return;

    getAudioCtx();
    const results = [];
    let highestRarityIdx = 0;
    for (let i = 0; i < actualCount; i++) {
      const res = rollSingleDarkAward();
      results.push(res);
      if (res.rarityIdx > highestRarityIdx) highestRarityIdx = res.rarityIdx;
    }

    state.pendingAwards = Math.max(0, state.pendingAwards - actualCount);
    saveAwardState();
    updateBackpackButton();
    syncPixelIconToProfileBadge(true);

    playDarkAwardSound("open", highestRarityIdx);
    triggerScreenShakeAndFlash(highestRarityIdx + 4, RARITIES[highestRarityIdx].glow);

    let openModal = document.getElementById("darkAwardOpenModal");
    if (!openModal) {
      openModal = document.createElement("div");
      openModal.id = "darkAwardOpenModal";
      openModal.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:10080",
        "display:none",
        "align-items:center",
        "justify-content:center",
        "background:rgba(2,6,23,0.92)",
        "backdrop-filter:blur(8px)",
        "padding:16px"
      ].join(";");
      document.body.appendChild(openModal);
    }

    openModal.style.display = "flex";
    openModal.innerHTML = `
      <div style="width:100%; max-width:520px; max-height:86vh; display:flex; flex-direction:column; background:#090d16; border:2.5px solid ${RARITIES[highestRarityIdx].color}; border-radius:24px; overflow:hidden; box-shadow:0 0 50px ${RARITIES[highestRarityIdx].glow};">
        <div style="padding:14px 18px; background:#0f172a; border-bottom:1px solid rgba(255,255,255,0.15); display:flex; align-items:center; justify-content:space-between;">
          <div style="font-size:17px; font-weight:900; color:#ffffff;">⚡ ${actualCount}個 まとめて開封結果！</div>
          <button id="daMultiCloseBtn" type="button" style="background:#3b82f6; border:none; color:#ffffff; font-size:12px; font-weight:900; padding:6px 14px; border-radius:10px; cursor:pointer;">OK</button>
        </div>

        <div style="flex:1; overflow-y:auto; padding:14px; display:grid; grid-template-columns:repeat(auto-fill, minmax(105px, 1fr)); gap:10px;">
          ${results.map((res, idx) => `
            <div style="background:rgba(15,23,42,0.95); border:1.5px solid ${res.rarity.color}; border-radius:14px; padding:8px; text-align:center;">
              <canvas class="da-multi-canvas" data-idx="${idx}" style="margin:0 auto 5px auto; display:block; border-radius:10px;"></canvas>
              <div style="font-size:9px; font-weight:900; color:${res.rarity.color};">${res.rarity.name}</div>
              <div style="font-size:10px; font-weight:900; color:#ffffff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${res.icon.name}</div>
              ${res.isNew ? `<div style="font-size:9px; font-weight:900; color:#fde047;">NEW!</div>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
    `;

    openModal.querySelectorAll(".da-multi-canvas").forEach((cvs) => {
      const item = results[Number(cvs.dataset.idx)];
      if (item) renderPixelIconToCanvas(cvs, item.icon.id, 46);
    });

    document.getElementById("daMultiCloseBtn").onclick = () => {
      openModal.style.display = "none";
    };
  }

  // ==========================================================================
  // PART B: キャラクター選択画面 ＆ プロフィール画面（10番と完全連動）
  // ==========================================================================
  const CATEGORY_LABELS = {
    attack_dealer: "アタックディーラー",
    sniper: "スナイパー",
    heavy: "ヘビー",
    supporter: "サポーター",
    killer: "キラー",
    controller: "コントローラー",
    thrower: "スロワー",
    speeder: "スピーダー"
  };

  const BRAWLER_500_TITLES = {
    blaze: "灼熱の実力者",
    viper: "超銀河系アイドル",
    titan: "不滅の兵器",
    saital: "光の魔道士",
    eric: "音なき暗殺者",
    frost: "永久凍土の覇者",
    pom: "邪悪な道化師",
    centaur: "迷宮の斧使い",
    rearn: "糸に踊る者",
    forever: "誇り高き一指し",
    magnarts: "反発"
  };

  const ADMIN_EXCLUSIVE_TITLE = "Code. Ship. Brawl!!";

  const PIXEL_ART_DEFS = {
    blaze: {
      palette: { K: "#090d16", Y: "#facc15", O: "#d97706", W: "#f8fafc", S: "#cbd5e1", R: "#ef4444", D: "#991b1b" },
      rows: [
        "................","....Y..Y..Y.....","....YYYYYYY.....","....OYYYYYO.....",
        "...KWWWWWWWK....","..KWWWWWWWWWK...","..KWWWWKWWKWK...","..KWWWWRWWRWK...",
        "..KWWWWWWWWWK...","...KWWWWWWWK....","....KWSWSWK.....","..DDRRRRRRRDD...",
        ".DRRRRRRRRRRRD..",".DRRKWWWWWKRRD..",".DRRKWSWSWKRRD..","................"
      ]
    },
    viper: {
      palette: { K: "#1e1b4b", P: "#f472b6", M: "#db2777", F: "#ffe4e6", C: "#fda4af", E: "#be185d", W: "#ffffff", D: "#831843" },
      rows: [
        "................","....PPPPPPP.....","...PPPPPPPPP....","..MMPPPPPPPPM...",
        ".MMPPPPPPPPPPM..",".MPPPFFFFFPPPPM.",".MPPFFFFFFFPPPM.",".MPPFFEWFFEWFPPM",
        ".MPPFFEEFFEEFPPM",".MPPFCFFFFFCFPPM",".MPPPFFFFFFPPPPM",".MMPPPKFFKPPPPM.",
        ".MMPPPDDDDDDPPM.","..MPPDDDDDDDDPM.","..MPDDDDDDDDDDM.","................"
      ]
    },
    titan: {
      palette: { K: "#090d16", L: "#e2d6f3", G: "#64587c", D: "#2d2640", B: "#1e192b" },
      rows: [
        "................","......LLL.......",".....LLLLL......","...KDDDDDDDK....",
        "..KDDDDDDDDDK...","..KDDLLLLLLLDK..","..KDDLLLLLLLDK..","..KDDDDDDDDDK...",
        "...KDDDDDDDK....",".LLGGGGGGGGGGLL.",".GGGGBBBBBBBGGG.",".GGGBBBBBBBBBGG.",
        ".GGGBBBLLBBBBGG.",".GGGBBLLLLBBBGG.",".GGGBBBBBBBBBGG.","................"
      ]
    },
    saital: {
      palette: { K: "#064e3b", M: "#6ee7b7", G: "#34d399", W: "#ffffff", F: "#f8fafc", Y: "#fef08a", E: "#1e293b", C: "#fef3c7" },
      rows: [
        "................","......MMM.......",".....MMMMM......","....MMMMMMM.....",
        "...MMMMMMMMM....","..GGGGGGGGGGG...","..WFFFFFFFFFW...",".WWFFFFFFFFFWW..",
        ".WFFFEFFYYGFFW..",".WFFFFFFYGGGFW..",".WFFFFFFYYGFFW..",".WFFFFFFFFFFFW..",
        "..WCCCCCCCCCW...","..CCCCCCCCCCC...",".MMMMMMGMMMMMMM.","................"
      ]
    },
    eric: {
      palette: { K: "#090d16", N: "#1e293b", M: "#cbd5e1", F: "#fcd34d", R: "#e11d48", D: "#9f1239", W: "#ffffff" },
      rows: [
        "................","....KKKKKKK.....","...KKKKKKKKK....","..MMMMMMMMMMM...",
        "..MMMMMMMMMMM...","..KKKKKKKKKKK...","..KKFFFFFFFKK...","..KKFFKWWKFFK...",
        "..KKFFFFFFFFK...","..RRRRRRRRRRR...",".DRRRRRRRRRRRD..",".DRRRRRRRRRRRD..",
        ".NNNDRRRRRDNNN..",".NNNNDRRRDNNNN..",".NNNNNNNNNNNNN..","................"
      ]
    },
    frost: {
      palette: { C: "#67e8f9", B: "#06b6d4", F: "#e0f2fe", W: "#ffffff", D: "#0891b2", K: "#083344" },
      rows: [
        "................","...C..C..C..C...","...C.CCC.CCC.C..","...CCCCCCCCCCC..",
        "...BCCCCCCCCCB..","..KFFFFFFFFFFFK.","..KFFFFFFFFFFFK.","..KFFBBFFFFBBFK.",
        "..KFFBWFFFFBWFK.","..KFFFFFFFFFFFK.","...KFFFFFFFFFK..",".WWWWWWWWWWWWWW.",
        ".WWWWWWWWWWWWWW.",".DDDWWWWWWWWDDD.",".DDDDDDDDDDDDDD.","................"
      ]
    },
    pom: {
      palette: { P: "#a855f7", V: "#6b21a8", Y: "#facc15", F: "#fcd34d", E: "#1e293b", D: "#3b0764", L: "#ec4899" },
      rows: [
        "................","......PPP.......",".....PPPPP......","....PPPPPPP.....",
        "...PPPYPYPPP....","..VVVVVVVVVVV...","..YYFFFFFFFYY...",".YYYFFFFFFFYYY..",
        ".YYFFFEFFFEFFYY.",".YYFFFFFFFFFFYY.","..YYFFFFFFFFYY..","...DDDDDDDDDD...",
        "..DDDDDDDDDDDD..",".DDDDLLLLLLDDDD.",".DDDDDDDDDDDDDD.","................"
      ]
    },
    centaur: {
      palette: { C: "#06b6d4", L: "#38bdf8", F: "#fed7aa", H: "#78350f", E: "#1e293b", O: "#d97706", W: "#e2e8f0" },
      rows: [
        "................","....CCCCCCC.....","...CCCCCCCCC....","..CCCCCCCCCCC...",
        "..HHFFFFFFFHH...","..HHFFFEFFFEH...","..HHFFFFFFFFH...","...HFFFFFFFFH...",
        "....OOOOOOOO....","..OOOOOOOOOOOO..",".OOOOOOOOOOOOLL.",".OOOOOOOOOOOLLL.",
        ".HHHHHHHHHHHWLL.",".HHHHHHHHHHHW...",".HHHHHHHHHHHW...","................"
      ]
    },
    rearn: {
      palette: { P: "#7e22ce", L: "#d8b4fe", W: "#f3e8ff", A: "#a855f7", D: "#4c1d95" },
      rows: [
        "................",".PPPPPPPPPPPPPP.","..L....L.....L..","..L..WWWWW...L..",
        "..L.WWWWWWW..L..","..L.WWWAWWAW.L..","..L.WWWWWWWW.L..","..L..WWWWWW..L..",
        "...L.DDDDDD.L...",".WWWDDDDDDDDWWW.",".WWWDDDDDDDDWWW.","....DDDDDDDD....",
        "...DDDDDDDDDD...","..DDDDDDDDDDDD..","..DDDDDDDDDDDD..","................"
      ]
    },
    forever: {
      palette: { K: "#0f172a", Y: "#facc15", L: "#fde047", C: "#38bdf8", W: "#e0f2fe" },
      rows: [
        "................","..KK........KK..","...KK......KK...","....LLLLLLLL....",
        "...LLLLLLLLLL...","...KKKKKKKKKK...","...KKCCKKCCKK...","...KKKKKKKKKK...",
        "....LLLLLLLL....",".W..YYYYYYYY..W.",".WWYYYYYYYYYYWW.",".WKKKKKKKKKKKKW.",
        "..YYYYYYYYYYYY..","..KKKKKKKKKKKK..","...YYYYYYYYYY...","................"
      ]
    },
magnarts: {
      palette: { K: "#090d16", S: "#94a3b8", D: "#1e293b", M: "#334155", R: "#ef4444", B: "#3b82f6", C: "#38bdf8", W: "#ffffff", Y: "#facc15", O: "#f59e0b" },
      rows: [
        ".....SSSSSSSSS..",
        "....SS.......SS.",
        "....SS.......SS.",
        "....SS.......SS.",
        "....RR.......BB.",
        "....RR.......BB.",
        "...DDDDDDDDDDDD.",
        ".RRDKKKKKKKKKKD.",
        ".RRDKKRRRKKCCCD.",
        ".OODKKWWWKKWWWD.",
        ".RRDKKRRRKKCCWD.",
        ".OODKKKKKKKKKKD.",
        ".RRDKKKYYYYYYKD.",
        "...DDDDDDDDDDDD.",
        "..RRRMMMMMMMMBBB",
        "..RRRMMMMMMMMBBB"
      ]
    }
  };

  function buildPixelPortraitSvg(brawlerId, className = "") {
    const raw = (brawlerId && typeof brawlerId === "object") ? (brawlerId.id || brawlerId.name) : brawlerId;
    let idLow = String(raw || "blaze").toLowerCase();
    if (idLow.includes("マグ") || idLow.includes("magnarts")) idLow = "magnarts";
    const def = PIXEL_ART_DEFS[idLow] || PIXEL_ART_DEFS.blaze;
    let rects = "";
    for (let y = 0; y < def.rows.length; y++) {
      const row = def.rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== "." && def.palette[ch]) {
          rects += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${def.palette[ch]}"/>`;
        }
      }
    }
    return `
      <svg viewBox="0 0 16 16" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" class="${className}" style="display:block; image-rendering:pixelated;">
        ${rects}
      </svg>
    `;
  }

  function buildPixelPortraitSvg(brawlerId, className = "") {
    const raw = (brawlerId && typeof brawlerId === "object") ? (brawlerId.id || brawlerId.name) : brawlerId;
    let idLow = String(raw || "blaze").toLowerCase();
    if (idLow.includes("マグ") || idLow.includes("magnarts")) idLow = "magnarts";
    const def = PIXEL_ART_DEFS[idLow] || PIXEL_ART_DEFS.blaze;
    let rects = "";
    for (let y = 0; y < def.rows.length; y++) {
      const row = def.rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== "." && def.palette[ch]) {
          rects += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${def.palette[ch]}"/>`;
        }
      }
    }
    return `
      <svg viewBox="0 0 16 16" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" class="${className}" style="display:block; image-rendering:pixelated;">
        ${rects}
      </svg>
    `;
  }

  function buildPixelPortraitSvg(brawlerId, className = "") {
    const raw = (brawlerId && typeof brawlerId === "object") ? (brawlerId.id || brawlerId.name) : brawlerId;
    let idLow = String(raw || "blaze").toLowerCase();
    if (idLow.includes("マグ") || idLow.includes("magnarts")) idLow = "magnarts";

    const fallbackMagnarts = {
      palette: { K: "#090d16", S: "#94a3b8", D: "#1e293b", M: "#334155", R: "#ef4444", B: "#3b82f6", C: "#38bdf8", W: "#ffffff", Y: "#facc15", O: "#f59e0b" },
      rows: [
        ".....SSSSSSSSS..",
        "....SS.......SS.",
        "....SS.......SS.",
        "....SS.......SS.",
        "....RR.......BB.",
        "....RR.......BB.",
        "...DDDDDDDDDDDD.",
        ".RRDKKKKKKKKKKD.",
        ".RRDKKRRRKKCCCD.",
        ".OODKKWWWKKWWWD.",
        ".RRDKKRRRKKCCWD.",
        ".OODKKKKKKKKKKD.",
        ".RRDKKKYYYYYYKD.",
        "...DDDDDDDDDDDD.",
        "..RRRMMMMMMMMBBB",
        "..RRRMMMMMMMMBBB"
      ]
    };

    const defs = (typeof PIXEL_ART_DEFS === "object" && PIXEL_ART_DEFS) ? PIXEL_ART_DEFS : {};
    let def = defs[idLow] || (idLow === "magnarts" ? fallbackMagnarts : defs.blaze);
    if (!def || !Array.isArray(def.rows) || !def.palette) {
      def = fallbackMagnarts;
    }

    let rects = "";
    for (let y = 0; y < def.rows.length; y++) {
      const row = def.rows[y] || "";
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== "." && def.palette[ch]) {
          rects += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${def.palette[ch]}"/>`;
        }
      }
    }
    return `
      <svg viewBox="0 0 16 16" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" class="${className}" style="display:block; image-rendering:pixelated;">
        ${rects}
      </svg>
    `;
    window.buildPixelPortraitSvg = buildPixelPortraitSvg;
  if (typeof getVisualTheme === "function") window.getVisualTheme = getVisualTheme;
  }

  const THEME_COLOR_STYLES = {
    amber: { cardBg: "linear-gradient(155deg, #450a0a 0%, #991b1b 55%, #ea580c 100%)", accent: "#fbbf24", glow: "rgba(251, 191, 36, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(251,191,36,0.28), transparent 65%)" },
    pink: { cardBg: "linear-gradient(155deg, #3b0764 0%, #86198f 55%, #db2777 100%)", accent: "#f472b6", glow: "rgba(244, 114, 182, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(244,114,182,0.34), transparent 65%)" },
    purple: { cardBg: "linear-gradient(155deg, #1e1b4b 0%, #4c1d95 55%, #7e22ce 100%)", accent: "#c084fc", glow: "rgba(192, 132, 252, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(192,132,252,0.32), transparent 65%)" },
    emerald: { cardBg: "linear-gradient(155deg, #064e3b 0%, #047857 55%, #10b981 100%)", accent: "#6ee7b7", glow: "rgba(110, 231, 183, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(110,231,183,0.32), transparent 65%)" },
    rose: { cardBg: "linear-gradient(155deg, #090d16 0%, #881337 55%, #e11d48 100%)", accent: "#fda4af", glow: "rgba(253, 164, 175, 0.45)", pattern: "repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 8px, transparent 8px, transparent 16px)" },
    cyan: { cardBg: "linear-gradient(155deg, #083344 0%, #0e7490 55%, #06b6d4 100%)", accent: "#67e8f9", glow: "rgba(103, 232, 249, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(103,232,249,0.35), transparent 65%)" },
    yellow: { cardBg: "linear-gradient(155deg, #422006 0%, #854d0e 52%, #eab308 100%)", accent: "#fef08a", glow: "rgba(254, 240, 138, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(254,240,138,0.32), transparent 65%)" },
    magnarts: { cardBg: "linear-gradient(155deg, #1e1b4b 0%, #3b0764 55%, #1d4ed8 100%)", accent: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)", pattern: "radial-gradient(circle at 20% 50%, rgba(239,68,68,0.28), rgba(59,130,246,0.28) 45%, transparent 70%)" }
  };

  function getVisualTheme(brawler) {
    if (brawler && String(brawler.id || "").toLowerCase() === "magnarts") {
      return THEME_COLOR_STYLES.magnarts;
    }
    const key = String(brawler && brawler.themeColor || "amber").toLowerCase();
    return THEME_COLOR_STYLES[key] || THEME_COLOR_STYLES.amber;
  }

  function getCategoryLabel(brawler) {
    const raw = String(brawler && brawler.category || "");
    return CATEGORY_LABELS[raw] || raw || "ファイター";
  }

  function getBrawler500Title(brawler) {
    const idLow = String(brawler && brawler.id || "").toLowerCase();
    return BRAWLER_500_TITLES[idLow] || `${brawler.name}の実力者`;
  }

  function getCurrentlySelectedId() {
    try {
      const saved = localStorage.getItem("bs_selected_brawler_id") ||
                    localStorage.getItem("selectedBrawler") ||
                    localStorage.getItem("selectedRole") ||
                    localStorage.getItem("shadowBrawl_selectedBrawler");
      if (saved && typeof saved === "string" && saved.trim()) return saved.trim();
    } catch (e) {}

    if (typeof selectedData !== "undefined" && selectedData && selectedData.id) return selectedData.id;
    if (typeof window.selectedData !== "undefined" && window.selectedData && window.selectedData.id) return window.selectedData.id;
    if (typeof selectedBrawler !== "undefined" && selectedBrawler) return typeof selectedBrawler === "string" ? selectedBrawler : selectedBrawler.id;
    if (typeof window.selectedBrawler !== "undefined" && window.selectedBrawler) return typeof window.selectedBrawler === "string" ? window.selectedBrawler : window.selectedBrawler.id;
    if (typeof currentBrawler !== "undefined" && currentBrawler) return typeof currentBrawler === "string" ? currentBrawler : currentBrawler.id;
    if (typeof selectedRole !== "undefined" && selectedRole) return selectedRole;
    return "blaze";
  }

  function applyBrawlerSelectionToGame(brawlerObj) {
    if (!brawlerObj) return;
    const bId = String(brawlerObj.id);

    try {
      localStorage.setItem("bs_selected_brawler_id", bId);
      localStorage.setItem("selectedBrawler", bId);
      localStorage.setItem("selectedRole", bId);
      localStorage.setItem("shadowBrawl_selectedBrawler", bId);
    } catch (e) {}

    try {
      window.selectedData = brawlerObj;
      window.selectedRole = bId;
      window.selectedBrawler = bId;
      if (typeof selectedData !== "undefined") selectedData = brawlerObj;
      if (typeof selectedRole !== "undefined") selectedRole = bId;
      if (typeof selectedBrawler !== "undefined") selectedBrawler = bId;
    } catch (e) {}

    try {
      if (typeof selectBrawler === "function") selectBrawler(bId);
      else if (typeof window.selectBrawler === "function") window.selectBrawler(bId);
    } catch (e) {}

    const legacyModal = document.getElementById("brawlerSelectModal") || document.getElementById("characterSelectModal");
    if (legacyModal) {
      const btns = legacyModal.querySelectorAll("button, [data-brawler], [data-id]");
      for (const btn of btns) {
        const attr = (btn.getAttribute("data-brawler") || btn.getAttribute("data-id") || "").toLowerCase();
        const txt = (btn.textContent || "");
        if ((attr && attr === bId.toLowerCase()) || txt.includes(brawlerObj.name)) {
          btn.click();
          break;
        }
      }
    }

    const nameDisp = document.getElementById("homeHeroNameDisplay") || document.getElementById("selectedBrawlerName");
    const subTag = document.getElementById("homeHeroSubTag") || document.getElementById("selectedBrawlerTagline");
    const catBadge = document.getElementById("homeSelectedCatBadge");
    const miniIcon = document.getElementById("homeSelectedMiniIcon");
    const heroPreview = document.getElementById("homeSelectedHeroPreview") || document.getElementById("homeHeroSvgContainer");

    if (nameDisp) nameDisp.textContent = `${String(brawlerObj.enName || bId).toUpperCase()} - ${brawlerObj.name}`;
    if (subTag && (brawlerObj.tagline || brawlerObj.desc)) subTag.textContent = brawlerObj.tagline || brawlerObj.desc;
    if (catBadge) catBadge.textContent = getCategoryLabel(brawlerObj);
    if (miniIcon && brawlerObj.svgMini) miniIcon.innerHTML = brawlerObj.svgMini;
    if (heroPreview && (brawlerObj.svgLarge || brawlerObj.svgMini)) heroPreview.innerHTML = brawlerObj.svgLarge || brawlerObj.svgMini;
  }

  function getProfileDisplayBrawlerId() {
    try {
      const saved = localStorage.getItem("bs_profile_showcase_brawler");
      if (saved && saved.trim()) return saved.trim();
    } catch (e) {}
    return "blaze";
  }

  function setProfileDisplayBrawlerId(brawlerId) {
    try {
      localStorage.setItem("bs_profile_showcase_brawler", String(brawlerId));
    } catch (e) {}
  }

  function getAccountPlayerName() {
    try {
      if (typeof currentUser !== "undefined" && currentUser) {
        if (currentUser.displayName) return String(currentUser.displayName);
        if (currentUser.username) return String(currentUser.username);
        if (currentUser.name) return String(currentUser.name);
      }
      if (window.currentUser) {
        if (window.currentUser.displayName) return String(window.currentUser.displayName);
        if (window.currentUser.username) return String(window.currentUser.username);
        if (window.currentUser.name) return String(window.currentUser.name);
      }
      if (typeof accountName === "string" && accountName.trim()) return accountName.trim();
      if (typeof window.accountName === "string" && window.accountName.trim()) return window.accountName.trim();
    } catch (e) {}

    const domCandidates = [
      document.getElementById("homeAccountName"),
      document.getElementById("accountNameDisplay"),
      document.getElementById("homePlayerName"),
      document.getElementById("playerNameDisplay"),
      document.getElementById("userNameDisplay"),
      document.querySelector("[data-account-name]"),
      document.querySelector("[data-player-name]")
    ].filter(Boolean);
    for (const el of domCandidates) {
      const txt = (el.textContent || "").trim();
      if (txt && txt !== "プレイヤー") return txt;
    }

    const keys = ["accountName", "shadowBrawl_accountName", "shadowBrawl_username", "username", "playerName", "shadowBrawl_playerName"];
    for (const k of keys) {
      try {
        const val = localStorage.getItem(k);
        if (val && val.trim()) return val.trim();
      } catch (e) {}
    }
    return "プレイヤー";
  }

  function getEquippedTitle() {
    try { return localStorage.getItem("bs_equipped_title") || ""; } catch (e) { return ""; }
  }

  function setEquippedTitle(titleText) {
    const val = String(titleText || "");
    try { localStorage.setItem("bs_equipped_title", val); } catch (e) {}
    const homeTitleEl = document.getElementById("homePlayerTitleDisplay") || document.getElementById("playerTitleDisplay");
    if (homeTitleEl) homeTitleEl.textContent = val ? `「${val}」` : "";
  }

  function classifyFiveStep(rawStr) {
    const s = String(rawStr || "");
    if (s.includes("極遅")) return { label: "鈍足", step: 1, color: "#94a3b8" };
    if (s.includes("とても遅い") || s.includes("やや遅") || s.includes("遅め") || s.includes("遅い")) {
      return { label: "遅い", step: 2, color: "#60a5fa" };
    }
    if (s.includes("加速") || s.includes("超高速") || s.includes("2倍")) {
      return { label: "高速", step: 5, color: "#f43f5e" };
    }
    if (s.includes("やや速") || s.includes("早め") || s.includes("速い") || s.includes("早い")) {
      return { label: "早い", step: 4, color: "#fbbf24" };
    }
    return { label: "普通", step: 3, color: "#4ade80" };
  }

  function renderFiveStepScale(rawStr) {
    const meta = classifyFiveStep(rawStr);
    const bars = [1, 2, 3, 4, 5].map((n) => {
      const active = n <= meta.step;
      return `<span style="flex:1; height:5px; border-radius:999px; background:${active ? meta.color : "rgba(148,163,184,0.22)"};"></span>`;
    }).join("");
    return `
      <div style="display:flex; flex-direction:column; gap:4px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:13px; font-weight:900; color:${meta.color};">${meta.label}</span>
          <span style="font-size:10px; font-weight:800; color:#94a3b8;">Lv.${meta.step}/5</span>
        </div>
        <div style="display:flex; gap:3px;">${bars}</div>
        <div style="font-size:10px; font-weight:700; color:#cbd5e1; line-height:1.25;">${rawStr || ""}</div>
      </div>
    `;
  }

function getBrawlerMainSvgHtml(brawler, sizePx = 190) {
    if (!brawler) return "";
    const roleId = String(brawler.id || "blaze").toLowerCase();
    const uid = `bs-brawler-stage-${roleId}-${Math.random().toString(36).slice(2, 7)}`;

    setTimeout(() => {
      const canvas = document.getElementById(uid);
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const stageW = sizePx + 50; // 武器やマント・帽子が絶対に切れない左右余白
      const stageH = sizePx + 40; // 頭頂部から足元まで収まる上下余白
      canvas.width = Math.floor(stageW * dpr);
      canvas.height = Math.floor(stageH * dpr);

// drawBrawlerModelOnly が参照するキャラクター状態オブジェクト
      const previewEnt = {
        id: roleId,
        role: roleId,
        isPreview: true, // ← 追加：プレビュー用であることを明示
        facingAngle: Math.PI / 2,
        capePhase: 0,
        walkAnim: 0,
        isFlashing: false,
        hitFlash: 0
      };

      let t = 0;
      function renderLoop() {
        if (!document.body.contains(canvas)) return;

        // バトル中はプレビューを描画しない（クローン防止）
        const gs = (typeof gameState !== "undefined" && gameState) ? gameState : window.gameState;
        if (gs && (gs.status === "playing" || gs.status === "battle" || gs.status === "active")) {
          requestAnimationFrame(renderLoop);
          return;
        }

        t += 0.04;
        previewEnt.capePhase += 0.08;
        previewEnt.walkAnim += 0.05;
        // 正面（Math.PI / 2）を向きつつ、目線と顔が自然に少しだけ左右に動く
        previewEnt.facingAngle = Math.PI / 2 + Math.sin(t * 0.8) * 0.28;

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, stageW, stageH);

if (typeof drawBrawlerModelOnly === "function") {
          // 足元を stageH * 0.80 に配置し、頭上の王冠・帽子まで余白内に完全表示
          drawBrawlerModelOnly(ctx, previewEnt, stageW / 2, stageH * 0.80, 2.15);
        }
        ctx.restore();

        requestAnimationFrame(renderLoop);
      }
      renderLoop();
    }, 50); // ← もしこの上が setTimeout(() => { ... ならここも閉じます

    return `
      <div style="width:${sizePx}px; height:${sizePx}px; display:flex; align-items:center; justify-content:center; overflow:visible; position:relative;">
        <canvas id="${uid}" style="width:${sizePx + 50}px; height:${sizePx + 40}px; display:block; pointer-events:none; flex-shrink:0;"></canvas>
      </div>
    `;
  }
  function injectBrawlRosterStyles() {
    const oldStyle = document.getElementById("brawlStarsRosterCss");
    if (oldStyle) oldStyle.remove();
    const style = document.createElement("style");
    style.id = "brawlStarsRosterCss";
    style.textContent = `
      #brawlStarsRosterOverlay {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        z-index: 10040;
        display: none;
        flex-direction: column;
        background: #020617;
        color: #f8fafc;
        user-select: none;
        overflow: hidden;
        margin: 0;
        padding: 0;
      }
      .bs-3row-grid-track {
        flex: 1;
        width: 100%;
        height: 100%;
        display: grid;
        grid-template-rows: repeat(3, 1fr);
        grid-auto-flow: column;
        grid-auto-columns: minmax(265px, 32vw);
        gap: 10px;
        padding: 10px 14px;
        margin: 0;
        overflow-x: auto;
        overflow-y: hidden;
        background: radial-gradient(circle at 50% 30%, #0f172a 0%, #020617 100%);
        box-sizing: border-box;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: thin;
        scrollbar-color: #fbbf24 #090d16;
      }
      .bs-3row-grid-track::-webkit-scrollbar { height: 6px; }
      .bs-3row-grid-track::-webkit-scrollbar-track { background: #090d16; }
      .bs-3row-grid-track::-webkit-scrollbar-thumb { background: linear-gradient(90deg, #f59e0b, #fde047); border-radius: 999px; }

      .bs-3row-card {
        width: 100%;
        height: 100%;
        border-radius: 18px;
        position: relative;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: flex-start;
        overflow: hidden;
        cursor: pointer;
        border: 2px solid rgba(255, 255, 255, 0.22);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.55);
        box-sizing: border-box;
        padding: 0;
        transition: filter 0.14s ease, transform 0.14s ease;
      }
      .bs-3row-card:hover { filter: brightness(1.1); }
      .bs-3row-card:active { transform: scale(0.97); }
      .bs-3row-card.is-selected {
        border: 3.5px solid #fde047;
        box-shadow: 0 0 18px rgba(250, 204, 21, 0.45), inset 0 0 22px rgba(250, 204, 21, 0.35);
      }

      .bs-pixel-left-dock {
        height: 100%;
        aspect-ratio: 1 / 1;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
        margin: 0;
        box-sizing: border-box;
        position: relative;
        z-index: 2;
        background: linear-gradient(90deg, rgba(2,6,23,0.38) 0%, rgba(2,6,23,0.06) 100%);
        border-right: 1.5px solid rgba(255,255,255,0.14);
      }
      .bs-pixel-left-dock svg {
        width: 100%;
        height: 100%;
        display: block;
        filter: drop-shadow(2px 2px 6px rgba(0,0,0,0.65));
      }

      #bsBrawlerDetailModal {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        z-index: 10055;
        display: none;
        flex-direction: column;
        justify-content: space-between;
        color: #f8fafc;
        user-select: none;
        overflow: hidden;
      }
      .bs-detail-main-grid {
        flex: 1;
        width: 100%;
        height: 100%;
        display: grid;
        grid-template-columns: minmax(210px, 1fr) minmax(200px, 1.05fr) minmax(270px, 1.35fr);
        gap: 14px;
        padding: 12px 18px;
        box-sizing: border-box;
        overflow: hidden;
        align-items: center;
      }
      @media (max-width: 780px) {
        .bs-detail-main-grid {
          grid-template-columns: 1fr;
          grid-template-rows: auto auto 1fr;
          overflow-y: auto;
          padding: 10px 14px;
        }
      }

      @keyframes bsCharacterTurntableSpin {
        0% { transform: perspective(650px) rotateY(0deg) translateY(0px); }
        25% { transform: perspective(650px) rotateY(90deg) translateY(-6px); }
        50% { transform: perspective(650px) rotateY(180deg) translateY(0px); }
        75% { transform: perspective(650px) rotateY(270deg) translateY(-6px); }
        100% { transform: perspective(650px) rotateY(360deg) translateY(0px); }
      }
      @keyframes bsPedestalPulse {
        0%, 100% { transform: scale(1); opacity: 0.75; }
        50% { transform: scale(1.08); opacity: 1; }
      }
      .bs-spinning-hero {
        animation: bsCharacterTurntableSpin 5.2s linear infinite;
        transform-style: preserve-3d;
        cursor: pointer;
        overflow: visible !important;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .bs-spinning-hero svg {
        width: clamp(150px, 26vh, 220px) !important;
        height: auto !important;
        max-height: clamp(150px, 26vh, 220px) !important;
        overflow: visible !important;
        filter: drop-shadow(0 14px 22px rgba(0,0,0,0.75));
      }
      .bs-spinning-hero svg * {
        transform-box: fill-box;
      }

      #bsCustomProfileOverlay {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        z-index: 10065;
        display: none;
        flex-direction: column;
        background: #020617;
        color: #f8fafc;
        user-select: none;
        overflow: hidden;
      }
      .bs-profile-split {
        flex: 1;
        width: 100%;
        height: 100%;
        display: grid;
        grid-template-columns: minmax(275px, 0.94fr) minmax(320px, 1.36fr);
        gap: 14px;
        padding: 12px 16px;
        box-sizing: border-box;
        overflow: hidden;
      }
      @media (max-width: 780px) {
        .bs-profile-split {
          grid-template-columns: 1fr;
          grid-template-rows: auto 1fr;
          overflow-y: auto;
          padding: 10px 12px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureBrawlRosterOverlay() {
    injectBrawlRosterStyles();
    let overlay = document.getElementById("brawlStarsRosterOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "brawlStarsRosterOverlay";
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  window.openBrawlStarsRosterModal = function() {
    checkTrophyMilestonesForDarkAwards();
    const overlay = ensureBrawlRosterOverlay();
    overlay.style.display = "flex";
    renderBrawlStarsRoster();
  };

  function closeBrawlStarsRosterModal() {
    const overlay = document.getElementById("brawlStarsRosterOverlay");
    if (overlay) overlay.style.display = "none";
  }

  function renderBrawlStarsRoster() {
    const overlay = ensureBrawlRosterOverlay();
    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) ? BRAWLER_ROSTER : [];
    const selectedId = getCurrentlySelectedId();
    const allTrophies = getSyncedTrophyMap();
    const totalTrophies = getSyncedTotalTrophies();

    overlay.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 14px; background:#090d16; border-bottom:2px solid rgba(251,191,36,0.35); flex-shrink:0;">
        <div style="display:flex; align-items:center; gap:10px;">
          <button id="bsRosterBackBtn" type="button" style="position:relative; z-index:10; background:linear-gradient(180deg,#334155,#0f172a); border:1.5px solid #94a3b8; color:#ffffff; font-weight:900; font-size:12px; padding:6px 14px; border-radius:10px; cursor:pointer;">
            ◀ 戻る
          </button>
          <span style="font-size:16px; font-weight:900; color:#ffffff; letter-spacing:0.5px;">キャラクター選択</span>
        </div>

        <div style="background:rgba(245,158,11,0.18); border:1.5px solid #f59e0b; border-radius:10px; padding:4px 12px; font-size:13px; font-weight:900; color:#fbbf24;">
          🏆 総トロ: ${totalTrophies}
        </div>
      </div>

      <div id="bsRosterScrollTrack" class="bs-3row-grid-track">
        ${roster.map((b) => {
          const theme = getVisualTheme(b);
          const trophy = Number(allTrophies[b.id]) || 0;
          const isSel = String(b.id).toLowerCase() === String(selectedId).toLowerCase();
          const categoryText = getCategoryLabel(b);

          return `
            <div class="bs-3row-card ${isSel ? "is-selected" : ""}" data-brawler-id="${b.id}" style="background:${theme.cardBg};">
              <div style="position:absolute; inset:0; background:${theme.pattern}; pointer-events:none;"></div>

              <div class="bs-pixel-left-dock">
                ${buildPixelPortraitSvg(b.id)}
              </div>

              <div style="position:relative; z-index:2; flex:1; min-width:0; height:100%; display:flex; flex-direction:column; justify-content:space-between; padding:8px 10px; box-sizing:border-box;">
                <div style="display:flex; justify-content:flex-end; align-items:center; min-height:18px;">
                  ${isSel ? `<span style="background:#fde047; color:#090d16; font-size:10px; font-weight:900; padding:1px 8px; border-radius:999px; box-shadow:0 2px 6px rgba(0,0,0,0.6);">選択中 ✓</span>` : ""}
                </div>

                <div style="width:100%; display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-end; text-align:left; gap:3px;">
                  <span style="display:inline-block; background:rgba(2,6,23,0.78); border:1px solid ${theme.accent}; color:${theme.accent}; font-size:clamp(9px, 1.35vh, 11px); font-weight:900; padding:1px 7px; border-radius:6px; line-height:1.25; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${categoryText}
                  </span>

                  <div style="font-size:clamp(14px, 2.2vh, 18px); font-weight:900; color:#ffffff; text-shadow:0 2px 6px rgba(0,0,0,0.9); line-height:1.15; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${b.name}
                  </div>

                  <div style="display:inline-flex; align-items:center; gap:3px; background:rgba(2,6,23,0.88); border:1.5px solid #f59e0b; color:#fbbf24; font-size:clamp(11px, 1.65vh, 13px); font-weight:900; padding:1px 9px; border-radius:999px; line-height:1.2;">
                    🏆 ${trophy}
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    const backBtn = document.getElementById("bsRosterBackBtn");
    if (backBtn) {
      backBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeBrawlStarsRosterModal();
      });
    }

    overlay.querySelectorAll(".bs-3row-card").forEach((card) => {
      card.addEventListener("click", () => {
        const bId = card.dataset.brawlerId;
        const targetBrawler = roster.find((item) => String(item.id) === String(bId));
        if (targetBrawler) openBrawlerDetailSheet(targetBrawler);
      });
    });
  }

  function openBrawlerDetailSheet(brawler) {
    injectBrawlRosterStyles();
    checkTrophyMilestonesForDarkAwards();

    const theme = getVisualTheme(brawler);
    const trophyMap = getSyncedTrophyMap();
    const trophy = Number(trophyMap[brawler.id]) || 0;
    const isSelected = String(getCurrentlySelectedId()).toLowerCase() === String(brawler.id).toLowerCase();
    const categoryText = getCategoryLabel(brawler);
    const stats = brawler.stats || {};
    const title500 = getBrawler500Title(brawler);

    let detailModal = document.getElementById("bsBrawlerDetailModal");
    if (!detailModal) {
      detailModal = document.createElement("div");
      detailModal.id = "bsBrawlerDetailModal";
      document.body.appendChild(detailModal);
    }

    const hpNum = Number(stats.hp) || 7000;
    const hpBarPct = Math.min(100, Math.round((hpNum / 14000) * 100));
    const next10Milestone = Math.min(500, (Math.floor(trophy / 10) + 1) * 10);
    const pctTo500 = Math.min(100, Math.round((trophy / 500) * 100));

    // ドット絵コインSVG（絵文字なし）
    const pixelCoinSvg = (size = 18) => `
      <svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block; flex-shrink:0; image-rendering:pixelated;">
        <rect x="3" y="0" width="6" height="1" fill="#78350f"/>
        <rect x="1" y="1" width="2" height="1" fill="#78350f"/>
        <rect x="9" y="1" width="2" height="1" fill="#78350f"/>
        <rect x="0" y="3" width="1" height="6" fill="#78350f"/>
        <rect x="11" y="3" width="1" height="6" fill="#78350f"/>
        <rect x="1" y="10" width="2" height="1" fill="#78350f"/>
        <rect x="9" y="10" width="2" height="1" fill="#78350f"/>
        <rect x="3" y="11" width="6" height="1" fill="#78350f"/>
        <rect x="3" y="1" width="6" height="10" fill="#facc15"/>
        <rect x="1" y="3" width="10" height="6" fill="#facc15"/>
        <rect x="2" y="2" width="8" height="8" fill="#facc15"/>
        <rect x="3" y="2" width="3" height="1" fill="#fef08a"/>
        <rect x="2" y="3" width="1" height="4" fill="#fef08a"/>
        <rect x="5" y="3" width="2" height="6" fill="#ca8a04"/>
        <rect x="4" y="4" width="1" height="1" fill="#ca8a04"/>
        <rect x="7" y="7" width="1" height="1" fill="#ca8a04"/>
        <rect x="8" y="2" width="1" height="1" fill="#eab308"/>
        <rect x="9" y="3" width="1" height="5" fill="#eab308"/>
        <rect x="3" y="9" width="6" height="1" fill="#eab308"/>
      </svg>
    `;

    // ドット絵：ランク盾SVG（銅・銀・金・トップランカー［宇宙紫×白］）
    const pixelShieldSvg = (type, size = 32) => {
      const palettes = {
        bronze: { out: "#451a03", edge: "#b45309", main: "#d97706", hi: "#fcd34d", core: "#92400e", star: "#fde68a" },
        silver: { out: "#1e293b", edge: "#64748b", main: "#cbd5e1", hi: "#ffffff", core: "#94a3b8", star: "#e2e8f0" },
        gold:   { out: "#713f12", edge: "#ca8a04", main: "#facc15", hi: "#fef08a", core: "#eab308", star: "#ffffff" },
        cosmic: { out: "#2e1065", edge: "#9333ea", main: "#581c87", hi: "#ffffff", core: "#c084fc", star: "#e879f9" }
      };
      const p = palettes[type] || palettes.bronze;

      const cosmicExtra = type === "cosmic" ? `
        <rect x="3" y="4" width="1" height="1" fill="#ffffff"/>
        <rect x="8" y="3" width="1" height="1" fill="#38bdf8"/>
        <rect x="5" y="7" width="1" height="1" fill="#ffffff"/>
        <rect x="7" y="8" width="1" height="1" fill="#f0abfc"/>
        <rect x="6" y="4" width="1" height="2" fill="#e9d5ff"/>
        <rect x="5" y="5" width="3" height="1" fill="#ffffff"/>
      ` : `
        <rect x="5" y="4" width="2" height="3" fill="${p.hi}"/>
        <rect x="4" y="5" width="4" height="1" fill="${p.star}"/>
      `;

      return `
        <svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block; image-rendering:pixelated;">
          <rect x="2" y="1" width="8" height="1" fill="${p.out}"/>
          <rect x="1" y="2" width="1" height="5" fill="${p.out}"/>
          <rect x="10" y="2" width="1" height="5" fill="${p.out}"/>
          <rect x="2" y="7" width="1" height="2" fill="${p.out}"/>
          <rect x="9" y="7" width="1" height="2" fill="${p.out}"/>
          <rect x="3" y="9" width="2" height="1" fill="${p.out}"/>
          <rect x="7" y="9" width="2" height="1" fill="${p.out}"/>
          <rect x="5" y="10" width="2" height="1" fill="${p.out}"/>

          <rect x="2" y="2" width="8" height="5" fill="${p.edge}"/>
          <rect x="3" y="7" width="6" height="2" fill="${p.edge}"/>
          <rect x="5" y="9" width="2" height="1" fill="${p.edge}"/>

          <rect x="3" y="3" width="6" height="4" fill="${p.main}"/>
          <rect x="4" y="7" width="4" height="1" fill="${p.core}"/>
          <rect x="5" y="8" width="2" height="1" fill="${p.core}"/>

          <rect x="2" y="2" width="3" height="1" fill="${p.hi}"/>
          <rect x="2" y="3" width="1" height="3" fill="${p.hi}"/>
          ${cosmicExtra}
        </svg>
      `;
    };

    // ドット絵：スペスキアイコンSVG（キャラIDや説明に合わせて自動切替）
    const pixelSpIconSvg = (kind = "bolt", size = 28) => {
      if (kind === "fire") {
        return `
          <svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block; image-rendering:pixelated;">
            <rect x="5" y="1" width="2" height="2" fill="#ef4444"/>
            <rect x="4" y="3" width="4" height="2" fill="#f97316"/>
            <rect x="3" y="5" width="6" height="3" fill="#ea580c"/>
            <rect x="2" y="7" width="8" height="2" fill="#dc2626"/>
            <rect x="3" y="9" width="6" height="2" fill="#991b1b"/>
            <rect x="4" y="6" width="4" height="3" fill="#facc15"/>
            <rect x="5" y="7" width="2" height="2" fill="#fef08a"/>
          </svg>
        `;
      }
      if (kind === "shield") {
        return `
          <svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block; image-rendering:pixelated;">
            <rect x="2" y="1" width="8" height="1" fill="#0284c7"/>
            <rect x="1" y="2" width="10" height="5" fill="#38bdf8"/>
            <rect x="2" y="7" width="8" height="2" fill="#0ea5e9"/>
            <rect x="4" y="9" width="4" height="2" fill="#0369a1"/>
            <rect x="3" y="3" width="6" height="4" fill="#bae6fd"/>
            <rect x="4" y="4" width="2" height="2" fill="#ffffff"/>
          </svg>
        `;
      }
      if (kind === "star") {
        return `
          <svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block; image-rendering:pixelated;">
            <rect x="5" y="1" width="2" height="10" fill="#a855f7"/>
            <rect x="1" y="5" width="10" height="2" fill="#a855f7"/>
            <rect x="3" y="3" width="6" height="6" fill="#d946ef"/>
            <rect x="4" y="4" width="4" height="4" fill="#f0abfc"/>
            <rect x="5" y="5" width="2" height="2" fill="#ffffff"/>
          </svg>
        `;
      }
      return `
        <svg viewBox="0 0 12 12" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block; image-rendering:pixelated;">
          <rect x="6" y="1" width="3" height="2" fill="#facc15"/>
          <rect x="4" y="3" width="4" height="2" fill="#fde047"/>
          <rect x="3" y="5" width="6" height="2" fill="#fef08a"/>
          <rect x="5" y="7" width="3" height="2" fill="#facc15"/>
          <rect x="3" y="9" width="3" height="2" fill="#ca8a04"/>
          <rect x="6" y="2" width="1" height="2" fill="#ffffff"/>
        </svg>
      `;
    };

    const pickSpIconKind = (cid, sk) => {
      const txt = `${cid} ${(sk && sk.name) || ""} ${(sk && sk.desc) || ""}`;
      if (/blaze|炎|火|燃焼|インフェルノ/.test(txt)) return "fire";
      if (/viper|ステルス|透明|毒|星/.test(txt)) return "star";
      if (/titan|shield|バリア|防御|盾|回復/.test(txt)) return "shield";
      return "bolt";
    };

    // トロ数に応じたランク盾（500🏆以上はトップランカー盾：宇宙紫×白）
    const rankMeta = (() => {
      if (trophy >= 500) return { icon: pixelShieldSvg("cosmic", 32), color: "#c084fc", label: "トップランカー盾" };
      if (trophy >= 300) return { icon: pixelShieldSvg("gold", 32), color: "#facc15", label: "金盾" };
      if (trophy >= 100) return { icon: pixelShieldSvg("silver", 32), color: "#cbd5e1", label: "銀盾" };
      return { icon: pixelShieldSvg("bronze", 32), color: "#b87333", label: "銅盾" };
    })();

    const speedMeta = (typeof classifyFiveStep === "function")
      ? classifyFiveStep(stats.speed)
      : { label: String(stats.speed || "普通"), step: 3, color: "#38bdf8" };
    const reloadMeta = (typeof classifyFiveStep === "function")
      ? classifyFiveStep(stats.reload)
      : { label: String(stats.reload || "普通"), step: 3, color: "#fbbf24" };

    // 射程・ウルトチャージ率
    const rangeVal = stats.range || brawler.range || stats.attackRange || brawler.attackRange || "-";
    const ultChargeVal = stats.ultCharge || brawler.ultCharge || stats.chargeRate || brawler.chargeRate || stats.ultChargeRate || "-";

    // スペスキ情報・解放/装備状態（window. 経由でも確実に参照）
    const activeCharId = String(brawler.id || "").toLowerCase();
    const spDb = window.SPECIAL_SKILLS_DB || (typeof SPECIAL_SKILLS_DB === "object" ? SPECIAL_SKILLS_DB : null);
    const skillObj = spDb ? spDb[activeCharId] : null;
    const spLoadFn = window.loadSkillState || (typeof loadSkillState === "function" ? loadSkillState : null);
    const spSaveFn = window.saveSkillState || (typeof saveSkillState === "function" ? saveSkillState : null);
    const skillState = spLoadFn ? spLoadFn() : { unlocked: {}, equipped: {} };
    const coinBal = (typeof window.getCoinBalance === "function") ? window.getCoinBalance() : 0;
    const spCost = skillObj && typeof skillObj.cost === "number" ? skillObj.cost : 1000;
    const isSpUnlocked = !!(skillObj && skillState.unlocked && skillState.unlocked[activeCharId]);
    const isSpEquipped = !!(skillObj && skillState.equipped && skillState.equipped[activeCharId]);
    const spIconKind = pickSpIconKind(activeCharId, skillObj);

    detailModal.style.display = "flex";
    detailModal.style.background = `radial-gradient(circle at 50% 45%, #1e293b 0%, #090d16 65%, #020617 100%)`;
    detailModal.innerHTML = `
      <div style="position:absolute; inset:0; background:${theme.cardBg}; opacity:0.32; pointer-events:none;"></div>
      <div style="position:absolute; inset:0; background:${theme.pattern}; pointer-events:none;"></div>

      <!-- 上部ヘッダー -->
      <div style="position:relative; z-index:10; display:flex; align-items:center; justify-content:space-between; padding:10px 18px; background:rgba(2,6,23,0.86); border-bottom:2px solid ${theme.accent}; flex-shrink:0;">
        <button id="bsDetailCloseBtn" type="button" style="background:linear-gradient(180deg,#334155,#0f172a); border:1.5px solid #94a3b8; color:#ffffff; font-weight:900; font-size:13px; padding:7px 14px; border-radius:12px; cursor:pointer;">
          ◀ 一覧へ戻る
        </button>

        <div style="font-size:13px; font-weight:900; color:${theme.accent}; letter-spacing:1px;">
          ${String(brawler.enName || brawler.id || "").toUpperCase()}
        </div>

        <button id="bsConfirmSelectBtn" type="button"
          style="padding:8px 18px; border-radius:12px; border:2px solid #fde047; font-size:13px; font-weight:900; cursor:pointer; background:${isSelected ? "linear-gradient(180deg,#22c55e,#15803d)" : "linear-gradient(180deg,#fbbf24,#d97706)"}; color:${isSelected ? "#ffffff" : "#090d16"}; box-shadow:0 4px 14px rgba(0,0,0,0.5);">
          ${isSelected ? "✓ 選択中（ホームへ）" : `⚡ ${brawler.name} を選択！`}
        </button>
      </div>

      <!-- 3カラム本体 -->
      <div class="bs-detail-main-grid" style="position:relative; z-index:2;">

        <!-- 左カラム：キャラ名・ドット絵ランク盾＆トロ数・詳細 -->
        <div style="display:flex; flex-direction:column; align-items:flex-start; justify-content:flex-start; gap:12px; background:rgba(2,6,23,0.72); border:1.5px solid rgba(255,255,255,0.16); border-radius:22px; padding:18px; backdrop-filter:blur(8px); align-self:stretch;">
          <div>
            <span style="display:inline-block; background:rgba(2,6,23,0.88); border:1.5px solid ${theme.accent}; color:${theme.accent}; font-size:11px; font-weight:900; padding:2px 10px; border-radius:999px; margin-bottom:6px;">
              ${categoryText}
            </span>
            <div style="font-size:clamp(24px, 3.2vw, 32px); font-weight:900; color:#ffffff; text-shadow:0 3px 12px rgba(0,0,0,0.8); line-height:1.1;">
              ${brawler.name}
            </div>
          </div>

          <button id="bsOpenTrophyRewardsBtn" type="button"
            style="width:100%; text-align:left; background:linear-gradient(135deg, rgba(245,158,11,0.2), rgba(15,23,42,0.88)); border:2px solid ${rankMeta.color}; border-radius:16px; padding:10px 12px; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.45);">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
              <div style="display:flex; align-items:center; gap:10px;">
                <div title="${rankMeta.label}" style="width:42px; height:42px; border-radius:12px; background:rgba(2,6,23,0.85); border:2px solid ${rankMeta.color}; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                  ${rankMeta.icon}
                </div>
                <span style="font-size:22px; font-weight:900; color:#fbbf24;">🏆 ${trophy}</span>
              </div>
              <span style="background:#fbbf24; color:#090d16; font-size:10px; font-weight:900; padding:3px 9px; border-radius:999px;">
                報酬 ▸
              </span>
            </div>

            <div style="width:100%; height:6px; background:rgba(2,6,23,0.8); border-radius:999px; overflow:hidden; margin:8px 0 5px;">
              <div style="width:${pctTo500}%; height:100%; background:linear-gradient(90deg,#f59e0b,#fde047);"></div>
            </div>
            <div style="font-size:10px; font-weight:800; color:#fef08a;">
              次報酬: ${next10Milestone}🏆 / 500🏆で「${title500}」
            </div>
          </button>

          <div style="width:100%; flex:1; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.12); border-radius:14px; padding:12px; font-size:12.5px; font-weight:700; color:#e2e8f0; line-height:1.6; overflow-y:auto;">
            ${brawler.tagline || brawler.desc || "キャラクターの詳細情報です。"}
          </div>
        </div>

        <!-- 中央カラム：キャラ表示 -->
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; position:relative; height:100%; min-height:210px;">
          <div style="position:absolute; width:220px; height:220px; border-radius:999px; background:radial-gradient(circle, ${theme.glow}, transparent 70%); pointer-events:none;"></div>
          <div id="bsSpinningHeroBox" class="bs-spinning-hero" style="animation:none !important; transform:none !important; overflow:visible !important;">
            ${getBrawlerMainSvgHtml(brawler)}
          </div>
          <div style="width:150px; height:30px; margin-top:-12px; border-radius:999px; border:2.5px solid ${theme.accent}; background:radial-gradient(ellipse at center, ${theme.glow}, rgba(2,6,23,0.85)); box-shadow:0 0 22px ${theme.glow}; animation:bsPedestalPulse 2.4s ease-in-out infinite;"></div>
        </div>

        <!-- 右カラム：右上スペスキ（タップで中央に大表示） ＋ 半分より下に大きな四角形 -->
        <div style="display:flex; flex-direction:column; align-self:stretch; justify-content:space-between; gap:12px; padding-top:4px; overflow-y:auto;">

          <!-- 右上：スペスキカード（タップで中央大モーダルを開く） -->
          <div id="bsSpSkillTriggerBtn" style="background:linear-gradient(135deg, rgba(168,85,247,0.22), rgba(15,23,42,0.92)); border:1.5px solid ${skillObj && isSpUnlocked ? skillObj.color : "rgba(192,132,252,0.65)"}; border-radius:16px; padding:11px 14px; flex-shrink:0; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.4);">
            ${!skillObj ? `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <div style="display:flex; align-items:center; gap:8px;">
                  ${pixelSpIconSvg("bolt", 22)}
                  <span style="font-size:12px; font-weight:900; color:#94a3b8;">スペシャルスキル</span>
                </div>
                <span style="font-size:10px; font-weight:900; color:#64748b; background:rgba(30,41,59,0.9); border:1px solid #334155; padding:2px 9px; border-radius:999px;">
                  今後実装予定
                </span>
              </div>
            ` : `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <div style="display:flex; align-items:center; gap:9px;">
                  <div style="width:38px; height:38px; border-radius:10px; background:rgba(2,6,23,0.75); border:1.5px solid ${skillObj.color}; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                    ${pixelSpIconSvg(spIconKind, 26)}
                  </div>
                  <div>
                    <div style="font-size:10px; font-weight:900; color:#e9d5ff;">スペスキ</div>
                    <div style="font-size:13px; font-weight:900; color:${skillObj.color};">${skillObj.name}</div>
                  </div>
                </div>
                <span style="font-size:10px; font-weight:900; padding:3px 9px; border-radius:999px; background:${isSpUnlocked ? (isSpEquipped ? "#16a34a" : "#334155") : "rgba(250,204,21,0.18)"}; border:1px solid ${isSpUnlocked ? (isSpEquipped ? "#86efac" : "#64748b") : "#facc15"}; color:${isSpUnlocked ? "#ffffff" : "#fef08a"};">
                  ${isSpUnlocked ? (isSpEquipped ? "装備中" : "未装備") : "詳細・購入 ▸"}
                </span>
              </div>
            `}
          </div>

          <!-- 右の半分より下：透過した薄灰色の大きな四角形（全体タップで詳細展開） -->
          <div id="bsStatsBigCard" style="margin-top:auto; display:flex; flex-direction:column; gap:10px; background:rgba(148,163,184,0.16); backdrop-filter:blur(8px); border:1.5px solid rgba(226,232,240,0.28); border-radius:18px; padding:13px; cursor:pointer; transition:border-color 0.15s ease;">

            <!-- 上側：HPを大きく表示 -->
            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(15,23,42,0.55); border:1px solid rgba(74,222,128,0.4); border-radius:14px; padding:9px 12px;">
              <div style="display:flex; align-items:baseline; gap:8px;">
                <span style="font-size:13px; font-weight:900; color:#4ade80;">❤️ HP</span>
                <span style="font-size:26px; font-weight:900; color:#ffffff; letter-spacing:0.02em; line-height:1;">
                  ${hpNum.toLocaleString()}
                </span>
              </div>
              <div style="width:100%; height:6px; background:rgba(2,6,23,0.65); border-radius:999px; overflow:hidden; margin-top:7px;">
                <div style="width:${hpBarPct}%; height:100%; background:linear-gradient(90deg,#16a34a,#4ade80);"></div>
              </div>
            </div>

            <!-- 下側：十字（2×2グリッド・隙間あり） -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:9px;">
              <div style="background:rgba(15,23,42,0.58); border:1px solid rgba(244,63,94,0.42); border-radius:12px; padding:9px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
                <div style="font-size:11px; font-weight:900; color:#fb7185; margin-bottom:3px;">🔴 通常攻撃</div>
                <div style="font-size:14px; font-weight:900; color:#ffffff;">${stats.power || "-"}</div>
              </div>

              <div style="background:rgba(15,23,42,0.58); border:1px solid rgba(250,204,21,0.42); border-radius:12px; padding:9px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
                <div style="font-size:11px; font-weight:900; color:#fde047; margin-bottom:3px;">🟡 ウルト</div>
                <div style="font-size:14px; font-weight:900; color:#ffffff;">${stats.ultPower || "-"}</div>
              </div>

              <div style="background:rgba(15,23,42,0.58); border:1px solid rgba(56,189,248,0.42); border-radius:12px; padding:9px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
                <div style="font-size:11px; font-weight:900; color:#38bdf8; margin-bottom:3px;">👟 移動速度</div>
                <div style="font-size:14px; font-weight:900; color:${speedMeta.color};">${speedMeta.label}</div>
              </div>

              <div style="background:rgba(15,23,42,0.58); border:1px solid rgba(251,191,36,0.42); border-radius:12px; padding:9px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
                <div style="font-size:11px; font-weight:900; color:#fbbf24; margin-bottom:3px;">🔄 リロード速度</div>
                <div style="font-size:14px; font-weight:900; color:${reloadMeta.color};">${reloadMeta.label}</div>
              </div>
            </div>

            <!-- タップで開く詳細エリア（射程・ウルトチャージ率付き） -->
            <div id="bsStatsBigExtra" style="display:none; margin-top:2px; padding-top:9px; border-top:1px solid rgba(255,255,255,0.2); font-size:11px; color:#e2e8f0; line-height:1.5;">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
                <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(56,189,248,0.3); border-radius:10px; padding:7px; text-align:center;">
                  <div style="font-size:10px; font-weight:900; color:#38bdf8;">🎯 射程</div>
                  <div style="font-size:13px; font-weight:900; color:#ffffff;">${rangeVal}</div>
                </div>
                <div style="background:rgba(15,23,42,0.65); border:1px solid rgba(250,204,21,0.3); border-radius:10px; padding:7px; text-align:center;">
                  <div style="font-size:10px; font-weight:900; color:#fde047;">⚡ ウルトチャージ率</div>
                  <div style="font-size:13px; font-weight:900; color:#ffffff;">${ultChargeVal}</div>
                </div>
              </div>

              <div style="margin-bottom:6px;">
                <div style="font-weight:900; color:#fb7185;">🔴 ${brawler.attackName || "通常攻撃"}</div>
                <div>${brawler.attackDesc || ""}</div>
              </div>
              <div style="margin-bottom:6px;">
                <div style="font-weight:900; color:#fde047;">🟡 ${brawler.ultName || "ウルト"}</div>
                <div>${brawler.ultDesc || ""}</div>
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <div style="background:rgba(15,23,42,0.65); border-radius:10px; padding:7px;">
                  <div style="font-weight:900; color:#38bdf8; margin-bottom:2px;">👟 移動速度詳細</div>
                  ${renderFiveStepScale(stats.speed)}
                </div>
                <div style="background:rgba(15,23,42,0.65); border-radius:10px; padding:7px;">
                  <div style="font-weight:900; color:#fbbf24; margin-bottom:2px;">🔄 リロード詳細</div>
                  ${renderFiveStepScale(stats.reload)}
                </div>
              </div>
            </div>

            <div id="bsStatsBigHint" style="text-align:center; font-size:10px; font-weight:800; color:#cbd5e1; opacity:0.85;">
              ▾ タップしてさらに詳しく見る
            </div>
          </div>

        </div>
      </div>

      <!-- スペスキ中央大モーダル（非表示で待機） -->
      <div id="bsSpSkillBigModal" style="display:none; position:fixed; inset:0; z-index:10080; background:rgba(2,6,23,0.78); backdrop-filter:blur(6px); align-items:center; justify-content:center; padding:18px; box-sizing:border-box;">
        <div style="width:min(540px, 94vw); background:linear-gradient(155deg, #0f172a 0%, #1e293b 100%); border:2.5px solid ${skillObj ? skillObj.color : "#94a3b8"}; border-radius:24px; padding:22px; box-shadow:0 20px 50px rgba(0,0,0,0.85); position:relative; display:flex; flex-direction:column; gap:14px;">
          <button id="bsSpBigCloseBtn" type="button" style="position:absolute; top:12px; right:12px; width:34px; height:34px; border-radius:999px; background:rgba(15,23,42,0.9); border:1.5px solid #64748b; color:#e2e8f0; font-size:16px; font-weight:900; cursor:pointer;">×</button>

          ${skillObj ? `
            <!-- 左：ドット絵大アイコン ／ 右：詳細 -->
            <div style="display:flex; gap:18px; align-items:center; flex-wrap:nowrap;">
              <div style="width:108px; height:108px; border-radius:20px; background:rgba(2,6,23,0.85); border:2.5px solid ${skillObj.color}; box-shadow:0 0 24px rgba(0,0,0,0.6); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${pixelSpIconSvg(spIconKind, 72)}
              </div>

              <div style="flex:1; display:flex; flex-direction:column; gap:6px; padding-right:26px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span style="font-size:10px; font-weight:900; color:#e9d5ff; background:rgba(168,85,247,0.3); border:1px solid #c084fc; padding:2px 8px; border-radius:999px;">スペスキ</span>
                  <span style="font-size:10px; font-weight:900; color:#fde047; background:rgba(250,204,21,0.16); border:1px solid rgba(250,204,21,0.45); padding:2px 8px; border-radius:999px;">
                    CT ${skillObj.cooldownSec}秒${skillObj.maxCharges > 1 ? ` ・ ${skillObj.maxCharges}回` : ""}
                  </span>
                </div>
                <div style="font-size:20px; font-weight:900; color:${skillObj.color}; line-height:1.2;">${skillObj.name}</div>
                <div style="font-size:12.5px; color:#e2e8f0; line-height:1.55;">${skillObj.desc}</div>
              </div>
            </div>

            <!-- 下：購入ボタン（1000＋ドット絵コイン）→ タップで購入を決定ボタン -->
            <div id="bsSpBigActionArea" style="display:flex; align-items:center; justify-content:flex-end; gap:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.14);">
              <div style="margin-right:auto; display:flex; align-items:center; gap:6px; font-size:12px; font-weight:900; color:#e2e8f0;">
                <span>所持:</span>
                ${pixelCoinSvg(16)}
                <span id="bsSpBigCoinText" style="color:#fde047;">${coinBal.toLocaleString()}</span>
              </div>
              <div id="bsSpBigBtnSlot" style="display:flex; align-items:center; gap:8px;"></div>
            </div>
          ` : `
            <div style="text-align:center; padding:20px 0; color:#94a3b8; font-weight:900;">このキャラのスペシャルスキルは今後実装予定です。</div>
          `}
        </div>
      </div>
    `;

    // スペスキ中央大モーダルのボタン描画（購入 → 購入を決定 の2段階／ダイアログなし）
    const spBigModal = document.getElementById("bsSpSkillBigModal");
    const spTriggerBtn = document.getElementById("bsSpSkillTriggerBtn");
    const spBigCloseBtn = document.getElementById("bsSpBigCloseBtn");
    const spBtnSlot = document.getElementById("bsSpBigBtnSlot");
    const spCoinText = document.getElementById("bsSpBigCoinText");

    let confirmPurchaseStep = false;

    function renderSpBigButtons() {
      if (!spBtnSlot || !skillObj) return;
      const latestCoin = (typeof window.getCoinBalance === "function") ? window.getCoinBalance() : 0;
      const latestState = spLoadFn ? spLoadFn() : { unlocked: {}, equipped: {} };
      const unlocked = !!(latestState.unlocked && latestState.unlocked[activeCharId]);
      const equipped = !!(latestState.equipped && latestState.equipped[activeCharId]);
      if (spCoinText) spCoinText.textContent = latestCoin.toLocaleString();

      if (unlocked) {
        spBtnSlot.innerHTML = `
          <button id="bsSpEquipToggleBtn" type="button" style="padding:10px 22px; border-radius:12px; border:2px solid ${equipped ? "#86efac" : "#94a3b8"}; background:${equipped ? "linear-gradient(180deg,#22c55e,#15803d)" : "linear-gradient(180deg,#334155,#1e293b)"}; color:#ffffff; font-size:14px; font-weight:900; cursor:pointer;">
            ${equipped ? "✔ 装備中" : "⚡ 装備する"}
          </button>
        `;
        const eqBtn = document.getElementById("bsSpEquipToggleBtn");
        if (eqBtn) {
          eqBtn.onclick = (e) => {
            e.stopPropagation();
            if (!spLoadFn || !spSaveFn) return;
            const st = spLoadFn();
            st.equipped[activeCharId] = !st.equipped[activeCharId];
            spSaveFn(st);
            renderSpBigButtons();
          };
        }
        return;
      }

      if (!confirmPurchaseStep) {
        const canAfford = latestCoin >= spCost;
        spBtnSlot.innerHTML = `
          <button id="bsSpBuyStartBtn" type="button" style="display:flex; align-items:center; gap:8px; padding:10px 20px; border-radius:12px; border:2px solid ${canAfford ? "#fef08a" : "#ef4444"}; background:${canAfford ? "linear-gradient(180deg,#facc15,#ca8a04)" : "linear-gradient(180deg,#7f1d1d,#450a0a)"}; color:${canAfford ? "#090d16" : "#fca5a5"}; font-size:15px; font-weight:900; cursor:${canAfford ? "pointer" : "not-allowed"};">
            ${pixelCoinSvg(18)}
            <span>${spCost.toLocaleString()}</span>
          </button>
        `;
        const buyStartBtn = document.getElementById("bsSpBuyStartBtn");
        if (buyStartBtn) {
          buyStartBtn.onclick = (e) => {
            e.stopPropagation();
            if (latestCoin < spCost) return;
            confirmPurchaseStep = true;
            renderSpBigButtons();
          };
        }
      } else {
        spBtnSlot.innerHTML = `
          <button id="bsSpBuyCancelBtn" type="button" style="padding:10px 14px; border-radius:12px; border:1.5px solid #64748b; background:rgba(30,41,59,0.9); color:#e2e8f0; font-size:13px; font-weight:900; cursor:pointer;">
            やめる
          </button>
          <button id="bsSpBuyConfirmBtn" type="button" style="display:flex; align-items:center; gap:6px; padding:10px 20px; border-radius:12px; border:2px solid #86efac; background:linear-gradient(180deg,#22c55e,#15803d); color:#ffffff; font-size:14px; font-weight:900; cursor:pointer; box-shadow:0 4px 14px rgba(34,197,94,0.45);">
            購入を決定
          </button>
        `;
        const cancelBtn = document.getElementById("bsSpBuyCancelBtn");
        if (cancelBtn) {
          cancelBtn.onclick = (e) => {
            e.stopPropagation();
            confirmPurchaseStep = false;
            renderSpBigButtons();
          };
        }
        const confirmBtn = document.getElementById("bsSpBuyConfirmBtn");
        if (confirmBtn) {
          confirmBtn.onclick = (e) => {
            e.stopPropagation();
            const curCoin = (typeof window.getCoinBalance === "function") ? window.getCoinBalance() : 0;
            if (curCoin < spCost || !spLoadFn || !spSaveFn) return;
            window.setCoinBalance(curCoin - spCost);
            const st = spLoadFn();
            st.unlocked[activeCharId] = true;
            st.equipped[activeCharId] = true;
            spSaveFn(st);
            confirmPurchaseStep = false;
            renderSpBigButtons();
          };
        }
      }
    }

    if (spTriggerBtn && spBigModal && skillObj) {
      spTriggerBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        confirmPurchaseStep = false;
        renderSpBigButtons();
        spBigModal.style.display = "flex";
      });
    }
    if (spBigCloseBtn && spBigModal) {
      spBigCloseBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        spBigModal.style.display = "none";
      });
    }
    if (spBigModal) {
      spBigModal.addEventListener("click", (e) => {
        if (e.target === spBigModal) spBigModal.style.display = "none";
      });
    }

    // 大きな四角全体をタップしたら詳細を開閉
    const bigCard = document.getElementById("bsStatsBigCard");
    if (bigCard) {
      bigCard.addEventListener("click", (e) => {
        e.stopPropagation();
        const extra = document.getElementById("bsStatsBigExtra");
        const hint = document.getElementById("bsStatsBigHint");
        if (!extra) return;
        const isOpen = extra.style.display === "block";
        extra.style.display = isOpen ? "none" : "block";
        if (hint) hint.textContent = isOpen ? "▾ タップしてさらに詳しく見る" : "▴ 詳細を閉じる";
        bigCard.style.borderColor = isOpen ? "rgba(226,232,240,0.28)" : theme.accent;
      });
    }

    document.getElementById("bsDetailCloseBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      detailModal.style.display = "none";
      renderBrawlStarsRoster();
    });

    document.getElementById("bsConfirmSelectBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      applyBrawlerSelectionToGame(brawler);
      detailModal.style.display = "none";
      closeBrawlStarsRosterModal();
    });

    document.getElementById("bsOpenTrophyRewardsBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openBrawlerTrophyRewardsModal(brawler);
    });
  } 
  function buildTrophyRewardSteps(brawler) {
    const title500 = getBrawler500Title(brawler);
    const steps = [];
    for (let t = 10; t <= 500; t += 10) {
      if (t === 500) {
        steps.push({
          trophy: 500,
          type: "title",
          icon: "👑",
          label: `限定フレーズ「${title500}」`
        });
      } else {
        steps.push({
          trophy: t,
          type: "dark_award",
          icon: "🎟️",
          label: "ダークアワード ×1"
        });
      }
    }
    return steps;
  }
        
    function openBrawlerTrophyRewardsModal(brawler) {
    checkTrophyMilestonesForDarkAwards();
    const theme = getVisualTheme(brawler);
    const trophyMap = getSyncedTrophyMap();
    const trophy = Number(trophyMap[brawler.id]) || 0;
    const rewardSteps = buildTrophyRewardSteps(brawler);
    const title500 = getBrawler500Title(brawler);

    let rewardModal = document.getElementById("bsTrophyRewardsModal");
    if (!rewardModal) {
      rewardModal = document.createElement("div");
      rewardModal.id = "bsTrophyRewardsModal";
      rewardModal.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:10075",
        "display:none",
        "align-items:center",
        "justify-content:center",
        "background:rgba(2,6,23,0.88)",
        "backdrop-filter:blur(8px)",
        "padding:14px"
      ].join(";");
      rewardModal.addEventListener("click", (e) => {
        if (e.target === rewardModal) rewardModal.style.display = "none";
      });
      document.body.appendChild(rewardModal);
    }

    rewardModal.style.display = "flex";
    rewardModal.innerHTML = `
      <div style="width:100%; max-width:540px; max-height:88vh; display:flex; flex-direction:column; background:#090d16; border:2.5px solid #f59e0b; border-radius:24px; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,0.9);">
        <div style="padding:14px 18px; background:${theme.cardBg}; border-bottom:2px solid #f59e0b; display:flex; align-items:center; justify-content:space-between;">
          <div>
            <div style="font-size:11px; font-weight:900; color:#93c5fd;">🎒 バックパック内ダークアワード: ${state.pendingAwards}個（10🏆ごとに自動格納）</div>
            <div style="font-size:19px; font-weight:900; color:#ffffff;">
              ${brawler.name} のトロフィー報酬 <span style="color:#fbbf24;">(🏆 ${trophy})</span>
            </div>
          </div>
          <button id="bsRewardModalCloseBtn" type="button" style="background:rgba(2,6,23,0.8); border:1.5px solid rgba(255,255,255,0.4); color:#ffffff; font-weight:900; font-size:12px; padding:6px 12px; border-radius:12px; cursor:pointer;">
            ✕ 閉じる
          </button>
        </div>

        <div style="padding:12px 16px; background:linear-gradient(90deg, rgba(245,158,11,0.22), rgba(234,179,8,0.12)); border-bottom:1px solid rgba(245,158,11,0.4); display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <div>
            <div style="font-size:10px; font-weight:900; color:#fbbf24;">👑 500🏆 到達限定フレーズ</div>
            <div style="font-size:15px; font-weight:900; color:#ffffff;">「${title500}」</div>
          </div>
          <span style="background:${trophy >= 500 ? "#22c55e" : "#1e293b"}; color:${trophy >= 500 ? "#ffffff" : "#94a3b8"}; font-size:11px; font-weight:900; padding:4px 10px; border-radius:999px; flex-shrink:0;">
            ${trophy >= 500 ? "✨ 獲得済み" : `あと ${500 - trophy} 🏆`}
          </span>
        </div>

        <div style="flex:1; overflow-y:auto; padding:12px 16px; display:flex; flex-direction:column; gap:8px;">
          ${rewardSteps.map((step) => {
            const reached = trophy >= step.trophy;
            const is500 = step.type === "title";

            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; border-radius:14px; background:${is500 ? "linear-gradient(90deg, rgba(245,158,11,0.25), rgba(15,23,42,0.95))" : reached ? "rgba(30,41,59,0.95)" : "rgba(15,23,42,0.65)"}; border:1.5px solid ${is500 ? "#fde047" : reached ? "#3b82f6" : "rgba(148,163,184,0.2)"};">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span style="min-width:62px; text-align:center; background:${reached ? "#f59e0b" : "#1e293b"}; color:${reached ? "#090d16" : "#94a3b8"}; font-size:12px; font-weight:900; padding:4px 8px; border-radius:10px;">
                    🏆 ${step.trophy}
                  </span>
                  <span style="font-size:20px;">${step.icon}</span>
                  <div style="font-size:13px; font-weight:900; color:${is500 ? "#fde047" : reached ? "#bfdbfe" : "#94a3b8"};">
                    ${step.label}
                  </div>
                </div>

                <div>
                  ${
                    reached
                      ? `<span style="font-size:11px; font-weight:900; color:#4ade80; padding:4px 10px;">達成・格納済 ✓</span>`
                      : `<span style="font-size:11px; font-weight:800; color:#64748b;">未達成</span>`
                  }
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.getElementById("bsRewardModalCloseBtn").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      rewardModal.style.display = "none";
    });
  }

  // ==========================================================================
  // 定期同期＆ボタンフック（トロフィー・バックパック・アイコン・ボタン）
  // ==========================================================================
  function syncAndHookAll() {
    checkTrophyMilestonesForDarkAwards();
    updateBackpackButton();
    syncPixelIconToProfileBadge(false);

    const trophyMap = getSyncedTrophyMap();
    const total = getSyncedTotalTrophies();
    const selectedId = getCurrentlySelectedId();
    const selectedTrophy = Number(trophyMap[selectedId]) || 0;

    const totalEls = [
      document.getElementById("homeTotalTrophyDisplay"),
      document.getElementById("homePlayerTrophyDisplay"),
      document.getElementById("totalTrophiesDisplay"),
      document.getElementById("playerTrophyCount"),
      ...Array.from(document.querySelectorAll("[data-total-trophies]"))
    ].filter(Boolean);
    for (const el of totalEls) el.textContent = String(total);

    const brawlerTrophyEls = [
      document.getElementById("homeSelectedBrawlerTrophy"),
      document.getElementById("homeHeroTrophyDisplay"),
      ...Array.from(document.querySelectorAll("[data-selected-brawler-trophy]"))
    ].filter(Boolean);
    for (const el of brawlerTrophyEls) el.textContent = String(selectedTrophy);

    const selectBtn = document.getElementById("openBrawlerSelectBtn");
    if (selectBtn && !selectBtn.dataset.bsHooked) {
      selectBtn.dataset.bsHooked = "1";
      selectBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.openBrawlStarsRosterModal();
      }, true);
    }

    const profileCandidates = [
      document.getElementById("openProfileBtn"),
      document.getElementById("profileBtn"),
      document.getElementById("playerProfileBtn"),
      ...Array.from(document.querySelectorAll("button, [role='button']")).filter((el) => {
        if (el.closest("#bsCustomProfileOverlay") || el.closest("#brawlStarsRosterOverlay") || el.closest("#bsBrawlerDetailModal")) {
          return false;
        }
        const id = (el.id || "").toLowerCase();
        const txt = (el.textContent || "").trim();
        return id.includes("profile") || txt === "プロフィール" || txt.includes("プロフィール");
      })
    ].filter(Boolean);

    for (const pBtn of profileCandidates) {
      if (!pBtn.dataset.bsProfileHooked) {
        pBtn.dataset.bsProfileHooked = "1";
        pBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (typeof window.openCustomProfileModal === "function") {
            window.openCustomProfileModal();
          } else {
            let overlay = document.getElementById("bsCustomProfileOverlay");
            if (!overlay) {
              overlay = document.createElement("div");
              overlay.id = "bsCustomProfileOverlay";
              overlay.style.cssText = [
                "position:fixed",
                "inset:0",
                "z-index:10050",
                "display:flex",
                "flex-direction:column",
                "background:#05080f",
                "overflow:hidden"
              ].join(";");
              document.body.appendChild(overlay);
            }
            overlay.style.display = "flex";
            if (typeof renderCustomProfile === "function") {
              renderCustomProfile();
            }
          }
        }, true);
      }
    }
  }

  setTimeout(() => {
    const roster = (typeof BRAWLER_ROSTER !== "undefined" && Array.isArray(BRAWLER_ROSTER)) ? BRAWLER_ROSTER : [];
    const savedId = getCurrentlySelectedId();
    const found = roster.find((b) => String(b.id).toLowerCase() === String(savedId).toLowerCase());
    if (found) applyBrawlerSelectionToGame(found);
    setEquippedTitle(getEquippedTitle());
    syncAndHookAll();
  }, 150);

  setInterval(syncAndHookAll, 450);
})();
// ============================================================================
// フェーズ4：アカウント別サーバー完全保存システム（総トロ・キャラ別トロ・勝利数・プロフ・アイコン）
// ============================================================================
(function installServerAccountSync() {
  if (window._serverAccountSyncInstalled) return;
  window._serverAccountSyncInstalled = true;

  let loadedUid = null;
  let isServerLoaded = false; // ★サーバー読み込み完了フラグ（falseの間は保存を絶対禁止）
  let saveTimer = null;

  // アカウント固有のローカル保存キーを生成
  function getUidStorageKey(uid, baseKey) {
    return uid ? `sb_${uid}_${baseKey}` : `sb_guest_${baseKey}`;
  }

  // 端末内に残っている古い汎用ローカル保存データを掃除（前アカウントのデータ混入防止）
  function purgeLegacyLocalStorage() {
    try {
      const legacyKeys = [
        "playerStats", "brawlerTrophies", "ownedIcons", "selectedIcon",
        "unlockedBrawlers", "selectedBrawler", "shadowBrawlSave", "sb_profile"
      ];
      legacyKeys.forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
  }

  // 別アカウントへ切り替えた瞬間、メモリと画面を新しいアカウント用に完全リセット
  function resetLocalAccountState(uid) {
    isServerLoaded = false;
    purgeLegacyLocalStorage();

    const freshStats = {
      uid: uid,
      username: "",
      trophies: 0,
      wins: 0,
      matches: 0,
      bestStreak: 0,
      brawlerTrophies: {},
      unlockedBrawlers: ["blaze"],
      selectedBrawler: "blaze",
      ownedIcons: ["blaze"],
      selectedIcon: "blaze",
      bio: "",
      coins: 0,
      gems: 0
    };

    window.playerStats = Object.assign({}, freshStats);
    if (typeof playerStats !== "undefined") {
      // 古いキーが残らないよう一度削除してから再代入
      Object.keys(playerStats).forEach((k) => delete playerStats[k]);
      Object.assign(playerStats, freshStats);
    }
    window.brawlerTrophies = {};
    window.ownedIcons = ["blaze"];
    window.selectedIcon = "blaze";
  }

  // キャラ別トロフィー取得・加算ヘルパー（サーバー同期対応）
  window.getBrawlerTrophy = function(brawlerId) {
    if (!brawlerId) return 0;
    const map = (window.playerStats && window.playerStats.brawlerTrophies) || window.brawlerTrophies || {};
    return Number(map[brawlerId]) || 0;
  };

  window.addBrawlerTrophy = async function(brawlerId, delta, isWin) {
    const { db, auth, doc, updateDoc } = getCoopFb();
    const user = auth?.currentUser || window.currentUser;
    if (!user || !db || !doc || !updateDoc || !isServerLoaded) return;

    const stats = window.playerStats || {};
    const bMap = Object.assign({}, stats.brawlerTrophies || {});
    const curBTrophy = Number(bMap[brawlerId]) || 0;
    const nextBTrophy = Math.max(0, curBTrophy + Number(delta || 0));
    bMap[brawlerId] = nextBTrophy;

    const totalTrophies = Object.values(bMap).reduce((sum, v) => sum + (Number(v) || 0), 0);
    const nextWins = (Number(stats.wins) || 0) + (isWin ? 1 : 0);
    const nextMatches = (Number(stats.matches) || 0) + 1;

    stats.brawlerTrophies = bMap;
    stats.trophies = totalTrophies;
    stats.wins = nextWins;
    stats.matches = nextMatches;
    window.playerStats = stats;
    window.brawlerTrophies = bMap;

    const ownedIcons = new Set(stats.ownedIcons || ["blaze"]);
    ownedIcons.add(brawlerId);
    if (totalTrophies >= 100) ownedIcons.add("trophy_100");
    if (totalTrophies >= 500) ownedIcons.add("trophy_500");
    if (nextWins >= 10) ownedIcons.add("winner_10");
    stats.ownedIcons = Array.from(ownedIcons);

    try {
      await updateDoc(doc(db, "users", user.uid), {
        brawlerTrophies: bMap,
        trophies: totalTrophies,
        wins: nextWins,
        matches: nextMatches,
        ownedIcons: stats.ownedIcons,
        updatedAt: Date.now()
      });
    } catch (e) {
      console.error("戦績サーバー保存エラー:", e);
    }
  };

  // プロフィール・アイコン・選択キャラ・所持データをサーバーへ即保存
  window.saveAccountProfileToServer = async function(partialData = {}) {
    const { db, auth, doc, setDoc } = getCoopFb();
    const user = auth?.currentUser || window.currentUser;
    // ★サーバーデータ読み込み完了前の保存をブロック（別スマホ上書き防止）
    if (!user || !db || !doc || !setDoc || !isServerLoaded || loadedUid !== user.uid) return;

    const stats = Object.assign({}, window.playerStats || {}, partialData);
    window.playerStats = stats;

    try {
      localStorage.setItem(getUidStorageKey(user.uid, "profile"), JSON.stringify(stats));
    } catch (e) {}

    try {
      await setDoc(doc(db, "users", user.uid), {
        username: stats.username || "プレイヤー",
        bio: stats.bio || "",
        trophies: Number(stats.trophies) || 0,
        wins: Number(stats.wins) || 0,
        matches: Number(stats.matches) || 0,
        bestStreak: Number(stats.bestStreak) || 0,
        brawlerTrophies: stats.brawlerTrophies || {},
        unlockedBrawlers: stats.unlockedBrawlers || ["blaze"],
        selectedBrawler: stats.selectedBrawler || (window.selectedData && window.selectedData.id) || "blaze",
        ownedIcons: stats.ownedIcons || ["blaze"],
        selectedIcon: stats.selectedIcon || "blaze",
        coins: Number(stats.coins) || 0,
        gems: Number(stats.gems) || 0,
        updatedAt: Date.now()
      }, { merge: true });
    } catch (e) {
      console.error("プロフィールサーバー保存エラー:", e);
    }
  };

  // ログインアカウント（uid）が切り替わったときにサーバーから完全復元
  window.loadAccountFromServer = async function(user, fallbackName = "") {
    if (!user || !user.uid) return;
    const { db, doc, getDoc, setDoc } = getCoopFb();
    if (!db || !doc || !getDoc) {
      setTimeout(() => window.loadAccountFromServer(user, fallbackName), 250);
      return;
    }

    if (loadedUid !== user.uid) {
      loadedUid = user.uid;
      resetLocalAccountState(user.uid);
    }

    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      let serverData = snap.exists() ? snap.data() : null;

      if (!serverData) {
        // 新規アカウント作成時は完全に初期値（0トロ・0勝）で作成
        const defaultName = fallbackName || user.displayName || (user.email ? user.email.split("@")[0] : "プレイヤー");
        serverData = {
          username: defaultName,
          bio: "よろしくお願いします！",
          trophies: 0,
          wins: 0,
          matches: 0,
          bestStreak: 0,
          brawlerTrophies: {},
          unlockedBrawlers: ["blaze"],
          selectedBrawler: "blaze",
          ownedIcons: ["blaze"],
          selectedIcon: "blaze",
          coins: 0,
          gems: 0,
          createdAt: Date.now()
        };
        await setDoc(doc(db, "users", user.uid), serverData);
      }

      // サーバーデータを正としてメモリ・UIへ完全上書き反映
      const merged = Object.assign({}, serverData, { uid: user.uid });
      window.playerStats = merged;
      if (typeof playerStats !== "undefined") {
        Object.keys(playerStats).forEach((k) => delete playerStats[k]);
        Object.assign(playerStats, merged);
      }
      window.brawlerTrophies = serverData.brawlerTrophies || {};
      window.ownedIcons = serverData.ownedIcons || ["blaze"];
      window.selectedIcon = serverData.selectedIcon || "blaze";

      // 選択キャラをサーバー保存値に合わせる
      if (serverData.selectedBrawler && typeof BRAWLER_ROSTER !== "undefined") {
        const found = BRAWLER_ROSTER.find((b) => b.id === serverData.selectedBrawler);
        if (found) {
          window.selectedData = found;
          if (typeof selectBrawler === "function") {
            try { selectBrawler(found.id, false); } catch (e) {}
          }
        }
      }

      // ★ここで初めて読み込み完了フラグをONにする（これ以降のみ保存を許可）
      isServerLoaded = true;

      try {
        localStorage.setItem(getUidStorageKey(user.uid, "profile"), JSON.stringify(merged));
      } catch (e) {}

      if (typeof window.refreshAccountUI === "function") {
        window.refreshAccountUI(window.playerStats);
      }
    } catch (err) {
      console.error("サーバーデータ読み込みエラー:", err);
    }
  };

  // 既存の syncAuthState と onAuthSuccess の両方をフックして切り替え時に必ずサーバー復元
  const origSyncAuthState = window.syncAuthState;
  window.syncAuthState = function(user, stats) {
    if (user && user.uid && loadedUid !== user.uid) {
      resetLocalAccountState(user.uid);
    }
    if (typeof origSyncAuthState === "function") {
      origSyncAuthState(user, stats);
    }
    if (user && user.uid) {
      window.loadAccountFromServer(user, stats?.username);
    }
  };

  const origOnAuthSuccess = window.onAuthSuccess;
  window.onAuthSuccess = function(user, stats) {
    if (user && user.uid && loadedUid !== user.uid) {
      resetLocalAccountState(user.uid);
    }
    if (typeof origOnAuthSuccess === "function") {
      origOnAuthSuccess(user, stats);
    }
    if (user && user.uid) {
      window.loadAccountFromServer(user, stats?.username);
    }
  };

  // ログアウト時にメモリ上の前アカウントデータを完全にクリア
  window.clearAccountOnLogout = function() {
    loadedUid = null;
    isServerLoaded = false;
    resetLocalAccountState(null);
  };

  // 定期オートセーブ（★サーバー読み込み完了後のみ動作）
  if (saveTimer) clearInterval(saveTimer);
  saveTimer = setInterval(() => {
    const user = window.currentUser || getCoopFb().auth?.currentUser;
    if (!user || !isServerLoaded || loadedUid !== user.uid || !window.playerStats) return;
    const curSelId = (window.selectedData && window.selectedData.id) || window.playerStats.selectedBrawler;
    if (curSelId && curSelId !== window.playerStats.selectedBrawler) {
      window.saveAccountProfileToServer({ selectedBrawler: curSelId });
    }
  }, 4000);
})();
// ============================================================================
// フェーズ5：アカウント別 localStorage クラウド完全同期（安全ロック付き）
// ============================================================================
(function installCloudStorageSync() {
  if (window._cloudStorageSyncInstalled) return;
  window._cloudStorageSyncInstalled = true;

  let cloudSyncedUid = null;
  let lastSnapshotJson = "";

  function collectCurrentUserStorageMap(uid) {
    if (!uid || uid === "__guest__") return {};
    const prefix = `darkbrawl_uid_${uid}__`;
    const map = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const rawKey = localStorage.key(i);
        if (rawKey && rawKey.startsWith(prefix)) {
          const shortKey = rawKey.slice(prefix.length);
          map[shortKey] = localStorage.getItem(shortKey);
        }
      }
    } catch (e) {}
    return map;
  }

  window.syncUserCloudStorage = async function(user) {
    if (!user || !user.uid) return;
    const { db, doc, getDoc } = getCoopFb();
    if (!db || !doc || !getDoc) return;

    window._activeAccountUid = user.uid;

    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      const data = snap.exists() ? snap.data() : {};
      const cloudMap = data.cloudStorage || {};

      if (Object.keys(cloudMap).length > 0) {
        Object.entries(cloudMap).forEach(([shortKey, val]) => {
          if (val !== null && val !== undefined) {
            try { localStorage.setItem(shortKey, String(val)); } catch (e) {}
          }
        });
      }
      cloudSyncedUid = user.uid;
      lastSnapshotJson = JSON.stringify(collectCurrentUserStorageMap(user.uid));
    } catch (e) {
      console.error("クラウド同期エラー:", e);
    }
  };

  const prevLoadAccount = window.loadAccountFromServer;
  window.loadAccountFromServer = async function(user, fallbackName) {
    if (typeof prevLoadAccount === "function") {
      await prevLoadAccount(user, fallbackName);
    }
    await window.syncUserCloudStorage(user);
  };

  // プレイ中の変化を3秒ごとにクラウドへ保存（同期完了後のみ実行）
  setInterval(async () => {
    const user = window.currentUser || getCoopFb().auth?.currentUser;
    if (!user || !user.uid || cloudSyncedUid !== user.uid) return;
    if (sessionStorage.getItem("darkbrawl_just_logged_in") === "1") return;

    const { db, doc, setDoc } = getCoopFb();
    if (!db || !doc || !setDoc) return;

    const currentMap = collectCurrentUserStorageMap(user.uid);
    const currentJson = JSON.stringify(currentMap);
    if (currentJson !== lastSnapshotJson && Object.keys(currentMap).length > 0) {
      lastSnapshotJson = currentJson;
      try {
        await setDoc(doc(db, "users", user.uid), {
          cloudStorage: currentMap,
          updatedAt: Date.now()
        }, { merge: true });
      } catch (e) {}
    }
  }, 3000);
})();
