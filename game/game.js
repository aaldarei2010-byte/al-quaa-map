// ============================================================
// MILK CHASE - Game Logic
// A fun chase game for kids (age 6+)
// ============================================================

// ===== CONSTANTS =====
const GAME_W = 800;
const GAME_H = 500;
const CHAR_SIZE = 50;
const PLAYER_SPEED = 4;
const ENEMY_SPEED = 3;
const ROUND_TIME = 30; // seconds
const THROW_COOLDOWN = 5000; // ms
const ITEM_SPAWN_MIN = 7000; // ms
const ITEM_SPAWN_MAX = 10000; // ms
const MAX_INVENTORY = 3;

// ===== ITEM DEFINITIONS =====
const ITEMS = [
  { id: 'banana', emoji: '🍌', name: 'Banana Peel', stunTime: 3000, message: 'Abdullah slipped on banana! 🍌' },
  { id: 'cake',   emoji: '🍰', name: 'Cake',        stunTime: 2000, message: 'Cake attack! 🍰' },
  { id: 'diaper', emoji: '🧷', name: 'Funny Diaper', stunTime: 4000, message: 'Oh no! Dirty diaper! 💩' },
];

// ===== OBSTACLES =====
const OBSTACLES = [
  { x: 100, y: 80,  w: 140, h: 50, type: 'sofa',   label: 'Sofa 🛋️' },
  { x: 350, y: 200, w: 100, h: 60, type: 'table',  label: 'Table 🪑' },
  { x: 600, y: 350, w: 90,  h: 70, type: 'toybox', label: 'Toys 🧸' },
  { x: 550, y: 60,  w: 120, h: 45, type: 'sofa',   label: 'Sofa 🛋️' },
  { x: 150, y: 350, w: 80,  h: 60, type: 'table',  label: 'Table 🪑' },
];

// ===== DOM ELEMENTS =====
const gameArea     = document.getElementById('game-area');
const timerEl      = document.getElementById('timer');
const messageEl    = document.getElementById('message');
const cooldownFill = document.getElementById('cooldown-fill');
const startScreen  = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const winScreen    = document.getElementById('win-screen');
const startBtn     = document.getElementById('start-btn');
const retryBtnLose = document.getElementById('retry-btn-lose');
const retryBtnWin  = document.getElementById('retry-btn-win');
const throwBtn     = document.getElementById('throw-btn');
const invSlots     = [
  document.getElementById('inv-slot-0'),
  document.getElementById('inv-slot-1'),
  document.getElementById('inv-slot-2'),
];

// ===== GAME STATE =====
let state = 'start'; // start | playing | gameover | win
let player, enemy;
let keys = {};
let mobileDir = {};
let timeLeft = ROUND_TIME;
let timerInterval = null;
let inventory = [];
let lastThrowTime = 0;
let fieldItems = [];    // items on the ground
let thrownItems = [];   // items thrown by player
let lastFacing = { x: 0, y: -1 }; // last movement direction
let itemSpawnTimer = null;
let animFrameId = null;
let messageTimeout = null;
let scaleFactor = 1;

// ===== SOUND EFFECTS (Web Audio) =====
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playTone(freq, duration, type) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'square';
    osc.frequency.value = freq;
    gain.gain.value = 0.15;
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) { /* ignore audio errors */ }
}

function playSlipSound() { playTone(300, 0.3, 'sawtooth'); setTimeout(() => playTone(150, 0.2, 'sawtooth'), 150); }
function playCollectSound() { playTone(600, 0.1, 'sine'); setTimeout(() => playTone(800, 0.1, 'sine'), 100); }
function playThrowSound() { playTone(400, 0.15, 'triangle'); }
function playLoseSound() { playTone(200, 0.3, 'square'); setTimeout(() => playTone(150, 0.4, 'square'), 300); }
function playWinSound() {
  playTone(523, 0.15, 'sine');
  setTimeout(() => playTone(659, 0.15, 'sine'), 150);
  setTimeout(() => playTone(784, 0.15, 'sine'), 300);
  setTimeout(() => playTone(1047, 0.3, 'sine'), 450);
}

// ===== SCALE HANDLING (for mobile) =====
const gameAreaContainer = document.getElementById('game-area-container');

function updateScale() {
  const containerW = gameAreaContainer.clientWidth;
  scaleFactor = containerW / GAME_W;
  gameArea.style.transform = `scale(${scaleFactor})`;
}

// ===== INITIALIZATION =====
function initGame() {
  initAudio();
  state = 'playing';
  timeLeft = ROUND_TIME;
  inventory = [];
  fieldItems = [];
  thrownItems = [];
  lastThrowTime = 0;
  keys = {};
  mobileDir = {};
  lastFacing = { x: 0, y: -1 };

  // Clear game area
  gameArea.innerHTML = '';

  // Create obstacles
  OBSTACLES.forEach(obs => {
    const el = document.createElement('div');
    el.className = `obstacle obstacle-${obs.type}`;
    el.style.left = obs.x + 'px';
    el.style.top = obs.y + 'px';
    el.style.width = obs.w + 'px';
    el.style.height = obs.h + 'px';
    el.textContent = obs.label;
    gameArea.appendChild(el);
  });

  // Create player (Saeed)
  player = {
    x: 50, y: GAME_H / 2 - CHAR_SIZE / 2,
    el: createCharElement('player', 'saeed.png'),
  };
  const playerLabel = document.createElement('span');
  playerLabel.className = 'char-label';
  playerLabel.textContent = 'Saeed';
  player.el.appendChild(playerLabel);
  gameArea.appendChild(player.el);

  // Create enemy (Abdullah)
  enemy = {
    x: GAME_W - 80, y: GAME_H / 2 - CHAR_SIZE / 2,
    el: createCharElement('enemy', 'abdullah.png'),
    stunned: false,
    stunTimer: 0,
  };
  const enemyLabel = document.createElement('span');
  enemyLabel.className = 'char-label';
  enemyLabel.textContent = 'Abdullah';
  enemy.el.appendChild(enemyLabel);
  gameArea.appendChild(enemy.el);

  // UI
  updateInventoryUI();
  showMessage('');
  timerEl.textContent = '⏱️ ' + timeLeft;
  cooldownFill.style.width = '100%';

  // Hide overlays
  startScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  winScreen.classList.add('hidden');

  // Start timer
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (state !== 'playing') return;
    timeLeft--;
    timerEl.textContent = '⏱️ ' + timeLeft;
    if (timeLeft <= 0) {
      winGame();
    }
  }, 1000);

  // Start item spawning
  scheduleItemSpawn();

  // Update scale
  updateScale();

  // Start game loop
  cancelAnimationFrame(animFrameId);
  animFrameId = requestAnimationFrame(gameLoop);
}

function createCharElement(id, imgSrc) {
  const el = document.createElement('div');
  el.id = id;
  el.className = 'character';
  const img = document.createElement('img');
  img.src = imgSrc;
  img.alt = id;
  // Fallback if image doesn't load
  img.onerror = function() {
    this.style.display = 'none';
    el.classList.add('fallback');
    el.dataset.fallback = id === 'player' ? '👦' : '🏃';
  };
  el.appendChild(img);
  return el;
}

// ===== ITEM SPAWNING =====
function scheduleItemSpawn() {
  clearTimeout(itemSpawnTimer);
  const delay = ITEM_SPAWN_MIN + Math.random() * (ITEM_SPAWN_MAX - ITEM_SPAWN_MIN);
  itemSpawnTimer = setTimeout(() => {
    if (state === 'playing') {
      spawnFieldItem();
      scheduleItemSpawn();
    }
  }, delay);
}

function spawnFieldItem() {
  const itemDef = ITEMS[Math.floor(Math.random() * ITEMS.length)];
  let x, y, attempts = 0;
  // Find a spot not overlapping obstacles
  do {
    x = 30 + Math.random() * (GAME_W - 60);
    y = 30 + Math.random() * (GAME_H - 60);
    attempts++;
  } while (attempts < 50 && isInAnyObstacle(x, y, 24, 24));

  const el = document.createElement('div');
  el.className = 'field-item';
  el.textContent = itemDef.emoji;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  gameArea.appendChild(el);

  fieldItems.push({ x, y, w: 24, h: 24, def: itemDef, el });
}

// ===== COLLISION HELPERS =====
function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function isInAnyObstacle(x, y, w, h) {
  return OBSTACLES.some(o => rectsOverlap(x, y, w, h, o.x, o.y, o.w, o.h));
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// ===== MOVEMENT WITH OBSTACLE COLLISION =====
function tryMove(entity, dx, dy) {
  // Try full move
  let nx = clamp(entity.x + dx, 0, GAME_W - CHAR_SIZE);
  let ny = clamp(entity.y + dy, 0, GAME_H - CHAR_SIZE);

  // Check obstacle collision with new position
  if (!isInAnyObstacle(nx, ny, CHAR_SIZE, CHAR_SIZE)) {
    entity.x = nx;
    entity.y = ny;
    return;
  }

  // Try horizontal only
  nx = clamp(entity.x + dx, 0, GAME_W - CHAR_SIZE);
  if (!isInAnyObstacle(nx, entity.y, CHAR_SIZE, CHAR_SIZE)) {
    entity.x = nx;
  }

  // Try vertical only
  ny = clamp(entity.y + dy, 0, GAME_H - CHAR_SIZE);
  if (!isInAnyObstacle(entity.x, ny, CHAR_SIZE, CHAR_SIZE)) {
    entity.y = ny;
  }
}

// ===== GAME LOOP =====
function gameLoop() {
  if (state !== 'playing') return;

  updatePlayer();
  updateEnemy();
  checkCollisions();
  updateCooldownUI();
  render();

  animFrameId = requestAnimationFrame(gameLoop);
}

// ===== PLAYER UPDATE =====
function updatePlayer() {
  let dx = 0, dy = 0;

  if (keys['ArrowUp']    || keys['w'] || mobileDir.up)    dy -= PLAYER_SPEED;
  if (keys['ArrowDown']  || keys['s'] || mobileDir.down)  dy += PLAYER_SPEED;
  if (keys['ArrowLeft']  || keys['a'] || mobileDir.left)  dx -= PLAYER_SPEED;
  if (keys['ArrowRight'] || keys['d'] || mobileDir.right) dx += PLAYER_SPEED;

  if (dx !== 0 || dy !== 0) {
    // Normalize diagonal
    if (dx !== 0 && dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx = (dx / len) * PLAYER_SPEED;
      dy = (dy / len) * PLAYER_SPEED;
    }
    lastFacing = { x: Math.sign(dx) || lastFacing.x, y: Math.sign(dy) || lastFacing.y };
    tryMove(player, dx, dy);

    // Bounce animation
    player.el.classList.remove('bouncing');
    void player.el.offsetWidth; // trigger reflow
    player.el.classList.add('bouncing');
  }
}

// ===== ENEMY UPDATE =====
function updateEnemy() {
  if (enemy.stunned) {
    enemy.stunTimer -= 16.67; // approx 1 frame at 60fps
    if (enemy.stunTimer <= 0) {
      enemy.stunned = false;
      enemy.el.classList.remove('stunned');
    }
    return;
  }

  // Direction toward player
  let dx = player.x - enemy.x;
  let dy = player.y - enemy.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > 0) {
    dx /= dist;
    dy /= dist;
  }

  // Add randomness
  dx += (Math.random() - 0.5) * 0.3;
  dy += (Math.random() - 0.5) * 0.3;

  // Re-normalize
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len > 0) {
    dx = (dx / len) * ENEMY_SPEED;
    dy = (dy / len) * ENEMY_SPEED;
  }

  tryMove(enemy, dx, dy);
}

// ===== COLLISION CHECKS =====
function checkCollisions() {
  // Player vs Enemy
  if (rectsOverlap(player.x, player.y, CHAR_SIZE, CHAR_SIZE,
                   enemy.x, enemy.y, CHAR_SIZE, CHAR_SIZE)) {
    loseGame();
    return;
  }

  // Player vs field items (collect)
  for (let i = fieldItems.length - 1; i >= 0; i--) {
    const item = fieldItems[i];
    if (rectsOverlap(player.x, player.y, CHAR_SIZE, CHAR_SIZE,
                     item.x, item.y, item.w, item.h)) {
      if (inventory.length < MAX_INVENTORY) {
        inventory.push(item.def);
        playCollectSound();
        updateInventoryUI();
      }
      item.el.remove();
      fieldItems.splice(i, 1);
    }
  }

  // Enemy vs thrown items
  for (let i = thrownItems.length - 1; i >= 0; i--) {
    const item = thrownItems[i];
    if (rectsOverlap(enemy.x, enemy.y, CHAR_SIZE, CHAR_SIZE,
                     item.x, item.y, 24, 24)) {
      stunEnemy(item.def);
      item.el.remove();
      thrownItems.splice(i, 1);
    }
  }
}

// ===== STUN ENEMY =====
function stunEnemy(itemDef) {
  enemy.stunned = true;
  enemy.stunTimer = itemDef.stunTime;
  enemy.el.classList.add('stunned');
  enemy.el.classList.remove('slipping');
  void enemy.el.offsetWidth;
  enemy.el.classList.add('slipping');
  playSlipSound();
  showMessage(itemDef.message);
}

// ===== THROW ITEM =====
function throwItem() {
  if (state !== 'playing') return;
  if (inventory.length === 0) return;

  const now = Date.now();
  if (now - lastThrowTime < THROW_COOLDOWN) return;

  lastThrowTime = now;
  const itemDef = inventory.shift();
  updateInventoryUI();
  playThrowSound();

  // Place behind player (opposite of facing direction)
  const tx = player.x - lastFacing.x * 40;
  const ty = player.y - lastFacing.y * 40;
  const cx = clamp(tx, 0, GAME_W - 24);
  const cy = clamp(ty, 0, GAME_H - 24);

  const el = document.createElement('div');
  el.className = 'thrown-item';
  el.textContent = itemDef.emoji;
  el.style.left = cx + 'px';
  el.style.top = cy + 'px';
  gameArea.appendChild(el);

  thrownItems.push({ x: cx, y: cy, def: itemDef, el });

  // Remove after 8 seconds if not collected
  setTimeout(() => {
    const idx = thrownItems.findIndex(t => t.el === el);
    if (idx !== -1) {
      thrownItems[idx].el.remove();
      thrownItems.splice(idx, 1);
    }
  }, 8000);
}

// ===== UI UPDATES =====
function updateInventoryUI() {
  for (let i = 0; i < 3; i++) {
    if (inventory[i]) {
      invSlots[i].textContent = inventory[i].emoji;
      invSlots[i].classList.add('filled');
    } else {
      invSlots[i].textContent = '';
      invSlots[i].classList.remove('filled');
    }
  }
}

function updateCooldownUI() {
  const elapsed = Date.now() - lastThrowTime;
  const pct = Math.min(elapsed / THROW_COOLDOWN, 1);
  cooldownFill.style.width = (pct * 100) + '%';
  cooldownFill.style.background = pct >= 1 ? '#2ecc71' : '#e67e22';
}

function showMessage(text) {
  clearTimeout(messageTimeout);
  messageEl.textContent = text;
  messageEl.classList.remove('show');
  if (text) {
    void messageEl.offsetWidth;
    messageEl.classList.add('show');
    messageTimeout = setTimeout(() => {
      messageEl.textContent = '';
      messageEl.classList.remove('show');
    }, 3000);
  }
}

// ===== RENDER =====
function render() {
  player.el.style.left = player.x + 'px';
  player.el.style.top = player.y + 'px';
  enemy.el.style.left = enemy.x + 'px';
  enemy.el.style.top = enemy.y + 'px';
}

// ===== END GAME =====
function loseGame() {
  state = 'gameover';
  cleanup();
  playLoseSound();
  gameoverScreen.classList.remove('hidden');
}

function winGame() {
  state = 'win';
  cleanup();
  playWinSound();
  winScreen.classList.remove('hidden');
}

function cleanup() {
  clearInterval(timerInterval);
  clearTimeout(itemSpawnTimer);
  cancelAnimationFrame(animFrameId);
}

// ===== INPUT HANDLING =====

// Keyboard
document.addEventListener('keydown', (e) => {
  keys[e.key] = true;
  if (e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault();
    throwItem();
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.key] = false;
});

// Mobile d-pad
document.querySelectorAll('.dpad-btn').forEach(btn => {
  const dir = btn.dataset.dir;

  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    initAudio();
    mobileDir[dir] = true;
  });

  btn.addEventListener('touchend', (e) => {
    e.preventDefault();
    mobileDir[dir] = false;
  });

  btn.addEventListener('touchcancel', () => {
    mobileDir[dir] = false;
  });

  // Mouse fallback for testing
  btn.addEventListener('mousedown', () => { mobileDir[dir] = true; });
  btn.addEventListener('mouseup', () => { mobileDir[dir] = false; });
  btn.addEventListener('mouseleave', () => { mobileDir[dir] = false; });
});

// Throw button (mobile)
throwBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  throwItem();
});
throwBtn.addEventListener('click', () => { throwItem(); });

// Start / Retry buttons
startBtn.addEventListener('click', () => { initAudio(); initGame(); });
retryBtnLose.addEventListener('click', () => { initGame(); });
retryBtnWin.addEventListener('click', () => { initGame(); });

// Handle window resize and orientation change for scale
window.addEventListener('resize', updateScale);
window.addEventListener('orientationchange', () => setTimeout(updateScale, 100));

// Initial scale on load
updateScale();

// Prevent scrolling on touch
document.addEventListener('touchmove', (e) => {
  if (state === 'playing') e.preventDefault();
}, { passive: false });
