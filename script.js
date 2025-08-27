const canvas = document.getElementById("maze");
const ctx = canvas.getContext("2d");
const sizeSelect = document.getElementById("size");
const newMazeBtn = document.getElementById("newMaze");
const solveBtn = document.getElementById("solve");
const resetBtn = document.getElementById("reset");
const moveDisplay = document.getElementById("moves");
const timeDisplay = document.getElementById("time");
const statusDisplay = document.getElementById("status");
const padButtons = document.querySelectorAll(".touch-pad button");
let rows = 21, cols = 31;
let cellSize;
let grid = [];
let stack = [];
let player = { r: 0, c: 0 };
let moves = 0;
let timer = 0;
let timerInterval;
let gameActive = false;
class Cell {
  constructor(r, c) {
    this.r = r;
    this.c = c;
    this.walls = { top: true, right: true, bottom: true, left: true };
    this.visited = false;
  }

  draw() {
    let x = this.c * cellSize;
    let y = this.r * cellSize;

    ctx.strokeStyle = "#6ee7ff";
    ctx.lineWidth = 2;

    if (this.walls.top) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + cellSize, y);
      ctx.stroke();
    }
    if (this.walls.right) {
      ctx.beginPath();
      ctx.moveTo(x + cellSize, y);
      ctx.lineTo(x + cellSize, y + cellSize);
      ctx.stroke();
    }
    if (this.walls.bottom) {
      ctx.beginPath();
      ctx.moveTo(x + cellSize, y + cellSize);
      ctx.lineTo(x, y + cellSize);
      ctx.stroke();
    }
    if (this.walls.left) {
      ctx.beginPath();
      ctx.moveTo(x, y + cellSize);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
}
function generateMaze() {
  grid = [];
  stack = [];
  for (let r = 0; r < rows; r++) {
    let row = [];
    for (let c = 0; c < cols; c++) {
      row.push(new Cell(r, c));
    }
    grid.push(row);
  }

  let current = grid[0][0];
  current.visited = true;
  stack.push(current);

  while (stack.length > 0) {
    current = stack.pop();
    let neighbors = getUnvisitedNeighbors(current);

    if (neighbors.length > 0) {
      stack.push(current);
      let next = neighbors[Math.floor(Math.random() * neighbors.length)];

      removeWalls(current, next);
      next.visited = true;
      stack.push(next);
    }
  }
}
function getUnvisitedNeighbors(cell) {
  const { r, c } = cell;
  let neighbors = [];

  if (r > 0 && !grid[r - 1][c].visited) neighbors.push(grid[r - 1][c]);
  if (c < cols - 1 && !grid[r][c + 1].visited) neighbors.push(grid[r][c + 1]);
  if (r < rows - 1 && !grid[r + 1][c].visited) neighbors.push(grid[r + 1][c]);
  if (c > 0 && !grid[r][c - 1].visited) neighbors.push(grid[r][c - 1]);

  return neighbors;
}
function removeWalls(a, b) {
  let dx = a.c - b.c;
  let dy = a.r - b.r;

  if (dx === 1) {
    a.walls.left = false;
    b.walls.right = false;
  } else if (dx === -1) {
    a.walls.right = false;
    b.walls.left = false;
  }

  if (dy === 1) {
    a.walls.top = false;
    b.walls.bottom = false;
  } else if (dy === -1) {
    a.walls.bottom = false;
    b.walls.top = false;
  }
}
function drawMaze() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  grid.forEach(row => row.forEach(cell => cell.draw()));
  ctx.fillStyle = "#22d3ee";
  ctx.beginPath();
  ctx.arc(
    player.c * cellSize + cellSize / 2,
    player.r * cellSize + cellSize / 2,
    cellSize / 3,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.fillStyle = "#a78bfa";
  ctx.beginPath();
  ctx.arc(
    (cols - 1) * cellSize + cellSize / 2,
    (rows - 1) * cellSize + cellSize / 2,
    cellSize / 3,
    0,
    Math.PI * 2
  );
  ctx.fill();
}
function startGame() {
  const [r, c] = sizeSelect.value.split("x").map(Number);
  rows = r;
  cols = c;

  cellSize = Math.floor(Math.min(canvas.width / cols, canvas.height / rows));
  player = { r: 0, c: 0 };
  moves = 0;
  timer = 0;
  gameActive = true;

  clearInterval(timerInterval);
  timerInterval = setInterval(updateTime, 1000);

  generateMaze();
  updateStats();
  drawMaze();
}

function movePlayer(dir) {
  if (!gameActive) return;
  let { r, c } = player;
  let cell = grid[r][c];

  if (dir === "up" && !cell.walls.top) player.r--;
  if (dir === "down" && !cell.walls.bottom) player.r++;
  if (dir === "left" && !cell.walls.left) player.c--;
  if (dir === "right" && !cell.walls.right) player.c++;

  moves++;
  updateStats();
  drawMaze();
  checkWin();
}

function checkWin() {
  if (player.r === rows - 1 && player.c === cols - 1) {
    gameActive = false;
    clearInterval(timerInterval);
    statusDisplay.textContent = "🎉 You Win!";
  }
}

function resetPlayer() {
  player = { r: 0, c: 0 };
  moves = 0;
  timer = 0;
  clearInterval(timerInterval);
  timerInterval = setInterval(updateTime, 1000);
  gameActive = true;
  updateStats();
  drawMaze();
}
function updateStats() {
  moveDisplay.textContent = moves;
  statusDisplay.textContent = gameActive ? "Playing" : "Paused";
}

function updateTime() {
  timer++;
  let min = String(Math.floor(timer / 60)).padStart(2, "0");
  let sec = String(timer % 60).padStart(2, "0");
  timeDisplay.textContent = `${min}:${sec}`;
}
function autoSolve() {
  if (!gameActive) return;

  let queue = [[0, 0]];
  let visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  let parent = {};

  visited[0][0] = true;

  while (queue.length) {
    let [r, c] = queue.shift();

    if (r === rows - 1 && c === cols - 1) {
      drawPath(parent);
      return;
    }

    let cell = grid[r][c];
    let dirs = [
      ["up", r - 1, c, !cell.walls.top],
      ["down", r + 1, c, !cell.walls.bottom],
      ["left", r, c - 1, !cell.walls.left],
      ["right", r, c + 1, !cell.walls.right],
    ];

    for (let [dir, nr, nc, open] of dirs) {
      if (open && nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc]) {
        visited[nr][nc] = true;
        parent[`${nr},${nc}`] = [r, c];
        queue.push([nr, nc]);
      }
    }
  }
}

function drawPath(parent) {
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  ctx.beginPath();

  let r = rows - 1, c = cols - 1;
  ctx.moveTo(c * cellSize + cellSize / 2, r * cellSize + cellSize / 2);

  while (!(r === 0 && c === 0)) {
    [r, c] = parent[`${r},${c}`];
    ctx.lineTo(c * cellSize + cellSize / 2, r * cellSize + cellSize / 2);
  }

  ctx.stroke();
}
newMazeBtn.addEventListener("click", startGame);
resetBtn.addEventListener("click", resetPlayer);
solveBtn.addEventListener("click", autoSolve);

document.addEventListener("keydown", (e) => {
  if (["ArrowUp", "w", "W"].includes(e.key)) movePlayer("up");
  if (["ArrowDown", "s", "S"].includes(e.key)) movePlayer("down");
  if (["ArrowLeft", "a", "A"].includes(e.key)) movePlayer("left");
  if (["ArrowRight", "d", "D"].includes(e.key)) movePlayer("right");
});

padButtons.forEach(btn => {
  btn.addEventListener("click", () => movePlayer(btn.dataset.dir));
});
startGame();