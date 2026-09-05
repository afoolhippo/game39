const SIZE = 5;

const EMPTY = 0;
const HIPPO = 1;
const TURTLE = 2;
const ROCK = 9;

const ROCK_COUNT = 2;

const GAME_ID = "game39";
const GAME_TITLE = "カバ島";
const GAME_URL = "https://afoolhippo.github.io/game39/";
const ARCADE_URL = "https://afoolhippo.github.io/home/?skipTitle=1";

let board = [];
let playerTurn = false;
let gameOver = false;
let firstPlayer = HIPPO;
let resultData = null;
let diceTimer = null;
let cpuTimer = null;
let resultTimer = null;
let buttonTimer = null;

let audioCtx = null;

const titleScreen = document.getElementById("titleScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");

const startBtn = document.getElementById("startBtn");
const backTitleBtn = document.getElementById("backTitleBtn");

const boardEl = document.getElementById("board");
const messageEl = document.getElementById("message");
const turnText = document.getElementById("turnText");
const scoreText = document.getElementById("scoreText");

const dicePanel = document.getElementById("dicePanel");
const hippoDice = document.getElementById("hippoDice");
const turtleDice = document.getElementById("turtleDice");
const diceResult = document.getElementById("diceResult");

const resultTitle = document.getElementById("resultTitle");
const resultImage = document.getElementById("resultImage");
const rankTitle = document.getElementById("rankTitle");
const resultScore = document.getElementById("resultScore");
const resultComment = document.getElementById("resultComment");

const resultButtons = document.getElementById("resultButtons");
const shareButton = document.getElementById("shareButton");
const retryButton = document.getElementById("retryButton");
const arcadeButton = document.getElementById("arcadeButton");

const bgm = document.getElementById("bgm");

startBtn.addEventListener("click", startGame);
backTitleBtn.addEventListener("click", showTitle);
shareButton.addEventListener("click", shareResult);
retryButton.addEventListener("click", showTitle);
arcadeButton.addEventListener("click", () => {
  stopBgm();
  location.href = ARCADE_URL;
});

function showScreen(screen){
  titleScreen.classList.remove("active");
  gameScreen.classList.remove("active");
  resultScreen.classList.remove("active");
  screen.classList.add("active");
}

function clearTimers(){
  if(diceTimer){
    clearInterval(diceTimer);
    diceTimer = null;
  }

  if(cpuTimer){
    clearTimeout(cpuTimer);
    cpuTimer = null;
  }

  if(resultTimer){
    clearTimeout(resultTimer);
    resultTimer = null;
  }

  if(buttonTimer){
    clearTimeout(buttonTimer);
    buttonTimer = null;
  }
}

function showTitle(){
  clearTimers();
  stopBgm();

  gameOver = true;
  playerTurn = false;

  resultButtons.classList.add("hidden");
  dicePanel.classList.add("hidden");

  showScreen(titleScreen);
}

function startGame(){
  clearTimers();

  board = Array(SIZE * SIZE).fill(EMPTY);
  playerTurn = false;
  gameOver = false;
  resultData = null;

  resultButtons.classList.add("hidden");

  placeRocks();

  showScreen(gameScreen);
  renderBoard();

  startBgm();
  runFirstPlayerDice();
}

/* =====================
   BGM
===================== */

function startBgm(){
  if(!bgm) return;

  bgm.currentTime = 0;
  bgm.volume = 0.35;

  const promise = bgm.play();

  if(promise && typeof promise.catch === "function"){
    promise.catch(() => {});
  }
}

function stopBgm(){
  if(!bgm) return;

  bgm.pause();
  bgm.currentTime = 0;
}

/* =====================
   Web Audio API SE
===================== */

function getAudioContext(){
  if(!audioCtx){
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }

  if(audioCtx.state === "suspended"){
    audioCtx.resume();
  }

  return audioCtx;
}

function playTone(freq, startTime, duration, type = "square", volume = 0.06){
  const ctx = getAudioContext();

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    startTime + duration
  );

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration);
}

function playPlaceSE(type){
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  if(type === HIPPO){
    playTone(220, now, 0.08, "square", 0.06);
    playTone(330, now + 0.025, 0.07, "square", 0.04);
  }else{
    playTone(260, now, 0.08, "square", 0.06);
    playTone(390, now + 0.025, 0.07, "square", 0.04);
  }
}

function playWinSE(){
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  playTone(392, now, 0.13, "square", 0.065);
  playTone(523, now + 0.13, 0.13, "square", 0.065);
  playTone(659, now + 0.26, 0.25, "square", 0.075);
}

function playLoseSE(){
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  playTone(330, now, 0.16, "square", 0.055);
  playTone(247, now + 0.16, 0.28, "square", 0.055);
}

function playDrawSE(){
  const ctx = getAudioContext();
  const now = ctx.currentTime;

  playTone(330, now, 0.13, "square", 0.055);
  playTone(349, now + 0.14, 0.13, "square", 0.055);
  playTone(330, now + 0.28, 0.18, "square", 0.055);
}

/* =====================
   先攻決め
===================== */

function runFirstPlayerDice(){
  playerTurn = false;

  dicePanel.classList.remove("hidden");
  diceResult.textContent = "";

  turnText.textContent = "先攻決め";
  messageEl.textContent = "サイコロで先攻を決めよう！";

  let ticks = 0;

  diceTimer = setInterval(() => {
    hippoDice.textContent = randomDice();
    turtleDice.textContent = randomDice();

    ticks++;

    if(ticks >= 9){
      clearInterval(diceTimer);
      diceTimer = null;

      decideFirstPlayer();
    }
  }, 90);
}

function decideFirstPlayer(){
  let hippoRoll;
  let turtleRoll;

  do{
    hippoRoll = randomDice();
    turtleRoll = randomDice();
  }while(hippoRoll === turtleRoll);

  hippoDice.textContent = hippoRoll;
  turtleDice.textContent = turtleRoll;

  firstPlayer = hippoRoll > turtleRoll ? HIPPO : TURTLE;

  if(firstPlayer === HIPPO){
    diceResult.textContent = "カバ先攻！";
    messageEl.textContent = "カバ先攻！島を置こう！";
  }else{
    diceResult.textContent = "カメ先攻！";
    messageEl.textContent = "カメ先攻！最初の島を置きます";
  }

  setTimeout(() => {
    if(gameOver) return;

    dicePanel.classList.add("hidden");

    if(firstPlayer === HIPPO){
      playerTurn = true;
      updateStatus("カバの番！島を置こう！");
    }else{
      playerTurn = false;
      updateStatus("カメ先攻！考え中…");

      cpuTimer = setTimeout(() => {
        cpuMove();
      }, 500);
    }
  }, 900);
}

function randomDice(){
  return Math.floor(Math.random() * 6) + 1;
}

/* =====================
   岩
===================== */

function placeRocks(){
  const candidates = [];

  for(let i = 0; i < SIZE * SIZE; i++){
    candidates.push(i);
  }

  shuffle(candidates);

  let placed = 0;

  for(const index of candidates){
    if(placed >= ROCK_COUNT) break;

    board[index] = ROCK;

    if(isRockLayoutOkay()){
      placed++;
    }else{
      board[index] = EMPTY;
    }
  }

  // 念のため不足時は残りの空きへ配置
  if(placed < ROCK_COUNT){
    const remaining = getEmptyCells();

    while(placed < ROCK_COUNT && remaining.length){
      const index = remaining.splice(
        Math.floor(Math.random() * remaining.length),
        1
      )[0];

      board[index] = ROCK;
      placed++;
    }
  }
}

function isRockLayoutOkay(){
  const rocks = board
    .map((v, i) => v === ROCK ? i : null)
    .filter(v => v !== null);

  if(rocks.length <= 1) return true;

  for(let i = 0; i < rocks.length; i++){
    for(let j = i + 1; j < rocks.length; j++){
      if(getNeighbors(rocks[i]).includes(rocks[j])){
        return false;
      }
    }
  }

  return true;
}

/* =====================
   盤面描画
===================== */

function renderBoard(highlight = null){
  boardEl.innerHTML = "";

  board.forEach((value, index) => {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.type = "button";

    if(value === ROCK){
      cell.classList.add("rock");
      cell.disabled = true;
    }

    if(highlight){
      if(highlight.hippo.includes(index)){
        cell.classList.add("hippo-best");
      }

      if(highlight.turtle.includes(index)){
        cell.classList.add("turtle-best");
      }
    }

    if(value === HIPPO){
      const img = document.createElement("img");
      img.src = "hippo.png";
      img.alt = "カバ島";
      cell.appendChild(img);
      cell.disabled = true;
    }

    if(value === TURTLE){
      const img = document.createElement("img");
      img.src = "turtle.png";
      img.alt = "カメ島";
      cell.appendChild(img);
      cell.disabled = true;
    }

    if(value === EMPTY && !gameOver){
      cell.addEventListener("click", () => playerMove(index));
    }

    boardEl.appendChild(cell);
  });
}

/* =====================
   カバの手
===================== */

function playerMove(index){
  if(gameOver) return;
  if(!playerTurn) return;
  if(board[index] !== EMPTY) return;

  board[index] = HIPPO;
  playerTurn = false;

  playPlaceSE(HIPPO);
  renderBoard();

  const hippoIsland = getBestIsland(HIPPO);
  updateStatus(`カバ島サイズ ${hippoIsland.size}！`);

  if(isBoardFull()){
    resultTimer = setTimeout(endGame, 650);
    return;
  }

  cpuTimer = setTimeout(cpuMove, 500);
}

/* =====================
   カメCPU
===================== */

function cpuMove(){
  if(gameOver) return;

  const empties = getEmptyCells();

  if(empties.length === 0){
    endGame();
    return;
  }

  const move = chooseStrongCpuMove();

  if(move === null || move === undefined){
    endGame();
    return;
  }

  board[move] = TURTLE;

  playPlaceSE(TURTLE);
  renderBoard();

  const turtleIsland = getBestIsland(TURTLE);
  updateStatus(`カメ島サイズ ${turtleIsland.size}！`);

  if(isBoardFull()){
    resultTimer = setTimeout(endGame, 650);
    return;
  }

  cpuTimer = setTimeout(() => {
    if(gameOver) return;

    playerTurn = true;
    updateStatus("カバの番！次の島を置こう！");
  }, 420);
}

function chooseStrongCpuMove(){
  const empties = getEmptyCells();

  if(empties.length === 0) return null;

  let bestMove = empties[0];
  let bestScore = -Infinity;

  for(const index of empties){
    let score = 0;
    const beforeTurtle = getBestIsland(TURTLE).size;
    const beforeHippo = getBestIsland(HIPPO).size;

    // カメ自身が置いた場合
    board[index] = TURTLE;

    const turtleBest = getBestIsland(TURTLE);
    const turtleNeighbors = countNeighborType(index, TURTLE);
    const turtleBridge = countAdjacentGroups(index, TURTLE);

    score += turtleBest.size * 105;
    score += (turtleBest.size - beforeTurtle) * 75;
    score += turtleNeighbors * 38;
    score += turtleBridge * 55;
    score += centerBonus(index);

    // 次のカバの最善候補を読む
    const hippoThreat = estimateHippoBestReply();
    score -= hippoThreat * 34;

    board[index] = EMPTY;

    // そのマスをカバに取られた場合の危険度
    board[index] = HIPPO;

    const hippoBestIf = getBestIsland(HIPPO);
    const hippoNeighbors = countNeighborType(index, HIPPO);
    const hippoBridge = countAdjacentGroups(index, HIPPO);

    score += hippoBestIf.size * 74;
    score += (hippoBestIf.size - beforeHippo) * 95;
    score += hippoNeighbors * 28;
    score += hippoBridge * 60;

    board[index] = EMPTY;

    // 終盤は実際の最大島差をより重視
    if(empties.length <= 9){
      board[index] = TURTLE;
      score += evaluatePosition() * 120;
      board[index] = EMPTY;
    }

    // 完全固定になりすぎない程度の微小乱数
    score += Math.random() * 2;

    if(score > bestScore){
      bestScore = score;
      bestMove = index;
    }
  }

  return bestMove;
}

function estimateHippoBestReply(){
  const empties = getEmptyCells();

  if(empties.length === 0){
    return getBestIsland(HIPPO).size;
  }

  let bestThreat = 0;

  for(const index of empties){
    board[index] = HIPPO;

    const island = getBestIsland(HIPPO);
    const neighbors = countNeighborType(index, HIPPO);
    const bridge = countAdjacentGroups(index, HIPPO);

    const threat =
      island.size * 2 +
      neighbors +
      bridge * 3;

    bestThreat = Math.max(bestThreat, threat);

    board[index] = EMPTY;
  }

  return bestThreat;
}

function evaluatePosition(){
  const turtle = getBestIsland(TURTLE).size;
  const hippo = getBestIsland(HIPPO).size;

  return turtle - hippo;
}

/* =====================
   島判定
===================== */

function getBestIsland(type){
  const islands = getAllIslands(type);

  if(islands.length === 0){
    return {
      size:0,
      cells:[]
    };
  }

  islands.sort((a, b) => b.size - a.size);
  return islands[0];
}

function getAllIslands(type){
  const visited = Array(SIZE * SIZE).fill(false);
  const islands = [];

  for(let i = 0; i < board.length; i++){
    if(board[i] !== type || visited[i]) continue;

    const cells = [];
    const stack = [i];

    visited[i] = true;

    while(stack.length){
      const current = stack.pop();
      cells.push(current);

      for(const next of getNeighbors(current)){
        if(!visited[next] && board[next] === type){
          visited[next] = true;
          stack.push(next);
        }
      }
    }

    islands.push({
      size:cells.length,
      cells
    });
  }

  return islands;
}

function countAdjacentGroups(index, type){
  const neighbors = getNeighbors(index)
    .filter(n => board[n] === type);

  if(neighbors.length === 0) return 0;

  const groups = [];
  const visited = new Set();

  for(const start of neighbors){
    if(visited.has(start)) continue;

    const stack = [start];
    visited.add(start);
    const group = [];

    while(stack.length){
      const current = stack.pop();
      group.push(current);

      for(const next of getNeighbors(current)){
        if(
          board[next] === type &&
          !visited.has(next) &&
          next !== index
        ){
          visited.add(next);
          stack.push(next);
        }
      }
    }

    groups.push(group);
  }

  return groups.length;
}

function countNeighborType(index, type){
  return getNeighbors(index)
    .filter(n => board[n] === type)
    .length;
}

function getNeighbors(index){
  const x = index % SIZE;
  const y = Math.floor(index / SIZE);

  const neighbors = [];

  if(x > 0) neighbors.push(index - 1);
  if(x < SIZE - 1) neighbors.push(index + 1);
  if(y > 0) neighbors.push(index - SIZE);
  if(y < SIZE - 1) neighbors.push(index + SIZE);

  return neighbors;
}

function centerBonus(index){
  const x = index % SIZE;
  const y = Math.floor(index / SIZE);
  const distance = Math.abs(x - 2) + Math.abs(y - 2);

  if(distance === 0) return 22;
  if(distance === 1) return 15;
  if(distance === 2) return 8;
  return 2;
}

/* =====================
   状態
===================== */

function getEmptyCells(){
  return board
    .map((value, index) => value === EMPTY ? index : null)
    .filter(index => index !== null);
}

function isBoardFull(){
  return !board.includes(EMPTY);
}

function updateStatus(message){
  const hippo = getBestIsland(HIPPO);
  const turtle = getBestIsland(TURTLE);

  messageEl.textContent = message;

  if(gameOver){
    turnText.textContent = "開拓終了！";
  }else{
    turnText.textContent = playerTurn ? "カバの番" : "カメ考え中…";
  }

  scoreText.textContent =
    `カバ ${hippo.size} / カメ ${turtle.size}`;
}

/* =====================
   ゲーム終了
===================== */

function endGame(){
  if(gameOver) return;

  gameOver = true;
  playerTurn = false;

  stopBgm();

  const hippo = getBestIsland(HIPPO);
  const turtle = getBestIsland(TURTLE);

  const highlight = {
    hippo:hippo.cells,
    turtle:turtle.cells
  };

  renderBoard(highlight);

  messageEl.textContent = "最大の島をチェック！";
  turnText.textContent = "開拓終了！";
  scoreText.textContent =
    `カバ ${hippo.size} / カメ ${turtle.size}`;

  if(hippo.size > turtle.size){
    playWinSE();
  }else if(hippo.size < turtle.size){
    playLoseSE();
  }else{
    playDrawSE();
  }

  resultTimer = setTimeout(() => {
    showResult(hippo, turtle);
  }, 1500);
}

function showResult(hippo, turtle){
  let title;
  let image;
  let rank;
  let comment;
  let shareLead;

  if(hippo.size > turtle.size){
    title = "カバ島の勝ち！";
    image = "result_win.png";
    rank = "伝説の島主";
    comment = "でっかいカバ島、完成！島づくり大成功！";
    shareLead = "でっかい島、つくれたぞ！🦛🏝️";
  }else if(hippo.size < turtle.size){
    title = "カメ島の勝ち…";
    image = "result_lose.png";
    rank = "かけだし島主";
    comment = "カメ、なかなか手強い…。次こそ大きな島を！";
    shareLead = "島づくり、むずかしい…🦛🏝️";
  }else{
    title = "引き分け！";
    image = "result_draw.png";
    rank = "いっぱしの島主";
    comment = "まさかの互角！どちらも立派な島ができました。";
    shareLead = "いい島ができました🦛🏝️";
  }

  resultData = {
    hippoSize:hippo.size,
    turtleSize:turtle.size,
    title,
    rank,
    shareLead
  };

  resultTitle.textContent = title;
  resultImage.src = image;
  resultImage.alt = title;
  rankTitle.textContent = rank;

  resultScore.innerHTML =
    `カバ島 ${hippo.size}マス <span class="vs">vs</span> カメ島 ${turtle.size}マス`;

  resultComment.textContent = comment;

  showScreen(resultScreen);
  showResultButtonsLater();
}

function showResultButtonsLater(){
  resultButtons.classList.add("hidden");

  buttonTimer = setTimeout(() => {
    resultButtons.classList.remove("hidden");
  }, 1500);
}

/* =====================
   Xシェア
===================== */

function shareResult(){
  if(!resultData) return;

  const text =
`${resultData.shareLead}

「${resultData.rank}」
カバ島 ${resultData.hippoSize}マス vs カメ島 ${resultData.turtleSize}マス

無料ブラウザゲーム「${GAME_TITLE}」
${GAME_URL}

#カバ島
#カバゲーセン`;

  const shareUrl =
    "https://twitter.com/intent/tweet?text=" +
    encodeURIComponent(text);

  window.open(
    shareUrl,
    "_blank",
    "noopener,noreferrer"
  );
}

/* =====================
   共通
===================== */

function shuffle(array){
  for(let i = array.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}
