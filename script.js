/* ══════════════════════════════════════════════════
   Just Chat — JavaScript
   Chat engine · Friend system · localStorage
   ══════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── Constants ───
  const STORAGE = {
    USER: 'jc_user',
    FRIENDS: 'jc_friends',
    MESSAGES: 'jc_messages',
  };

  const EMOJIS = [
    '😀','😂','😍','🥰','😎','🤩','😜','🤗',
    '😏','🙄','😴','🤔','🥳','😇','🔥','❤️',
    '💯','👍','👎','👏','🙌','🤝','💪','✌️',
    '🎉','🎊','✨','⚡','🌟','💬','📱','🎵',
    '☕','🍕','🍔','🌈','🚀','💻','📸','🎮',
  ];

  const AVATAR_COLORS = [
    ['#7c4dff','#00e5ff'],
    ['#ff6d00','#ffd740'],
    ['#00e676','#69f0ae'],
    ['#ff4081','#f50057'],
    ['#448aff','#82b1ff'],
    ['#e040fb','#ea80fc'],
    ['#ff3d00','#ff9e80'],
    ['#00bfa5','#64ffda'],
  ];

  const AUTO_REPLIES = [
    "Hey! What's up? 😄",
    "That's awesome! 🔥",
    "Haha, totally agree! 😂",
    "Cool! Tell me more 👀",
    "Nice one! 💯",
    "Sounds great! 🎉",
    "Interesting, I didn't know that!",
    "Let's catch up soon! ☕",
    "You're hilarious 😂😂",
    "Absolutely! Count me in 🙌",
    "No way! That's wild 🤯",
    "Brb, grabbing a snack 🍕",
    "Good morning! ☀️",
    "LOL, you crack me up 🤣",
    "Miss you! Let's hangout 🥳",
    "On my way! 🚀",
    "Got it! 👍",
    "Same here! 💪",
  ];

  const DEFAULT_FRIENDS = [
    { id: 'f1', name: 'Alice', online: true },
    { id: 'f2', name: 'Bob', online: true },
    { id: 'f3', name: 'Charlie', online: false },
    { id: 'f4', name: 'Diana', online: true },
    { id: 'f5', name: 'Evan', online: false },
  ];

  // ─── State ───
  let currentUser = null;
  let friends = [];
  let messages = {};      // { friendId: [ { text, from, time } ] }
  let activeFriend = null; // friend id

  // ─── DOM refs ───
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  const loginScreen     = $('#loginScreen');
  const appScreen        = $('#appScreen');
  const loginForm        = $('#loginForm');
  const usernameInput    = $('#usernameInput');

  const sidebar          = $('#sidebar');
  const sidebarOverlay   = $('#sidebarOverlay');
  const friendListEl     = $('#friendList');
  const searchInput      = $('#searchFriends');
  const currentUserName  = $('#currentUserName');
  const currentUserAvatar= $('#currentUserAvatar');

  const emptyState       = $('#emptyState');
  const chatHeader       = $('#chatHeader');
  const chatAvatar       = $('#chatAvatar');
  const chatName         = $('#chatName');
  const chatStatus       = $('#chatStatus');
  const messagesEl       = $('#messages');
  const messageForm      = $('#messageForm');
  const messageInput     = $('#messageInput');
  const typingIndicator  = $('#typingIndicator');

  const emojiBtn         = $('#emojiBtn');
  const emojiPicker      = $('#emojiPicker');

  const addFriendBtn     = $('#addFriendBtn');
  const addFriendModal   = $('#addFriendModal');
  const closeAddFriend   = $('#closeAddFriend');
  const addFriendForm    = $('#addFriendForm');
  const newFriendInput   = $('#newFriendName');

  const backBtn          = $('#backBtn');
  const logoutBtn        = $('#logoutBtn');
  const deleteChatBtn    = $('#deleteChatBtn');

  // ─── Helpers ───
  function uid() {
    return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function getInitials(name) {
    return name.split(' ').map(w => w[0]).join('').slice(0, 2);
  }

  function getAvatarGradient(id) {
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  }

  function setAvatar(el, name, id) {
    const [c1, c2] = getAvatarGradient(id);
    el.style.background = `linear-gradient(135deg, ${c1}, ${c2})`;
    el.textContent = getInitials(name);
  }

  function formatTime(ts) {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function formatDate(ts) {
    const d = new Date(ts);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return 'Today';
    const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function save() {
    localStorage.setItem(STORAGE.USER, JSON.stringify(currentUser));
    localStorage.setItem(STORAGE.FRIENDS, JSON.stringify(friends));
    localStorage.setItem(STORAGE.MESSAGES, JSON.stringify(messages));
  }

  function load() {
    try {
      currentUser = JSON.parse(localStorage.getItem(STORAGE.USER));
      friends = JSON.parse(localStorage.getItem(STORAGE.FRIENDS)) || [];
      messages = JSON.parse(localStorage.getItem(STORAGE.MESSAGES)) || {};
    } catch {
      currentUser = null; friends = []; messages = {};
    }
  }

  // ─── Login ───
  function showLogin() {
    loginScreen.classList.remove('hidden');
    appScreen.classList.add('hidden');
    usernameInput.focus();
  }

  function showApp() {
    loginScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    currentUserName.textContent = currentUser;
    setAvatar(currentUserAvatar, currentUser, 'user_' + currentUser);
    renderFriends();
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = usernameInput.value.trim();
    if (!name) return;
    currentUser = name;
    if (!friends.length) {
      friends = DEFAULT_FRIENDS.map(f => ({ ...f }));
    }
    save();
    showApp();
  });

  logoutBtn.addEventListener('click', () => {
    currentUser = null;
    activeFriend = null;
    localStorage.removeItem(STORAGE.USER);
    showLogin();
  });

  // ─── Friends ───
  function renderFriends(filter = '') {
    friendListEl.innerHTML = '';
    const q = filter.toLowerCase();
    const sorted = [...friends].sort((a, b) => {
      const aLast = getLastMessage(a.id);
      const bLast = getLastMessage(b.id);
      const aTime = aLast ? aLast.time : 0;
      const bTime = bLast ? bLast.time : 0;
      return bTime - aTime;
    });

    sorted.forEach(friend => {
      if (q && !friend.name.toLowerCase().includes(q)) return;
      const li = document.createElement('li');
      li.classList.add('friend-item');
      if (activeFriend === friend.id) li.classList.add('active');

      const lastMsg = getLastMessage(friend.id);
      const unread = getUnreadCount(friend.id);

      li.innerHTML = `
        <div class="avatar avatar-sm" data-avatar-id="${friend.id}" data-avatar-name="${friend.name}">
          ${getInitials(friend.name)}
          ${friend.online ? '<span class="online-dot"></span>' : ''}
        </div>
        <div class="friend-info">
          <div class="friend-name">${friend.name}</div>
          <div class="friend-last-msg">${lastMsg ? lastMsg.text : 'No messages yet'}</div>
        </div>
        <div class="friend-meta">
          ${lastMsg ? `<span class="friend-time">${formatTime(lastMsg.time)}</span>` : ''}
          ${unread > 0 ? `<span class="unread-badge">${unread}</span>` : ''}
        </div>
      `;

      // color avatar
      const av = li.querySelector('[data-avatar-id]');
      const [c1, c2] = getAvatarGradient(friend.id);
      av.style.background = `linear-gradient(135deg, ${c1}, ${c2})`;

      li.addEventListener('click', () => openChat(friend.id));
      friendListEl.appendChild(li);
    });
  }

  function getLastMessage(friendId) {
    const msgs = messages[friendId];
    if (!msgs || !msgs.length) return null;
    return msgs[msgs.length - 1];
  }

  function getUnreadCount(friendId) {
    if (activeFriend === friendId) return 0;
    const msgs = messages[friendId];
    if (!msgs) return 0;
    let count = 0;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].from !== currentUser && !msgs[i].read) count++;
      else break;
    }
    return count;
  }

  searchInput.addEventListener('input', () => {
    renderFriends(searchInput.value);
  });

  // ─── Add Friend ───
  addFriendBtn.addEventListener('click', () => addFriendModal.classList.remove('hidden'));
  closeAddFriend.addEventListener('click', () => addFriendModal.classList.add('hidden'));
  addFriendModal.addEventListener('click', (e) => {
    if (e.target === addFriendModal) addFriendModal.classList.add('hidden');
  });

  addFriendForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = newFriendInput.value.trim();
    if (!name) return;
    if (friends.some(f => f.name.toLowerCase() === name.toLowerCase())) {
      newFriendInput.value = '';
      return;
    }
    const newFriend = { id: uid(), name, online: Math.random() > 0.3 };
    friends.push(newFriend);
    save();
    renderFriends(searchInput.value);
    newFriendInput.value = '';
    addFriendModal.classList.add('hidden');
  });

  // ─── Chat ───
  function openChat(friendId) {
    activeFriend = friendId;
    const friend = friends.find(f => f.id === friendId);
    if (!friend) return;

    // Mark messages as read
    if (messages[friendId]) {
      messages[friendId].forEach(m => { if (m.from !== currentUser) m.read = true; });
      save();
    }

    // UI
    emptyState.classList.add('hidden');
    chatHeader.classList.remove('hidden');
    messagesEl.classList.remove('hidden');
    messageForm.classList.remove('hidden');

    setAvatar(chatAvatar, friend.name, friend.id);
    chatName.textContent = friend.name;
    chatStatus.textContent = friend.online ? 'Online' : 'Offline';
    chatStatus.style.color = friend.online ? 'var(--green)' : 'var(--text-dim)';

    renderMessages(friendId);
    renderFriends(searchInput.value);
    messageInput.focus();

    // Mobile: close sidebar
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
  }

  function renderMessages(friendId) {
    const msgs = messages[friendId] || [];
    messagesEl.innerHTML = '';

    let lastDate = '';
    msgs.forEach(msg => {
      const dateStr = formatDate(msg.time);
      if (dateStr !== lastDate) {
        lastDate = dateStr;
        const divider = document.createElement('div');
        divider.className = 'msg-date-divider';
        divider.textContent = dateStr;
        messagesEl.appendChild(divider);
      }

      const div = document.createElement('div');
      div.className = `msg ${msg.from === currentUser ? 'sent' : 'received'}`;
      div.innerHTML = `${escapeHtml(msg.text)}<span class="msg-time">${formatTime(msg.time)}</span>`;
      messagesEl.appendChild(div);
    });

    scrollToBottom();
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  // ─── Send Message ───
  messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text || !activeFriend) return;

    if (!messages[activeFriend]) messages[activeFriend] = [];
    messages[activeFriend].push({
      text,
      from: currentUser,
      time: Date.now(),
      read: true,
    });
    save();
    renderMessages(activeFriend);
    renderFriends(searchInput.value);
    messageInput.value = '';
    messageInput.focus();

    // auto reply
    simulateReply(activeFriend);
  });

  function simulateReply(friendId) {
    const friend = friends.find(f => f.id === friendId);
    if (!friend) return;

    // show typing
    typingIndicator.classList.remove('hidden');
    scrollToBottom();

    const delay = 1200 + Math.random() * 2000;
    setTimeout(() => {
      typingIndicator.classList.add('hidden');

      if (!messages[friendId]) messages[friendId] = [];
      const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
      messages[friendId].push({
        text: reply,
        from: friend.name,
        time: Date.now(),
        read: activeFriend === friendId,
      });
      save();

      if (activeFriend === friendId) {
        renderMessages(friendId);
      }
      renderFriends(searchInput.value);
    }, delay);
  }

  // ─── Delete Conversation ───
  deleteChatBtn.addEventListener('click', () => {
    if (!activeFriend) return;
    delete messages[activeFriend];
    save();
    renderMessages(activeFriend);
    renderFriends(searchInput.value);
  });

  // ─── Emoji Picker ───
  function buildEmojiPicker() {
    emojiPicker.innerHTML = '';
    EMOJIS.forEach(e => {
      const btn = document.createElement('button');
      btn.textContent = e;
      btn.type = 'button';
      btn.addEventListener('click', () => {
        messageInput.value += e;
        messageInput.focus();
        emojiPicker.classList.add('hidden');
      });
      emojiPicker.appendChild(btn);
    });
  }

  emojiBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    emojiPicker.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!emojiPicker.contains(e.target) && e.target !== emojiBtn) {
      emojiPicker.classList.add('hidden');
    }
  });

  // ─── Mobile sidebar ───
  backBtn.addEventListener('click', () => {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('show');
  });

  sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
  });

  // On mobile, show sidebar initially
  function handleResize() {
    if (window.innerWidth <= 768) {
      if (!activeFriend) {
        sidebar.classList.add('open');
        sidebarOverlay.classList.add('show');
      }
    } else {
      sidebar.classList.remove('open');
      sidebarOverlay.classList.remove('show');
    }
  }
  window.addEventListener('resize', handleResize);

  // ─── Init ───
  function init() {
    load();
    buildEmojiPicker();

    if (currentUser) {
      showApp();
      handleResize();
    } else {
      showLogin();
    }
  }

  init();
})();
