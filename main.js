/* main.js
   متطلبات: vendor/chess.min.js (نسخة محلية من chess.js).
   AI: minimax + alpha-beta. المستويات: easy (عشوائي), medium depth=3, hard depth=6.
*/

const ownerEl = document.getElementById('owner');
ownerEl.textContent = 'Youssef Mohamed Fathy';
document.getElementById('year').textContent = new Date().getFullYear();

const boardContainer = document.getElementById('board3d');
const statusEl = document.getElementById('status');
const movesLogEl = document.getElementById('movesLog');
const toggleSoundBtn = document.getElementById('toggleSound');

let soundOn = true;
toggleSoundBtn.onclick = ()=> { soundOn = !soundOn; toggleSoundBtn.textContent = soundOn? 'إيقاف' : 'تشغيل'; };

// Load sounds (place in public/sounds/)
const soundMove = new Audio('sounds/move.mp3');
const soundCapture = new Audio('sounds/capture.mp3');
const soundGameOver = new Audio('sounds/gameover.mp3');

function playSound(s){ if(!soundOn) return; try{ s.currentTime=0; s.play(); }catch(e){} }

// ensure chess.js present
if (typeof Chess === 'undefined'){
  alert('خطأ: لم يتم العثور على chess.min.js داخل /vendor/. ضع ملف chess.min.js محلياً ثم أعد تحميل الصفحة.');
}

let game = typeof Chess !== 'undefined' ? new Chess() : null;
if (!game) {
  // minimal fallback to avoid throwing errors; user should add chess.min.js
  game = {
    _fen: 'start',
    fen(){ return this._fen; },
    history(){ return []; },
    board(){ return Array(8).fill(null).map(()=>Array(8).fill(null)); },
    get(){ return null; },
    moves(){ return []; },
    move(){ return null; },
    undo(){ return null; },
    reset(){ this._fen='start'; },
    in_check(){ return false; },
    in_checkmate(){ return false; },
    game_over(){ return false; }
  };
}

let boardEl = null;
let selectedSquare = null;
let aiThinking = false;
let aiEnabled = false;
let aiLevel = 'medium';
let aiDepthByLevel = { easy:1, medium:3, hard:6 };

// render board DOM
function buildBoard(){
  boardContainer.innerHTML = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'board';
  boardEl = wrapper;
  const files = ['h','g','f','e','d','c','b','a'];
  const ranks = [8,7,6,5,4,3,2,1];
  let dark = true;
  for (let r of ranks){
    for (let f of files){
      const sq = f + r;
      const sqEl = document.createElement('div');
      sqEl.className = 'square ' + (dark? 'dark':'light');
      sqEl.dataset.square = sq;
      sqEl.addEventListener('click', onSquareClick);
      wrapper.appendChild(sqEl);
      dark = !dark;
    }
    dark = !dark;
  }
  boardContainer.appendChild(wrapper);
  renderPieces();
}

// render pieces based on game.fen()
function renderPieces(){
  movesLogEl.value = (game && game.history) ? game.history({ verbose: true }).map(m => m.san).join(' ') : '';
  document.querySelectorAll('.square').forEach(s => s.innerHTML = '');
  if (!game || !game.fen) return;
  const boardObj = fenToObject(game.fen());
  document.querySelectorAll('.square').forEach(s => {
    const sq = s.dataset.square;
    if (boardObj[sq]){
      const piece = document.createElement('div');
      piece.className = 'piece';
      piece.textContent = pieceToUnicode(boardObj[sq]);
      s.appendChild(piece);
    }
  });
  statusEl.textContent = (game && game.in_checkmate && game.in_checkmate()) ? 'كش مات' : (game && game.in_check && game.in_check() ? 'كش' : 'دور: ' + (game && game.turn && game.turn() === 'w' ? 'الأبيض' : 'الأسود'));
}

// helper: convert FEN to map
function fenToObject(fen){
  const map = {};
  if (!fen) return map;
  const rows = fen.split(' ')[0].split('/');
  const files = ['a','b','c','d','e','f','g','h'];
  for (let i=0;i<8;i++){
    let row = rows[i], fileIdx=0, rank = 8 - i;
    for (const ch of row){
      if (/\d/.test(ch)) fileIdx += parseInt(ch,10);
      else {
        const sq = files[fileIdx] + rank;
        map[sq] = ch;
        fileIdx++;
      }
    }
  }
  return map;
}

function pieceToUnicode(ch){
  const map = {'K':'♔','Q':'♕','R':'♖','B':'♗','N':'♘','P':'♙','k':'♚','q':'♛','r':'♜','b':'♝','n':'♞','p':'♟'};
  return map[ch] || '';
}

// click handler: pass & play and AI moves integrated
function onSquareClick(e){
  if (aiThinking) return;
  const sq = e.currentTarget.dataset.square;
  if (!selectedSquare){
    const piece = game.get ? game.get(sq) : null;
    if (!piece) return;
    selectedSquare = sq;
    highlightSquare(sq);
    return;
  }
  if (selectedSquare === sq){ selectedSquare = null; renderPieces(); return; }
  const move = { from: selectedSquare, to: sq, promotion: 'q' };
  const result = game.move ? game.move(move) : null;
  if (result){
    playSound(result.captured ? soundCapture : soundMove);
    renderPieces();
    selectedSquare = null;
    if (aiEnabled && !game.game_over && game.turn && game.turn() === aiColor()) {
      setTimeout(()=> runAiMove(), 200);
    }
    if (game.game_over && game.game_over()) {
      playSound(soundGameOver);
      statusEl.textContent = game.in_checkmate && game.in_checkmate() ? 'انتهت: كش مات' : 'انتهت: تعادل';
    }
  } else {
    selectedSquare = null;
    renderPieces();
  }
}

// highlight square
function highlightSquare(sq){
  document.querySelectorAll('.square').forEach(s => s.classList.remove('highlight'));
  const el = document.querySelector(`.square[data-square="${sq}"]`);
  if (el) el.classList.add('highlight');
}

// Undo and reset
document.getElementById('undoBtn').addEventListener('click', ()=>{
  if (aiThinking) return;
  if (game && game.undo) game.undo();
  renderPieces();
});
document.getElementById('resetBtn').addEventListener('click', ()=>{
  if (aiThinking) return;
  if (game && game.reset) game.reset();
  renderPieces();
  statusEl.textContent = 'أعيدت اللعبة';
});

// AI logic
let aiColor = 'b'; // engine plays black by default
function aiColor(){ return aiColor; }

function setAi(enabled, level){
  aiEnabled = enabled;
  aiLevel = level;
  aiColor = 'b';
}

// main AI runner
async function runAiMove(){
  if (!aiEnabled) return;
  aiThinking = true;
  statusEl.textContent = 'المحرك يفكر...';
  const level = aiLevel;
  if (level === 'easy'){
    const moves = game.moves();
    if (moves.length === 0) { aiThinking=false; return; }
    const pick = moves[Math.floor(Math.random()*moves.length)];
    game.move(pick);
    playSound(soundMove);
    renderPieces();
    aiThinking=false;
    if (game.game_over()) { playSound(soundGameOver); }
    return;
  }
  const depth = aiDepthByLevel[level] || 3;
  const best = minimaxRoot(depth, true);
  if (best && best.move){
    try {
      game.move(best.move);
      playSound(best.captured ? soundCapture : soundMove);
      renderPieces();
      if (game.game_over()) playSound(soundGameOver);
    } catch(e){}
  }
  aiThinking=false;
}

// evaluation function: material + simple mobility
function evaluateBoard(chessInstance){
  const wp = getMaterial(chessInstance, 'w');
  const bp = getMaterial(chessInstance, 'b');
  const score = wp - bp;
  return score;
}
function getMaterial(chessInstance, color){
  const board = chessInstance.board();
  let total = 0;
  for (let r=0;r<8;r++){
    for (let c=0;c<8;c++){
      const p = board[r][c];
      if (p && p.color === color){
        total += pieceValue(p.type);
      }
    }
  }
  return total;
}
function pieceValue(t){
  switch(t){
    case 'p': return 100;
    case 'n': return 320;
    case 'b': return 330;
    case 'r': return 500;
    case 'q': return 900;
    case 'k': return 20000;
  }
  return 0;
}

// minimax root
function minimaxRoot(depth, isMaximisingPlayer){
  const moves = game.moves({ verbose: true });
  let bestMove = null;
  let bestValue = -Infinity;
  for (let i=0;i<moves.length;i++){
    const mv = moves[i];
    game.move(mv.san ? mv.san : { from: mv.from, to: mv.to, promotion: mv.promotion });
    const value = minimax(depth - 1, -Infinity, Infinity, !isMaximisingPlayer);
    game.undo();
    if (value > bestValue){
      bestValue = value;
      bestMove = mv;
    }
  }
  return { move: bestMove ? (bestMove.san ? bestMove.san : { from: bestMove.from, to: bestMove.to, promotion: bestMove.promotion }) : null, score: bestValue };
}

function minimax(depth, alpha, beta, isMaximisingPlayer){
  if (depth === 0 || (game && game.game_over && game.game_over())){
    const val = evaluateBoard(game);
    return isMaximisingPlayer ? val : -val;
  }
  const moves = game.moves({ verbose: true });
  if (isMaximisingPlayer){
    let maxEval = -Infinity;
    for (let i=0;i<moves.length;i++){
      const mv = moves[i];
      game.move(mv.san ? mv.san : { from: mv.from, to: mv.to, promotion: mv.promotion });
      const evalv = minimax(depth-1, alpha, beta, false);
      game.undo();
      if (evalv > maxEval) maxEval = evalv;
      if (evalv > alpha) alpha = evalv;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (let i=0;i<moves.length;i++){
      const mv = moves[i];
      game.move(mv.san ? mv.san : { from: mv.from, to: mv.to, promotion: mv.promotion });
      const evalv = minimax(depth-1, alpha, beta, true);
      game.undo();
      if (evalv < minEval) minEval = evalv;
      if (evalv < beta) beta = evalv;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

// UI start button handling
document.getElementById('startBtn').addEventListener('click', ()=>{
  const mode = document.getElementById('mode').value;
  const level = document.getElementById('aiLevel').value;
  if (mode === 'ai'){
    setAi(true, level);
  } else {
    setAi(false, level);
  }
  if (game && game.reset) game.reset();
  renderPieces();
  statusEl.textContent = 'بدأت اللعبة — ' + (aiEnabled ? 'ضد الكمبيوتر ('+level+')' : 'لعب محلي');
  if (aiEnabled && game.turn && game.turn() === aiColor()) setTimeout(()=> runAiMove(), 300);
});

// initial build
buildBoard();
renderPieces();

// Service Worker registration for offline
if ('serviceWorker' in navigator){
  navigator.serviceWorker.register('sw.js').then(()=> {
    console.log('SW مسجل');
  }).catch(()=> console.log('فشل تسجيل SW'));
}
