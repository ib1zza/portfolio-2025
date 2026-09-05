import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PLAYER_WIDTH,
  PLAYER_HEIGHT,
  ALIEN_COLS,
  ALIEN_ROWS,
  ALIEN_WIDTH,
  ALIEN_HEIGHT,
  BULLET_WIDTH,
  BULLET_HEIGHT,
  BOMB_WIDTH,
  BOMB_HEIGHT,
  PLAYER_SPEED,
  BULLET_SPEED,
  BOMB_SPEED,
  LIVES,
  SHIELD_COUNT,
  SHIELD_WIDTH,
  SHIELD_HEIGHT,
  UFO_WIDTH,
  UFO_HEIGHT,
  UFO_SPEED,
  BASE_DROP_CHANCE,
  SHIELD_GAP,
  SHIELD_Y,
  ALIEN_TYPES,
  ALIEN_POINTS,
  UFO_SPRITE,
  PLAYER_SPRITE,
  PLAYER_CRATER_RADIUS,
  ENEMY_CRATER_RADIUS,
} from "./constants";
import type { GameState, Player, Alien, Bullet, Bomb, UFOType } from "./types";
import { rasterizeAlienSprite } from "./alienSprites";
import {
  ALIEN_STEP,
  MAX_BOMBS,
  PLAYER_FIRE_COOLDOWN,
  TICK_MS,
  countAliveAliens,
  dropAliens,
  getAlienStepDelay,
  getMarchSteps,
  isBottomAlien,
  nextAliveAlienIndex,
  wouldHitEdge,
} from "./gameLogic";
import { readHighScore, recordHighScore } from "./highScore";
import { createShieldPixels, damageShield, findShieldHit } from "./shields";
import { createSpriteCanvas } from "./pixelSprites";
import { getAssetPath } from "../../utils/assets";
import { soundManager } from "../../utils/soundManager";

export const useSpaceInvadersGame = (isActive = true) => {
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameStateRef = useRef<GameState>("menu");
  const [gameState, setGameState] = useState<GameState>("menu");
  const [hudScore, setHudScore] = useState(0);
  const [hudHighScore, setHudHighScore] = useState(readHighScore);
  const [hudLives, setHudLives] = useState(3);
  const [hudLevel, setHudLevel] = useState(1);

  const playerRef = useRef<Player>({
    x: (CANVAS_WIDTH - PLAYER_WIDTH) / 2,
    y: CANVAS_HEIGHT - PLAYER_HEIGHT - 2,
    w: PLAYER_WIDTH,
    h: PLAYER_HEIGHT,
  });

  const aliensRef = useRef<Alien[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const bombsRef = useRef<Bomb[]>([]);
  const shieldsRef = useRef<boolean[][][]>([]);
  const shieldCanvasesRef = useRef<HTMLCanvasElement[]>([]);
  const ufoRef = useRef<UFOType>({ x: 0, y: 6, active: false, dir: 1 });
  const scoreRef = useRef(0);
  const livesRef = useRef(LIVES);
  const levelRef = useRef(1);
  const lastSyncScoreRef = useRef(-1);
  const lastSyncHighScoreRef = useRef(-1);
  const lastSyncLivesRef = useRef(-1);
  const lastSyncLevelRef = useRef(-1);
  const highScoreRef = useRef(readHighScore());
  const alienDirRef = useRef(1);
  const alienMoveCounterRef = useRef(0);
  const alienScanRef = useRef(0);
  const alienStepsThisPassRef = useRef(0);
  const pendingReverseRef = useRef(false);
  const alienBottomReachedRef = useRef(false);
  const ufoTimerRef = useRef(0);
  const fireCooldownRef = useRef(0);

  const alienSpritesRef = useRef<(HTMLCanvasElement | null)[][]>(
    Array.from({ length: 3 }, () => [null, null]),
  );
  const playerSpriteRef = useRef<HTMLCanvasElement | null>(null);
  const ufoSpriteRef = useRef<HTMLCanvasElement | null>(null);

  const keysRef = useRef({
    left: false,
    right: false,
    fire: false,
  });

  useEffect(() => {
    const paths = [
      "/icons/space-invaders/alien0-a.svg",
      "/icons/space-invaders/alien0-b.svg",
      "/icons/space-invaders/alien1-a.svg",
      "/icons/space-invaders/alien1-b.svg",
      "/icons/space-invaders/alien2-a.svg",
      "/icons/space-invaders/alien2-b.svg",
    ];
    paths.forEach((src, i) => {
      const img = new Image();
      img.decoding = "sync";
      const type = Math.floor(i / 2);
      const frame = i % 2;
      img.onload = () => {
        const sprites = alienSpritesRef.current[type] ?? [null, null];
        sprites[frame] = rasterizeAlienSprite(img, ALIEN_WIDTH, ALIEN_HEIGHT);
        alienSpritesRef.current[type] = sprites;
      };
      img.src = getAssetPath(src);
    });

    playerSpriteRef.current = createSpriteCanvas(PLAYER_SPRITE);
    ufoSpriteRef.current = createSpriteCanvas(UFO_SPRITE);
  }, []);

  const syncDOMState = useCallback(() => {
    setGameState(gameStateRef.current);
    if (scoreRef.current !== lastSyncScoreRef.current) {
      lastSyncScoreRef.current = scoreRef.current;
      setHudScore(scoreRef.current);
    }
    if (highScoreRef.current !== lastSyncHighScoreRef.current) {
      lastSyncHighScoreRef.current = highScoreRef.current;
      setHudHighScore(highScoreRef.current);
    }
    if (livesRef.current !== lastSyncLivesRef.current) {
      lastSyncLivesRef.current = livesRef.current;
      setHudLives(livesRef.current);
    }
    if (levelRef.current !== lastSyncLevelRef.current) {
      lastSyncLevelRef.current = levelRef.current;
      setHudLevel(levelRef.current);
    }
  }, []);

  const commitHighScore = useCallback(() => {
    highScoreRef.current = recordHighScore(scoreRef.current, highScoreRef.current);
  }, []);

  const initAliens = useCallback(() => {
    const aliens: Alien[] = [];
    const startX = Math.floor((CANVAS_WIDTH - ALIEN_COLS * (ALIEN_WIDTH + 4)) / 2);
    const startY = 20;

    for (let row = ALIEN_ROWS - 1; row >= 0; row -= 1) {
      for (let col = 0; col < ALIEN_COLS; col += 1) {
        aliens.push({
          x: startX + col * (ALIEN_WIDTH + 4),
          y: startY + row * (ALIEN_HEIGHT + 4),
          type: ALIEN_TYPES[row] ?? 2,
          alive: true,
          row,
          col,
          frame: col % 2,
        });
      }
    }

    aliensRef.current = aliens;
  }, []);

  const initShields = useCallback(() => {
    const shields: boolean[][][] = [];
    const canvases: HTMLCanvasElement[] = [];

    for (let i = 0; i < SHIELD_COUNT; i++) {
      const pixels = createShieldPixels();
      shields.push(pixels);

      const canvas = document.createElement("canvas");
      canvas.width = SHIELD_WIDTH;
      canvas.height = SHIELD_HEIGHT;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "black";
        for (let row = 0; row < SHIELD_HEIGHT; row++) {
          for (let col = 0; col < SHIELD_WIDTH; col++) {
            if (pixels[row]?.[col]) {
              ctx.fillRect(col, row, 1, 1);
            }
          }
        }
      }
      canvases.push(canvas);
    }

    shieldsRef.current = shields;
    shieldCanvasesRef.current = canvases;
  }, []);

  const startGame = useCallback(() => {
    playerRef.current = {
      x: (CANVAS_WIDTH - PLAYER_WIDTH) / 2,
      y: CANVAS_HEIGHT - PLAYER_HEIGHT - 2,
      w: PLAYER_WIDTH,
      h: PLAYER_HEIGHT,
    };
    scoreRef.current = 0;
    livesRef.current = LIVES;
    levelRef.current = 1;
    alienDirRef.current = 1;
    alienMoveCounterRef.current = 0;
    alienScanRef.current = 0;
    alienStepsThisPassRef.current = 0;
    pendingReverseRef.current = false;
    alienBottomReachedRef.current = false;
    ufoRef.current = { x: 0, y: 6, active: false, dir: 1 };
    ufoTimerRef.current = 0;
    fireCooldownRef.current = 0;
    bulletsRef.current = [];
    bombsRef.current = [];

    initAliens();
    initShields();

    gameStateRef.current = "playing";
    syncDOMState();
  }, [initAliens, initShields, syncDOMState]);

  const togglePause = useCallback(() => {
    if (gameStateRef.current === "playing") {
      gameStateRef.current = "paused";
      syncDOMState();
      return;
    }

    if (gameStateRef.current === "paused") {
      gameStateRef.current = "playing";
      syncDOMState();
    }
  }, [syncDOMState]);

  const resetLevel = useCallback(() => {
    playerRef.current = {
      x: (CANVAS_WIDTH - PLAYER_WIDTH) / 2,
      y: CANVAS_HEIGHT - PLAYER_HEIGHT - 2,
      w: PLAYER_WIDTH,
      h: PLAYER_HEIGHT,
    };
    alienDirRef.current = 1;
    alienMoveCounterRef.current = 0;
    alienScanRef.current = 0;
    alienStepsThisPassRef.current = 0;
    pendingReverseRef.current = false;
    alienBottomReachedRef.current = false;
    ufoRef.current = { x: 0, y: 6, active: false, dir: 1 };
    ufoTimerRef.current = 0;
    fireCooldownRef.current = 0;
    bulletsRef.current = [];
    bombsRef.current = [];

    initAliens();

    gameStateRef.current = "playing";
    syncDOMState();
  }, [initAliens, syncDOMState]);

  const update = useCallback(() => {
    if (gameStateRef.current !== "playing") return;

    const player = playerRef.current;
    const aliens = aliensRef.current;
    const bullets = bulletsRef.current;
    const bombs = bombsRef.current;
    const shields = shieldsRef.current;
    const ufo = ufoRef.current;

    if (keysRef.current.left) {
      player.x = Math.max(0, player.x - PLAYER_SPEED);
    }
    if (keysRef.current.right) {
      player.x = Math.min(CANVAS_WIDTH - player.w, player.x + PLAYER_SPEED);
    }

    if (fireCooldownRef.current > 0) {
      fireCooldownRef.current -= 1;
    }

    if (keysRef.current.fire && bullets.length < 1 && fireCooldownRef.current === 0) {
      bullets.push({
        x: player.x + player.w / 2 - BULLET_WIDTH / 2,
        y: player.y - BULLET_HEIGHT,
      });
      fireCooldownRef.current = PLAYER_FIRE_COOLDOWN;
      soundManager.playSpaceInvadersShoot();
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].y -= BULLET_SPEED;
      if (bullets[i].y + BULLET_HEIGHT < 0) {
        bullets.splice(i, 1);
      }
    }

    alienMoveCounterRef.current += 1;
    const aliveCount = countAliveAliens(aliens);
    const stepDelay = getAlienStepDelay(aliveCount, levelRef.current);

    if (aliveCount > 0 && alienMoveCounterRef.current >= stepDelay) {
      alienMoveCounterRef.current = 0;
      const steps = getMarchSteps(aliveCount, levelRef.current);

      for (let step = 0; step < steps; step += 1) {
        if (
          pendingReverseRef.current &&
          alienStepsThisPassRef.current >= aliveCount
        ) {
          pendingReverseRef.current = false;
          alienStepsThisPassRef.current = 0;
          alienScanRef.current = 0;
          alienDirRef.current *= -1;
          if (dropAliens(aliens, player.y)) {
            alienBottomReachedRef.current = true;
          }
          break;
        }

        const index = nextAliveAlienIndex(aliens, alienScanRef.current);
        const alien = index >= 0 ? aliens[index] : undefined;
        if (!alien) break;

        alien.x += alienDirRef.current * ALIEN_STEP;
        alien.frame = 1 - alien.frame;
        alienScanRef.current = (index + 1) % aliens.length;
        alienStepsThisPassRef.current += 1;

        if (wouldHitEdge(alien, alienDirRef.current)) {
          pendingReverseRef.current = true;
        }

        if (
          bombs.length < MAX_BOMBS &&
          isBottomAlien(alien, aliens) &&
          Math.random() < BASE_DROP_CHANCE + levelRef.current * 0.01
        ) {
          bombs.push({
            x: alien.x + ALIEN_WIDTH / 2 - BOMB_WIDTH / 2,
            y: alien.y + ALIEN_HEIGHT,
          });
        }
      }
    }

    if (alienBottomReachedRef.current) {
      gameStateRef.current = "gameover";
      commitHighScore();
      soundManager.playSpaceInvadersGameOver();
      syncDOMState();
      return;
    }

    for (let i = bombs.length - 1; i >= 0; i--) {
      bombs[i].y += BOMB_SPEED;
      if (bombs[i].y > CANVAS_HEIGHT) {
        bombs.splice(i, 1);
      }
    }

    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      const bullet = bullets[bi];
      let hit = false;

      for (let ai = 0; ai < aliens.length; ai += 1) {
        const alien = aliens[ai];
        if (!alien?.alive) continue;
        if (
          bullet.x < alien.x + ALIEN_WIDTH &&
          bullet.x + BULLET_WIDTH > alien.x &&
          bullet.y < alien.y + ALIEN_HEIGHT &&
          bullet.y + BULLET_HEIGHT > alien.y
        ) {
          alien.alive = false;
          scoreRef.current += ALIEN_POINTS[alien.type];
          highScoreRef.current = recordHighScore(scoreRef.current, highScoreRef.current);
          soundManager.playSpaceInvadersHit();
          hit = true;
          break;
        }
      }

      if (ufo.active) {
        if (
          bullet.x < ufo.x + UFO_WIDTH &&
          bullet.x + BULLET_WIDTH > ufo.x &&
          bullet.y < ufo.y + UFO_HEIGHT &&
          bullet.y + BULLET_HEIGHT > ufo.y
        ) {
          ufo.active = false;
          scoreRef.current += 100 + Math.floor(Math.random() * 201);
          highScoreRef.current = recordHighScore(scoreRef.current, highScoreRef.current);
          soundManager.playSpaceInvadersHit();
          hit = true;
        }
      }

      if (!hit) {
        for (let si = 0; si < shields.length; si++) {
          const shieldPixels = shields[si];
          if (!shieldPixels) continue;
          const shieldX = (si + 1) * SHIELD_GAP + si * SHIELD_WIDTH;

          const impact = findShieldHit(
            shieldPixels,
            bullet.x - shieldX,
            bullet.y - SHIELD_Y,
            BULLET_WIDTH,
            BULLET_HEIGHT,
          );
          if (impact) {
            damageShield(
              shieldPixels,
              shieldCanvasesRef.current[si],
              impact.x,
              impact.y,
              PLAYER_CRATER_RADIUS,
            );
            hit = true;
          }
        }
      }

      if (hit) {
        bullets.splice(bi, 1);
      }
    }

    for (let bi = bombs.length - 1; bi >= 0; bi--) {
      const bomb = bombs[bi];
      let hit = false;

      if (
        bomb.x < player.x + player.w &&
        bomb.x + BOMB_WIDTH > player.x &&
        bomb.y < player.y + player.h &&
        bomb.y + BOMB_HEIGHT > player.y
      ) {
        livesRef.current--;
        hit = true;
        bombs.splice(bi, 1);
        soundManager.playSpaceInvadersPlayerHit();
        if (livesRef.current <= 0) {
          gameStateRef.current = "gameover";
          commitHighScore();
          soundManager.playSpaceInvadersGameOver();
          syncDOMState();
          return;
        } else {
          playerRef.current.x = (CANVAS_WIDTH - PLAYER_WIDTH) / 2;
          bulletsRef.current = [];
          syncDOMState();
        }
        continue;
      }

      for (let si = 0; si < shields.length; si++) {
        const shieldPixels = shields[si];
        if (!shieldPixels) continue;
        const shieldX = (si + 1) * SHIELD_GAP + si * SHIELD_WIDTH;

        const impact = findShieldHit(
          shieldPixels,
          bomb.x - shieldX,
          bomb.y - SHIELD_Y,
          BOMB_WIDTH,
          BOMB_HEIGHT,
        );
        if (impact) {
          damageShield(
            shieldPixels,
            shieldCanvasesRef.current[si],
            impact.x,
            impact.y,
            ENEMY_CRATER_RADIUS,
          );
          hit = true;
          break;
        }
      }

      if (hit) {
        bombs.splice(bi, 1);
      }
    }

    if (countAliveAliens(aliens) === 0) {
      levelRef.current += 1;
      if (levelRef.current > 9) {
        gameStateRef.current = "victory";
        commitHighScore();
        soundManager.playSpaceInvadersWin();
        syncDOMState();
        return;
      }
      resetLevel();
      return;
    }

    ufoTimerRef.current++;
    if (!ufo.active && ufoTimerRef.current > 520 + Math.random() * 280) {
      ufo.active = true;
      ufo.dir = Math.random() < 0.5 ? 1 : -1;
      ufo.x = ufo.dir === 1 ? -UFO_WIDTH : CANVAS_WIDTH;
      ufoTimerRef.current = 0;
    }

    if (ufo.active) {
      ufo.x += ufo.dir * UFO_SPEED;
      if (
        (ufo.dir === 1 && ufo.x > CANVAS_WIDTH) ||
        (ufo.dir === -1 && ufo.x + UFO_WIDTH < 0)
      ) {
        ufo.active = false;
      }
    }

    syncDOMState();
  }, [commitHighScore, resetLevel, syncDOMState]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = "black";

      if (gameStateRef.current !== "playing") return;

      const player = playerRef.current;

      if (playerSpriteRef.current) {
        ctx.drawImage(
          playerSpriteRef.current,
          Math.round(player.x),
          Math.round(player.y),
        );
      }

      for (const alien of aliensRef.current) {
        if (!alien.alive) continue;
        const sprites = alienSpritesRef.current[alien.type];
        const sprite = sprites?.[alien.frame];
        if (sprite) {
          ctx.drawImage(sprite, Math.round(alien.x), Math.round(alien.y));
        }
      }

      ctx.fillStyle = "black";
      for (const bullet of bulletsRef.current) {
        ctx.fillRect(bullet.x, bullet.y, BULLET_WIDTH, BULLET_HEIGHT);
      }

      for (const bomb of bombsRef.current) {
        ctx.fillRect(bomb.x, bomb.y, BOMB_WIDTH, BOMB_HEIGHT);
      }

      ctx.fillStyle = "black";
      for (let si = 0; si < shieldsRef.current.length; si++) {
        const shieldPixels = shieldsRef.current[si];
        if (!shieldPixels) continue;
        const shieldX = (si + 1) * SHIELD_GAP + si * SHIELD_WIDTH;
        const canvas = shieldCanvasesRef.current[si];
        if (canvas) {
          ctx.drawImage(canvas, shieldX, SHIELD_Y);
        }
      }

      const ufo = ufoRef.current;
      if (ufo.active && ufoSpriteRef.current) {
        ctx.drawImage(
          ufoSpriteRef.current,
          Math.round(ufo.x),
          Math.round(ufo.y),
        );
      }
    },
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.imageSmoothingQuality = "low";

    let animId: number;
    let lastTime = performance.now();
    let accumulator = 0;

    const loop = (now: number) => {
      const elapsed = Math.min(now - lastTime, 100);
      lastTime = now;

      if (isActiveRef.current && document.visibilityState !== "hidden") {
        accumulator += elapsed;
        while (accumulator >= TICK_MS) {
          update();
          accumulator -= TICK_MS;
        }
        draw(ctx);
      } else {
        accumulator = 0;
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(animId);
  }, [update, draw]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      if (e.code === "Enter" || e.code === "NumpadEnter") {
        e.preventDefault();
        if (
          gameStateRef.current === "menu" ||
          gameStateRef.current === "gameover" ||
          gameStateRef.current === "victory"
        ) {
          startGame();
          return;
        }
      }

      if (e.code === "KeyP") {
        e.preventDefault();
        togglePause();
        return;
      }

      if (gameStateRef.current !== "playing") return;

      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        keysRef.current.left = true;
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        keysRef.current.right = true;
      }
      if (e.code === "Space") {
        e.preventDefault();
        keysRef.current.fire = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keysRef.current.left = false;
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        keysRef.current.right = false;
      }
      if (e.code === "Space") {
        keysRef.current.fire = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [startGame, syncDOMState, togglePause]);

  const handleTouchStartLeft = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    keysRef.current.left = true;
  }, []);

  const handleTouchEndLeft = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    keysRef.current.left = false;
  }, []);

  const handleTouchStartRight = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    keysRef.current.right = true;
  }, []);

  const handleTouchEndRight = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    keysRef.current.right = false;
  }, []);

  const handleTouchStartFire = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      if (gameStateRef.current === "playing") {
        keysRef.current.fire = true;
      } else if (
        gameStateRef.current === "menu" ||
        gameStateRef.current === "gameover" ||
        gameStateRef.current === "victory"
      ) {
        startGame();
      }
    },
    [startGame],
  );

  const handleTouchEndFire = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    keysRef.current.fire = false;
  }, []);

  return {
    canvasRef,
    gameState,
    hudScore,
    hudHighScore,
    hudLives,
    hudLevel,
    startGame,
    togglePause,
    handleTouchStartLeft,
    handleTouchEndLeft,
    handleTouchStartRight,
    handleTouchEndRight,
    handleTouchStartFire,
    handleTouchEndFire,
  };
};
