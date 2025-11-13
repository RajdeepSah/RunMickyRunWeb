import "./style.css";

// Grab the canvas
const canvas = document.getElementById("gameCanvas") as HTMLCanvasElement;
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;

// Basic game state example
let playerX = 50;
let playerY = 300;
const playerWidth = 50;
const playerHeight = 50;
let velocityY = 0;
const gravity = 0.5;
let isJumping = false;

// Handle keyboard input
window.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    if (!isJumping) {
      velocityY = -10;
      isJumping = true;
    }
  }
});

// Update game logic
function update() {
  // gravity
  velocityY += gravity;
  playerY += velocityY;

  // simple floor collision
  const floorY = canvas.height - playerHeight;
  if (playerY > floorY) {
    playerY = floorY;
    velocityY = 0;
    isJumping = false;
  }
}

// Draw game objects
function draw() {
  // clear screen
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // background
  ctx.fillStyle = "#333";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // ground
  ctx.fillStyle = "#555";
  ctx.fillRect(0, canvas.height - 40, canvas.width, 40);

  // player
  ctx.fillStyle = "#4caf50";
  ctx.fillRect(playerX, playerY, playerWidth, playerHeight);

  // text
  ctx.fillStyle = "white";
  ctx.font = "20px Arial";
  ctx.fillText("Press SPACE or ↑ to jump", 20, 30);
}

// Game loop
function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Start the game
loop();
