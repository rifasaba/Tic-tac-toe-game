let currentMode = null;
let currentTurn = "player1";
let botDifficulty = 'medium';

const screens = document.querySelectorAll(".screen");
const winScreen = document.getElementById("winScreen");
const winText = document.getElementById("winText");
const congratsText = document.getElementById("congratsText");
const resultEmoji = document.getElementById("resultEmoji");
const winLineSvg = document.getElementById("winLineSvg");
const boardDiv = document.getElementById("board");
const sizeText = document.getElementById("sizeText");
const sizeImg = document.getElementById("sizeImg");

// Modal elements
const difficultyModal = document.getElementById("difficultyModal");
const difficultySlider = document.getElementById("difficultySlider");
const difficultyDisplay = document.getElementById("difficultyDisplay");

const confettiCanvas = document.getElementById('confettiCanvas');
const confettiCtx = confettiCanvas.getContext('2d');
let confettiParticles = [];
let confettiAnimationId = null;

const sizes = [3, 6, 9];
let sizeIndex = 0;
let gridSize = 3;
let board = [];
let current = "X";
let gameOver = false;
let winningCells = [];

/* ===== AUDIO ===== */
const music = document.getElementById("music");
music.volume = 0.2;

const btnAudio = document.getElementById("btnSound");

// Sound state management
let soundEnabled = true;

// Check if user has previously set a preference
if (localStorage.getItem('soundEnabled') !== null) {
soundEnabled = localStorage.getItem('soundEnabled') === 'true';
updateSoundButton();
}

function toggleSound() {
soundEnabled = !soundEnabled;
localStorage.setItem('soundEnabled', soundEnabled);
updateSoundButton();

if (!soundEnabled) {
music.pause();
} else {
music.play().catch(() => console.log("Autoplay blocked"));
}
}

function updateSoundButton() {
const soundIcon = document.getElementById("soundIcon");
const soundToggle = document.getElementById("soundToggle");

if (soundEnabled) {
soundIcon.textContent = "🔊";
soundToggle.classList.remove("muted");
} else {
soundIcon.textContent = "🔇";
soundToggle.classList.add("muted");
}
}

function playSound(audioElement) {
if (soundEnabled) {
audioElement.currentTime = 0;
audioElement.play().catch(e => console.log("Sound play failed:", e));
}
}

document.querySelectorAll("button").forEach(btn => {
// Skip the sound toggle button to avoid playing sound when toggling
if (btn.id !== "soundToggle") {
btn.addEventListener("click", () => {
playSound(btnAudio);
});
}
});

/* ===== SCREEN ===== */
function showScreen(id) {
screens.forEach(s => s.classList.remove("active"));
document.getElementById(id).classList.add("active");
}

function goToModes() {
showScreen("modes");
if (soundEnabled) {
music.play().catch(() => console.log("Autoplay blocked"));
}
}

function goBack() {
showScreen("landing");
}

/* ===== SIZE CONTROL ===== */
function nextSize() {
sizeIndex = (sizeIndex + 1) % sizes.length;
updateSize();
}

function prevSize() {
sizeIndex = (sizeIndex - 1 + sizes.length) % sizes.length;
updateSize();
}

function updateSize() {
gridSize = sizes[sizeIndex];
sizeText.innerText = `${gridSize} × ${gridSize}`;
sizeImg.src = `img/${gridSize}x${gridSize}.jpeg`;
}

/* ===== TURN INDICATOR ===== */
function updateTurnIndicator() {
// Remove highlight from all options
document.querySelectorAll('.character-option').forEach(option => {
option.classList.remove("highlighted");
});

// Add highlight to the current player's option
if (currentTurn === "player1") {
document.querySelector('[data-character="X"]').classList.add("highlighted");
} else {
document.querySelector('[data-character="O"]').classList.add("highlighted");
}
}

/* ===== GAME START ===== */
function startMatch(mode) {
  if (mode === 'bot') {
    difficultyModal.classList.add('active');
    return;
  }
  
  currentMode = mode;
  current = "X";
  currentTurn = "player1";
  gameOver = false;
  winningCells = [];
  clearWinningLine();
  stopConfetti();
  showScreen("game");
  updateTurnIndicator();
  setupBoard();
}

/* ===== MODAL FUNCTIONS ===== */
function closeDifficultyModal() {
  difficultyModal.classList.remove('active');
}

function confirmDifficulty() {
  const sliderValue = parseInt(difficultySlider.value);
  const difficulties = ['easy', 'medium', 'hard'];
  botDifficulty = difficulties[sliderValue];
  
  currentMode = 'bot';
  current = "X";
  currentTurn = "player1";
  gameOver = false;
  winningCells = [];
  clearWinningLine();
  stopConfetti();
  
  difficultyModal.classList.remove('active');
  showScreen("game");
  updateTurnIndicator();
  setupBoard();
}

// Difficulty display when slider changes
difficultySlider.addEventListener('input', function() {
  const sliderValue = parseInt(this.value);
  const difficulties = ['Easy', 'Medium', 'Hard'];
  difficultyDisplay.textContent = difficulties[sliderValue];
  
  // Avatar based on difficulty
  const avatar = document.querySelector('.modal-avatar');
  const avatars = ['😊', '🤔', '🤖'];
  avatar.textContent = avatars[sliderValue];
});

/* ===== REVERTED BOARD SETUP ===== */
function setupBoard() {
    board = Array(gridSize * gridSize).fill("");
    boardDiv.innerHTML = "";

    // Get viewport dimensions
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // Account for all UI elements
    const headerHeight = 100; 
    const footerHeight = 60; 
    const verticalPadding = 40; 
    const horizontalPadding = 40; 


    const availableHeight = viewportHeight - headerHeight - footerHeight - verticalPadding;
    const availableWidth = viewportWidth - horizontalPadding;
    const gapSize = Math.max(3, 10 - gridSize);
    const totalGapWidth = (gridSize - 1) * gapSize;
    const totalGapHeight = (gridSize - 1) * gapSize;
    
    const maxCellSize = Math.min(
        (availableWidth - totalGapWidth) / gridSize,
        (availableHeight - totalGapHeight) / gridSize,
        gridSize === 9 ? 35 : 60 // Smaller max size for 9x9 grid
    );

    // Set up the grid with calculated dimensions
    boardDiv.style.gridTemplateColumns = `repeat(${gridSize}, ${maxCellSize}px)`;
    boardDiv.style.gap = `${gapSize}px`;

    // Create cells with the calculated size
    board.forEach((_, i) => {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.style.width = `${maxCellSize}px`;
        cell.style.height = `${maxCellSize}px`;
        cell.style.fontSize = `${maxCellSize / 2.5}px`; // Adjust font size proportionally
        cell.addEventListener("click", () => handleCellClick(i, cell));
        boardDiv.appendChild(cell);
    });
}

/* ===== PLAYER MOVE ===== */
function handleCellClick(i, cell) {
if (board[i] || gameOver || (currentMode === "bot" && currentTurn === "player2")) return;

board[i] = current;
cell.innerText = current;
playSound(btnAudio);

const winResult = checkWin(current);
if (winResult) {
gameOver = true;
winningCells = winResult.cells;
drawWinningLineOnBoard();

setTimeout(() => {
let message = '';
if (currentMode === 'bot') {
message = 'You Win!';
} else {
const winner = current === 'X' ? 'Player 1' : 'Player 2';
message = `${winner} Wins!`;
}
showResult(message, 'win');
}, 1000);
return;
}

if (board.every(c => c)) {
gameOver = true;
setTimeout(() => {
showResult("Draw!", 'draw');
}, 1000);
return;
}

// Switch turns
current = current === "X" ? "O" : "X";
currentTurn = currentTurn === "player1" ? "player2" : "player1";
updateTurnIndicator();

if (currentMode === "bot" && currentTurn === "player2") {
setTimeout(botMove, 750);
}
}

/* ===== BOT ===== */
function botMove() {
  if (gameOver) return;

  const empty = board.map((v, i) => (v === "" ? i : null)).filter(i => i !== null);
  if (!empty.length) return;

  const botChar = "O";
  const playerChar = "X";

  // Adjust bot behavior based on difficulty
  if (botDifficulty === 'easy') {
    // Easy: 70% random moves, 30% strategic
    if (Math.random() < 0.7) {
      placeBot(empty[Math.floor(Math.random() * empty.length)]);
      return;
    }
  } else if (botDifficulty === 'medium') {
    // Medium: 40% random moves, 60% strategic
    if (Math.random() < 0.4) {
      placeBot(empty[Math.floor(Math.random() * empty.length)]);
      return;
    }
  }
  // Hard: Always strategic

  // Try to win
  for (let i of empty) {
    board[i] = botChar;
    const winResult = checkWin(botChar);
    if (winResult) {
      board[i] = "";
      placeBot(i);
      return;
    }
    board[i] = "";
  }

  // Try to block
  for (let i of empty) {
    board[i] = playerChar;
    const winResult = checkWin(playerChar);
    if (winResult) {
      board[i] = "";
      placeBot(i);
      return;
    }
    board[i] = "";
  }

  // Take center if available
  const centerIndex = Math.floor(gridSize * gridSize / 2);
  if (empty.includes(centerIndex)) {
    placeBot(centerIndex);
    return;
  }

  // For hard mode, also try to take strategic positions
  if (botDifficulty === 'hard') {
    // Try to take corners
    const corners = [0, gridSize-1, gridSize*(gridSize-1), gridSize*gridSize-1];
    const availableCorners = corners.filter(i => empty.includes(i));
    if (availableCorners.length > 0) {
      placeBot(availableCorners[Math.floor(Math.random() * availableCorners.length)]);
      return;
    }

    // Try to create potential winning lines
    for (let i of empty) {
      board[i] = botChar;
      let potentialWin = false;
      
      for (let j of empty) {
        if (j !== i) {
          board[j] = botChar;
          if (checkWin(botChar)) {
            potentialWin = true;
            board[j] = "";
            break;
          }
          board[j] = "";
        }
      }
      
      board[i] = "";
      if (potentialWin) {
        placeBot(i);
        return;
      }
    }
  }

  // Random move as fallback
  placeBot(empty[Math.floor(Math.random() * empty.length)]);
}

function placeBot(i) {
if (gameOver) return;

board[i] = "O";
const cell = boardDiv.children[i];
cell.innerText = "O";
playSound(btnAudio);

const winResult = checkWin("O");
if (winResult) {
gameOver = true;
winningCells = winResult.cells;
drawWinningLineOnBoard();

setTimeout(() => {
showResult("You Lose!", 'lose');
}, 1000);
return;
}

if (board.every(c => c)) {
gameOver = true;
setTimeout(() => {
showResult("Draw!", 'draw');
}, 1000);
return;
}

// Switch turns back to player
current = "X";
currentTurn = "player1";
updateTurnIndicator();
}

/* ===== WIN CHECK ===== */
function checkWin(player) {
const winLength = gridSize === 3 ? 3 : gridSize === 6 ? 4 : 5;
const idx = (r, c) => r * gridSize + c;
const dirs = [[0,1],[1,0],[1,1],[1,-1]];

for (let r = 0; r < gridSize; r++) {
for (let c = 0; c < gridSize; c++) {
for (let [dr, dc] of dirs) {
let ok = true;
let cells = [];
for (let k = 0; k < winLength; k++) {
let rr = r + dr * k, cc = c + dc * k;
if (rr < 0 || cc < 0 || rr >= gridSize || cc >= gridSize || board[idx(rr, cc)] !== player) {
ok = false;
break;
}
cells.push(idx(rr, cc));
}
if (ok) return { win: true, cells };
}
}
}
return false;
}

/* ===== DRAW WINNING LINE ON BOARD ===== */
function drawWinningLineOnBoard() {
if (winningCells.length < 2) return;

const firstCellEl = boardDiv.children[winningCells[0]];
const lastCellEl = boardDiv.children[winningCells[winningCells.length - 1]];

const gameScreen = document.getElementById('game');
const gameRect = gameScreen.getBoundingClientRect();

const firstRect = firstCellEl.getBoundingClientRect();
const lastRect = lastCellEl.getBoundingClientRect();

const x1_center = firstRect.left + firstRect.width / 2;
const y1_center = firstRect.top + firstRect.height / 2;
const x2_center = lastRect.left + lastRect.width / 2;
const y2_center = lastRect.top + lastRect.height / 2;

const x1 = x1_center - gameRect.left;
const y1 = y1_center - gameRect.top;
const x2 = x2_center - gameRect.left;
const y2 = y2_center - gameRect.top;

const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
line.setAttribute('x1', x1);
line.setAttribute('y1', y1);
line.setAttribute('x2', x2);
line.setAttribute('y2', y2);

const lineLength = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
line.style.strokeDasharray = lineLength;
line.style.strokeDashoffset = lineLength;

winLineSvg.innerHTML = '';
winLineSvg.appendChild(line);

requestAnimationFrame(() => {
line.classList.add('animate-draw');
});
}

function clearWinningLine() {
winLineSvg.innerHTML = '';
}

/* ===== CONFETTI EFFECT ===== */
class ConfettiParticle {
constructor(x, y, color) {
this.x = x;
this.y = y;
this.vx = (Math.random() - 0.5) * 4;
this.vy = Math.random() * -3 - 1;
this.color = color;
this.size = Math.random() * 3 + 2;
this.angle = Math.random() * 360;
this.angleVel = (Math.random() - 0.5) * 10;
this.opacity = 1;
}

update() {
this.x += this.vx;
this.y += this.vy;
this.vy += 0.1;
this.angle += this.angleVel;
this.opacity -= 0.003;
}

draw(ctx) {
ctx.save();
ctx.translate(this.x, this.y);
ctx.rotate(this.angle * Math.PI / 180);
ctx.globalAlpha = this.opacity;
ctx.fillStyle = this.color;
ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 4);
ctx.restore();
}
}

function resizeConfettiCanvas() {
confettiCanvas.width = confettiCanvas.offsetWidth;
confettiCanvas.height = confettiCanvas.offsetHeight;
}

function createConfetti(type = 'win') {
resizeConfettiCanvas();
confettiParticles = [];
const colors = type === 'win'
? ['#FFD700', '#BB63FF', '#56E1E9', '#FFA500']
: type === 'lose' ? ['#FF0000', '#8B0000', '#DC143C']
: ['#A0A0A0', '#808080', '#696969'];

const particleCount = type === 'win' ? 150 : 75;
for (let i = 0; i < particleCount; i++) {
const x = Math.random() * confettiCanvas.width;
const y = Math.random() * confettiCanvas.height - confettiCanvas.height;
const color = colors[Math.floor(Math.random() * colors.length)];
confettiParticles.push(new ConfettiParticle(x, y, color));
}
if (!confettiAnimationId) {
animateConfetti();
}
}

function animateConfetti() {
confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

confettiParticles = confettiParticles.filter(p => p.opacity > 0 && p.y < confettiCanvas.height);

confettiParticles.forEach(p => {
p.update();
p.draw(confettiCtx);
});

if (confettiParticles.length > 0) {
confettiAnimationId = requestAnimationFrame(animateConfetti);
} else {
confettiAnimationId = null;
}
}

function stopConfetti() {
if (confettiAnimationId) {
cancelAnimationFrame(confettiAnimationId);
confettiAnimationId = null;
}
confettiParticles = [];
confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
}

/* ===== NEW: TYPING ANIMATION ===== */
function typeWriter(text, element, speed = 80) {
  let i = 0;
  element.innerText = '';
  element.classList.remove('typing-animation');
  function type() {
    if (i < text.length) {
      element.innerText += text.charAt(i);
      i++;
      setTimeout(type, speed);
    } else {
      element.classList.add('typing-animation');
    }
  }
  type();
}

/* ===== UPDATED: SHOW RESULT ===== */
function showResult(text, resultType) {
  showScreen("winScreen");
  if (resultType === 'win') {
    resultEmoji.innerText = "🏆";
    congratsText.innerText = 'Congratulations!';
    congratsText.style.display = 'block';
    typeWriter(text, winText);
  } else if (resultType === 'lose') {
    resultEmoji.innerText = "😢";
    congratsText.innerText = '';
    congratsText.style.display = 'none';
    winText.innerText = text;
  } else if (resultType === 'draw') {
    resultEmoji.innerText = "🤝";
    congratsText.innerText = '';
    congratsText.style.display = 'none';
    winText.innerText = text;
  }
  createConfetti(resultType);
}

function resetToMenu() {
stopConfetti();
showScreen("modes");
}

/* ===== INIT ===== */
updateSize();
updateSoundButton();
window.scrollTo(0, 1);
window.addEventListener('resize', resizeConfettiCanvas);

/* ===== SPACE BACKGROUND ANIMATION ===== */
const canvas = document.getElementById("spaceBg");
const ctx = canvas.getContext("2d");

let symbols = [];
const symbolCount = 55;
const minDistance = 90;
const typingCount = 15;

function resizeCanvas() {
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function isFarEnough(x, y) {
return symbols.every(s => {
const dx = s.x - x;
const dy = s.y - y;
return Math.sqrt(dx*dx + dy*dy) > minDistance;
});
}

function randomPosition() {
let x, y;
do {
x = Math.random() * canvas.width;
y = Math.random() * canvas.height;
} while (!isFarEnough(x, y));
return { x, y };
}

function createSymbols() {
symbols = [];
for (let i = 0; i < symbolCount; i++) {
const pos = randomPosition();
symbols.push({
x: pos.x,
y: pos.y,
size: Math.random() * 20 + 20,
type: Math.random() > 0.5 ? "X" : "O",
opacity: Math.random() * 0.35 + 0.35,
progress: i < typingCount ? 0 : 1
});
}
}
createSymbols();

function drawX(s) {
ctx.lineWidth = 3;
ctx.strokeStyle = "#BB63FF";
ctx.globalAlpha = s.opacity;
ctx.beginPath();
const half = (s.size/2) * Math.min(s.progress, 1);
ctx.moveTo(s.x - half, s.y - half);
ctx.lineTo(s.x + half, s.y + half);
ctx.moveTo(s.x + half, s.y - half);
ctx.lineTo(s.x - half, s.y + half);
ctx.stroke();
}

function drawO(s) {
ctx.lineWidth = 3;
ctx.strokeStyle = "#56E1E9";
ctx.globalAlpha = s.opacity;
ctx.beginPath();
ctx.arc(s.x, s.y, s.size/2, -Math.PI/2, -Math.PI/2 + Math.PI*2*Math.min(s.progress,1));
ctx.stroke();
}

function animateXO() {
ctx.clearRect(0,0,canvas.width,canvas.height);
symbols.forEach(s => {
if (s.type === "X") drawX(s);
else drawO(s);

if (s.progress < 1) s.progress += 0.005;
else {
s.progress += 0.002;
if (s.progress > 1.4) {
s.progress = 0;
const pos = randomPosition();
s.x = pos.x;
s.y = pos.y;
s.type = Math.random() > 0.5 ? "X" : "O";
}
}
});
requestAnimationFrame(animateXO);
}

animateXO();