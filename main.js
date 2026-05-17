var GRID_SIZE     = 10;  
var MEMORIZE_TIME = 10;  
var MOVE_TIME     = 20;  
var MAX_LIVES     = 5;   

var walls  = [];          
var startRow, startCol;   
var finishRow, finishCol; 
var playerRow, playerCol; 
var stageNumber = 1;
var lives       = MAX_LIVES;
var username    = '';
var gameState   = 'welcome'; 
var canMove     = false;

var timeLeft      = 0;
var timerInterval = null;

var hintUsed = false;
var hintTimer = null;

var savedWalls = [];
var savedStart, savedFinish;

function init() {

  document.getElementById('nameInput').oninput = function () {
    document.getElementById('playBtn').disabled = this.value.trim() === '';
  };
  document.getElementById('playBtn').onclick   = startGame;
  document.getElementById('instrBtn').onclick  = function () { showModal('modalInstr'); };
  document.getElementById('leadBtn').onclick   = function () {
    refreshLeaderboard();
    showModal('modalLead');
  };

  document.getElementById('hintBtn').onclick = useHint;
  document.getElementById('saveBtn').onclick = saveScore;

  document.querySelectorAll('.closeBtn').forEach(function (btn) {
    btn.onclick = function () {
      hideModal(this.getAttribute('data-close'));
    };
  });

  document.querySelectorAll('.modal').forEach(function (modal) {
    modal.onclick = function (e) {
      if (e.target === this) {
        hideModal(this.id);
        if (this.id === 'modalOver') goToWelcome();
      }
    };
  });

  document.onkeydown = function (e) {
    if (!canMove) return;
    var arah = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (arah[e.key]) {
      e.preventDefault();
      movePlayer(arah[e.key]);
    }
  };
}

function showModal(id) { document.getElementById(id).style.display = 'flex'; }
function hideModal(id) { document.getElementById(id).style.display = 'none'; }

function goToWelcome() {
  document.getElementById('game').style.display    = 'none';
  document.getElementById('welcome').style.display = 'block';
  gameState = 'welcome';
  clearInterval(timerInterval);
}
function startGame() {
  username = document.getElementById('nameInput').value.trim();
  if (!username) return;

  stageNumber = 1;
  lives       = MAX_LIVES;

  document.getElementById('welcome').style.display    = 'none';
  document.getElementById('game').style.display       = 'flex';
  document.getElementById('barName').textContent      = 'Pemain: ' + username;

  mulaiStage();
}

function mulaiStage() {
  buatLabirin();
  simpanSalinanlabirin();
  renderGrid();
  startMemorizing();
}

function simpanSalinanlabirin() {
  savedWalls = walls.map(function (baris) { return baris.slice(); });
  savedStart  = { row: startRow, col: startCol };
  savedFinish = { row: finishRow, col: finishCol };
}

function restartStage() {
  walls    = savedWalls.map(function (baris) { return baris.slice(); });
  startRow = savedStart.row;  startCol = savedStart.col;
  finishRow = savedFinish.row; finishCol = savedFinish.col;
  renderGrid();
  startMemorizing();
}

function buatLabirin() {
  startRow  = Math.floor(Math.random() * GRID_SIZE);  startCol  = 0;
  finishRow = Math.floor(Math.random() * GRID_SIZE);  finishCol = GRID_SIZE - 1;

  walls = [];
  for (var r = 0; r < GRID_SIZE; r++) {
    walls[r] = [];
    for (var c = 0; c < GRID_SIZE; c++) walls[r][c] = false;
  }

  var jumlah = 6 + Math.floor(Math.random() * 4);
  for (var i = 0; i < jumlah; i++) pasangDinding();

  pastikanAdaJalur();
}

function adalaStartAtauFinish(r, c) {
  return (r === startRow && c === startCol) || (r === finishRow && c === finishCol);
}

function pasangDinding() {
  var r    = Math.floor(Math.random() * GRID_SIZE);
  var c    = Math.floor(Math.random() * GRID_SIZE);
  if (adalaStartAtauFinish(r, c)) return;

  var tipe    = Math.floor(Math.random() * 4);
  var panjang = 2 + Math.floor(Math.random() * 3);

  if (tipe === 0) {
    for (var i = 0; i < panjang && c + i < GRID_SIZE; i++) {
      if (!adalaStartAtauFinish(r, c + i)) walls[r][c + i] = true; else break;
    }
  } else if (tipe === 1) {
    for (var i = 0; i < panjang && r + i < GRID_SIZE; i++) {
      if (!adalaStartAtauFinish(r + i, c)) walls[r + i][c] = true; else break;
    }
  } else if (tipe === 2) {
    for (var i = 0; i < 2 && c + i < GRID_SIZE; i++) {
      if (!adalaStartAtauFinish(r, c + i)) walls[r][c + i] = true;
    }
    for (var i = 1; i < 3 && r + i < GRID_SIZE; i++) {
      if (!adalaStartAtauFinish(r + i, c)) walls[r + i][c] = true;
    }
  } else {
    for (var dr = 0; dr < 2; dr++) {
      for (var dc = 0; dc < 2; dc++) {
        if (r + dr < GRID_SIZE && c + dc < GRID_SIZE && !adalaStartAtauFinish(r + dr, c + dc)) {
          walls[r + dr][c + dc] = true;
        }
      }
    }
  }
}

function bfs(startR, startC) {
  var visited = walls.map(function (baris) { return baris.map(function () { return false; }); });

  var antrian = [{ r: startR, c: startC }];
  visited[startR][startC] = true;
  var arah = [[-1,0],[1,0],[0,-1],[0,1]];
  var i = 0;

  while (i < antrian.length) {
    var sekarang = antrian[i++];
    arah.forEach(function (d) {
      var nr = sekarang.r + d[0];
      var nc = sekarang.c + d[1];
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE
          && !visited[nr][nc] && !walls[nr][nc]) {
        visited[nr][nc] = true;
        antrian.push({ r: nr, c: nc });
      }
    });
  }
  return visited;
}

function pastikanAdaJalur() {
  var bisa = bfs(startRow, startCol);

  while (!bisa[finishRow][finishCol]) {
    var kandidat = [];
    var arah = [[-1,0],[1,0],[0,-1],[0,1]];

    for (var r = 0; r < GRID_SIZE; r++) {
      for (var c = 0; c < GRID_SIZE; c++) {
        if (!walls[r][c]) continue;
        var dekat = arah.some(function (d) {
          var nr = r + d[0], nc = c + d[1];
          return nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && bisa[nr][nc];
        });
        if (dekat) kandidat.push({ r: r, c: c });
      }
    }

    if (kandidat.length > 0) {
      var pilihan = kandidat[Math.floor(Math.random() * kandidat.length)];
      walls[pilihan.r][pilihan.c] = false;
    } else {
      for (var r = 0; r < GRID_SIZE; r++)
        for (var c = 0; c < GRID_SIZE; c++) walls[r][c] = false;
      break;
    }
    bisa = bfs(startRow, startCol);
  }
}

function renderGrid() {
  var grid = document.getElementById('grid');
  grid.innerHTML = '';

  for (var r = 0; r < GRID_SIZE; r++) {
    for (var c = 0; c < GRID_SIZE; c++) {
      var sel = document.createElement('div');
      sel.className = 'cell';
      sel.id = 'cell_' + r + '_' + c;

      if (r === startRow && c === startCol)   sel.classList.add('start');
      else if (r === finishRow && c === finishCol) sel.classList.add('finish');
      else if (walls[r][c])                   sel.classList.add('wall');

      grid.appendChild(sel);
    }
  }

  playerRow = startRow;
  playerCol = startCol;
  updatePosisiPemain();
}
function tampilkanDinding(terlihat) {
  for (var r = 0; r < GRID_SIZE; r++) {
    for (var c = 0; c < GRID_SIZE; c++) {
      if (!walls[r][c]) continue;
      var sel = document.getElementById('cell_' + r + '_' + c);
      if (terlihat) {
        sel.classList.replace('hidden', 'wall') || sel.classList.add('wall');
      } else {
        sel.classList.replace('wall', 'hidden') || sel.classList.add('hidden');
      }
    }
  }
}

function updatePosisiPemain() {
  var pawn = document.getElementById('pawn');
  pawn.style.left = (playerCol * 48 + 5) + 'px';
  pawn.style.top  = (playerRow * 48 + 5) + 'px';
}

function updateTampilNyawa() {
  var teks = '';
  for (var i = 0; i < lives; i++)       teks += '♥';
  for (var i = lives; i < MAX_LIVES; i++) teks += '♡';
  document.getElementById('barLives').textContent = teks;
}

function startMemorizing() {
  gameState = 'memorizing';
  canMove   = false;
  hintUsed  = false;
  clearTimeout(hintTimer);

  document.getElementById('barPhase').textContent = 'HAFAL';
  document.getElementById('barStage').textContent = stageNumber;
  document.getElementById('hintBtn').disabled     = true;
  updateTampilNyawa();

  tampilkanDinding(true); 

  jalankanTimer(MEMORIZE_TIME, startMoving);
}

function startMoving() {
  gameState = 'moving';
  canMove   = true;

  document.getElementById('barPhase').textContent = 'GERAK!';
  document.getElementById('hintBtn').disabled     = false;

  tampilkanDinding(false);
  jalankanTimer(MOVE_TIME, function () {
    canMove = false;
    alert('Waktu habis!');
    kurangiNyawa();
  });
}

function jalankanTimer(detik, selesai) {
  clearInterval(timerInterval);
  timeLeft = detik;
  document.getElementById('barTime').textContent = timeLeft;

  timerInterval = setInterval(function () {
    timeLeft--;
    document.getElementById('barTime').textContent = timeLeft;
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      selesai();
    }
  }, 1000);
}

function movePlayer(arah) {
  if (!canMove) return;

  var r = playerRow, c = playerCol;
  if (arah === 'up')    r--;
  if (arah === 'down')  r++;
  if (arah === 'left')  c--;
  if (arah === 'right') c++;

  if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return;

  if (walls[r][c]) {
    canMove = false;
    clearInterval(timerInterval);
    alert('Nabrak dinding!');
    kurangiNyawa();
    return;
  }

  playerRow = r;
  playerCol = c;
  updatePosisiPemain();
  if (playerRow === finishRow && playerCol === finishCol) {
    canMove = false;
    clearInterval(timerInterval);
    alert('Stage ' + stageNumber + ' selesai!');
    stageNumber++;
    mulaiStage();
  }
}

function kurangiNyawa() {
  lives--;
  updateTampilNyawa();

  if (lives <= 0) {
    gameOver();
  } else {
    restartStage();
  }
}

function gameOver() {
  gameState = 'gameover';
  canMove   = false;
  clearInterval(timerInterval);
  clearTimeout(hintTimer);

  document.getElementById('overName').textContent  = username;
  document.getElementById('overStage').textContent = stageNumber;
  document.getElementById('game').style.display    = 'none';
  showModal('modalOver');
}

function useHint() {
  if (hintUsed || gameState !== 'moving') return;
  hintUsed = true;
  document.getElementById('hintBtn').disabled = true;

  tampilkanDinding(true);
  hintTimer = setTimeout(function () {
    tampilkanDinding(false);
  }, 1000);
}

function saveScore() {
  var skorLama = JSON.parse(localStorage.getItem('blindmaze_scores') || '[]');
  skorLama.push({ username: username, stage: stageNumber });
  skorLama.sort(function (a, b) { return b.stage - a.stage; });
  localStorage.setItem('blindmaze_scores', JSON.stringify(skorLama));

  hideModal('modalOver');
  refreshLeaderboard();
  showModal('modalLead');
  goToWelcome();
}

function refreshLeaderboard() {
  var skorLama = JSON.parse(localStorage.getItem('blindmaze_scores') || '[]');
  skorLama.sort(function (a, b) { return b.stage - a.stage; });

  var tbody = document.getElementById('leadBody');
  tbody.innerHTML = '';

  var kosong = document.getElementById('leadEmpty');
  if (skorLama.length === 0) {
    kosong.style.display = 'block';
    return;
  }
  kosong.style.display = 'none';

  skorLama.forEach(function (skor, index) {
    var baris = document.createElement('tr');
    baris.innerHTML = '<td>' + (index + 1) + '</td>'
                    + '<td>' + escapeHtml(skor.username) + '</td>'
                    + '<td>' + skor.stage + '</td>';
    tbody.appendChild(baris);
  });
}

function escapeHtml(teks) {
  var div = document.createElement('div');
  div.textContent = teks;
  return div.innerHTML;
}

init();
