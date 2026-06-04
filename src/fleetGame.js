import { playFeedback, playPianoNote } from "./audio.js";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const maxShipsOnScreen = 5;

/**
 * 创建舰队打字游戏控制器。
 * @param {HTMLCanvasElement} canvas 画布节点。
 * @param {HTMLElement} banner 提示节点。
 * @param {Function} onInput 输入回调。
 * @returns {object} 控制器。
 */
export function createFleetGame(canvas, banner, onInput) {
  const ctx = canvas.getContext("2d");
  const state = {
    ships: [],
    rockets: [],
    particles: [],
    lastFrame: performance.now(),
    lastSpawn: 0,
    score: 0
  };

  /**
   * 读取主题色。
   * @param {string} name 变量名。
   * @returns {string} 变量值。
   */
  function cssVar(name) {
    return getComputedStyle(document.body).getPropertyValue(name).trim();
  }

  /**
   * 生成区间随机数。
   * @param {number} min 下限。
   * @param {number} max 上限。
   * @returns {number} 随机数。
   */
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  /**
   * 同步画布像素尺寸。
   * @returns {void}
   */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * ratio));
    canvas.height = Math.max(1, Math.floor(rect.height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /**
   * 创建小船。
   * @returns {void}
   */
  function spawnShip() {
    const rect = canvas.getBoundingClientRect();
    const fromLeft = Math.random() > 0.5;
    state.ships.push({
      x: fromLeft ? -80 : rect.width + 80,
      y: rand(130, Math.max(170, rect.height * 0.58)),
      vx: (fromLeft ? 1 : -1) * rand(62, 118),
      letter: letters[Math.floor(rand(0, letters.length))],
      phase: rand(0, Math.PI * 2),
      alive: true
    });
  }

  /**
   * 发射火箭。
   * @param {object} ship 目标小船。
   * @returns {void}
   */
  function launchRocket(ship) {
    const rect = canvas.getBoundingClientRect();
    ship._keep = true;
    state.rockets.push({ x: rect.width / 2, y: rect.height - 58, target: ship, speed: 620, trail: [] });
  }

  /**
   * 生成爆炸粒子。
   * @param {number} x 横坐标。
   * @param {number} y 纵坐标。
   * @returns {void}
   */
  function explode(x, y) {
    for (let index = 0; index < 34; index += 1) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(90, 360);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: rand(0.35, 0.78),
        maxLife: 0.78,
        color: index % 3 === 0 ? "#ffd36e" : index % 3 === 1 ? "#ff5db8" : "#6ee7ff"
      });
    }
  }

  /**
   * 处理按键命中。
   * @param {KeyboardEvent} event 键盘事件。
   * @returns {void}
   */
  function handleKey(event) {
    if (event.key.length !== 1) return;
    const letter = event.key.toUpperCase();
    const target = state.ships.find((ship) => ship.alive && ship.letter === letter);
    if (!target) {
      banner.textContent = `${letter} 没有对应小船`;
      playFeedback(false);
      onInput(letter, false, 0);
      return;
    }
    target.alive = false;
    state.score += 10;
    launchRocket(target);
    banner.textContent = `${letter} 命中，火箭发射`;
    playPianoNote(state.score / 10);
    onInput(letter, true, 10);
  }

  /**
   * 更新游戏实体。
   * @param {number} dt 帧间隔。
   * @returns {void}
   */
  function update(dt) {
    const rect = canvas.getBoundingClientRect();
    const visibleShipCount = state.ships.filter((ship) => ship.alive || ship._keep).length;
    state.lastSpawn += dt;
    if (visibleShipCount < maxShipsOnScreen && state.lastSpawn > Math.max(0.7, 1.6 - state.score * 0.004)) {
      spawnShip();
      state.lastSpawn = 0;
    }
    state.ships.forEach((ship) => {
      ship.x += ship.vx * dt;
      ship.phase += dt * 4;
    });
    state.ships = state.ships.filter((ship) => ship.x > -130 && ship.x < rect.width + 130 && (ship.alive || ship._keep));
    state.rockets.forEach((rocket) => {
      rocket.trail.push({ x: rocket.x, y: rocket.y });
      if (rocket.trail.length > 8) rocket.trail.shift();
      const dx = rocket.target.x - rocket.x;
      const dy = rocket.target.y - rocket.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const step = Math.min(dist, rocket.speed * dt);
      rocket.x += (dx / dist) * step;
      rocket.y += (dy / dist) * step;
      if (dist < 18) {
        rocket.done = true;
        explode(rocket.target.x, rocket.target.y);
        rocket.target._keep = false;
      }
    });
    state.rockets = state.rockets.filter((rocket) => !rocket.done);
    state.particles.forEach((particle) => {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 260 * dt;
    });
    state.particles = state.particles.filter((particle) => particle.life > 0);
  }

  /**
   * 绘制小船。
   * @param {object} ship 小船对象。
   * @returns {void}
   */
  function drawShip(ship) {
    const y = ship.y + Math.sin(ship.phase) * 7;
    ctx.save();
    ctx.translate(ship.x, y);
    ctx.scale(ship.vx > 0 ? 1 : -1, 1);
    ctx.fillStyle = cssVar("--ship-body");
    ctx.beginPath();
    ctx.moveTo(-48, 12);
    ctx.lineTo(42, 12);
    ctx.lineTo(22, 34);
    ctx.lineTo(-30, 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cssVar("--ship-sail");
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-12, -38);
    ctx.lineTo(30, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = cssVar("--ink");
    ctx.font = "800 34px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ship.letter, ship.x, y + 10);
  }

  /**
   * 绘制大炮。
   * @param {DOMRect} rect 画布尺寸。
   * @returns {void}
   */
  function drawCannon(rect) {
    const x = rect.width / 2;
    const y = rect.height - 44;
    ctx.fillStyle = cssVar("--cannon-main");
    ctx.fillRect(x - 12, y - 48, 24, 54);
    ctx.fillStyle = cssVar("--cannon-base");
    ctx.beginPath();
    ctx.arc(x, y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cssVar("--ink");
    ctx.fillRect(x - 46, y + 18, 92, 14);
  }

  /**
   * 绘制画面。
   * @returns {void}
   */
  function draw() {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    const sea = ctx.createLinearGradient(0, rect.height * 0.56, 0, rect.height);
    sea.addColorStop(0, cssVar("--canvas-sea-top"));
    sea.addColorStop(1, cssVar("--canvas-sea-bottom"));
    ctx.fillStyle = sea;
    ctx.fillRect(0, rect.height * 0.56, rect.width, rect.height * 0.44);
    for (let index = 0; index < 9; index += 1) {
      const y = rect.height * 0.62 + index * 26;
      ctx.strokeStyle = cssVar("--canvas-wave");
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= rect.width; x += 40) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + performance.now() * 0.002 + index) * 5);
      }
      ctx.stroke();
    }
    state.ships.forEach(drawShip);
    drawCannon(rect);
    state.rockets.forEach((rocket) => {
      rocket.trail.forEach((point, index) => {
        ctx.fillStyle = `rgba(255, 211, 110, ${index / rocket.trail.length})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3 + index * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#eef8ff";
      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 7, 0, Math.PI * 2);
      ctx.fill();
    });
    state.particles.forEach((particle) => {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  /**
   * 驱动循环。
   * @param {number} now 当前时间。
   * @returns {void}
   */
  function loop(now) {
    const dt = Math.min(0.033, (now - state.lastFrame) / 1000);
    state.lastFrame = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  resize();
  requestAnimationFrame(loop);
  return { handleKey, resize };
}
