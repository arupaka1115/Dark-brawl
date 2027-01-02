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

  playerStats.trophies = Math.max(0, (playerStats.trophies || 0) + trophyChange);
  playerStats.matches = (playerStats.matches || 0) + 1;
  if (isWin) playerStats.wins = (playerStats.wins || 0) + 1;

  // 画面上のトロフィー表示を更新する関数を呼ぶ
  if (typeof updatePlayerStatsUI === "function") updatePlayerStatsUI();
  if (typeof renderPlayerHeader === "function") renderPlayerHeader();
  if (typeof updateProfileUI === "function") updateProfileUI();
  if (typeof updateHomeUI === "function") updateHomeUI();

  try {
    const userRef = doc(db, "users", currentUser.uid);
    await updateDoc(userRef, {
      trophies: increment(trophyChange),
      matches: increment(1),
      wins: isWin ? increment(1) : increment(0)
    });
  } catch (err) {
    console.error("[saveMatchResult] Firestore error:", err);
  }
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
    if (typeof updateMyPresence === "function") updateMyPresence();
    const modal = document.getElementById("friendsModal");
    if (modal && !modal.classList.contains("hidden") && typeof renderFriendsModal === "function") {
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
                desc: "2点先取！失点側にボール出現／1分同点でサドンデス壁消滅！",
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
            }, // ← カンマを忘れないように！
            {
                id: "siege",
                title: "フォートレス (3 vs 3)",
                desc: "資材を集めて壁やタレットを設置！最初の1分は建築タイム、3分間の攻防戦で相手の城（HP10万）を破壊しろ！",
                accentBorder: "border-amber-500",
                badgeBg: "bg-amber-500/20 text-amber-300 border-amber-400/50",
                iconBoxClass: "bg-gradient-to-br from-amber-600 to-stone-900 border-amber-300/70 text-2xl",
                iconHtml: `🏰`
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
            const modal = document.getElementById("modeSelectModal");
            const grid = document.getElementById("modeListGrid");
            if (!grid) return;

            // モーダル本体を画面の縁いっぱい＆最前面（他のボタンより上）に固定
            if (modal) {
                modal.classList.remove("p-4", "sm:p-8", "z-50");
                modal.classList.add(
                    "fixed", "inset-0",
                    "w-screen", "h-screen",
                    "bg-slate-950",
                    "overflow-y-auto",
                    "p-0"
                );
                // 他のボタン（ショップ・設定・コイン欄など）より確実に上に表示
                modal.style.zIndex = "9999";

                // 内側の紫枠パネルの「幅制限・角丸・枠線・外側の余白」を外して縁まで広げる
                const innerPanel = modal.firstElementChild;
                if (innerPanel) {
                    innerPanel.classList.remove(
                        "max-w-md", "max-w-lg", "max-w-xl", "max-w-2xl", "max-w-3xl", "max-w-4xl", "max-w-5xl", "max-w-6xl",
                        "mx-auto", "rounded-2xl", "rounded-3xl", "border", "border-2", "shadow-2xl", "my-4", "my-8"
                    );
                    innerPanel.classList.add(
                        "w-full", "min-h-screen",
                        "rounded-none", "border-0",
                        "px-6", "sm:px-10", "py-6", "sm:py-8",
                        "flex", "flex-col", "justify-start"
                    );
                }
            }

            // グリッドを画面幅いっぱいに広がるレスポンシブ配置に変更
            grid.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 w-full mt-6";

            grid.innerHTML = GAME_MODES.map((m) => {
                const isSelected = m.id === selectedGameMode;
                return `
                    <button type="button" onclick="selectGameMode('${m.id}', true)"
                        class="brawl-btn group relative rounded-3xl border-2 p-5 sm:p-6 text-left flex flex-col justify-between gap-4 min-h-[170px] sm:min-h-[200px] transition-all duration-200 cursor-pointer hover:-translate-y-1 ${
                            isSelected
                                ? `${m.accentBorder} bg-gradient-to-br from-slate-800 to-slate-900 shadow-[0_0_30px_rgba(251,191,36,0.35)] scale-[1.02]`
                                : "border-slate-700/80 bg-slate-900/85 hover:border-slate-400 hover:bg-slate-800/90"
                        }">
                        <div class="flex items-start justify-between gap-3 w-full">
                            <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 ${m.iconBoxClass} flex items-center justify-center shrink-0 shadow-lg text-3xl group-hover:scale-105 transition">
                                ${m.iconHtml}
                            </div>
                            ${isSelected
                                ? `<span class="px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow shrink-0">選択中</span>`
                                : `<span class="px-3 py-1 rounded-full text-xs font-bold border border-slate-600 text-slate-300 group-hover:border-white group-hover:text-white transition shrink-0">選ぶ</span>`
                            }
                        </div>

                        <div class="min-w-0 w-full">
                            <h3 class="text-lg sm:text-xl font-black text-white leading-tight mb-1.5">${m.title}</h3>
                            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${m.desc}</p>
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
// ============================================================
// フォートレス（3 vs 3）完全版：全入れ替え用
// ============================================================

function initSiegeMode() {
    if (!gameState.siege) gameState.siege = {};
    const siege = gameState.siege;

    siege.active = true;
    siege.phase = "build"; // build -> battle -> overtime -> end
    siege.phaseTimer = 60;
    siege.resourceTimer = 1.0;
    siege.resources = [];
    siege.structures = [];
    siege.teamMaterials = {
        blue: { wood: 0, stone: 0, labradorite: 0 },
        red: { wood: 0, stone: 0, labradorite: 0 }
    };
    siege.recipes = {
        cheapWall: { wood: 1, stone: 0, labradorite: 0, hp: 10 },
        ironWall: { wood: 0, stone: 3, labradorite: 0, hp: Infinity },
        turret: { wood: 3, stone: 3, labradorite: 0, hp: 15 },
        trap: { wood: 0, stone: 3, labradorite: 0, hp: 3 },
        castleShield: { wood: 5, stone: 5, labradorite: 1 }
    };
    siege.castles = {
        blue: { team: "blue", x: 140, y: MAP_HEIGHT / 2, w: 96, h: 96, hp: 100000, maxHp: 100000, shield: 0 },
        red: { team: "red", x: MAP_WIDTH - 140, y: MAP_HEIGHT / 2, w: 96, h: 96, hp: 100000, maxHp: 100000, shield: 0 }
    };

    // キャラの持ち物状態をリセット
    if (Array.isArray(gameState.entities)) {
        for (const ent of gameState.entities) {
            ent.carryingResource = null;
        }
    }

    // ★ フォートレス専用マップ生成（中央は大広場、左右に大きな壁＋真ん中に出入り口）
    buildSiegeMap();

    // 開始時に中央広場へ資源を配置
    for (let i = 0; i < 8; i++) {
        spawnSiegeResource();
    }

    // クラフトUI・資材表示を自動生成
    ensureSiegeHUD();
}

function buildSiegeMap() {
    if (!gameState.map || !Array.isArray(gameState.map)) return;
    const rows = gameState.map.length;
    const cols = gameState.map[0].length;
    const midRow = Math.floor(rows / 2);

    // 1. まず全体を床(0)にする（エメハンの壁や草むらを消す）
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            // 外周だけ壁(1)にする
            if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) {
                gameState.map[r][c] = 1;
            } else {
                gameState.map[r][c] = 0;
            }
        }
    }

    // 2. 左右の大きな壁（真ん中に上下2マスずつの出入り口を開ける）
    const leftWallCol = Math.floor(cols * 0.24);
    const rightWallCol = cols - 1 - leftWallCol;

    for (let r = 1; r < rows - 1; r++) {
        const isGate = Math.abs(r - midRow) <= 2; // 真ん中の出入り口
        if (!isGate) {
            gameState.map[r][leftWallCol] = 1;
            gameState.map[r][rightWallCol] = 1;
        }
    }
}

function spawnSiegeResource() {
    const siege = gameState.siege;
    if (!siege || !siege.active) return;
    if (siege.resources.length >= 18) return;

    const r = Math.random();
    const type = r < 0.55 ? "wood" : (r < 0.9 ? "stone" : "labradorite");
    // 中央広場（左右の壁の内側）にスポーン
    siege.resources.push({
        id: "res_" + Date.now() + "_" + Math.random(),
        type,
        x: MAP_WIDTH * (0.30 + Math.random() * 0.40),
        y: MAP_HEIGHT * (0.14 + Math.random() * 0.72),
        vx: 0,
        vy: 0,
        radius: 18
    });
}

// 持っているアイテムを投げて落とす（エイム／攻撃時用）
function dropCarriedResource(ent) {
    if (!ent || !ent.carryingResource) return false;
    const siege = gameState.siege;
    if (!siege || !siege.active) return false;

    const angle = ent.facingAngle || 0;
    const speed = 340;
    siege.resources.push({
        id: "res_" + Date.now() + "_" + Math.random(),
        type: ent.carryingResource,
        x: ent.x + Math.cos(angle) * 28,
        y: ent.y + Math.sin(angle) * 28,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 18
    });
    ent.carryingResource = null;
    ent.pickupCooldown = 0.6; // 投げた直後に自分で再吸収しないようにする
    return true;
}

// 城にダメージを与える共通関数
function damageCastle(team, amount) {
    const siege = gameState.siege;
    if (!siege || !siege.active || gameState.status !== "playing") return;
    if (siege.phase === "build") return; // ビルド中はダメージ無効

    const castle = siege.castles?.[team];
    if (!castle || castle.hp <= 0) return;

    let dmg = amount;
    if (castle.shield > 0) {
        const absorbed = Math.min(castle.shield, dmg);
        castle.shield -= absorbed;
        dmg -= absorbed;
    }
    if (dmg > 0) {
        castle.hp = Math.max(0, castle.hp - dmg);
    }

    if (typeof spawnParticles === "function") {
        spawnParticles(castle.x, castle.y, team === "blue" ? "#38bdf8" : "#fb7185", 8, 90);
    }
    if (gameState.camera) {
        gameState.camera.shake = Math.max(gameState.camera.shake || 0, 4);
    }

    if (castle.hp <= 0) {
        siege.phase = "end";
        if (typeof finishMatch === "function") {
            finishMatch(team === "red");
        }
    }
}

function updateSiege(dt) {
    const siege = gameState.siege;
    if (!siege || !siege.active || gameState.status !== "playing") return;

    // 1. フェーズタイマー（ビルド60秒 → 攻防180秒 → 延長60秒）
    if (siege.phase !== "end") {
        siege.phaseTimer -= dt;
        if (siege.phaseTimer <= 0) {
            if (siege.phase === "build") {
                siege.phase = "battle";
                siege.phaseTimer = 180;
            } else if (siege.phase === "battle") {
                siege.phase = "overtime";
                siege.phaseTimer = 60;
            } else if (siege.phase === "overtime") {
                siege.phase = "end";
                siege.phaseTimer = 0;
                const bHp = siege.castles.blue.hp;
                const rHp = siege.castles.red.hp;
                if (typeof finishMatch === "function") finishMatch(bHp >= rHp);
                return;
            }
        }
    }

    // ★ ビルドモード中は全キャラのHPを減らないように保護
    if (siege.phase === "build") {
        for (const ent of gameState.entities) {
            if (!ent.dead && ent.maxHp) {
                ent.hp = ent.maxHp;
            }
        }
    }

    // 2. 資源スポーン
    siege.resourceTimer = (siege.resourceTimer || 0) - dt;
    if (siege.resourceTimer <= 0) {
        siege.resourceTimer = 4.5;
        spawnSiegeResource();
    }

    // 3. 資源の物理移動（投げた時の減速）
    for (const res of siege.resources) {
        if (res.vx || res.vy) {
            res.x += res.vx * dt;
            res.y += res.vy * dt;
            res.vx *= Math.pow(0.06, dt);
            res.vy *= Math.pow(0.06, dt);
            if (Math.hypot(res.vx, res.vy) < 10) {
                res.vx = 0;
                res.vy = 0;
            }
            // 画面外に行かないよう制限
            res.x = Math.max(40, Math.min(MAP_WIDTH - 40, res.x));
            res.y = Math.max(40, Math.min(MAP_HEIGHT - 40, res.y));
        }
    }

    // 4. キャラのクールダウン＆自陣持ち帰り（納品）
    for (const ent of gameState.entities) {
        if (ent.dead) continue;
        if (ent.pickupCooldown > 0) ent.pickupCooldown -= dt;

        // アイテムを持っている時、自陣の城の近くに戻ると自動で納品
        if (ent.carryingResource) {
            const team = ent.team || "blue";
            const myCastle = siege.castles[team];
            if (myCastle && Math.hypot(ent.x - myCastle.x, ent.y - myCastle.y) < 120) {
                if (!siege.teamMaterials[team]) {
                    siege.teamMaterials[team] = { wood: 0, stone: 0, labradorite: 0 };
                }
                siege.teamMaterials[team][ent.carryingResource] += 1;
                if (typeof spawnParticles === "function") {
                    const color = ent.carryingResource === "wood" ? "#a16207" : ent.carryingResource === "stone" ? "#94a3b8" : "#2dd4bf";
                    spawnParticles(myCastle.x, myCastle.y, color, 12, 100);
                }
                ent.carryingResource = null;
            }
        }
    }

    // 5. 地面の資源を「1人1個まで」拾う判定
    for (let i = siege.resources.length - 1; i >= 0; i--) {
        const res = siege.resources[i];
        let picked = false;

        for (const ent of gameState.entities) {
            if (ent.dead) continue;
            if (ent.carryingResource) continue; // すでに1個持っているなら拾えない
            if (ent.pickupCooldown > 0) continue;

            const dist = Math.hypot(ent.x - res.x, ent.y - res.y);
            if (dist < (ent.radius || 18) + (res.radius || 18) + 8) {
                ent.carryingResource = res.type;
                picked = true;
                break;
            }
        }
        if (picked) siege.resources.splice(i, 1);
    }

    // 6. 弾丸（projectiles / bullets）と城・構造物の当たり判定
    const projectiles = gameState.projectiles || gameState.bullets || [];
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const b = projectiles[i];
        if (!b || b.dead) continue;

        let hit = false;
        const enemyTeam = b.team === "blue" ? "red" : "blue";

        // 攻防・延長フェーズ中のみ城へダメージ
        if (siege.phase !== "build") {
            const castle = siege.castles[enemyTeam];
            if (
                castle &&
                castle.hp > 0 &&
                b.x > castle.x - castle.w / 2 - 14 &&
                b.x < castle.x + castle.w / 2 + 14 &&
                b.y > castle.y - castle.h / 2 - 14 &&
                b.y < castle.y + castle.h / 2 + 14
            ) {
                damageCastle(enemyTeam, b.damage || 150);
                hit = true;
            }
        }

        // 構造物への命中判定
        if (!hit && siege.structures) {
            for (let j = siege.structures.length - 1; j >= 0; j--) {
                const s = siege.structures[j];
                if (s.team === b.team) continue;
                if (Math.hypot(b.x - s.x, b.y - s.y) < 22) {
                    if (s.hp !== Infinity && siege.phase !== "build") {
                        s.hp -= 1;
                        if (s.hp <= 0) siege.structures.splice(j, 1);
                    }
                    hit = true;
                    break;
                }
            }
        }

        if (hit) projectiles.splice(i, 1);
    }

    // 7. トラップ＆タレット（攻防・延長フェーズのみ作動）
    if (siege.phase !== "build") {
        for (let i = siege.structures.length - 1; i >= 0; i--) {
            const s = siege.structures[i];
            if (s.type === "trap") {
                for (const ent of gameState.entities) {
                    if (ent.dead || ent.team === s.team) continue;
                    if (Math.hypot(ent.x - s.x, ent.y - s.y) < 28) {
                        ent.hp = Math.max(0, ent.hp - 180);
                        if (typeof spawnParticles === "function") {
                            spawnParticles(s.x, s.y, "#c084fc", 10, 90);
                        }
                        s.hp -= 1;
                        if (s.hp <= 0) {
                            siege.structures.splice(i, 1);
                            break;
                        }
                    }
                }
            } else if (s.type === "turret") {
                s.cooldown = (s.cooldown || 0) - dt;
                if (s.cooldown <= 0) {
                    let target = null;
                    let minDist = 260;
                    for (const ent of gameState.entities) {
                        if (ent.dead || ent.team === s.team) continue;
                        const d = Math.hypot(ent.x - s.x, ent.y - s.y);
                        if (d < minDist) {
                            minDist = d;
                            target = ent;
                        }
                    }
                    if (target) {
                        s.cooldown = 1.1;
                        target.hp = Math.max(0, target.hp - 90);
                        if (typeof spawnParticles === "function") {
                            spawnParticles(target.x, target.y, s.team === "blue" ? "#38bdf8" : "#fb7185", 5, 60);
                        }
                    }
                }
            }
        }
    }
}

// ============================================================
// HUD（所持資材数・クラフトボタン）の自動生成＆更新
// ============================================================

function ensureSiegeHUD() {
    let hud = document.getElementById("siegeHud");
    if (!hud) {
        hud = document.createElement("div");
        hud.id = "siegeHud";
        hud.style.cssText =
            "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:999;" +
            "display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;" +
            "background:rgba(15,23,42,0.88);border:1px solid rgba(148,163,184,0.4);" +
            "border-radius:12px;padding:6px 10px;color:#fff;font-size:11px;font-weight:bold;";

        hud.innerHTML = `
            <span id="siegeMatText" style="margin-right:6px;color:#fde047;">木:0 石:0 ラブラ:0</span>
            <button onclick="craftSiegeItem('cheapWall')" style="padding:4px 8px;border-radius:6px;background:#b45309;color:#fff;border:none;cursor:pointer;">木の壁(木1)</button>
            <button onclick="craftSiegeItem('ironWall')" style="padding:4px 8px;border-radius:6px;background:#475569;color:#fff;border:none;cursor:pointer;">鉄の壁(石3)</button>
            <button onclick="craftSiegeItem('turret')" style="padding:4px 8px;border-radius:6px;background:#0284c7;color:#fff;border:none;cursor:pointer;">タレット(木3石3)</button>
            <button onclick="craftSiegeItem('trap')" style="padding:4px 8px;border-radius:6px;background:#7e22ce;color:#fff;border:none;cursor:pointer;">トラップ(石3)</button>
            <button onclick="craftSiegeItem('castleShield')" style="padding:4px 8px;border-radius:6px;background:#0d9488;color:#fff;border:none;cursor:pointer;">城盾(木5石5ラ1)</button>
        `;
        document.body.appendChild(hud);
    }
    hud.style.display = "flex";
}

function updateSiegeTimerUI() {
    const siege = gameState.siege;
    const hud = document.getElementById("siegeHud");
    if (!siege || !siege.active) {
        if (hud) hud.style.display = "none";
        return;
    }
    ensureSiegeHUD();

    const bm = siege.teamMaterials.blue || { wood: 0, stone: 0, labradorite: 0 };
    const matEl = document.getElementById("siegeMatText");
    if (matEl) {
        matEl.textContent = `木:${bm.wood} 石:${bm.stone} ラブラ:${bm.labradorite}`;
    }

    const banner = document.getElementById("countdownBanner");
    if (banner) {
        banner.classList.remove("hidden");
        const phaseName =
            siege.phase === "build" ? "ビルド" :
            siege.phase === "battle" ? "攻防" :
            siege.phase === "overtime" ? "延長" : "終了";
        const sec = Math.max(0, Math.ceil(siege.phaseTimer));
        banner.textContent = `${phaseName} ${sec}s`;
    }
}

function craftSiegeItem(type) {
    const siege = gameState.siege;
    if (!siege || !siege.active) return false;

    const recipe = siege.recipes?.[type];
    if (!recipe) return false;

    const player = gameState.entities.find(e => e.isPlayer && !e.dead) || gameState.entities[0];
    if (!player) return false;

    const team = player.team || "blue";
    const mats = siege.teamMaterials[team];
    if (!mats) return false;

    if (
        mats.wood < (recipe.wood || 0) ||
        mats.stone < (recipe.stone || 0) ||
        mats.labradorite < (recipe.labradorite || 0)
    ) {
        return false;
    }

    mats.wood -= recipe.wood || 0;
    mats.stone -= recipe.stone || 0;
    mats.labradorite -= recipe.labradorite || 0;

    if (type === "castleShield") {
        const castle = siege.castles[team];
        if (castle) castle.shield = (castle.shield || 0) + 5000;
        return true;
    }

    const angle = player.facingAngle || 0;
    siege.structures.push({
        id: "st_" + Date.now() + "_" + Math.random(),
        type,
        team,
        x: player.x + Math.cos(angle) * 44,
        y: player.y + Math.sin(angle) * 44,
        hp: recipe.hp ?? 10,
        maxHp: recipe.hp ?? 10,
        cooldown: 0
    });
    return true;
}

// ============================================================
// ドット絵レンダラー（城・木・石・ラブラドライト・構造物・持ち物）
// ============================================================

function drawPixelGrid(ctx, cx, cy, grid, palette, pixelSize) {
    const rows = grid.length;
    const cols = grid[0].length;
    const startX = Math.round(cx - (cols * pixelSize) / 2);
    const startY = Math.round(cy - (rows * pixelSize) / 2);

    for (let r = 0; r < rows; r++) {
        const row = grid[r];
        for (let c = 0; c < cols; c++) {
            const ch = row[c];
            if (ch === "." || ch === " ") continue;
            const color = palette[ch];
            if (!color) continue;
            ctx.fillStyle = color;
            ctx.fillRect(startX + c * pixelSize, startY + r * pixelSize, pixelSize, pixelSize);
        }
    }
}

const SIEGE_SPRITES = {
    castle: [
        "G..G..GGGG..G..G",
        "BB.B..BBBB..B.BB",
        "LLBL..LLLL..LBLL",
        "SSSS..SSSS..SSSS",
        "SsSS..SsSS..SsSS",
        "SSSSLLSSSSLLSSSS",
        "SsSSSSSSSSSSSSsS",
        "SSSWWSSGGSSWWSSS",
        "SsSWWSSGGSSWWsSS",
        "SSSSSSDDDDSSSSSS",
        "SsSSSSDDDDSSSSsS",
        "SSSSSSDDDDSSSSSS",
        "SsSSSSWWWWSSSSsS",
        "SSSSSSWWWWSSSSSS",
        "sSSSSSWWWWSSSSSs",
        "ssssssssssssssss"
    ],
    wood: [
        "....GGGG....",
        "..GGLLLLGG..",
        ".GLLGGGGLLG.",
        ".GLGGLLGGLG.",
        "GGLLLLGGGGGG",
        ".GDDDDDDDDG.",
        "..DDTTTTDD..",
        "....TTTT....",
        "....tTTt....",
        "....tTTt....",
        "...ttTTtt...",
        "..tttTTttt.."
    ],
    stone: [
        "............",
        "....LLLL....",
        "..LLSSSSLL..",
        ".LSSSSSSSSs.",
        ".SSsSSLLSSs.",
        "SSSSsSSSSSSs",
        "SSsSSSSsSSss",
        "sSSSsSSSSsss",
        ".ssssSSssss.",
        "..ssssssss..",
        "............",
        "............"
    ],
    labradorite: [
        ".....WW.....",
        "....WCCW....",
        "...WCTBCW...",
        "..WCTWWBCW..",
        ".WCBBTTPPCW.",
        "WCTBBWTPPPCW",
        "WCTTPBBPPDDW",
        ".WDDPBBPDDW.",
        "..WDDDDDDW..",
        "...WDDDDW...",
        "....WWWW....",
        "............"
    ]
};

function drawResourceSprite(ctx, type, x, y, pixelSize) {
    if (type === "wood") {
        drawPixelGrid(ctx, x, y, SIEGE_SPRITES.wood, {
            G: "#15803d", L: "#4ade80", D: "#14532d", T: "#92400e", t: "#451a03"
        }, pixelSize);
    } else if (type === "stone") {
        drawPixelGrid(ctx, x, y, SIEGE_SPRITES.stone, {
            L: "#e2e8f0", S: "#94a3b8", s: "#475569"
        }, pixelSize);
    } else {
        drawPixelGrid(ctx, x, y, SIEGE_SPRITES.labradorite, {
            W: "#ecfeff", C: "#2dd4bf", T: "#0ea5e9", B: "#6366f1", P: "#a855f7", D: "#1e1b4b"
        }, pixelSize);
    }
}

function drawSiege(ctx) {
    const siege = gameState.siege;
    if (!siege || !siege.active) return;

    // 1. 両チームの城
    ["blue", "red"].forEach(team => {
        const c = siege.castles?.[team];
        if (!c) return;

        const palette = team === "blue"
            ? { B: "#0284c7", L: "#38bdf8", D: "#0c4a6e", S: "#94a3b8", s: "#475569", W: "#0f172a", G: "#facc15" }
            : { B: "#e11d48", L: "#fb7185", D: "#881337", S: "#94a3b8", s: "#475569", W: "#0f172a", G: "#facc15" };

        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 42, 52, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        drawPixelGrid(ctx, c.x, c.y, SIEGE_SPRITES.castle, palette, 6);

        if (c.shield > 0) {
            ctx.strokeStyle = "#2dd4bf";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(c.x, c.y, 58, 0, Math.PI * 2);
            ctx.stroke();
        }

        const barW = 92;
        const barH = 10;
        const ratio = Math.max(0, c.hp / (c.maxHp || 100000));
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(c.x - barW / 2, c.y - 64, barW, barH);
        ctx.fillStyle = team === "blue" ? "#38bdf8" : "#fb7185";
        ctx.fillRect(c.x - barW / 2 + 1, c.y - 63, (barW - 2) * ratio, barH - 2);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
            `${team === "blue" ? "BLUE" : "RED"} ${Math.ceil(c.hp)}${c.shield > 0 ? " (+" + Math.ceil(c.shield) + ")" : ""}`,
            c.x,
            c.y - 69
        );
        ctx.restore();
    });

    // 2. 地面の資源
    for (const res of siege.resources || []) {
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(res.x, res.y + 16, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        drawResourceSprite(ctx, res.type, res.x, res.y, 3);
        ctx.restore();
    }

    // 3. キャラが頭上に持っている資源（1個）
    for (const ent of gameState.entities) {
        if (ent.dead || !ent.carryingResource) continue;
        ctx.save();
        drawResourceSprite(ctx, ent.carryingResource, ent.x, ent.y - (ent.radius || 18) - 22, 2);
        ctx.restore();
    }

    // 4. 設置構造物
    for (const s of siege.structures || []) {
        ctx.save();
        if (s.type === "cheapWall") {
            ctx.fillStyle = "#b45309";
            ctx.fillRect(s.x - 18, s.y - 18, 36, 36);
            ctx.strokeStyle = "#fde68a";
            ctx.lineWidth = 2;
            ctx.strokeRect(s.x - 18, s.y - 18, 36, 36);
        } else if (s.type === "ironWall") {
            ctx.fillStyle = "#475569";
            ctx.fillRect(s.x - 18, s.y - 18, 36, 36);
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 3;
            ctx.strokeRect(s.x - 18, s.y - 18, 36, 36);
        } else if (s.type === "turret") {
            ctx.fillStyle = s.team === "blue" ? "#0284c7" : "#e11d48";
            ctx.beginPath();
            ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.stroke();
        } else if (s.type === "trap") {
            ctx.fillStyle = "#7e22ce";
            ctx.fillRect(s.x - 14, s.y - 14, 28, 28);
            ctx.strokeStyle = "#e879f9";
            ctx.lineWidth = 2;
            ctx.strokeRect(s.x - 14, s.y - 14, 28, 28);
        }
        ctx.restore();
    }
}
