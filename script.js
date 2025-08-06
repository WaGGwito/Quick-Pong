

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const PADDLE_WIDTH = 10;
const PADDLE_HEIGHT = 100;
const BALL_RADIUS = 8;

let playerScore = 0;
let aiScore = 0;
let gamePaused = false;
let countdownStarted = false;
let countdownValue = 3;
let difficulty = "medium";
let gameOver = false;

let moveUp = false;
let moveDown = false;
const playerSpeed = 6;

let animationId = null;
const hitSound = new Audio("sounds/hit.wav");
const wallSound = new Audio("sounds/wall.wav");

// ✅ Load mute setting from localStorage
let isMuted = localStorage.getItem("isMuted") === "true";
document.getElementById("soundToggle").textContent = isMuted
  ? "🔇 Muted"
  : "🔊 Sound On";

// ✅ Toggle mute and save to localStorage
document.getElementById("soundToggle").addEventListener("click", () => {
  isMuted = !isMuted;
  localStorage.setItem("isMuted", isMuted);
  document.getElementById("soundToggle").textContent = isMuted
    ? "🔇 Muted"
    : "🔊 Sound On";
});

// ✅ Fixed autoplay issues (Chrome blocks audio unless user interacts)
function unlockAudio() {
  [hitSound, wallSound].forEach((sfx) => {
    sfx.volume = 0;
    sfx.play().catch(() => {});
    sfx.pause();
    sfx.currentTime = 0;
    sfx.volume = 1;
  });
  document.removeEventListener("click", unlockAudio);
  document.removeEventListener("keydown", unlockAudio);
}
document.addEventListener("click", unlockAudio);
document.addEventListener("keydown", unlockAudio);

const player = {
  x: 0,
  y: canvas.height / 2 - PADDLE_HEIGHT / 2,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
  color: "mediumseagreen",
};

const ai = {
  x: canvas.width - PADDLE_WIDTH,
  y: canvas.height / 2 - PADDLE_HEIGHT / 2,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
  color: "steelblue",
};

const ball = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  vx: 0,
  vy: 0,
  radius: BALL_RADIUS,
  speed: 4,
};

function setBallSpeed() {
  if (difficulty === "easy") ball.speed = 3.5;
  else if (difficulty === "medium") ball.speed = 4.5;
  else if (difficulty === "hard") ball.speed = 6.5; // 🔥 Increased from 5 to 6.5
}



function resetBall() {
  ball.x = canvas.width / 2;
  ball.y = canvas.height / 2;
  ball.vx = 0;
  ball.vy = 0;
}

function startBall() {
  setBallSpeed();
  ball.vx = Math.random() > 0.5 ? ball.speed : -ball.speed;
  ball.vy = (Math.random() * 2 - 1) * ball.speed;
}

function drawRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawText(text, x, y, size = 20) {
  ctx.fillStyle = "white";
  ctx.font = `${size}px sans-serif`;
  ctx.fillText(text, x, y);
}

function drawNet() {
  for (let i = 0; i < canvas.height; i += 30) {
    drawRect(canvas.width / 2 - 1, i, 2, 15, "#555");
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawNet();
  drawRect(player.x, player.y, player.width, player.height, player.color);
  drawRect(ai.x, ai.y, ai.width, ai.height, ai.color);
  drawCircle(ball.x, ball.y, ball.radius, "orangered");
  drawText(`Player: ${playerScore}`, 20, 30);
  drawText(`AI: ${aiScore}`, canvas.width - 90, 30);

  if (gameOver) {
    const winner = playerScore === 7 ? "You Win!" : "AI Wins!";
    drawText(winner, canvas.width / 2 - 60, 60, 28);
  }

  if (gamePaused && !countdownStarted && !gameOver) {
    drawText("Paused", canvas.width / 2 - 40, canvas.height / 2, 28);
  }
}

function update() {
  if (gamePaused || countdownStarted || gameOver) return;

  ball.x += ball.vx;
  ball.y += ball.vy;

  if (ball.y - ball.radius < 0 || ball.y + ball.radius > canvas.height) {
    ball.vy *= -1;
    if (!isMuted) wallSound.play();
  }

  // ✅ Player paddle collision
if (
  ball.x - ball.radius < player.x + player.width &&
  ball.y > player.y &&
  ball.y < player.y + player.height
) {
  // Calculate hit position (relative to paddle center)
  const relativeIntersectY = ball.y - (player.y + player.height / 2);
  const normalized = relativeIntersectY / (player.height / 2);

  const bounceAngle = normalized * (Math.PI / 4); // max 45 degrees

  // Reflect with angle
  ball.vx = Math.abs(ball.speed) * Math.cos(bounceAngle);
  ball.vy = ball.speed * Math.sin(bounceAngle);

  // Push ball outside paddle to prevent sticking
  ball.x = player.x + player.width + ball.radius + 1;

  if (!isMuted) hitSound.play();
}


  // ✅ AI paddle collision
  if (
    ball.x + ball.radius > ai.x &&
    ball.y > ai.y &&
    ball.y < ai.y + ai.height
  ) {
    ball.vx *= -1;
    if (!isMuted) hitSound.play();
  }

  if (ball.x < 0) {
    aiScore++;
    handleScore();
  } else if (ball.x > canvas.width) {
    playerScore++;
    handleScore();
  }

  const center = ai.y + ai.height / 2;
  const offset = ball.y - center;
let aiReaction = difficulty === "easy" ? 2 : difficulty === "hard" ? 6 : 3;
  ai.y += offset * 0.08 + (Math.random() - 0.5) * aiReaction;
  ai.y = Math.max(0, Math.min(canvas.height - ai.height, ai.y));

  if (moveUp) player.y -= playerSpeed;
  if (moveDown) player.y += playerSpeed;
  player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
}

function handleScore() {
  if (playerScore === 7 || aiScore === 7) {
    gameOver = true;
    gamePaused = true;
    resetBall();
    document.getElementById("pauseMenu").style.display = "flex";
    return;
  }

  resetBall();
  startBall();
}

function drawCountdown(callback) {
  countdownStarted = true;
  countdownValue = 3;

  const interval = setInterval(() => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw();
    drawText(
      countdownValue > 0 ? countdownValue : "GO!",
      canvas.width / 2 - 20,
      canvas.height / 2,
      40
    );
    countdownValue--;

    if (countdownValue < 0) {
      clearInterval(interval);
      countdownStarted = false;
      startBall();
      if (callback) callback();
    }
  }, 700);
}

function startCountdown() {
  if (animationId) cancelAnimationFrame(animationId);
  drawCountdown(() => {
    animationId = requestAnimationFrame(gameLoop);
  });
}

function gameLoop() {
  update();
  draw();
  animationId = requestAnimationFrame(gameLoop);
}

canvas.addEventListener("mousemove", (e) => {
  if (gamePaused || countdownStarted || gameOver) return;
  const rect = canvas.getBoundingClientRect();
  const scaleY = canvas.height / rect.height;
  const y = (e.clientY - rect.top) * scaleY;
  player.y = y - player.height / 2;
  player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
});

document.addEventListener("keydown", (e) => {
  if (e.code === "ArrowUp") moveUp = true;
  if (e.code === "ArrowDown") moveDown = true;
  if (e.code === "Space") {
    if (gameOver) return;
    gamePaused = !gamePaused;
    document.getElementById("pauseMenu").style.display = gamePaused
      ? "flex"
      : "none";
  }
});
document.addEventListener("keyup", (e) => {
  if (e.code === "ArrowUp") moveUp = false;
  if (e.code === "ArrowDown") moveDown = false;
});

document.getElementById("resumeBtn").addEventListener("click", () => {
  if (gameOver) return;
  gamePaused = false;
  document.getElementById("pauseMenu").style.display = "none";
});
document.getElementById("restartBtn").addEventListener("click", () => {
  playerScore = 0;
  aiScore = 0;
  gamePaused = false;
  gameOver = false;
  resetBall();
  setBallSpeed();
  document.getElementById("pauseMenu").style.display = "none";
  startCountdown();
});
document.getElementById("difficultySelect").addEventListener("change", (e) => {
  difficulty = e.target.value;
  setBallSpeed();
  if (!gamePaused && !gameOver && !countdownStarted) {
    const angle = Math.atan2(ball.vy, ball.vx);
    ball.vx = Math.cos(angle) * ball.speed;
    ball.vy = Math.sin(angle) * ball.speed;
  }
});
let touchStartY = null;

canvas.addEventListener("touchstart", (e) => {
  if (gamePaused || countdownStarted || gameOver) return;
  const touch = e.touches[0];
  touchStartY = touch.clientY;
});

canvas.addEventListener(
  "touchmove",
  (e) => {
    if (gamePaused || countdownStarted || gameOver) return;
    e.preventDefault(); // Prevent page scrolling on mobile

    const rect = canvas.getBoundingClientRect();
    const scaleY = canvas.height / rect.height;
    const touch = e.touches[0];
    const y = (touch.clientY - rect.top) * scaleY;

    player.y = y - player.height / 2;
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
  },
  { passive: false }
);

resetBall();
startCountdown();
 