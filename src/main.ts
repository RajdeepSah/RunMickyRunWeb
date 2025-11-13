import "./style.css";

type Rect = { x: number; y: number; width: number; height: number };

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// ===================== Dog =====================
class Dog {
  x = 50;
  y = 0;
  width = 80;
  height = 60;
  groundY = 0;
  readonly originalHeight: number;

  velocity = 0;
  gravity = 1.0;
  isJumping = false;
  isDucking = false;

  img: HTMLImageElement | null = null;
  game: Game;

  constructor(game: Game) {
    this.game = game;
    this.originalHeight = this.height;

    const img = new Image();
    img.src = "/runningDog.gif";  // MUST be in /public
    this.img = img;
  }

  update() {
    if (this.isJumping) {
      this.y -= this.velocity;
      this.velocity -= this.gravity;

      if (this.y >= this.groundY) {
        this.y = this.groundY;
        this.isJumping = false;
        this.velocity = 0;
      }
    }
  }

  jump() {
    if (!this.isJumping && !this.isDucking && !this.game.gameOver && !this.game.paused) {
      this.isJumping = true;
      this.velocity = 13;
      this.game.jumpSound.play().catch(() => {});

    }
  }

  duck() {
    if (!this.isJumping && !this.isDucking && !this.game.gameOver && !this.game.paused) {
      this.isDucking = true;
      this.height = this.originalHeight / 2;
      this.y = this.groundY + (this.originalHeight - this.height);
      this.game.jumpSound.play().catch(() => {});
    }
  }

  standUp() {
    if (this.isDucking) {
      this.isDucking = false;
      this.height = this.originalHeight;
      this.y = this.groundY;
    }
  }

  get bounds(): Rect {
    const mX = 14, mY = 14;
    return {
      x: this.x + mX,
      y: this.y + mY,
      width: this.width - 2 * mX,
      height: this.height - 2 * mY,
    };
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.img) {
      ctx.drawImage(this.img, this.x, this.y + 12, this.width, this.height);
    } else {
      ctx.fillStyle = "orange";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }
  }
}

// ===================== Obstacle =====================
class Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  floating: boolean;
  game: Game;

  constructor(game: Game) {
    this.game = game;
    this.width = 30 + Math.floor(Math.random() * 20);
    this.height = 30 + Math.floor(Math.random() * 20);
    this.x = game.canvas.width;
    this.speed = game.gameSpeed;
    this.floating = Math.random() < 0.3;

    if (this.floating) {
      this.y = game.dog.groundY - (this.height - 30);
    } else {
      this.y = game.dog.groundY + game.dog.originalHeight - this.height;
    }
  }

  update() {
    this.x -= this.speed;
  }

  get bounds(): Rect {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = this.floating ? "magenta" : "rgb(0,128,0)";
    ctx.fillRect(this.x, this.y, this.width, this.height);
  }
}

// ===================== Cloud =====================
class Cloud {
  x: number;
  y: number;
  width = 60;
  height = 35;
  speed: number;
  game: Game;

  constructor(game: Game) {
    this.game = game;
    this.x = game.canvas.width;
    this.y = 50 + Math.floor(Math.random() * 50);
    this.speed = game.gameSpeed / 2;
  }

  update() {
    this.x -= this.speed;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { x, y, width, height } = this;

    ctx.save();
    ctx.fillStyle = "white";

    ctx.beginPath();
    ctx.arc(x + 0.25 * width, y + 0.6 * height, 0.25 * height, Math.PI, 0);
    ctx.arc(x + 0.55 * width, y + 0.5 * height, 0.3 * height, Math.PI, 0);
    ctx.arc(x + 0.8 * width, y + 0.6 * height, 0.25 * height, Math.PI, 0);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

// ===================== Coin =====================
class Coin {
  x: number;
  y: number;
  size = 20;
  speed: number;
  game: Game;

  constructor(game: Game) {
    this.game = game;
    this.x = game.canvas.width;
    this.speed = game.gameSpeed;
    this.y = game.dog.groundY + game.dog.originalHeight - this.size;
  }

  update() {
    this.x -= this.speed;
  }

  get bounds(): Rect {
    return { x: this.x, y: this.y, width: this.size, height: this.size };
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "yellow";
    ctx.beginPath();
    ctx.ellipse(
      this.x + this.size / 2,
      this.y + this.size / 2,
      this.size / 2,
      this.size / 2,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

// ===================== Game (with FIXED TIMESTEP) =====================
class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;

  readonly groundHeight = 40;

  dog: Dog;
  obstacles: Obstacle[] = [];
  clouds: Cloud[] = [];
  coins: Coin[] = [];

  score = 0;
  highScore = 0;
  achievementMinutes = 0;

  startTime = 0;
  endTime = 0;
  pauseStartTime = 0;
  totalPausedDuration = 0;


  lastAchievementTime = 0;
  lastObstacleTime = 0;
  lastCloudTime = 0;
  lastCoinTime = 0;
  lastBackgroundTime = 0;

  gameSpeed = 5;

  gameOver = false;
  paused = false;
  running = false;

  bgColors = ["#87CEEB", "#FA8072", "#191970"];
  bgIndex = 0;

  // Sound objects
  jumpSound = new Audio("/jumpAndDuck.wav");
  coinSound = new Audio("/coin.wav");
  gameOverSound = new Audio("/gameover.wav");
  achievementSound = new Audio("/achievement.wav");
  bgMusic = new Audio("/background.wav");

  // Background music settings
  // (These will be applied in the constructor)

  // FIXED TIMESTEP VARIABLES
  lastUpdateTime = 0;
  deltaAccumulator = 0;
  updateInterval = 20; // 20ms = 50 FPS (Java speed)

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not get 2D context");
    this.ctx = ctx;

    // configure background music
    this.bgMusic.loop = true;
    this.bgMusic.volume = 0.4;

    this.dog = new Dog(this);
    this.resetGame();

    requestAnimationFrame(this.loop);
  }

  // FIXED TIMESTEP LOOP
  private loop = (timestamp: number) => {
    if (!this.lastUpdateTime) this.lastUpdateTime = timestamp;

    const dt = timestamp - this.lastUpdateTime;
    this.lastUpdateTime = timestamp;

    this.deltaAccumulator += dt;

    while (this.deltaAccumulator >= this.updateInterval) {
      this.updateLogic();
      this.deltaAccumulator -= this.updateInterval;
    }

    this.draw();
    requestAnimationFrame(this.loop);
  };

  resetGame() {
    this.score = 0;
    this.achievementMinutes = 0;
    this.gameSpeed = 5;
    this.gameOver = false;
    this.paused = false;
    this.running = false;

    this.obstacles = [];
    this.clouds = [];
    this.coins = [];

    this.dog = new Dog(this);

    const startY = this.canvas.height - this.groundHeight - this.dog.originalHeight;
    this.dog.groundY = startY;
    this.dog.y = startY;

    const now = performance.now();
    this.startTime = now;
    this.lastAchievementTime = now;
    this.lastObstacleTime = now;
    this.lastCloudTime = now;
    this.lastCoinTime = now;
    this.lastBackgroundTime = now;

    this.bgIndex = 0;
  }

  startGame() {
    if (this.gameOver || this.score === 0) this.resetGame();
    this.running = true;
    this.gameOver = false;
    this.paused = false;

    this.bgMusic.currentTime = 0;
    this.bgMusic.play().catch(() => {});
  }

  pauseGame() {
    if (!this.running) return;
    this.paused = !this.paused;

    if (this.paused) {
      this.pauseStartTime = performance.now();   // mark when pause starts
      this.bgMusic.pause();
    } else {
      this.totalPausedDuration += performance.now() - this.pauseStartTime;
      this.bgMusic.play().catch(() => {});
    }

  }

  restartGame() {
    this.resetGame();
    this.running = true;

    this.bgMusic.currentTime = 0;
    this.bgMusic.play().catch(() => {});
  }

  // --------------- FIXED UPDATE LOGIC ---------------
  updateLogic() {
    if (!this.running || this.paused || this.gameOver) return;

    const now = performance.now();

    this.dog.update();

    // Obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.update();

      if (ob.x + ob.width < 0) {
        this.obstacles.splice(i, 1);
      } else if (rectsOverlap(this.dog.bounds, ob.bounds)) {
        this.gameOver = true;
        this.running = false;
        this.highScore = Math.max(this.highScore, this.score);

        this.endTime = performance.now();  // freeze timer

        this.gameOverSound.play().catch(() => {});
        this.bgMusic.pause();
        this.bgMusic.currentTime = 0;
      }
    }

    // Clouds
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.update();
      if (c.x + c.width < 0) this.clouds.splice(i, 1);
    }

    // Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.update();

      if (c.x + c.size < 0) {
        this.coins.splice(i, 1);
      } else if (rectsOverlap(this.dog.bounds, c.bounds)) {
        this.coins.splice(i, 1);
        this.coinSound.play().catch(() => {});

      }
    }

    // Spawning
    if (now - this.lastObstacleTime >= 1500) {
      this.obstacles.push(new Obstacle(this));
      this.lastObstacleTime = now;
    }

    if (now - this.lastCloudTime >= 3000) {
      this.clouds.push(new Cloud(this));
      this.lastCloudTime = now;
    }

    if (now - this.lastCoinTime >= 8000) {
      this.coins.push(new Coin(this));
      this.lastCoinTime = now;
    }

    // Score & difficulty
    this.score++;
    if (now - this.lastAchievementTime >= 60000) {
      this.achievementMinutes++;
      this.lastAchievementTime = now;

      this.gameSpeed++;
      this.obstacles.forEach(o => (o.speed = this.gameSpeed));
      this.clouds.forEach(c => (c.speed = this.gameSpeed / 2));

      this.achievementSound.play().catch(() => {});

    }

    // Background cycle
    if (now - this.lastBackgroundTime >= 60000) {
      this.bgIndex = (this.bgIndex + 1) % this.bgColors.length;
      this.lastBackgroundTime = now;
    }
  }

  // --------------- DRAW ---------------
  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.fillStyle = this.bgColors[this.bgIndex];
    ctx.fillRect(0, 0, W, H);

    this.clouds.forEach(c => c.draw(ctx));

    ctx.fillStyle = "rgb(5,200,5)";
    ctx.fillRect(0, H - this.groundHeight, W, this.groundHeight);

    this.dog.draw(ctx);
    this.obstacles.forEach(o => o.draw(ctx));
    this.coins.forEach(c => c.draw(ctx));

    //const elapsed = performance.now() - this.startTime;
    //      ? this.endTime - this.startTime
    //  : performance.now() - this.startTime;

    let elapsed: number;

    if (this.gameOver) {
      elapsed = this.endTime - this.startTime - this.totalPausedDuration;
    } else if (this.paused) {
      elapsed = this.pauseStartTime - this.startTime - this.totalPausedDuration;
    } else {
      elapsed = performance.now() - this.startTime - this.totalPausedDuration;
    }


    const secs = Math.floor(elapsed / 1000);
    const min = Math.floor(secs / 60);
    const sec = secs % 60;

    ctx.fillStyle = "black";
    ctx.font = "16px Arial";
    ctx.fillText(`Score: ${this.score}`, 10, 20);
    ctx.fillText(`High : ${this.highScore}`, 10, 40);
    ctx.fillText(`Time  : ${min}m ${sec}s`, 10, 60);

    if (this.gameOver) {
      ctx.fillStyle = "red";
      ctx.font = "36px 'Times New Roman'";
      const text = "Game Over!";
      const tw = ctx.measureText(text).width;
      ctx.fillText(text, W / 2 - tw / 2, H / 2);
    }
  }

  // --------------- INPUT ---------------
  handleKeyDown(e: KeyboardEvent) {
    if (e.code === "ArrowUp" || e.code === "Space") this.dog.jump();
    if (e.code === "ArrowDown") this.dog.duck();
  }

  handleKeyUp(e: KeyboardEvent) {
    if (e.code === "ArrowDown") this.dog.standUp();
  }
}

// ===================== Bootstrapping =====================
const canvas = document.getElementById("gameCanvas") as HTMLCanvasElement;
const game = new Game(canvas);

(document.getElementById("startBtn") as HTMLButtonElement)
  .addEventListener("click", () => game.startGame());

(document.getElementById("pauseBtn") as HTMLButtonElement)
  .addEventListener("click", () => game.pauseGame());

(document.getElementById("restartBtn") as HTMLButtonElement)
  .addEventListener("click", () => game.restartGame());

window.addEventListener("keydown", e => game.handleKeyDown(e));
window.addEventListener("keyup", e => game.handleKeyUp(e));
