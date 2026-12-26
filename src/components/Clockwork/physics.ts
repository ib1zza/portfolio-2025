export type Ball = { x: number; y: number; vx: number; vy: number };
export type Rail = { x: number; y: number; u: number; v: number };
export type Wheel = { x: number; y: number; r: number; spin: number };

const BALL_RADIUS = 7;
const BALL_DIAMETER = BALL_RADIUS * 2;
const RAIL_RADIUS = 3;
const LEFT = 10 + BALL_RADIUS;
const RIGHT = 590 - BALL_RADIUS;
const TOP = 10 + BALL_RADIUS;
const BOTTOM = 390 - BALL_RADIUS;
const MAX_SPEED = 700;
const MAX_SUBSTEP = 1 / 300;
const REST_SPEED = 18;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rebound(speed: number, restitution: number): number {
  return speed < -REST_SPEED ? -speed * restitution : 0;
}

function bounce(ball: Ball, nx: number, ny: number, restitution: number): void {
  const approach = ball.vx * nx + ball.vy * ny;
  if (approach >= 0) return;

  const impulse = rebound(approach, restitution) - approach;
  ball.vx += impulse * nx;
  ball.vy += impulse * ny;
}

function collideWalls(ball: Ball): void {
  if (ball.x < LEFT) {
    ball.x = LEFT;
    bounce(ball, 1, 0, 0.78);
  } else if (ball.x > RIGHT) {
    ball.x = RIGHT;
    bounce(ball, -1, 0, 0.78);
  }

  if (ball.y < TOP) {
    ball.y = TOP;
    bounce(ball, 0, 1, 0.78);
  } else if (ball.y > BOTTOM) {
    ball.y = BOTTOM;
    bounce(ball, 0, -1, 0.78);
  }
}

function collideRail(ball: Ball, rail: Rail): void {
  const dx = rail.u - rail.x;
  const dy = rail.v - rail.y;
  const lengthSquared = dx * dx + dy * dy;
  const along =
    lengthSquared > 0
      ? clamp(
          ((ball.x - rail.x) * dx + (ball.y - rail.y) * dy) / lengthSquared,
          0,
          1,
        )
      : 0;
  const nearestX = rail.x + along * dx;
  const nearestY = rail.y + along * dy;
  const offsetX = ball.x - nearestX;
  const offsetY = ball.y - nearestY;
  const distanceSquared = offsetX * offsetX + offsetY * offsetY;
  const contactRadius = BALL_RADIUS + RAIL_RADIUS;
  if (distanceSquared >= contactRadius * contactRadius) return;

  const distance = Math.sqrt(distanceSquared);
  const length = Math.sqrt(lengthSquared);
  let nx = 0;
  let ny = -1;
  if (distance > 1e-8) {
    nx = offsetX / distance;
    ny = offsetY / distance;
  } else if (length > 0) {
    const side = ball.vx * -dy + ball.vy * dx > 0 ? -1 : 1;
    nx = (side * -dy) / length;
    ny = (side * dx) / length;
  }

  ball.x = nearestX + nx * contactRadius;
  ball.y = nearestY + ny * contactRadius;
  bounce(ball, nx, ny, 0.83);
}

function collideWheel(ball: Ball, wheel: Wheel): void {
  const dx = ball.x - wheel.x;
  const dy = ball.y - wheel.y;
  const distanceSquared = dx * dx + dy * dy;
  const contactRadius = wheel.r + BALL_RADIUS;
  if (distanceSquared > contactRadius * contactRadius) return;

  const distance = Math.sqrt(distanceSquared);
  const nx = distance > 0 ? dx / distance : 0;
  const ny = distance > 0 ? dy / distance : -1;
  ball.x = wheel.x + nx * contactRadius;
  ball.y = wheel.y + ny * contactRadius;

  const approach = ball.vx * nx + ball.vy * ny;
  if (approach > 0) return;

  const rimSpeed = clamp(wheel.spin * wheel.r, -210, 210);
  const kick = Math.min(Math.abs(rimSpeed) * 0.65, 92);
  const normalImpulse = Math.max(rebound(approach, 0.9), kick) - approach;
  const tangentSpeed = ball.vx * -ny + ball.vy * nx;
  const tangentImpulse =
    wheel.spin === 0 ? 0 : clamp((rimSpeed - tangentSpeed) * 0.42, -105, 105);
  ball.vx += nx * normalImpulse - ny * tangentImpulse;
  ball.vy += ny * normalImpulse + nx * tangentImpulse;
}

function collidePair(first: Ball, second: Ball): void {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared >= BALL_DIAMETER * BALL_DIAMETER) return;

  const dvx = second.vx - first.vx;
  const dvy = second.vy - first.vy;
  const distance = Math.sqrt(distanceSquared);
  const relativeSpeed = distance === 0 ? Math.hypot(dvx, dvy) : 0;
  const nx =
    distance > 0 ? dx / distance : relativeSpeed > 0 ? dvx / relativeSpeed : 1;
  const ny =
    distance > 0 ? dy / distance : relativeSpeed > 0 ? dvy / relativeSpeed : 0;
  const separation = (BALL_DIAMETER - distance) * 0.5;
  first.x -= nx * separation;
  first.y -= ny * separation;
  second.x += nx * separation;
  second.y += ny * separation;

  const approach = dvx * nx + dvy * ny;
  if (approach >= 0) return;

  const impulse = (rebound(approach, 0.93) - approach) * 0.5;
  first.vx -= nx * impulse;
  first.vy -= ny * impulse;
  second.vx += nx * impulse;
  second.vy += ny * impulse;
}

export function step(
  balls: Ball[],
  rails: Rail[],
  wheels: Wheel[],
  gx: number,
  gy: number,
  dt: number,
): void {
  if (!Number.isFinite(dt) || dt <= 0) return;

  // Cap per-substep travel below both the rail contact radius and the ball diameter.
  const substeps = Math.ceil(dt / MAX_SUBSTEP);
  const h = dt / substeps;

  for (let substep = 0; substep < substeps; substep += 1) {
    for (const ball of balls) {
      ball.vx += gx * h;
      ball.vy += gy * h;
      const speedSquared = ball.vx * ball.vx + ball.vy * ball.vy;
      if (speedSquared > MAX_SPEED * MAX_SPEED) {
        const scale = MAX_SPEED / Math.sqrt(speedSquared);
        ball.vx *= scale;
        ball.vy *= scale;
      }
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
    }

    // A second pass resolves contacts introduced when neighboring balls separate.
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < balls.length; i += 1) {
        const ball = balls[i];
        for (let j = i + 1; j < balls.length; j += 1) {
          collidePair(ball, balls[j]);
        }
        for (const rail of rails) collideRail(ball, rail);
        for (const wheel of wheels) collideWheel(ball, wheel);
        collideWalls(ball);
      }
    }
  }
}
