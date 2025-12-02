const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game State
// MENU, PLAY, LOSE_ANIM, WIN_ANIM, GAMEOVER, WIN, INTRO, STORY_OPENING
let state = "MENU";
let isPaused = false;
let level = 0;
let lives = 3;
let currentAnomaly = 0;
let hasAnomaly = false;

// Animation Timers for Cutscenes
let animFrame = 0;
let trashY = 320; // Untuk animasi sampah jatuh

// Player
const player = {
  x: 100,
  y: 380,
  w: 30,
  h: 60,
  vx: 0,
  speed: 4,
  dir: 1,
  animTimer: 0,
};

let cameraX = 0;
const worldWidth = 1600;

// Assets
const normalProps = [
  { type: "tree", x: 200, h: 150 },
  { type: "bush", x: 350, h: 40 },
  { type: "lamp", x: 500, h: 180 },
  { type: "tree", x: 700, h: 160 },
  { type: "sign", x: 800, text: "8?" },
  { type: "rock", x: 1000, w: 40 },
  { type: "tree", x: 1200, h: 140 },
  { type: "bush", x: 1350, h: 40 },
];

let currentProps = [];
let keys = {};
let touchDir = 0;

window.addEventListener("keydown", (e) => (keys[e.code] = true));
window.addEventListener("keyup", (e) => (keys[e.code] = false));

function startMove(dir) {
  touchDir = dir === "left" ? -1 : 1;
}
function stopMove() {
  touchDir = 0;
}

// --- LOGIC ---

function resetLevel(allowAnomaly) {
  player.x = 100;
  player.vx = 0;
  player.dir = 1;
  cameraX = 0;
  currentProps = JSON.parse(JSON.stringify(normalProps));
  hasAnomaly = allowAnomaly && Math.random() < 0.5;
  currentAnomaly = 0;

  if (hasAnomaly) {
    const anomalyType = Math.floor(Math.random() * 6) + 1;
    currentAnomaly = anomalyType;
    applyAnomaly(anomalyType);
  }
}

function applyAnomaly(id) {
  switch (id) {
    case 1:
      currentProps[0].yOffset = -100;
      break;
    case 2:
      break; // Red Sky
    case 3:
      currentProps.push({ type: "eye", x: 600, h: 50 });
      break;
    case 4:
      currentProps[1].flip = true;
      break;
    case 5:
      currentProps[4].text = "DIE";
      break;
    case 6:
      break; // Ghost follower
  }
}

function checkExit(direction) {
  let correct = false;
  if (direction === "next") correct = !hasAnomaly;
  else correct = hasAnomaly;

  if (correct) {
    level++;
  } else {
    level = 0;
    lives--;
  }

  updateHUD();

  if (lives <= 0) {
    startLoseAnimation();
  } else if (level >= 7) {
    startWinAnimation();
  } else {
    // Flash screen black
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    resetLevel(true);
  }
}

function update() {
  if (state !== "PLAY") return;
  if (isPaused) return;

  let input = 0;
  if (keys["ArrowRight"] || keys["KeyD"] || touchDir === 1) input = 1;
  if (keys["ArrowLeft"] || keys["KeyA"] || touchDir === -1) input = -1;

  player.vx = input * player.speed;
  player.x += player.vx;

  if (input !== 0) {
    player.animTimer += 0.2;
    player.dir = input;
  } else {
    player.animTimer = 0;
  }

  if (player.x > worldWidth - 50) checkExit("next");
  if (player.x < 0) checkExit("back");
}

function updateHUD() {
  document.getElementById("scoreVal").innerText = level;
  document.getElementById("livesVal").innerText = lives;
}

// --- ANIMATION STATES ---

function startLoseAnimation() {
  state = "LOSE_ANIM";
  animFrame = 0;
  document.getElementById("hud").classList.add("hidden");
  document.getElementById("ingame-menu-btn").style.display = "none";
}

function startWinAnimation() {
  state = "WIN_ANIM";
  animFrame = 0;
  player.x = 100; // Reset pos for cutscene
  document.getElementById("hud").classList.add("hidden");
  document.getElementById("ingame-menu-btn").style.display = "none";
}

// --- DRAWING ---

function draw() {
  if (state === "PLAY") {
    drawGame();
  } else if (state === "STORY_OPENING") { // <--- FASE 1: CERITA ABDUL
    drawStoryOpening();
  } else if (state === "INTRO") {         // <--- FASE 2: GLITCH & MASUK ANOMALI
    drawIntro();
  } else if (state === "LOSE_ANIM") {
    drawLoseScene();
  } else if (state === "WIN_ANIM") {
    drawWinScene();
  } else if (state === "MENU") {
    // Static bg
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

// --- FUNGSI BARU: STORY OPENING ---
function drawStoryOpening() {
    animFrame++;
    
    // Background Cerah (Pagi Hari)
    ctx.fillStyle = "#87CEEB"; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Matahari
    ctx.fillStyle = "#FFD700"; 
    ctx.beginPath();
    ctx.arc(700, 100, 40, 0, Math.PI * 2);
    ctx.fill();

    // Tanah Hijau
    ctx.fillStyle = "#4caf50";
    ctx.fillRect(0, 380, canvas.width, 70);

    // Dekorasi Pohon (Hanya visual)
    drawNormalTree(200);
    drawNormalTree(600);

    // --- LOGIKA ANIMASI ABDUL ---
    // 0 - 150: Abdul jalan masuk
    // 150 - 300: Abdul diam & teks muncul
    // 300 - 400: Abdul buang sampah
    // 400+: Fade out ke intro glitch

    if (animFrame < 150) {
        player.x += 1.5; // Jalan pelan
        drawPlayer(player.x, player.y, 1, animFrame * 0.2, false);
    } else {
        drawPlayer(player.x, player.y, 1, 0, false); // Berhenti
    }

    // Sampah (Kaleng)
    if (animFrame > 280) {
        let canY = 320;
        if (animFrame < 300) canY = 320 + (animFrame - 280) * 3; // Jatuh
        else canY = 380; // Di tanah
        
        ctx.fillStyle = "red";
        ctx.fillRect(player.x + 40, canY, 10, 15);
        ctx.fillStyle = "white";
        ctx.fillRect(player.x + 42, canY + 2, 6, 11);
    }

    // --- TEKS NARASI ---
    ctx.fillStyle = "black";
    ctx.font = '14px "Press Start 2P"';
    ctx.textAlign = "center";
    
    let text = "";
    if (animFrame > 20 && animFrame < 120) {
        text = "INI ABDUL. DIA HOBI HIKING.";
    } else if (animFrame >= 120 && animFrame < 220) {
        text = "TAPI ABDUL PUNYA KEBIASAAN BURUK...";
    } else if (animFrame >= 220 && animFrame < 350) {
        text = "DIA SUKA MERUSAK & BUANG SAMPAH.";
    } else if (animFrame >= 350) {
        text = "HUTAN PUN MULAI MARAH...";
        ctx.fillStyle = "red"; // Teks jadi merah tanda bahaya
    }

    // Shadow teks biar kebaca
    if (text !== "") {
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillRect(100, 50, 600, 40); // Kotak background teks
        ctx.fillStyle = (animFrame >= 350) ? "red" : "black";
        ctx.fillText(text, 400, 80);
    }

    // Transisi ke Glitch Intro
    if (animFrame > 450) {
        ctx.fillStyle = `rgba(0,0,0, ${(animFrame - 450) / 50})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (animFrame > 500) {
        // RESET ke INTRO GLITCH
        state = "INTRO";
        animFrame = 0;
        player.x = -50; 
        player.y = 380;
        player.dir = 1;
    }
}

function drawGame() {
  // Clear
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let targetCamX = player.x - canvas.width / 2;
  if (targetCamX < 0) targetCamX = 0;
  if (targetCamX > worldWidth - canvas.width) targetCamX = worldWidth - canvas.width;
  cameraX = cameraX + (targetCamX - cameraX) * 0.1;

  ctx.save();
  ctx.translate(-cameraX, 0);

  // Sky
  let skyColor = "#050510";
  if (currentAnomaly === 2) skyColor = "#300";
  let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, skyColor);
  grad.addColorStop(1, "#000");
  ctx.fillStyle = grad;
  ctx.fillRect(cameraX, 0, canvas.width, canvas.height);

  // Moon
  ctx.fillStyle = currentAnomaly === 2 ? "#ff0000" : "#fff";
  ctx.beginPath();
  ctx.arc(cameraX + 700, 80, 40, 0, Math.PI * 2);
  ctx.fill();

  // Ground
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 380, worldWidth, 70);

  // Props
  currentProps.forEach((p) => drawProp(p));

  // Ghost
  if (currentAnomaly === 6) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.beginPath();
    ctx.arc(player.x - player.dir * 100, 340, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(player.x - player.dir * 100 - 20, 340, 40, 60);
  }

  drawPlayer(player.x, player.y, player.dir, player.animTimer, false);

  // Overlay
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(cameraX, 0, canvas.width, canvas.height);

  // Scanlines
  ctx.fillStyle = "rgba(0, 255, 0, 0.03)";
  for (let i = 0; i < canvas.height; i += 4) {
    ctx.fillRect(cameraX, i, canvas.width, 1);
  }

  ctx.restore();
}

// --- NEW: LOSE SCENE (TRANSFORMATION) ---
function drawLoseScene() {
  animFrame++;

  // Background darkens
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Ground
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 350, 800, 100);

  // Text Effect
  if (animFrame > 60) {
    ctx.font = '20px "Press Start 2P"';
    ctx.fillStyle = "#ff3333";
    ctx.textAlign = "center";
    ctx.fillText("KAMU MENJADI BAGIAN DARI HUTAN", 400, 150);
  }

  // Player transformation
  let centerX = 400;
  let centerY = 350;

  // Ghostly Effect Logic
  let isGhost = animFrame > 120; // After 2 seconds, become ghost
  let shake = 0;
  if (animFrame > 60 && animFrame < 120) shake = (Math.random() - 0.5) * 5; // Glitch phase

  ctx.save();
  if (isGhost) {
    ctx.globalAlpha = 0.6; // Transparent
    ctx.fillStyle = "#ccc"; // Pale color
  }

  // Draw modified player manually here for control
  let px = centerX + shake;
  let py = centerY - 60;

  // Body
  ctx.fillStyle = isGhost ? "#aaaaaa" : "#33ccff";
  ctx.fillRect(px - 15, py, 30, 60); // Bigger

  // Head
  ctx.fillStyle = isGhost ? "#eeeeee" : "#ffccaa";
  ctx.fillRect(px - 15, py - 30, 30, 30);

  // Eyes (The horror part)
  if (isGhost) {
    ctx.fillStyle = "#ff0000";
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 20;
    ctx.fillRect(px - 8, py - 20, 6, 6);
    ctx.fillRect(px + 2, py - 20, 6, 6);
    ctx.shadowBlur = 0;
  }

  ctx.restore();

  // Finish animation
  if (animFrame > 250) {
    state = "GAMEOVER";
    document.getElementById("gameOverMenu").classList.remove("hidden");
  }
}

// --- NEW: WIN SCENE (GOING HOME) ---
function drawWinScene() {
  animFrame++;

  // Sky brightens (Sunrise)
  let skyBlue = Math.min(255, animFrame * 2);
  ctx.fillStyle = `rgb(100, 200, ${skyBlue})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Sun
  ctx.fillStyle = "#ffaa00";
  ctx.beginPath();
  ctx.arc(700, 400 - animFrame, 60, 0, Math.PI * 2); // Sun rising
  ctx.fill();

  // Ground (Green Grass)
  ctx.fillStyle = "#4caf50";
  ctx.fillRect(0, 350, 800, 100);

  // House
  let houseX = 600;
  ctx.fillStyle = "#8d6e63";
  ctx.fillRect(houseX, 250, 120, 100); // Wall
  ctx.fillStyle = "#5d4037";
  ctx.beginPath();
  ctx.moveTo(houseX - 10, 250);
  ctx.lineTo(houseX + 60, 180); // Roof
  ctx.lineTo(houseX + 130, 250);
  ctx.fill();
  ctx.fillStyle = "#000";
  ctx.fillRect(houseX + 40, 290, 40, 60); // Door

  // Player walking automatically
  let walkX = 100 + animFrame * 2; // Auto walk right
  if (walkX > houseX + 50) {
    walkX = houseX + 50; // Stop at door
    // Disappear (Entered house)
    if (animFrame > 300) {
      state = "WIN";
      document.getElementById("winMenu").classList.remove("hidden");
      document.getElementById("ingame-menu-btn").style.display = "none";
      return;
    }
  }

  let shouldDrawPlayer = walkX < houseX + 50;

  if (shouldDrawPlayer) {
    drawPlayer(walkX, 350, 1, animFrame * 0.2, false);
  }
}

// --- INTRO SCENE (NORMAL TO NIGHTMARE) ---
function drawIntro() {
  animFrame++;
  
  // 1. Skema Warna Normal (Langit Biru)
  let skyColor = "#87CEEB"; // Biru langit
  let groundColor = "#4caf50"; // Rumput hijau
  
  // Logika Glitch (Mulai frame 200)
  let isGlitching = animFrame > 200;
  let shakeX = 0;
  let shakeY = 0;

  if (isGlitching) {
      // Efek guncangan kamera
      shakeX = (Math.random() - 0.5) * 10;
      shakeY = (Math.random() - 0.5) * 10;
      
      // Warna aneh berkedip
      if (Math.random() > 0.7) {
          skyColor = "#222"; // Tiba-tiba gelap
          groundColor = "#550000"; // Tanah merah
      }
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Gambar Langit & Matahari
  ctx.fillStyle = skyColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  if (!isGlitching || Math.random() > 0.5) {
      ctx.fillStyle = "#FFD700"; // Matahari
      ctx.beginPath();
      ctx.arc(700, 100, 40, 0, Math.PI * 2);
      ctx.fill();
  }

  // Gambar Tanah
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, 380, canvas.width, 70);

  // Gambar Rumah (Background)
  let houseX = 100;
  ctx.fillStyle = "#8d6e63"; // Dinding
  ctx.fillRect(houseX, 280, 100, 100);
  ctx.fillStyle = "#5d4037"; // Atap
  ctx.beginPath();
  ctx.moveTo(houseX - 10, 280);
  ctx.lineTo(houseX + 50, 220);
  ctx.lineTo(houseX + 110, 280);
  ctx.fill();
  ctx.fillStyle = "#3e2723"; // Pintu
  ctx.fillRect(houseX + 35, 330, 30, 50);

  // Gambar Pohon Normal (Hijau Segar)
  drawNormalTree(400);
  drawNormalTree(650);

  // Player Berjalan Otomatis
  player.x += 1.5; // Jalan pelan
  drawPlayer(player.x, player.y, 1, animFrame * 0.2, false);

  // --- NARASI & EFEK GLITCH ---
  
  // Teks Awal
  if (animFrame < 150) {
       ctx.fillStyle = "black";
       ctx.font = '14px "Press Start 2P"';
       ctx.fillText("MINGGU PAGI - GUNUNG SALAK", 50, 50);
  }

  // Efek Glitch Visual (Kotak-kotak rusak)
  if (isGlitching) {
      for(let i=0; i<10; i++) {
          ctx.fillStyle = `rgba(${Math.random()*255}, 0, 0, 0.5)`;
          let rx = Math.random() * canvas.width;
          let ry = Math.random() * canvas.height;
          let rw = Math.random() * 100;
          let rh = Math.random() * 20;
          ctx.fillRect(rx, ry, rw, rh);
      }
      
      // Teks Horror
      if (animFrame % 20 < 10) {
          ctx.fillStyle = "red";
          ctx.font = '20px "Press Start 2P"';
          ctx.textAlign = "center";
          ctx.fillText("SYSTEM FAILURE", canvas.width/2, canvas.height/2);
          ctx.fillText("ANOMALY DETECTED", canvas.width/2, canvas.height/2 + 30);
      }
  }

  ctx.restore();

  // Transisi ke Gameplay
  if (animFrame > 350) {
      // Layar Hitam dulu
      ctx.fillStyle = "black";
      ctx.fillRect(0,0,canvas.width, canvas.height);
  }
  
  if (animFrame > 380) {
      document.getElementById("hud").classList.remove("hidden"); // Munculkan HUD lagi
      initGame(); // MASUK KE GAMEPLAY ASLI
  }
}

// Helper kecil untuk menggambar pohon hijau (hanya dipakai di intro)
function drawNormalTree(x) {
    ctx.fillStyle = "#5d4037"; // Batang
    ctx.fillRect(x, 250, 20, 130);
    ctx.fillStyle = "#2e7d32"; // Daun Hijau
    ctx.beginPath();
    ctx.moveTo(x - 50, 330);
    ctx.lineTo(x + 10, 200);
    ctx.lineTo(x + 70, 330);
    ctx.fill();
}

function drawProp(p) {
  let x = p.x;
  let y = 380;

  ctx.save();
  if (p.yOffset) y += p.yOffset;
  if (p.flip) {
    ctx.translate(x, y);
    ctx.scale(1, -1);
    ctx.translate(-x, -y + p.h);
    y -= p.h;
  }

  if (p.type === "tree") {
    ctx.fillStyle = "#321";
    ctx.fillRect(x - 10, y - p.h, 20, p.h);
    ctx.fillStyle = "#030";
    ctx.beginPath();
    ctx.moveTo(x - 60, y - p.h + 20);
    ctx.lineTo(x, y - p.h - 80);
    ctx.lineTo(x + 60, y - p.h + 20);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 50, y - p.h / 2);
    ctx.lineTo(x, y - p.h);
    ctx.lineTo(x + 50, y - p.h / 2);
    ctx.fill();
  } else if (p.type === "bush") {
    ctx.fillStyle = "#040";
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI, true);
    ctx.arc(x + 40, y, 20, 0, Math.PI, true);
    ctx.arc(x - 30, y, 20, 0, Math.PI, true);
    ctx.fill();
  } else if (p.type === "lamp") {
    ctx.fillStyle = "#555";
    ctx.fillRect(x - 2, y - p.h, 4, p.h);
    ctx.fillStyle = "#ffaa00";
    ctx.beginPath();
    ctx.arc(x, y - p.h, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 170, 0, 0.2)";
    ctx.beginPath();
    ctx.arc(x, y - p.h, 40, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === "sign") {
    ctx.fillStyle = "#642";
    ctx.fillRect(x - 2, y - 60, 4, 60);
    ctx.fillStyle = "#eee";
    ctx.fillRect(x - 20, y - 90, 40, 30);
    ctx.fillStyle = "#000";
    ctx.font = "10px monospace";
    ctx.fillText(p.text, x - 10, y - 70);
  } else if (p.type === "eye") {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x, 200, 40, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f00";
    ctx.beginPath();
    ctx.arc(x, 200, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === "rock") {
    ctx.fillStyle = "#444";
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI, true);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(x, baseY, dir, animTime, isGhost) {
  let y = baseY - 60; // adjust because baseY is feet pos
  y += Math.sin(animTime) * 5;

  ctx.save();
  if (dir === -1) {
    ctx.translate(x, y + 30); // pivot center roughly
    ctx.scale(-1, 1);
    ctx.translate(-x, -(y + 30));
  }

  // Body
  ctx.fillStyle = isGhost ? "#ccc" : "#33ccff";
  ctx.fillRect(x - 10, y, 20, 40);

  // Head
  ctx.fillStyle = isGhost ? "#eee" : "#ffccaa";
  ctx.fillRect(x - 10, y - 20, 20, 20);

  // Legs
  ctx.fillStyle = isGhost ? "#888" : "#000088";
  if (Math.sin(animTime) > 0) {
    ctx.fillRect(x - 10, y + 40, 8, 20);
    ctx.fillRect(x + 2, y + 40, 8, 15);
  } else {
    ctx.fillRect(x - 10, y + 40, 8, 15);
    ctx.fillRect(x + 2, y + 40, 8, 20);
  }

  // Hat
  if (!isGhost) {
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(x - 12, y - 25, 24, 5);
    ctx.fillRect(x - 10, y - 30, 20, 5);
  }

  ctx.restore();
}

// --- UI FUNCTIONS ---
function startGame() {
  document.getElementById("mainMenu").classList.add("hidden");
  document.getElementById("hud").classList.add("hidden"); 
  
  // UBAH START: Masuk ke Story dulu, bukan Intro
  state = "STORY_OPENING";
  animFrame = 0;
  player.x = -50; 
  player.y = 380; 
  player.dir = 1;
  cameraX = 0;
  
  gameLoop();
  document.getElementById("ingame-menu-btn").style.display = "none"; 
}

// --- PAUSE MENU LOGIC ---

function togglePause() {
  // Hanya bisa pause saat state PLAY
  if (state !== "PLAY") return;

  isPaused = !isPaused;
  
  const menu = document.getElementById("pauseMenu");
  const hud = document.getElementById("hud");
  const btn = document.getElementById("ingame-menu-btn");
  
  // Reset tampilan teks cerita biar rapi saat dibuka ulang
  document.getElementById("pauseStoryText").style.display = "none";

  if (isPaused) {
      menu.classList.remove("hidden");
      hud.classList.add("hidden"); // Sembunyikan nyawa pas pause
      btn.style.display = "none";
  } else {
      menu.classList.add("hidden");
      hud.classList.remove("hidden");
      btn.style.display = "flex";
  }
}

function showPauseStory() {
    // Toggle tampilkan teks cerita
    const text = document.getElementById("pauseStoryText");
    if(text.style.display === "block") {
        text.style.display = "none";
    } else {
        text.style.display = "block";
    }
}

function giveUp() {
    // Menyerah = Langsung memicu Bad Ending (Lose Animation)
    isPaused = false; // Unpause dulu biar animasi jalan
    document.getElementById("pauseMenu").classList.add("hidden");
    document.getElementById("ingame-menu-btn").style.display = "none";
    
    // Ubah state ke animasi kalah
    lives = 0;
    updateHUD();
    startLoseAnimation();
}
function initGame() {
  level = 0;
  lives = 3;
  state = "PLAY";
  
  // --- TAMBAHAN BARU: Munculkan tombol menu saat gameplay ---
  document.getElementById("ingame-menu-btn").style.display = "flex";
  
  resetLevel(false);
  updateHUD();
}

function showTutorial() {
  document.getElementById("mainMenu").classList.add("hidden");
  document.getElementById("tutorialMenu").classList.remove("hidden");
}

function hideTutorial() {
  document.getElementById("tutorialMenu").classList.add("hidden");
  document.getElementById("mainMenu").classList.remove("hidden");
}

function returnToMenu() {
  document.getElementById("gameOverMenu").classList.add("hidden");
  document.getElementById("winMenu").classList.add("hidden");
  document.getElementById("mainMenu").classList.remove("hidden");
  document.getElementById("ingame-menu-btn").style.display = "none";
  state = "MENU";
}

function gameLoop() {
  draw();
  if (state !== "MENU" && state !== "GAMEOVER" && state !== "WIN") {
    update();
  }
  requestAnimationFrame(gameLoop);
}

// Initial Draw
ctx.fillStyle = "#000";
ctx.fillRect(0, 0, canvas.width, canvas.height);