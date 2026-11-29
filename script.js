// 毎フレームの更新直後に、フレンド（人間）のAI攻撃を停止＆座標同期を行う
const _origUpdateGame = updateGame;
updateGame = function(dt) {
  const isCoop = window.coopState && window.coopState.active;
  const isGuest = isCoop && window.coopState.role === "guest";
  const friendEnt = (isCoop && typeof gameState !== "undefined" && gameState.entities)
    ? gameState.entities.find((e) => e.isCoopFriend)
    : null;

  // ホスト・ゲスト双方：フレンド（人間）がローカルAIで勝手に攻撃・ウルトを撃たないように抑制
  if (friendEnt) {
    friendEnt.aiTimer = 999;
    friendEnt.attackCooldown = 999;
    friendEnt.superCooldown = 999;
    friendEnt.botShootTimer = 999;
    friendEnt.shootTimer = 999;
  }

  // ゲスト側：味方Bot1体＋敵Bot3体もローカルAIで勝手に攻撃・発射しないように抑制
  if (isGuest && typeof gameState !== "undefined" && Array.isArray(gameState.entities)) {
    for (const ent of gameState.entities) {
      if (!ent.isPlayer && !ent.isCoopFriend) {
        ent.aiTimer = 999;
        ent.attackCooldown = 999;
        ent.superCooldown = 999;
        ent.botShootTimer = 999;
        ent.shootTimer = 999;
      }
    }
  }

  _origUpdateGame(dt);

  // フレンド（人間）の座標・向き・HPを同期
  if (friendEnt && friendEnt.remoteState) {
    const r = friendEnt.remoteState;
    friendEnt.vx = r.vx || 0;
    friendEnt.vy = r.vy || 0;
    friendEnt.facingAngle = r.angle ?? friendEnt.facingAngle;
    friendEnt.hp = r.hp ?? friendEnt.hp;
    friendEnt.dead = !!r.dead;
    friendEnt.gems = r.gems ?? friendEnt.gems;

    const dist = Math.hypot((r.x ?? friendEnt.x) - friendEnt.x, (r.y ?? friendEnt.y) - friendEnt.y);
    if (dist > 180) {
      friendEnt.x = r.x;
      friendEnt.y = r.y;
    } else {
      friendEnt.x += (r.x - friendEnt.x) * 0.65;
      friendEnt.y += (r.y - friendEnt.y) * 0.65;
    }
    if (Math.hypot(friendEnt.vx, friendEnt.vy) > 5) {
      friendEnt.walkAnim += dt * 10;
    }
  }

  // ゲスト側：敵3体＋味方Bot1体をホストの座標・HPへ強く吸着
  if (isGuest && Array.isArray(window.coopState.remoteBots) && typeof gameState !== "undefined") {
    for (const rb of window.coopState.remoteBots) {
      const botEnt = gameState.entities.find((e) => e.id === rb.id);
      if (!botEnt) continue;
      botEnt.vx = rb.vx || 0;
      botEnt.vy = rb.vy || 0;
      botEnt.facingAngle = rb.angle ?? botEnt.facingAngle;
      botEnt.hp = rb.hp ?? botEnt.hp;
      botEnt.dead = !!rb.dead;
      botEnt.gems = rb.gems ?? botEnt.gems;

      const dist = Math.hypot((rb.x ?? botEnt.x) - botEnt.x, (rb.y ?? botEnt.y) - botEnt.y);
      if (dist > 120) {
        botEnt.x = rb.x;
        botEnt.y = rb.y;
      } else {
        botEnt.x += (rb.x - botEnt.x) * 0.8;
        botEnt.y += (rb.y - botEnt.y) * 0.8;
      }
      if (Math.hypot(botEnt.vx, botEnt.vy) > 5) {
        botEnt.walkAnim += dt * 10;
      }
    }
  }
};
