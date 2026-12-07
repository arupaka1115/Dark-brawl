const getFb = () => window.firebaseExports || {};
let currentUser = window.currentUser || null;
let playerStats = window.playerStats || { username: "", trophies: 0, wins: 0, matches: 0 };

// index.html のログイン完了時に最新のユーザー情報を script.js 側へ同期する関数
window.syncAuthState = function(user, stats) {
  currentUser = user;
  playerStats = stats;
  window.currentUser = user;
  window.playerStats = stats;
  if (typeof initFriendRealtimeListener === "function") {
    initFriendRealtimeListener();
  }
};

async function saveMatchResult(isWin, trophyChange) {
  if (!currentUser) return;
  const { db, doc, updateDoc, increment } = getFb();
  if (!db || !doc || !updateDoc) return;

  playerStats.trophies = Math.max(0, playerStats.trophies + trophyChange);
  playerStats.matches += 1;
  if (isWin) playerStats.wins += 1;

  const userRef = doc(db, "users", currentUser.uid);
  await updateDoc(userRef, {
    trophies: increment(trophyChange),
    matches: increment(1),
    wins: isWin ? increment(1) : increment(0)
  });
}

// ▼ フレンド機能（フェーズ2：点滅防止・バツボタン即反応・リアルタイム同期版） ▼
let unsubscribeUserDoc = null;
let presenceTimer = null;
let currentPresenceState = "online";
let listeningUid = null;
let lastFriendsModalSignature = "";

async function updateMyPresence(status) {
  const user = currentUser || window.currentUser;
  if (!user) return;
  if (status) currentPresenceState = status;
  const { db, doc, updateDoc } = getFb();
  if (!db || !doc || !updateDoc) return;
  try {
    await updateDoc(doc(db, "users", user.uid), {
      presence: currentPresenceState,
      lastSeen: Date.now()
    });
  } catch (e) {}
}

function getFriendStatusBadge(userData) {
  const lastSeen = userData.lastSeen || 0;
  const isFresh = (Date.now() - lastSeen) < 180000;
  if (!isFresh) {
    return { text: "⚫ オフライン", cls: "text-slate-500", online: false };
  }
  if (userData.presence === "in_match") {
    return { text: "⚔️ バトル中", cls: "text-amber-400 font-bold", online: true };
  }
  return { text: "🟢 オンライン", cls: "text-emerald-400 font-bold", online: true };
}

window.initFriendRealtimeListener = function initFriendRealtimeListener() {
  const user = currentUser || window.currentUser;
  if (!user) return;
  currentUser = user;
  if (window.playerStats) playerStats = window.playerStats;

  const { db, doc, onSnapshot } = getFb();
  if (!db || !doc || !onSnapshot) {
    setTimeout(initFriendRealtimeListener, 300);
    return;
  }

  if (listeningUid === user.uid && unsubscribeUserDoc) return;
  listeningUid = user.uid;

  if (unsubscribeUserDoc) unsubscribeUserDoc();
  if (presenceTimer) clearInterval(presenceTimer);

  updateMyPresence("online");
  presenceTimer = setInterval(() => updateMyPresence(), 25000);

  const label = document.getElementById("myFriendIdLabel");
  if (label && playerStats.username) {
    const nextLabel = `あなたの名前: ${playerStats.username}`;
    if (label.textContent !== nextLabel) label.textContent = nextLabel;
  }

  unsubscribeUserDoc = onSnapshot(doc(db, "users", user.uid), (snap) => {
    if (!snap.exists()) return;
    playerStats = snap.data();
    window.playerStats = playerStats;
    if (typeof handleIncomingCoopInvite === "function") handleIncomingCoopInvite(playerStats);

    const friends = playerStats.friends || [];
    const requests = playerStats.friendRequests || [];

    const countBadge = document.getElementById("homeFriendCountBadge");
    if (countBadge) {
      const nextCount = `${friends.length}人`;
      if (countBadge.textContent !== nextCount) countBadge.textContent = nextCount;
    }

    const badge = document.getElementById("friendBadge");
    if (badge) {
      const nextText = requests.length > 0 ? String(requests.length) : "";
      if (badge.textContent !== nextText) badge.textContent = nextText;
      badge.classList.toggle("hidden", requests.length === 0);
    }

    // 申請数やフレンド一覧に変化があったときだけモーダルを再描画（点滅防止）
    const modal = document.getElementById("friendsModal");
    if (modal && !modal.classList.contains("hidden")) {
      const sig = JSON.stringify({ f: friends, r: requests });
      if (sig !== lastFriendsModalSignature) {
        lastFriendsModalSignature = sig;
        renderFriendsModal();
      }
    }
  });
};

// タブに戻ってきた瞬間にオンライン状態を即更新
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    updateMyPresence();
    const modal = document.getElementById("friendsModal");
    if (modal && !modal.classList.contains("hidden")) {
      renderFriendsModal();
    }
  }
});

async function sendFriendRequestByName(targetName) {
  const msgEl = document.getElementById("friendSearchMsg");
  const trimmed = targetName.trim();
  const user = currentUser || window.currentUser;
  const { db, doc, updateDoc, collection, query, where, getDocs, arrayUnion } = getFb();

  if (!db || !collection) {
    msgEl.textContent = "Firebase初期化中です。数秒後にもう一度お試しください";
    return;
  }
  if (!user) {
    msgEl.textContent = "ログインが必要です";
    return;
  }
  if (!trimmed) {
    msgEl.textContent = "ユーザー名を入力してください";
    return;
  }
  if (trimmed === playerStats.username) {
    msgEl.textContent = "自分自身には申請できません";
    return;
  }

  try {
    msgEl.textContent = "検索中...";
    const q = query(collection(db, "users"), where("username", "==", trimmed));
    const snap = await getDocs(q);

    if (snap.empty) {
      msgEl.textContent = `「${trimmed}」というプレイヤーは見つかりませんでした`;
      return;
    }

    const targetDoc = snap.docs[0];
    const targetUid = targetDoc.id;
    const myFriends = playerStats.friends || [];

    if (myFriends.includes(targetUid)) {
      msgEl.textContent = `「${trimmed}」さんはすでにフレンドです！`;
      return;
    }

    await updateDoc(doc(db, "users", targetUid), {
      friendRequests: arrayUnion(user.uid)
    });

    msgEl.textContent = `✅ 「${trimmed}」さんにフレンド申請を送りました！`;
    document.getElementById("friendSearchInput").value = "";
  } catch (err) {
    msgEl.textContent = "送信エラー: " + err.message;
  }
}

window.acceptFriendRequest = async function(fromUid) {
  const user = currentUser || window.currentUser;
  if (!user) return;
  const { db, doc, updateDoc, arrayUnion, arrayRemove } = getFb();
  if (!db || !doc || !updateDoc) return;
  try {
    await updateDoc(doc(db, "users", user.uid), {
      friends: arrayUnion(fromUid),
      friendRequests: arrayRemove(fromUid)
    });
    await updateDoc(doc(db, "users", fromUid), {
      friends: arrayUnion(user.uid)
    });
    renderFriendsModal();
  } catch (err) {
    alert("承認エラー: " + err.message);
  }
};

window.declineFriendRequest = async function(fromUid) {
  const user = currentUser || window.currentUser;
  if (!user) return;
  const { db, doc, updateDoc, arrayRemove } = getFb();
  if (!db || !doc || !updateDoc) return;
  try {
    await updateDoc(doc(db, "users", user.uid), {
      friendRequests: arrayRemove(fromUid)
    });
    renderFriendsModal();
  } catch (err) {
    alert("拒否エラー: " + err.message);
  }
};

async function renderFriendsModal() {
  const user = currentUser || window.currentUser;
  if (!user) return;
  currentUser = user;
  const { db, doc, getDoc } = getFb();
  if (!db || !doc || !getDoc) return;

  updateMyPresence();

  const reqSec = document.getElementById("friendRequestsSection");
  const reqList = document.getElementById("friendRequestsList");
  const reqCount = document.getElementById("friendReqCount");
  const friendsListEl = document.getElementById("friendsList");

  try {
    const mySnap = await getDoc(doc(db, "users", user.uid));
    if (mySnap.exists()) {
      playerStats = mySnap.data();
      window.playerStats = playerStats;
    }

    const requests = playerStats.friendRequests || [];
    const friends = playerStats.friends || [];
    lastFriendsModalSignature = JSON.stringify({ f: friends, r: requests });

    if (requests.length > 0) {
      reqSec.classList.remove("hidden");
      reqCount.textContent = requests.length;
      reqList.innerHTML = "";
      for (const uid of requests) {
        const uSnap = await getDoc(doc(db, "users", uid));
        const uData = uSnap.exists() ? uSnap.data() : { username: "不明なプレイヤー", trophies: 0 };
        const row = document.createElement("div");
        row.className = "flex items-center justify-between bg-slate-950/90 border border-rose-500/40 rounded-2xl px-3.5 py-2.5";
        row.innerHTML = `
          <div>
            <div class="text-sm font-black text-white">${uData.username}</div>
            <div class="text-[11px] text-amber-300 font-bold">🏆 ${uData.trophies || 0}</div>
          </div>
          <div class="flex gap-1.5">
            <button onclick="acceptFriendRequest('${uid}')" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer">承認</button>
            <button onclick="declineFriendRequest('${uid}')" class="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer">拒否</button>
          </div>
        `;
        reqList.appendChild(row);
      }
    } else {
      reqSec.classList.add("hidden");
    }

    const memberProfiles = [{
      uid: user.uid,
      isMe: true,
      username: playerStats.username,
      trophies: playerStats.trophies || 0,
      wins: playerStats.wins || 0,
      matches: playerStats.matches || 0,
      statusInfo: getFriendStatusBadge({ presence: currentPresenceState, lastSeen: Date.now() })
    }];

    for (const fUid of friends) {
      const fSnap = await getDoc(doc(db, "users", fUid));
      if (fSnap.exists()) {
        const d = fSnap.data();
        memberProfiles.push({
          uid: fUid,
          isMe: false,
          username: d.username,
          trophies: d.trophies || 0,
          wins: d.wins || 0,
          matches: d.matches || 0,
          statusInfo: getFriendStatusBadge(d)
        });
      }
    }

    memberProfiles.sort((a, b) => b.trophies - a.trophies);

    if (friends.length === 0) {
      friendsListEl.innerHTML = `<div class="text-center text-xs text-slate-400 py-6 bg-slate-950/50 rounded-2xl border border-slate-800">まだフレンドがいません。<br>上の検索欄から友達の名前を入力して申請しよう！</div>`;
      return;
    }

    friendsListEl.innerHTML = "";
    memberProfiles.forEach((m, idx) => {
      const rankIcon = idx === 0 ? "👑" : `#${idx + 1}`;
      const card = document.createElement("div");
      card.className = `flex items-center justify-between rounded-2xl px-4 py-3 border ${
        m.isMe ? "bg-cyan-950/40 border-cyan-400/60" : "bg-slate-950/90 border-slate-800"
      }`;

      const inviteBtnHtml = (!m.isMe && m.statusInfo.online && currentPresenceState === "online")
        ? `<button onclick="inviteFriendToCoop('${m.uid}', '${m.username}')" class="px-3 py-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-teal-600 text-slate-950 font-black text-xs shadow hover:brightness-110 cursor-pointer">📩 招待</button>`
        : "";

      card.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center font-black text-xs text-amber-300">
            ${rankIcon}
          </div>
          <div>
            <div class="text-sm font-black text-white flex items-center gap-1.5">
              <span>${m.username}</span>
              ${m.isMe ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">あなた</span>' : ''}
            </div>
            <div class="flex items-center gap-2 text-[11px] mt-0.5">
              <span class="${m.statusInfo.cls}">${m.statusInfo.text}</span>
              <span class="text-slate-500">|</span>
              <span class="text-slate-400">勝利: <span class="text-emerald-400 font-bold">${m.wins}</span></span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2.5">
          <div class="text-right">
            <div class="text-sm font-black text-amber-300">🏆 ${m.trophies}</div>
          </div>
          ${inviteBtnHtml}
        </div>
      `;
      friendsListEl.appendChild(card);
    });
  } catch (err) {
    friendsListEl.innerHTML = `<div class="text-center text-xs text-rose-400 py-4">読み込みエラー: ${err.message}</div>`;
  }
}

// モーダルの開閉・検索・更新ボタン（どのタイミングでも確実に反応するイベント委譲方式）
document.addEventListener("click", (e) => {
  const closeBtn = e.target.closest("#closeFriendsBtn");
  if (closeBtn) {
    e.preventDefault();
    e.stopPropagation();
    const modal = document.getElementById("friendsModal");
    if (modal) modal.classList.add("hidden");
    return;
  }

  const openBtn = e.target.closest("#openFriendsBtn");
  if (openBtn) {
    const modal = document.getElementById("friendsModal");
    if (modal) modal.classList.remove("hidden");
    const msgEl = document.getElementById("friendSearchMsg");
    if (msgEl) msgEl.textContent = "";
    renderFriendsModal();
    return;
  }

  const searchBtn = e.target.closest("#friendSearchBtn");
  if (searchBtn) {
    const val = document.getElementById("friendSearchInput")?.value || "";
    sendFriendRequestByName(val);
    return;
  }

  const refreshBtn = e.target.closest("#refreshFriendsBtn");
  if (refreshBtn) {
    renderFriendsModal();
    return;
  }
});
        // ----------------------------------------------------------------------------
        // 0. 8カテゴリー定義 ＆ キャラクターロスターデータ
        // ----------------------------------------------------------------------------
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
                tagline: "赤いマントと黄色い王冠の骸骨王",
                attackName: "トリプルソウル弾",
                attackDesc: "横に並んだ3つの火球(320×3)を同時発射！広い横幅で中距離を制圧する。",
                ultName: "ブレイズダッシュ",
                ultDesc: "少し前へ高速ダッシュし、炎の軌跡で軌道上の敵に大ダメージ(1280)＆ノックバック。",
                stats: {
                    hp: 7600,
                    speed: "普通 (120)",
                    reload: "1.15秒 (やや速い)",
                    bulletSpeed: "640 (普通)",
                    range: "430 (中距離)",
                    ultCharge: "1発 9% (12発命中でMAX)",
                    power: "320 × 3発 (計960)",
                    ultPower: "1280 ダメージ + 前方ダッシュ"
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
                tagline: "ピンク髪の可愛い美少女スナイパー",
                attackName: "ラブリー・スナイプ",
                attackDesc: "超長射程＆高火力(1320)の単発一発を発射！正確な狙撃で敵の体力を一気に削る。",
                ultName: "ハートブレイク・キャノン",
                ultDesc: "超高火力(2320)の特大エネルギー弾を放つ必殺の一撃！(※壁は貫通しません)",
                stats: {
                    hp: 8200,
                    speed: "普通 (115)",
                    reload: "1.85秒 (やや遅い)",
                    bulletSpeed: "940 (超高速)",
                    range: "660 (超長距離)",
                    ultCharge: "1発 25% (4発命中でMAX)",
                    power: "1320 × 1発",
                    ultPower: "2320 ダメージ (壁貫通なし)"
                },
                svgLarge: `
                    <svg viewBox="0 0 80 80" class="w-16 h-16 sm:w-20 sm:h-20">
                        <ellipse cx="40" cy="70" rx="20" ry="5" fill="rgba(0,0,0,0.6)"/>
                        <!-- ピンクのツインテール -->
                        <path d="M22 26 Q10 38 14 58 Q20 55 24 42 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.5"/>
                        <path d="M58 26 Q70 38 66 58 Q60 55 56 42 Z" fill="#f472b6" stroke="#db2777" stroke-width="1.5"/>
                        <!-- リボン -->
                        <polygon points="21,23 15,19 17,27" fill="#fb7185"/>
                        <polygon points="59,23 65,19 63,27" fill="#fb7185"/>
                        <!-- ワンピース衣装 -->
                        <path d="M26 65 L31 38 L49 38 L54 65 Z" fill="#831843" stroke="#f472b6" stroke-width="1.5"/>
                        <!-- 顔 -->
                        <circle cx="40" cy="27" r="13" fill="#ffe4e6"/>
                        <!-- ピンクの後ろ髪・前髪 -->
                        <path d="M26 27 Q26 12 40 12 Q54 12 54 27 Q48 21 40 24 Q32 21 26 27 Z" fill="#f472b6"/>
                        <!-- 可愛い大きな瞳 -->
                        <ellipse cx="35" cy="28" rx="2.4" ry="3" fill="#be185d"/>
                        <ellipse cx="45" cy="28" rx="2.4" ry="3" fill="#be185d"/>
                        <circle cx="34.3" cy="27" r="1" fill="#ffffff"/>
                        <circle cx="44.3" cy="27" r="1" fill="#ffffff"/>
                        <!-- ほっぺ -->
                        <ellipse cx="31.5" cy="31" rx="2" ry="1.1" fill="#fda4af"/>
                        <ellipse cx="48.5" cy="31" rx="2" ry="1.1" fill="#fda4af"/>
                        <!-- スナイパーライフル -->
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
                tagline: "重厚な多面体装甲を纏う黒曜の巨兵",
                attackName: "ペンタ・ショック弾",
                attackDesc: "横に並んだ5つのエネルギー弾(220×5)を同時発射！広い横幅で近〜中距離を圧倒。",
                ultName: "タイタン・ノヴァ",
                ultDesc: "周囲の敵を衝撃波で大きく吹き飛ばし(650ダメージ)、自身のHPを2800回復する！",
                stats: {
                    hp: 13200,
                    speed: "若干遅め (104)",
                    reload: "1.45秒 (普通)",
                    bulletSpeed: "560 (やや遅め)",
                    range: "350 (近〜中距離)",
                    ultCharge: "1発 4% (25発命中でMAX)",
                    power: "220 × 5発 (計1100)",
                    ultPower: "HP 2800 回復 + 周囲吹き飛ばし"
                },
                svgMini: `
                    <svg viewBox="0 0 40 40" class="w-8 h-8">
                        <!-- 頭頂部スパイク -->
                        <polygon points="20,2 17,8 23,8" fill="#d8cce8"/>
                        <!-- 多面体ヘルメット -->
                        <polygon points="14,8 26,8 29,14 25,18 15,18 11,14" fill="#2d2640" stroke="#130f1d" stroke-width="1"/>
                        <!-- 横一文字バイザー -->
                        <rect x="14.5" y="12" width="11" height="2.6" fill="#e2d6f3"/>
                        <!-- 両肩アーマー＆スパイク -->
                        <polygon points="7,14 4,17 9,19" fill="#d8cce8"/>
                        <polygon points="33,14 36,17 31,19" fill="#d8cce8"/>
                        <polygon points="5,18 12,17 12,26 4,24" fill="#64587c"/>
                        <polygon points="35,18 28,17 28,26 36,24" fill="#64587c"/>
                        <!-- 逆台形胴体＆菱形コア -->
                        <polygon points="11,18 29,18 26,29 14,29" fill="#1e192b"/>
                        <polygon points="20,21 24,23.5 20,26 16,23.5" fill="#d8cce8"/>
                        <!-- 脚部 -->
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
                tagline: "ミント帽と単眼鏡の癒やし系エルフ魔導士",
                attackName: "ミント・トリプルレイ",
                attackDesc: "時間差で3発の貫通弾を発射！外側(170ダメ/味方100回復)と高速な真ん中弾(520ダメ/味方300回復)。",
                ultName: "サンクチュアリ・ヒール",
                ultDesc: "周囲の広い範囲内にいる味方全員(自身含む)のHPを2800回復する！",
                stats: {
                    hp: 8200,
                    speed: "普通 (118)",
                    reload: "1.45秒 (普通)",
                    bulletSpeed: "外側 520 / 中央 860",
                    range: "470 (中〜長距離)",
                    ultCharge: "外側 12% / 中央 26%",
                    power: "外側170・中央520 (貫通)",
                    ultPower: "範囲内の味方を 2800 回復"
                },
                svgMini: `
                    <svg viewBox="0 0 40 40" class="w-8 h-8">
                        <!-- ミントグリーンのとんがり帽子 -->
                        <polygon points="20,2 12,13 28,13" fill="#6ee7b7" stroke="#065f46" stroke-width="1"/>
                        <ellipse cx="20" cy="13" rx="11" ry="2.5" fill="#34d399" stroke="#065f46" stroke-width="1"/>
                        <!-- エルフ耳 -->
                        <polygon points="11,17 7,15 11,20" fill="#f8fafc"/>
                        <polygon points="29,17 33,15 29,20" fill="#f8fafc"/>
                        <!-- 頭部 -->
                        <circle cx="20" cy="18" r="7.5" fill="#f1f5f9"/>
                        <!-- 垂れ白髪 -->
                        <rect x="11.5" y="15" width="2.5" height="10" rx="1" fill="#ffffff"/>
                        <rect x="26" y="15" width="2.5" height="10" rx="1" fill="#ffffff"/>
                        <!-- モノクル＆ウィンク -->
                        <line x1="15.5" y1="18" x2="18.5" y2="18" stroke="#1e293b" stroke-width="1.3"/>
                        <circle cx="23" cy="18" r="2.6" fill="#6ee7b7" stroke="#fef08a" stroke-width="1.2"/>
                        <!-- クリームケープ＆菱形 -->
                        <polygon points="13,25 27,25 29,31 11,31" fill="#fef3c7"/>
                        <polygon points="20,26 22.5,28 20,30 17.5,28" fill="#34d399"/>
                        <!-- ミントローブ -->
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
                tagline: "紅蓮の忍びマフラーを巻いた黒影の忍者",
                attackName: "影走りの居合斬り",
                attackDesc: "自身が前方へ素早く移動して斬り抜け、軌道に巻き込んだ敵全員に840ダメージを与える！",
                ultName: "紅蓮・影縫いの疾風斬",
                ultDesc: "前方に長く高速ダッシュし、そこにいた敵1体ごとに自身のHPを1000回復＆1340ダメージ！",
                stats: {
                    hp: 7400,
                    speed: "早め (142)",
                    reload: "0.95秒 (早め)",
                    bulletSpeed: "自身突進",
                    range: "120 (ショートダッシュ)",
                    ultCharge: "1発 15% (7発命中でMAX)",
                    power: "840 ダメージ",
                    ultPower: "1340 ダメージ + 1体につき1000回復"
                },
                svgMini: `
                    <svg viewBox="0 0 40 40" class="w-8 h-8">
                        <!-- 黒忍者装束 -->
                        <path d="M10 40 L12 25 L28 25 L30 40 Z" fill="#1e293b"/>
                        <!-- 頭部 -->
                        <circle cx="20" cy="17" r="8" fill="#fcd34d"/>
                        <!-- 黒頭巾 -->
                        <path d="M12 17 A8 8 0 0 1 28 17 L28 25 L12 25 Z" fill="#0f172a"/>
                        <!-- 金属額当て -->
                        <rect x="14" y="9" width="12" height="4" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1"/>
                        <!-- 紅蓮マフラー -->
                        <path d="M12 24 L28 24 L32 30 L8 30 Z" fill="#be123c"/>
                        <!-- 目 -->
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
                attackName: "ブリザード・ブレス",
                attackDesc: "自身に追従する扇形の冷気を放ち2秒間滞留させる(壁貫通なし)。範囲内の敵に毎秒430ダメージ＆1.5秒のスローダウンを付与。",
                ultName: "アブソリュート・ゼロ",
                ultDesc: "指定位置に7秒間残る氷結エリアを展開。毎秒250ダメージを与え、敵をツルツル滑らせてボールも落とさせる！",
                stats: {
                    hp: 7100,
                    speed: "普通 (115)",
                    reload: "1.45秒 (普通)",
                    bulletSpeed: "エリア滞留",
                    range: "360 (中距離・扇形)",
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
                tagline: "使い魔リルを使役する魔法のフラスコ魔女",
                attackName: "マジック・フラスコ",
                attackDesc: "壁を越えて飛ぶ魔法の瓶を投擲し、着弾時に爆発して範囲ダメージ(850)を与える。",
                ultName: "カモン！リル",
                ultDesc: "体力4200のリルを召喚！リルは毎秒周囲に620ダメージを与え、倒されるとウルトが100%還元される。最大300%ストック可能（最大5匹）。",
                stats: {
                    hp: 6000,
                    speed: "普通 (115)",
                    reload: "1.65秒 (少し遅い)",
                    bulletSpeed: "投擲 (壁越え)",
                    range: "500 (長距離)",
                    ultCharge: "1発 約8.4% (12発命中で100%)",
                    power: "850 範囲ダメージ",
                    ultPower: "リル召喚 (ウルト300%ストック)"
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
                tagline: "疾走加速と重斧の半人半馬戦士",
                attackName: "チャージアックス",
                attackDesc: "長押し／ドラッグで最大5秒チャージ！最初は250だった火力がフルチャージで700まで上昇し、横幅（攻撃角度）も大きく広がる。弾数2・リロード極遅。",
                ultName: "15m疾風突撃",
                ultDesc: "15m/秒の速度で壁や草むらを破壊しながら前方へ15m突撃！範囲内の敵に700ダメージ＆範囲外へノックバックし、ボールを強制ドロップ。",
                stats: {
                    hp: 7800,
                    speed: "加速型 (3.5 → 最大12.5 / 12超え体当たりでノックバック＆ボール落下)",
                    reload: "3.2秒 (極遅・2発のみ)",
                    bulletSpeed: "近接チャージ斬撃(角度拡大) + 体当たり(350〜1200)",
                    range: "145 (近接扇形) / ウルト15m(壁・草破壊)",
                    ultCharge: "通常10%〜16% / 体当たり8% / 走行で自動チャージ",
                    power: "250〜700 (5秒チャージ・横幅拡大)",
                    ultPower: "700ダメージ + 壁・草破壊 + ノックバック＆ボールドロップ"
                },
                svgMini: `
                    <svg viewBox="0 0 40 40" class="w-8 h-8">
                        <!-- 馬の胴体 -->
                        <ellipse cx="18" cy="28" rx="11" ry="6" fill="#78350f" stroke="#451a03" stroke-width="1.2"/>
                        <!-- 上半身 -->
                        <rect x="18" y="13" width="9" height="12" rx="3" fill="#d97706"/>
                        <!-- 頭部＆兜 -->
                        <circle cx="22.5" cy="10" r="5" fill="#fed7aa"/>
                        <path d="M17 9 Q22.5 3 28 9 Z" fill="#06b6d4"/>
                        <!-- 戦斧 -->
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
                tagline: "両手を横に広げた紫衣の呪い操り人形",
                attackName: "マリオネット・カーブ弾",
                attackDesc: "右側と左側に弧を描くように2発(420×2)を発射！壁を貫通して敵をホーミング追尾する。",
                ultName: "ブラッドムーン・パペット",
                ultDesc: "周囲の真円内に敵がいるとウルト蓄積！発動で円内を漆黒のブラッドムーンにし3秒間回転、円内の敵を5秒間人形化！解除時に敵の体力を半分レアーンへ献上させる。",
                stats: {
                    hp: 6200,
                    speed: "早め (138)",
                    reload: "1.65秒 (少し遅め)",
                    bulletSpeed: "500 (壁貫通・ホーミング)",
                    range: "460 (中〜長距離)",
                    ultCharge: "周囲の円内に敵がいると自動蓄積 + 命中6%",
                    power: "420 × 2発 (計840・壁貫通)",
                    ultPower: "敵を5秒間人形化 → 解除時に敵HPの半分をレアーンへ吸収"
                },
                svgMini: `
                    <svg viewBox="0 0 40 40" class="w-8 h-8">
                        <!-- 操作十字バー＆紫の操り糸 -->
                        <line x1="10" y1="5" x2="30" y2="5" stroke="#7e22ce" stroke-width="2.2"/>
                        <line x1="20" y1="5" x2="20" y2="11" stroke="#d8b4fe" stroke-width="0.9"/>
                        <line x1="11" y1="5" x2="7" y2="20" stroke="#d8b4fe" stroke-width="0.9"/>
                        <line x1="29" y1="5" x2="33" y2="20" stroke="#d8b4fe" stroke-width="0.9"/>
                        <!-- 横に広げた両腕 -->
                        <line x1="6" y1="21" x2="34" y2="21" stroke="#e9d5ff" stroke-width="3.5" stroke-linecap="round"/>
                        <circle cx="7" cy="21" r="1.8" fill="#a855f7"/>
                        <circle cx="33" cy="21" r="1.8" fill="#a855f7"/>
                        <!-- 紫のゴシック胴体 -->
                        <polygon points="15,19 25,19 28,31 12,31" fill="#581c87" stroke="#c084fc" stroke-width="1.2"/>
                        <!-- 脚 -->
                        <line x1="17" y1="31" x2="16" y2="38" stroke="#e9d5ff" stroke-width="2.8" stroke-linecap="round"/>
                        <line x1="23" y1="31" x2="24" y2="38" stroke="#e9d5ff" stroke-width="2.8" stroke-linecap="round"/>
                        <!-- 紫がかった操り人形の頭部 -->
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
                tagline: "弱者を逃さない黄金の蜂スナイパー",
                attackName: "スティンガー・コンボ",
                attackDesc: "通常は400ダメージ(ウルト6%)だが、1発当てると次弾が1500ダメージ(ウルト16%)に強化！リロード1・極遅。目の前の細い範囲にHP半分以下の敵がいる時のみ移動速度2倍＆壁貫通！",
                ultName: "ホーネット・ラッシュ",
                ultDesc: "前方へ毎秒15の速度でダッシュし、5秒間リロードが4つに増加！ケンタウロス最大チャージと同等の超広角範囲攻撃(600ダメージ)を連打できる。",
                stats: {
                    hp: 7400,
                    speed: "普通 (115) / HP半分以下の敵探知で2倍",
                    reload: "2.35秒 (とても遅い・1発のみ / ウルト中4発)",
                    bulletSpeed: "920 (超高速・探知時は壁貫通)",
                    range: "640 (超長距離)",
                    ultCharge: "400弾 6% / 1500弾 16%",
                    power: "400 → 命中後次弾 1500",
                    ultPower: "15m/sダッシュ + 5秒間リロード4＆広角600ダメージ連撃"
                },
                svgMini: `
                    <svg viewBox="0 0 40 40" class="w-8 h-8">
                        <!-- 蜂の羽 -->
                        <ellipse cx="11" cy="18" rx="6" ry="3.5" transform="rotate(-25 11 18)" fill="rgba(224,242,254,0.85)" stroke="#38bdf8" stroke-width="1"/>
                        <ellipse cx="29" cy="18" rx="6" ry="3.5" transform="rotate(25 29 18)" fill="rgba(224,242,254,0.85)" stroke="#38bdf8" stroke-width="1"/>
                        <!-- 縞模様の蜂ボディ -->
                        <ellipse cx="20" cy="25" rx="7.5" ry="9" fill="#facc15" stroke="#1e293b" stroke-width="1.3"/>
                        <rect x="13" y="21" width="14" height="3" fill="#0f172a"/>
                        <rect x="14" y="27" width="12" height="3" fill="#0f172a"/>
                        <!-- 頭部＆触角＆ゴーグル -->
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
                attackDesc: "リロードは1つだけ(1.8秒)の細長い電磁ビーム(450ダメージ)を発射。命中した敵を自分の方へ強力に引き寄せる。",
                ultName: "グラビティ・マグネット",
                ultDesc: "周囲半径20.0m以内の敵全員に強力な磁力パルスを放ち、自分の目の前へ一気に引き寄せる超広域キャッチ技！",
                stats: {
                    hp: 11200,
                    speed: "極遅 (110)",
                    reload: "1.8秒 (ごく遅)",
                    bulletSpeed: "820 (高速ビーム)",
                    range: "520 (長距離)",
                    ultCharge: "1発 25% (4発命中でMAX)",
                    power: "450 × 1発 (引き寄せ効果)",
                    ultPower: "20m以内の敵全員を引き寄せ"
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

        let activeCategoryFilter = "all";
        let selectedBrawlerId = "blaze";
        let selectedGameMode = "gem_grab";

        const GAME_MODES = [
            {
                id: "gem_grab",
                title: "ダイヤモンドハント (3 vs 3)",
                desc: "中央のダイヤモンドを10個集めて15秒守り抜け！",
                accentBorder: "border-cyan-400",
                badgeBg: "bg-cyan-500/20 text-cyan-300 border-cyan-400/50",
                iconBoxClass: "bg-gradient-to-br from-cyan-600 to-blue-900 border-cyan-300/70",
                iconHtml: `<svg viewBox="0 0 24 24" class="w-7 h-7 text-cyan-200"><polygon points="12,2 22,9 12,22 2,9" fill="currentColor" stroke="#ffffff" stroke-width="1.5"/></svg>`
            },
            {
                id: "gem_rush",
                title: "ハイスピード・ダイヤ (3 vs 3)",
                desc: "ダイヤ湧き速度アップ！激しい乱戦の短期決戦モード！",
                accentBorder: "border-amber-400",
                badgeBg: "bg-amber-500/20 text-amber-300 border-amber-400/50",
                iconBoxClass: "bg-gradient-to-br from-amber-500 to-orange-900 border-amber-300/70",
                iconHtml: `<svg viewBox="0 0 24 24" class="w-7 h-7 text-amber-100"><polygon points="12,2 22,9 12,22 2,9" fill="currentColor" stroke="#ffffff" stroke-width="1.5"/></svg>`
            },
            {
                id: "kickoff_soccer",
                title: "キックオフサッカー (3 vs 3)",
                desc: "2点先取！失点側にボール出現／3分1-1でサドンデス壁消滅！",
                accentBorder: "border-emerald-400",
                badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-400/50",
                iconBoxClass: "bg-gradient-to-br from-emerald-600 to-teal-950 border-emerald-300/70 text-2xl",
                iconHtml: `⚽`
            },
            {
                id: "danger_zone",
                title: "危険地帯 (3 vs 3)",
                desc: "中央の大きな円を先に100%まで踏め！壁多め＆草むら超多め！",
                accentBorder: "border-rose-400",
                badgeBg: "bg-rose-500/20 text-rose-300 border-rose-400/50",
                iconBoxClass: "bg-gradient-to-br from-rose-600 to-amber-950 border-rose-300/70 text-2xl",
                iconHtml: `⚠️`
            },
            {
                id: "knockout",
                title: "ノックアウト (3 vs 3)",
                desc: "死んだらアウト（復活なし）！全員倒して＋1点、5本勝負で先に3本取ったら勝利！",
                accentBorder: "border-red-500",
                badgeBg: "bg-red-500/20 text-red-300 border-red-400/50",
                iconBoxClass: "bg-gradient-to-br from-red-600 to-rose-950 border-red-300/70 text-2xl",
                iconHtml: `💀`
            }
        ];

        // 味方・敵ボット用の個別名前プール（日本語名を含む）
        const ALLY_BOT_NAMES = ["ハヤテ", "ダークナイト", "シノビ丸", "ミコト", "アレス"];
        const ENEMY_BOT_NAMES = ["クリムゾン", "クロガネ", "カゲロウ", "ベノム", "リュウセイ", "アカツキ"];

        function getCategoryMeta(catId) {
            return CATEGORIES.find((c) => c.id === catId) || CATEGORIES[0];
        }

        function getSelectedBrawlerData() {
            return BRAWLER_ROSTER.find((b) => b.id === selectedBrawlerId) || BRAWLER_ROSTER[0];
        }

        function getSelectedModeData() {
            return GAME_MODES.find((m) => m.id === selectedGameMode) || GAME_MODES[0];
        }

        function renderModeSelectModal() {
            const grid = document.getElementById("modeListGrid");
            if (!grid) return;
            grid.innerHTML = GAME_MODES.map((m) => {
                const isSelected = m.id === selectedGameMode;
                return `
                    <button type="button" onclick="selectGameMode('${m.id}', true)"
                        class="brawl-btn rounded-2xl border-2 p-3.5 sm:p-4 text-left flex items-center gap-3.5 transition cursor-pointer ${
                            isSelected
                                ? `${m.accentBorder} bg-slate-800/95 shadow-[0_0_20px_rgba(251,191,36,0.28)]`
                                : "border-slate-700/80 bg-slate-900/85 hover:border-slate-500"
                        }">
                        <div class="w-14 h-14 rounded-2xl border-2 ${m.iconBoxClass} flex items-center justify-center shrink-0 shadow-inner">
                            ${m.iconHtml}
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-2 mb-0.5">
                                <span class="text-sm sm:text-base font-black text-white truncate">${m.title}</span>
                                ${isSelected ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-400 text-slate-950 shrink-0">選択中</span>` : ""}
                            </div>
                            <p class="text-[11px] sm:text-xs text-slate-300 leading-snug">${m.desc}</p>
                        </div>
                    </button>
                `;
            }).join("");
        }

        window.selectGameMode = function (modeId, closeAfterSelect = false) {
            selectedGameMode = modeId;
            const mode = getSelectedModeData();
            const titleEl = document.getElementById("selectedModeTitle");
            const descEl = document.getElementById("selectedModeDesc");
            const iconBox = document.getElementById("selectedModeIconBox");

            if (titleEl) titleEl.textContent = mode.title;
            if (descEl) descEl.textContent = mode.desc;
            if (iconBox) {
                iconBox.className = `w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 ${mode.iconBoxClass} flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition`;
                iconBox.innerHTML = mode.iconHtml;
            }

            renderModeSelectModal();
            if (closeAfterSelect) {
                const modal = document.getElementById("modeSelectModal");
                if (modal) modal.classList.add("hidden");
            }
        };

        // ホームロビーの表示内容を現在の選択キャラに合わせて更新
        function updateHomeLobbyUI() {
            const sel = getSelectedBrawlerData();
            const catMeta = getCategoryMeta(sel.category);
            const miniEl = document.getElementById("homeSelectedMiniIcon");
            const catEl = document.getElementById("homeSelectedCatBadge");
            const nameEl = document.getElementById("homeHeroNameDisplay");
            const tagEl = document.getElementById("homeHeroSubTag");

            if (miniEl) miniEl.innerHTML = sel.svgMini;
            if (catEl) {
                catEl.textContent = catMeta.name;
                catEl.className = `px-2 py-0.5 rounded-full text-[9px] font-bold border ${catMeta.badgeClass}`;
            }
            if (nameEl) nameEl.textContent = `${sel.enName} - ${sel.name}`;
            if (tagEl) tagEl.textContent = sel.tagline;
        }

        // キャラ選択UIの描画
        function renderCharacterSelectUI() {
            const tabsContainer = document.getElementById("categoryTabs");
            const gridContainer = document.getElementById("brawlerGrid");
            const detailContainer = document.getElementById("selectedCharDetail");

            // 1. カテゴリータブ描画
            tabsContainer.innerHTML = CATEGORIES.map((cat) => {
                const isActive = activeCategoryFilter === cat.id;
                return `
                    <button onclick="setCategoryFilter('${cat.id}')"
                        class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                            isActive
                                ? "bg-amber-400 text-slate-950 border-amber-200 shadow-md scale-105"
                                : "bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500"
                        }">
                        ${cat.name}
                    </button>
                `;
            }).join("");

            // 2. フィルタリングされたキャラカード一覧描画
            const filtered = activeCategoryFilter === "all"
                ? BRAWLER_ROSTER
                : BRAWLER_ROSTER.filter((b) => b.category === activeCategoryFilter);

            gridContainer.innerHTML = filtered.map((b) => {
                const catMeta = getCategoryMeta(b.category);
                const isSelected = b.id === selectedBrawlerId;

                if (!b.playable) {
                    return `
                        <div class="rounded-2xl bg-slate-950/60 border border-slate-800/90 p-2.5 flex flex-col items-center justify-between opacity-65">
                            <span class="px-2 py-0.5 rounded-full text-[9px] font-bold border ${catMeta.badgeClass} mb-1">
                                ${catMeta.name}
                            </span>
                            <div class="w-11 h-11 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600 font-black text-lg my-1">
                                ?
                            </div>
                            <div class="text-xs font-bold text-slate-400 truncate w-full">${b.name}</div>
                            <div class="text-[9px] text-slate-500 truncate w-full">${b.tagline}</div>
                        </div>
                    `;
                }

                const borderStyle = isSelected
                    ? (b.id === "viper"
                        ? "border-pink-400 bg-gradient-to-b from-pink-950/90 to-slate-900 shadow-[0_0_18px_rgba(244,114,182,0.4)] scale-[1.02]"
                        : b.id === "titan"
                        ? "border-purple-400 bg-gradient-to-b from-purple-950/90 to-slate-900 shadow-[0_0_18px_rgba(192,132,252,0.4)] scale-[1.02]"
                        : b.id === "saital"
                        ? "border-emerald-400 bg-gradient-to-b from-emerald-950/90 to-slate-900 shadow-[0_0_18px_rgba(52,211,153,0.4)] scale-[1.02]"
                        : b.id === "centaur"
                        ? "border-cyan-400 bg-gradient-to-b from-cyan-950/90 to-slate-900 shadow-[0_0_18px_rgba(34,211,238,0.4)] scale-[1.02]"
                        : b.id === "rearn"
                        ? "border-purple-400 bg-gradient-to-b from-purple-950/95 to-slate-950 shadow-[0_0_18px_rgba(168,85,247,0.5)] scale-[1.02]"
                        : b.id === "forever"
                        ? "border-yellow-400 bg-gradient-to-b from-yellow-950/90 to-slate-900 shadow-[0_0_18px_rgba(250,204,21,0.45)] scale-[1.02]"
                        : "border-amber-400 bg-gradient-to-b from-red-950/90 to-slate-900 shadow-[0_0_18px_rgba(250,204,21,0.35)] scale-[1.02]")
                    : "border-slate-700/80 bg-slate-900/80 hover:border-slate-500";

                const selectedTextClass = b.id === "viper"
                    ? "text-pink-300"
                    : b.id === "titan"
                    ? "text-purple-300"
                    : b.id === "saital"
                    ? "text-emerald-300"
                    : b.id === "centaur"
                    ? "text-cyan-300"
                    : b.id === "rearn"
                    ? "text-purple-300"
                    : b.id === "forever"
                    ? "text-yellow-300"
                    : "text-amber-300";

                const testBadge = b.isTest
                    ? `<span class="px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950 text-[8px] font-black ml-1">TEST</span>`
                    : "";

                return `
                    <button onclick="selectBrawler('${b.id}')"
                        class="rounded-2xl border-2 p-2 flex flex-col items-center justify-between transition cursor-pointer ${borderStyle}">
                        <div class="flex items-center justify-center mb-1">
                            <span class="px-2 py-0.5 rounded-full text-[9px] font-bold border ${catMeta.badgeClass}">
                                ${catMeta.name}
                            </span>
                            ${testBadge}
                        </div>
                        <div class="my-0.5">${b.svgMini}</div>
                        <div class="text-xs sm:text-sm font-black text-white">${b.name}</div>
                        <div class="text-[9px] font-bold ${isSelected ? selectedTextClass : "text-slate-400"}">
                            ${isSelected ? "★ 選択中" : "タップで選択"}
                        </div>
                    </button>
                `;
            }).join("");

            // 3. 選択中キャラの詳細パネル描画（ウルトチャージ率・弾速・移動速度・リロード速度などを網羅）
            const sel = getSelectedBrawlerData();
            const selCat = getCategoryMeta(sel.category);
            const nameColor = sel.id === "viper"
                ? "text-pink-300"
                : sel.id === "titan"
                ? "text-purple-300"
                : sel.id === "saital"
                ? "text-emerald-300"
                : sel.id === "centaur"
                ? "text-cyan-300"
                : sel.id === "rearn"
                ? "text-purple-300"
                : sel.id === "forever"
                ? "text-yellow-300"
                : "text-amber-300";

            const stageNameEl = document.getElementById("heroStageName");
            if (stageNameEl) {
                stageNameEl.textContent = `${sel.enName} - ${sel.name}`;
                stageNameEl.className = `text-xs font-black tracking-wider z-10 ${nameColor}`;
            }

            detailContainer.innerHTML = `
                <div class="space-y-1.5 text-center sm:text-left">
                    <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span class="text-base sm:text-lg font-black ${nameColor}">${sel.name} (${sel.enName})</span>
                        <span class="px-2 py-0.5 text-[10px] font-bold rounded-full border ${selCat.badgeClass}">${selCat.name}</span>
                        <span class="text-[11px] text-slate-400 hidden md:inline">- ${sel.tagline}</span>
                    </div>

                    <!-- 通常攻撃 ＆ ウルト性能 -->
                    <div class="text-xs text-slate-200 space-y-1">
                        <div class="flex items-start gap-1.5">
                            <span class="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 font-bold text-[10px] shrink-0">通常攻撃</span>
                            <span class="text-[11px] leading-snug"><strong>${sel.attackName}：</strong>${sel.attackDesc}</span>
                        </div>
                        <div class="flex items-start gap-1.5">
                            <span class="px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-300 font-bold text-[10px] shrink-0">ウルト</span>
                            <span class="text-[11px] leading-snug"><strong>${sel.ultName}：</strong>${sel.ultDesc}</span>
                        </div>
                    </div>

                    <!-- 詳細スペック一覧グリッド -->
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 text-[10px]">
                        <div class="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1">
                            <span class="text-slate-400 block">HP / 移動速度</span>
                            <strong class="text-emerald-300">${sel.stats.hp}</strong> / <strong class="text-slate-100">${sel.stats.speed}</strong>
                        </div>
                        <div class="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1">
                            <span class="text-slate-400 block">通常火力 / 弾速</span>
                            <strong class="text-amber-300">${sel.stats.power}</strong> / <strong class="text-sky-300">${sel.stats.bulletSpeed}</strong>
                        </div>
                        <div class="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1">
                            <span class="text-slate-400 block">リロード速度 / 射程</span>
                            <strong class="text-cyan-300">${sel.stats.reload}</strong> / <strong class="text-slate-200">${sel.stats.range}</strong>
                        </div>
                        <div class="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1 col-span-2 sm:col-span-3 flex flex-wrap items-center justify-between gap-2">
                            <span><span class="text-slate-400">ウルト性能：</span><strong class="text-yellow-300">${sel.stats.ultPower}</strong></span>
                            <span><span class="text-slate-400">ウルトチャージ率：</span><strong class="text-fuchsia-300">${sel.stats.ultCharge}</strong></span>
                        </div>
                    </div>
                </div>
            `;
        }

        window.setCategoryFilter = function (catId) {
            activeCategoryFilter = catId;
            renderCharacterSelectUI();
        };

        window.selectBrawler = function (brawlerId) {
            selectedBrawlerId = brawlerId;
            renderCharacterSelectUI();
            updateHomeLobbyUI();
        };

        // ----------------------------------------------------------------------------
        // 1. サウンドシステム（Tone.js によるシンセ効果音）
        // ----------------------------------------------------------------------------
        class SoundEngine {
            constructor() {
                this.enabled = true;
                this.initialized = false;
                this.lastHitTime = 0;
                this.lastGemTime = 0;
            }

            async init() {
                if (this.initialized) return;
                try {
                    await Tone.start();
                    this.shootSynth = new Tone.PolySynth(Tone.Synth, {
                        oscillator: { type: "triangle" },
                        envelope: { attack: 0.005, decay: 0.12, sustain: 0, release: 0.08 }
                    }).toDestination();
                    this.shootSynth.volume.value = -10;

                    this.hitSynth = new Tone.MembraneSynth({
                        pitchDecay: 0.03,
                        octaves: 3,
                        envelope: { attack: 0.001, decay: 0.15, sustain: 0 }
                    }).toDestination();
                    this.hitSynth.volume.value = -8;

                    this.dashNoise = new Tone.NoiseSynth({
                        noise: { type: "pink" },
                        envelope: { attack: 0.01, decay: 0.22, sustain: 0 }
                    }).toDestination();
                    this.dashNoise.volume.value = -9;

                    this.gemSynth = new Tone.Synth({
                        oscillator: { type: "sine" },
                        envelope: { attack: 0.005, decay: 0.18, sustain: 0.05, release: 0.2 }
                    }).toDestination();
                    this.gemSynth.volume.value = -8;

                    this.initialized = true;
                } catch (e) {}
            }

            toggle() {
                this.enabled = !this.enabled;
                return this.enabled;
            }

            playShoot() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    this.shootSynth.triggerAttackRelease(["C4", "E4", "G4"], "32n", now);
                } catch (e) {}
            }

            playSniperShoot() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    this.hitSynth.triggerAttackRelease("C3", "16n", now + 0.002);
                    this.shootSynth.triggerAttackRelease(["A4", "E5"], "32n", now);
                } catch (e) {}
            }

            playPiercingUlt() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    this.dashNoise.triggerAttackRelease("16n", now);
                    this.hitSynth.triggerAttackRelease("G1", "8n", now + 0.002);
                    this.shootSynth.triggerAttackRelease(["D4", "A4", "F#5"], "16n", now);
                } catch (e) {}
            }

            playHit() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    // 単音シンセの連続発音衝突を防ぐ（0.04秒間隔）
                    if (now - this.lastHitTime < 0.04) return;
                    this.lastHitTime = now;
                    this.hitSynth.triggerAttackRelease("G2", "32n", now + 0.002);
                } catch (e) {}
            }

            playDash() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    this.dashNoise.triggerAttackRelease("16n", now);
                    this.shootSynth.triggerAttackRelease(["G4", "D5"], "16n", now);
                } catch (e) {}
            }

            playGem() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    if (now - this.lastGemTime < 0.05) return;
                    this.lastGemTime = now;
                    this.gemSynth.triggerAttackRelease("B5", "32n", now + 0.002);
                    this.gemSynth.triggerAttackRelease("E6", "16n", now + 0.055);
                } catch (e) {}
            }

            playUltReady() {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    this.gemSynth.triggerAttackRelease("E5", "32n", now + 0.005);
                    this.gemSynth.triggerAttackRelease("G#5", "32n", now + 0.065);
                    this.gemSynth.triggerAttackRelease("B5", "16n", now + 0.125);
                } catch (e) {}
            }

            playEnd(win) {
                if (!this.enabled || !this.initialized) return;
                try {
                    const now = Tone.now();
                    if (win) {
                        this.shootSynth.triggerAttackRelease(["C5", "E5", "G5"], "8n", now);
                        this.shootSynth.triggerAttackRelease(["E5", "G5", "C6"], "4n", now + 0.18);
                    } else {
                        this.shootSynth.triggerAttackRelease(["A3", "C4", "E4"], "8n", now);
                        this.shootSynth.triggerAttackRelease(["F3", "A3", "C4"], "4n", now + 0.22);
                    }
                } catch (e) {}
            }
        }

        const sound = new SoundEngine();

        // ----------------------------------------------------------------------------
        // 2. Canvas & マップ定数・状態管理
        // ----------------------------------------------------------------------------
        const canvas = document.getElementById("gameCanvas");
        const ctx = canvas.getContext("2d");

        const TILE_SIZE = 56;
        const MAP_COLS = 26;
        const MAP_ROWS = 18;
        const MAP_WIDTH = MAP_COLS * TILE_SIZE;
        const MAP_HEIGHT = MAP_ROWS * TILE_SIZE;

        // タイル種別: 0=石畳床, 1=2.5D石壁, 2=ダークブッシュ(草むら), 3=壊せる骨箱, 4=ジェム鉱脈, 5=松明の柱
        function createArenaMap() {
            const grid = [];
            for (let r = 0; r < MAP_ROWS; r++) {
                const row = [];
                for (let c = 0; c < MAP_COLS; c++) {
                    if (r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1) {
                        row.push(1); // 外周の壁
                    } else {
                        row.push(0);
                    }
                }
                grid.push(row);
            }

            // 中央ジェム鉱脈
            grid[8][12] = 4;
            grid[8][13] = 4;
            grid[9][12] = 4;
            grid[9][13] = 4;

            // 対称配置の2.5D石壁カバー
            const wallCoords = [
                [4, 5], [5, 5], [12, 5], [13, 5],
                [4, 20], [5, 20], [12, 20], [13, 20],
                [6, 9], [7, 9], [10, 9], [11, 9],
                [6, 16], [7, 16], [10, 16], [11, 16],
                [3, 12], [3, 13], [14, 12], [14, 13]
            ];
            wallCoords.forEach(([r, c]) => { grid[r][c] = 1; });

            // 松明（光源柱）
            const torchCoords = [
                [2, 4], [15, 4], [2, 21], [15, 21],
                [5, 12], [12, 13]
            ];
            torchCoords.forEach(([r, c]) => { grid[r][c] = 5; });

            // 隠密用ダークブッシュ（草むら）
            const bushCoords = [
                [7, 6], [8, 6], [9, 6], [10, 6],
                [7, 19], [8, 19], [9, 19], [10, 19],
                [2, 10], [2, 11], [2, 14], [2, 15],
                [15, 10], [15, 11], [15, 14], [15, 15],
                [8, 10], [9, 10], [8, 15], [9, 15]
            ];
            bushCoords.forEach(([r, c]) => { grid[r][c] = 2; });

            // 壊せる骨箱（ジェム入り）
            const crateCoords = [
                [4, 8], [13, 8], [4, 17], [13, 17],
                [6, 12], [11, 13]
            ];
            crateCoords.forEach(([r, c]) => { grid[r][c] = 3; });

            return grid;
        }

        function createSoccerArenaMap() {
            const grid = [];
            for (let r = 0; r < MAP_ROWS; r++) {
                const row = [];
                for (let c = 0; c < MAP_COLS; c++) {
                    // 左右の中央（行6〜11）はゴールマウスとして開放
                    const isGoalOpening = (r >= 6 && r <= 11);
                    if (r === 0 || r === MAP_ROWS - 1) {
                        row.push(1);
                    } else if ((c === 0 || c === MAP_COLS - 1) && !isGoalOpening) {
                        row.push(1);
                    } else {
                        row.push(0);
                    }
                }
                grid.push(row);
            }

            // ゴール前のガード壁（サドンデスで消滅する障害物）をボットが滑りやすい直線的な形に整理
            const wallCoords = [
                // 左ゴール前ガード（上下の直線ブロック）
                [4, 4], [5, 4], [6, 4], [7, 4],
                [10, 4], [11, 4], [12, 4], [13, 4],
                
                // 右ゴール前ガード（上下の直線ブロック）
                [4, 21], [5, 21], [6, 21], [7, 21],
                [10, 21], [11, 21], [12, 21], [13, 21],

                // フィールド中盤の壁（上下）
                [4, 10], [5, 10], [12, 10], [13, 10],
                [4, 15], [5, 15], [12, 15], [13, 15],
                
                // センターライン付近の壁
                [3, 12], [4, 12], [13, 12], [14, 12],
                [3, 13], [4, 13], [13, 13], [14, 13]
            ];
            wallCoords.forEach(([r, c]) => { grid[r][c] = 1; });

            // サイドの隠密用ダークブッシュ
            const bushCoords = [
                [2, 7], [2, 8], [2, 17], [2, 18],
                [15, 7], [15, 8], [15, 17], [15, 18]
            ];
            bushCoords.forEach(([r, c]) => { grid[r][c] = 2; });

            return grid;
        }

        function createDangerZoneArenaMap() {
            const grid = [];
            for (let r = 0; r < MAP_ROWS; r++) {
                const row = [];
                for (let c = 0; c < MAP_COLS; c++) {
                    if (r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1) {
                        row.push(1);
                    } else {
                        row.push(0);
                    }
                }
                grid.push(row);
            }

            // 危険地帯専用：壁多め（左右対称のカバー＆遮蔽物）
            const wallCoords = [
                // サイドレーン遮蔽壁
                [3, 4], [4, 4], [13, 4], [14, 4],
                [3, 21], [4, 21], [13, 21], [14, 21],
                // 中盤ゲート壁
                [6, 5], [7, 5], [10, 5], [11, 5],
                [6, 20], [7, 20], [10, 20], [11, 20],
                // 上下ルート遮蔽壁
                [2, 9], [3, 9], [14, 9], [15, 9],
                [2, 16], [3, 16], [14, 16], [15, 16],
                // 中央円外周の戦略壁（射線切り用）
                [5, 8], [6, 8], [11, 8], [12, 8],
                [5, 17], [6, 17], [11, 17], [12, 17],
                [4, 12], [4, 13], [13, 12], [13, 13]
            ];
            wallCoords.forEach(([r, c]) => { grid[r][c] = 1; });

            // 松明（光源柱）
            const torchCoords = [
                [2, 3], [15, 3], [2, 22], [15, 22]
            ];
            torchCoords.forEach(([r, c]) => { grid[r][c] = 5; });

            // 危険地帯専用：草むらとても多め（広大なジャングル＆中央外周ブッシュ）
            for (let r = 1; r < MAP_ROWS - 1; r++) {
                for (let c = 1; c < MAP_COLS - 1; c++) {
                    if (grid[r][c] !== 0) continue;
                    // リスポーン直近は開けておく
                    if ((c <= 3 && r >= 6 && r <= 11) || (c >= 22 && r >= 6 && r <= 11)) continue;

                    const inUpperJungle = (r >= 1 && r <= 4 && c >= 5 && c <= 20);
                    const inLowerJungle = (r >= 13 && r <= 16 && c >= 5 && c <= 20);
                    const inSideBush = ((c >= 6 && c <= 7) || (c >= 18 && c <= 19)) && (r >= 5 && r <= 12);
                    const inCenterRingBush = (r >= 6 && r <= 11 && c >= 9 && c <= 16) && !(r >= 7 && r <= 10 && c >= 11 && c <= 14);

                    if (inUpperJungle || inLowerJungle || inSideBush || inCenterRingBush) {
                        grid[r][c] = 2;
                    }
                }
            }

            return grid;
        }

        function createKnockoutArenaMap() {
            const grid = [];
            for (let r = 0; r < MAP_ROWS; r++) {
                const row = [];
                for (let c = 0; c < MAP_COLS; c++) {
                    if (r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1) {
                        row.push(1);
                    } else {
                        row.push(0);
                    }
                }
                grid.push(row);
            }

            // ノックアウト専用：駆け引きしやすい対称カバー配置
            const wallCoords = [
                [4, 5], [5, 5], [12, 5], [13, 5],
                [4, 20], [5, 20], [12, 20], [13, 20],
                [7, 8], [8, 8], [9, 8], [10, 8],
                [7, 17], [8, 17], [9, 17], [10, 17],
                [3, 12], [3, 13], [14, 12], [14, 13],
                [8, 12], [9, 13]
            ];
            wallCoords.forEach(([r, c]) => { grid[r][c] = 1; });

            // 松明（光源柱）
            const torchCoords = [
                [2, 4], [15, 4], [2, 21], [15, 21]
            ];
            torchCoords.forEach(([r, c]) => { grid[r][c] = 5; });

            // 奇襲用の草むら
            const bushCoords = [
                [2, 9], [2, 10], [3, 9], [3, 10],
                [2, 15], [2, 16], [3, 15], [3, 16],
                [14, 9], [14, 10], [15, 9], [15, 10],
                [14, 15], [14, 16], [15, 15], [15, 16],
                [7, 11], [10, 11], [7, 14], [10, 14]
            ];
            bushCoords.forEach(([r, c]) => { grid[r][c] = 2; });

            return grid;
        }

        const gameState = {
            status: "menu", // 'menu' | 'intro' | 'playing' | 'ended'
            map: createArenaMap(),
            entities: [],
            projectiles: [],
            zones: [], // 追加：滞留エリア用
            gems: [],
            particles: [],
            shockwaves: [],
            floatingTexts: [],
            afterimages: [],
            camera: { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2, shake: 0 },
            gemSpawnerTimer: 2.0,
            blueGems: 0,
            redGems: 0,
            countdownTimer: 15.0,
            countdownTeam: null,
            dangerZone: {
                active: false,
                x: MAP_WIDTH / 2,
                y: MAP_HEIGHT / 2,
                radius: 175,
                blueProgress: 0,
                redProgress: 0,
                bluePresent: false,
                redPresent: false,
                contested: false
            },
            knockout: {
                active: false,
                blueRounds: 0,
                redRounds: 0,
                currentRound: 1,
                roundResetTimer: 0,
                lastRoundWinner: null
            },
            soccer: {
                active: false,
                blueGoals: 0,
                redGoals: 0,
                matchTimer: 180.0, // 3分（180秒）
                suddenDeath: false,
                goalResetTimer: 0,
                ball: {
                    x: MAP_WIDTH / 2,
                    y: MAP_HEIGHT / 2,
                    vx: 0,
                    vy: 0,
                    radius: 15,
                    holderId: null,
                    pickupCooldown: 0,
                    superShot: false,
                    spin: 0
                }
            },
            stats: { kills: 0, damage: 0 },
            time: 0
        };

        // ----------------------------------------------------------------------------
        // 3. レスポンシブCanvas管理
        // ----------------------------------------------------------------------------
        let viewWidth = window.innerWidth;
        let viewHeight = window.innerHeight;

        function resizeCanvas() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            viewWidth = window.innerWidth;
            viewHeight = window.innerHeight;
            canvas.width = Math.floor(viewWidth * dpr);
            canvas.height = Math.floor(viewHeight * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            updateDefaultStickPositions();
        }

        window.addEventListener("resize", resizeCanvas);

        // ----------------------------------------------------------------------------
        // 4. 入力管理（キーボード・マウス・タッチ用デュアルバーチャルスティック＆中央キャンセル）
        // ----------------------------------------------------------------------------
        const input = {
            keys: {},
            mouse: { x: 0, y: 0, active: false },
            mouseCharge: { active: false, angle: 0 },
            moveStick: {
                active: false,
                touchId: null,
                baseX: 110,
                baseY: viewHeight - 110,
                currX: 110,
                currY: viewHeight - 110,
                dx: 0,
                dy: 0,
                radius: 52
            },
            attackStick: {
                active: false,
                touchId: null,
                baseX: viewWidth - 110,
                baseY: viewHeight - 110,
                currX: viewWidth - 110,
                currY: viewHeight - 110,
                startX: 0,
                startY: 0,
                dx: 0,
                dy: 0,
                dragDist: 0,
                maxDragDist: 0,
                maxMovedDist: 0,
                isCanceled: false,
                radius: 54
            },
            ultStick: {
                active: false,
                touchId: null,
                baseX: viewWidth - 205,
                baseY: viewHeight - 175,
                currX: viewWidth - 205,
                currY: viewHeight - 175,
                startX: 0,
                startY: 0,
                dx: 0,
                dy: 0,
                dragDist: 0,
                maxDragDist: 0,
                maxMovedDist: 0,
                isCanceled: false,
                radius: 42
            }
        };

        function updateDefaultStickPositions() {
            const margin = viewWidth < 640 ? 85 : 115;
            const bottomY = viewHeight - (viewWidth < 640 ? 90 : 115);

            if (!input.moveStick.active) {
                input.moveStick.baseX = margin;
                input.moveStick.baseY = bottomY;
                input.moveStick.currX = margin;
                input.moveStick.currY = bottomY;
            }
            if (!input.attackStick.active) {
                input.attackStick.baseX = viewWidth - margin;
                input.attackStick.baseY = bottomY;
                input.attackStick.currX = viewWidth - margin;
                input.attackStick.currY = bottomY;
            }
            if (!input.ultStick.active) {
                input.ultStick.baseX = viewWidth - margin - (viewWidth < 640 ? 82 : 98);
                input.ultStick.baseY = bottomY - (viewWidth < 640 ? 58 : 72);
                input.ultStick.currX = input.ultStick.baseX;
                input.ultStick.currY = input.ultStick.baseY;
            }
        }

        function getPlayer() {
            return gameState.entities.find((e) => e.isPlayer);
        }

        function getAutoAimAngle(shooter) {
            return getAutoAimData(shooter).angle;
        }

        function getAutoAimData(shooter) {
            let nearest = null;
            let minDist = Math.max(shooter.range * 1.45, 620);
            for (const other of gameState.entities) {
                if (other.dead || other.team === shooter.team) continue;
                const d = Math.hypot(other.x - shooter.x, other.y - shooter.y);
                if (other.inBush && other.revealedTimer <= 0 && d > 165) continue;
                if (d < minDist) {
                    minDist = d;
                    nearest = other;
                }
            }
            return nearest
                ? { angle: Math.atan2(nearest.y - shooter.y, nearest.x - shooter.x), dist: Math.min(shooter.range, minDist) }
                : { angle: shooter.facingAngle, dist: Math.min(shooter.range, 300) };
        }

        function spawnGem(x, y, scatter) {
            const angle = Math.random() * Math.PI * 2;
            const speed = scatter ? 120 + Math.random() * 140 : 0;
            gameState.gems.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                bobPhase: Math.random() * Math.PI * 2,
                pickupDelay: scatter ? 0.35 : 0
            });
        }

        function spawnParticles(x, y, color, count, speed) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = (0.25 + Math.random() * 0.75) * speed;
                const life = 0.22 + Math.random() * 0.25;
                gameState.particles.push({
                    x,
                    y,
                    vx: Math.cos(a) * s,
                    vy: Math.sin(a) * s,
                    color,
                    radius: 2.5 + Math.random() * 3,
                    life,
                    maxLife: life
                });
            }
        }

        function spawnFloatingText(x, y, text, color) {
            gameState.floatingTexts.push({
                x,
                y,
                text,
                color,
                life: 0.85,
                maxLife: 0.85
            });
        }

        let toastTimeout = null;
        function showToast(msg) {
            const el = document.getElementById("toastMessage");
            if (!el) return;
            el.textContent = msg;
            el.style.opacity = "1";
            if (toastTimeout) clearTimeout(toastTimeout);
            toastTimeout = setTimeout(() => {
                el.style.opacity = "0";
            }, 1800);
        }

        function updateAimStickDrag(stick, clientX, clientY) {
            const dx = clientX - stick.baseX;
            const dy = clientY - stick.baseY;
            const dist = Math.hypot(dx, dy);
            const movedDist = Math.hypot(clientX - stick.startX, clientY - stick.startY);
            const clamped = Math.min(stick.radius, dist);
            const angle = Math.atan2(dy, dx);

            stick.currX = stick.baseX + Math.cos(angle) * clamped;
            stick.currY = stick.baseY + Math.sin(angle) * clamped;
            stick.dx = dist > 0.001 ? dx / dist : 0;
            stick.dy = dist > 0.001 ? dy / dist : 0;
            stick.dragDist = dist;
            if (dist > stick.maxDragDist) stick.maxDragDist = dist;
            if (movedDist > stick.maxMovedDist) stick.maxMovedDist = movedDist;

            // 外側に引いた後、真ん中へ戻したらキャンセル状態にする
            stick.isCanceled = stick.maxMovedDist > 20 && stick.maxDragDist > 22 && dist < 16;
        }

        function resetStick(stick) {
            stick.active = false;
            stick.touchId = null;
            stick.currX = stick.baseX;
            stick.currY = stick.baseY;
            stick.startX = 0;
            stick.startY = 0;
            stick.dx = 0;
            stick.dy = 0;
            stick.dragDist = 0;
            stick.maxDragDist = 0;
            stick.maxMovedDist = 0;
            stick.isCanceled = false;
        }

        window.addEventListener("keydown", (e) => {
            input.keys[e.code] = true;
            if (gameState.status !== "playing") return;
            const player = getPlayer();
            if (!player || player.dead) return;

            if (e.code === "Space" || e.code === "KeyE") {
                e.preventDefault();
                if (player.ultCharge >= 100) {
                    const target = getAutoAimData(player);
                    triggerBrawlerUlt(player, target.angle, target.dist);
                }
            }
        });

        window.addEventListener("keyup", (e) => {
            input.keys[e.code] = false;
        });

        canvas.addEventListener("mousemove", (e) => {
            input.mouse.x = e.clientX;
            input.mouse.y = e.clientY;
            input.mouse.active = true;

            if (input.attackStick.active) {
                updateAimStickDrag(input.attackStick, e.clientX, e.clientY);
            } else if (input.ultStick.active) {
                updateAimStickDrag(input.ultStick, e.clientX, e.clientY);
            }
        });

        canvas.addEventListener("mousedown", (e) => {
            if (gameState.status !== "playing") return;
            const player = getPlayer();
            if (!player || player.dead) return;

            const distToAttack = Math.hypot(e.clientX - input.attackStick.baseX, e.clientY - input.attackStick.baseY);
            const distToUlt = Math.hypot(e.clientX - input.ultStick.baseX, e.clientY - input.ultStick.baseY);

            if (e.button === 0) {
                if (distToUlt <= input.ultStick.radius + 10 && player.ultCharge >= 100) {
                    input.ultStick.active = true;
                    input.ultStick.startX = e.clientX;
                    input.ultStick.startY = e.clientY;
                    input.ultStick.maxDragDist = 0;
                    input.ultStick.maxMovedDist = 0;
                    input.ultStick.isCanceled = false;
                    updateAimStickDrag(input.ultStick, e.clientX, e.clientY);
                    return;
                }
                if (distToAttack <= input.attackStick.radius + 10) {
                    input.attackStick.active = true;
                    input.attackStick.startX = e.clientX;
                    input.attackStick.startY = e.clientY;
                    input.attackStick.maxDragDist = 0;
                    input.attackStick.maxMovedDist = 0;
                    input.attackStick.isCanceled = false;
                    updateAimStickDrag(input.attackStick, e.clientX, e.clientY);
                    return;
                }

                const worldMouseX = e.clientX - viewWidth / 2 + gameState.camera.x;
                const worldMouseY = e.clientY - viewHeight / 2 + gameState.camera.y;
                const angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);

                // ケンタウロス（ボール非所持時）は左クリック長押しで3秒間斧チャージ
                const holdingBall = gameState.soccer.active && gameState.soccer.ball.holderId === player.id;
                if (player.role === "centaur" && !holdingBall) {
                    if (player.ammo >= 1.0 && player.attackCooldown <= 0 && player.dashTimer <= 0) {
                        input.mouseCharge.active = true;
                        input.mouseCharge.angle = angle;
                        player.axeChargeTimer = 0;
                    }
                    return;
                }

                fireBrawlerAttack(player, angle);
            } else if (e.button === 2) {
                const worldMouseX = e.clientX - viewWidth / 2 + gameState.camera.x;
                const worldMouseY = e.clientY - viewHeight / 2 + gameState.camera.y;
                const dx = worldMouseX - player.x;
                const dy = worldMouseY - player.y;
                const angle = Math.atan2(dy, dx);
                const dist = Math.min(600, Math.hypot(dx, dy));
                triggerBrawlerUlt(player, angle, dist);
            }
        });

        window.addEventListener("mouseup", () => {
            const player = getPlayer();
            if (input.mouseCharge.active) {
                input.mouseCharge.active = false;
                if (player && !player.dead) {
                    const worldMouseX = input.mouse.x - viewWidth / 2 + gameState.camera.x;
                    const worldMouseY = input.mouse.y - viewHeight / 2 + gameState.camera.y;
                    const angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);
                    fireBrawlerAttack(player, angle);
                    player.axeChargeTimer = 0;
                }
            }
            if (input.attackStick.active) {
                if (player && !player.dead && !input.attackStick.isCanceled) {
                    if (input.attackStick.maxMovedDist < 16) {
                        const target = getAutoAimData(player);
                        fireBrawlerAttack(player, target.angle, target.dist);
                    } else {
                        const angle = Math.atan2(input.attackStick.dy, input.attackStick.dx);
                        fireBrawlerAttack(player, angle);
                    }
                }
                if (player) player.axeChargeTimer = 0;
                resetStick(input.attackStick);
            }
            if (input.ultStick.active) {
                if (player && !player.dead && !input.ultStick.isCanceled && player.ultCharge >= 100) {
                    let angle = player.facingAngle;
                    let aimDist = 300;
                    if (input.ultStick.maxMovedDist >= 16) {
                        angle = Math.atan2(input.ultStick.dy, input.ultStick.dx);
                        aimDist = Math.min(600, (input.ultStick.dragDist / input.ultStick.radius) * 600);
                    } else {
                        const target = getAutoAimData(player);
                        angle = target.angle;
                        aimDist = target.dist;
                    }
                    triggerBrawlerUlt(player, angle, aimDist);
                }
                resetStick(input.ultStick);
            }
        });

        canvas.addEventListener("contextmenu", (e) => e.preventDefault());

        canvas.addEventListener("touchstart", (e) => {
            if (gameState.status !== "playing") return;
            e.preventDefault();
            input.mouse.active = false;
            const player = getPlayer();

            for (const touch of e.changedTouches) {
                const tx = touch.clientX;
                const ty = touch.clientY;

                const distToUlt = Math.hypot(tx - input.ultStick.baseX, ty - input.ultStick.baseY);
                if (!input.ultStick.active && player && player.ultCharge >= 100 && distToUlt <= input.ultStick.radius + 18) {
                    input.ultStick.active = true;
                    input.ultStick.touchId = touch.identifier;
                    input.ultStick.startX = tx;
                    input.ultStick.startY = ty;
                    input.ultStick.maxDragDist = 0;
                    input.ultStick.maxMovedDist = 0;
                    input.ultStick.isCanceled = false;
                    updateAimStickDrag(input.ultStick, tx, ty);
                } else if (tx >= viewWidth * 0.5 && !input.attackStick.active) {
                    input.attackStick.active = true;
                    input.attackStick.touchId = touch.identifier;
                    input.attackStick.startX = tx;
                    input.attackStick.startY = ty;
                    input.attackStick.maxDragDist = 0;
                    input.attackStick.maxMovedDist = 0;
                    input.attackStick.isCanceled = false;
                    updateAimStickDrag(input.attackStick, tx, ty);
                } else if (tx < viewWidth * 0.5 && !input.moveStick.active) {
                    input.moveStick.active = true;
                    input.moveStick.touchId = touch.identifier;
                    input.moveStick.baseX = tx;
                    input.moveStick.baseY = ty;
                    input.moveStick.currX = tx;
                    input.moveStick.currY = ty;
                }
            }
        }, { passive: false });

        canvas.addEventListener("touchmove", (e) => {
            if (gameState.status !== "playing") return;
            e.preventDefault();

            for (const touch of e.changedTouches) {
                if (input.moveStick.active && touch.identifier === input.moveStick.touchId) {
                    const dx = touch.clientX - input.moveStick.baseX;
                    const dy = touch.clientY - input.moveStick.baseY;
                    const dist = Math.hypot(dx, dy);
                    const clamped = Math.min(input.moveStick.radius, dist);
                    const angle = Math.atan2(dy, dx);
                    input.moveStick.currX = input.moveStick.baseX + Math.cos(angle) * clamped;
                    input.moveStick.currY = input.moveStick.baseY + Math.sin(angle) * clamped;
                    input.moveStick.dx = dist > 6 ? dx / dist : 0;
                    input.moveStick.dy = dist > 6 ? dy / dist : 0;
                } else if (input.attackStick.active && touch.identifier === input.attackStick.touchId) {
                    updateAimStickDrag(input.attackStick, touch.clientX, touch.clientY);
                } else if (input.ultStick.active && touch.identifier === input.ultStick.touchId) {
                    updateAimStickDrag(input.ultStick, touch.clientX, touch.clientY);
                }
            }
        }, { passive: false });

        function handleTouchEnd(e) {
            const player = getPlayer();
            for (const touch of e.changedTouches) {
                if (input.moveStick.active && touch.identifier === input.moveStick.touchId) {
                    resetStick(input.moveStick);
                    updateDefaultStickPositions();
                } else if (input.attackStick.active && touch.identifier === input.attackStick.touchId) {
                    if (player && !player.dead && !input.attackStick.isCanceled) {
                        if (input.attackStick.maxMovedDist < 16) {
                            const target = getAutoAimData(player);
                            fireBrawlerAttack(player, target.angle, target.dist);
                        } else {
                            const angle = Math.atan2(input.attackStick.dy, input.attackStick.dx);
                            fireBrawlerAttack(player, angle);
                        }
                    }
                    if (player) player.axeChargeTimer = 0;
                    resetStick(input.attackStick);
                } else if (input.ultStick.active && touch.identifier === input.ultStick.touchId) {
                    if (player && !player.dead && !input.ultStick.isCanceled && player.ultCharge >= 100) {
                        let angle = player.facingAngle;
                        let aimDist = 300;
                        if (input.ultStick.maxMovedDist >= 16) {
                            angle = Math.atan2(input.ultStick.dy, input.ultStick.dx);
                            aimDist = Math.min(600, (input.ultStick.dragDist / input.ultStick.radius) * 600);
                        } else {
                            const target = getAutoAimData(player);
                            angle = target.angle;
                            aimDist = target.dist;
                        }
                        triggerBrawlerUlt(player, angle, aimDist);
                    }
                    resetStick(input.ultStick);
                }
            }
        }

        canvas.addEventListener("touchend", handleTouchEnd);
        canvas.addEventListener("touchcancel", handleTouchEnd);
// ============================================================================
// 同期公開ブリッジ（確実に動作する配列版）
// ============================================================================
[
  "onAuthSuccess", "renderCharacterSelectUI", "updateHomeLobbyUI",
  "updateHomeHeroDisplay", "selectBrawler", "BRAWLER_ROSTER", "BRAWLERS",
  "CHARACTERS", "drawBrawlerModelOnly", "startGame", "initGame", "gameLoop",
  "player", "localPlayer", "enemies", "bullets", "walls", "canvas", "ctx",
  "updateLobbyUI", "renderLobby", "openCharacterSelect", "closeCharacterSelect",
  "updateTrophyUI", "updateCurrencyUI", "showToast", "playSound",
  "selectedGameMode", "selectedBrawlerId", "selectedMap", "gameState",
  "currentUser", "playerStats", "GAME_MODES", "MAPS", "ITEMS", "SHOP_ITEMS",
  "renderGameModeUI", "selectGameMode", "updateModeDisplay", "initLobby",
  "resizeCanvas", "setupCanvas", "setupControls", "setupEventListeners",
  "bindEvents", "initAudio", "loadAssets", "dpr", "width", "height",
  "updateDefaultStickPositions", "resetSticks", "initJoysticks",
  "leftStick", "rightStick", "ultStick", "joysticks",
  "renderHomeHero", "drawHomeHero", "homeHeroLoop", "updateHomePreview",
  "startHomePreview", "homePreviewCanvas", "homePreviewCtx", "heroCanvas",
  "heroCtx", "previewCanvas", "previewCtx", "drawBrawler", "drawCharacter",
  "renderBrawlerPreview", "animateHomeHero", "homeAnimId", "previewAnimId"
].forEach(function (key) {
  try {
    var val = eval(key);
    if (typeof val !== "undefined") window[key] = val;
  } catch (e) {}
});
