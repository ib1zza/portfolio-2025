type Canvas = CanvasRenderingContext2D
type Point = readonly [x: number, y: number]
type Footprint = readonly [left: number, back: number, right: number, front: number]
type Ink = '#000' | '#fff'

const BLACK = '#000'
const WHITE = '#fff'

function polygon(c: Canvas, points: readonly Point[], ink: Ink = WHITE, outline = true) {
  c.beginPath()
  points.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y)
    else c.lineTo(x, y)
  })
  c.closePath()
  c.fillStyle = ink
  c.fill()
  if (outline) c.stroke()
}

function line(c: Canvas, points: readonly Point[], ink: Ink = BLACK) {
  c.beginPath()
  points.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y)
    else c.lineTo(x, y)
  })
  c.strokeStyle = ink
  c.stroke()
  c.strokeStyle = BLACK
}

function rect(c: Canvas, x: number, y: number, w: number, h: number, ink: Ink = WHITE, outline = true) {
  c.fillStyle = ink
  c.fillRect(x, y, w, h)
  if (outline) c.strokeRect(x, y, w, h)
}

function oval(c: Canvas, x: number, y: number, rx: number, ry: number, ink: Ink = WHITE, outline = true) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = ink
  c.fill()
  if (outline) c.stroke()
}

function chamfer(x: number, y: number, w: number, h: number, cut: number): Point[] {
  return [[x + cut, y], [x + w - cut, y], [x + w, y + cut], [x + w, y + h - cut],
    [x + w - cut, y + h], [x + cut, y + h], [x, y + h - cut], [x, y + cut]]
}

// Ground coordinates project at 2:1. Vertical walls keep y as height down the face.
function point(u: number, v: number, height: number): Point {
  return [u - v, (u + v) / 2 - height]
}

function front(c: Canvas, u: number, v: number, height: number, draw: () => void) {
  c.save()
  c.transform(1, 0.5, 0, 1, ...point(u, v, height))
  draw()
  c.restore()
}

function flank(c: Canvas, u: number, v: number, height: number, draw: () => void) {
  c.save()
  c.transform(1, -0.5, 0, 1, ...point(u, v, height))
  draw()
  c.restore()
}

function roof(c: Canvas, height: number, draw: () => void) {
  c.save()
  c.transform(1, 0.5, -1, 0.5, 0, -height)
  draw()
  c.restore()
}

function stipple(c: Canvas, x: number, y: number, w: number, h: number, dense = false) {
  c.beginPath()
  const stride = dense ? 2 : 4
  for (let row = 0; row < h; row += 2) {
    for (let col = (row / 2) % 2; col < w; col += stride) {
      c.rect(x + col, y + row, 1, 1)
    }
  }
  c.fillStyle = BLACK
  c.fill()
}

function box(c: Canvas, bounds: Footprint, height: number, floor = 0, dense = false) {
  const [u0, v0, u1, v1] = bounds
  front(c, u0, v1, height, () => rect(c, 0, 0, u1 - u0, height - floor))
  flank(c, u1, v1, height, () => {
    rect(c, 0, 0, v1 - v0, height - floor)
    stipple(c, 2, 2, v1 - v0 - 3, height - floor - 3, dense)
  })
  roof(c, height, () => rect(c, u0, v0, u1 - u0, v1 - v0))
}

function panes(c: Canvas, x: number, y: number, w: number, h: number, lit: boolean) {
  const glass = lit ? WHITE : BLACK
  const mullion = lit ? BLACK : WHITE
  rect(c, x, y, w, h, glass)
  line(c, [[x + w / 2, y + 1], [x + w / 2, y + h - 1]], mullion)
  line(c, [[x + 1, y + 4], [x + w - 1, y + 4]], mullion)
  line(c, [[x - 1, y + h + 1], [x + w + 1, y + h + 1]])
}

function painter(c: Canvas, t: number, night: boolean) {
  box(c, [-31, -24, 31, 31], 7)
  box(c, [-27, -20, 27, 27], 43, 7, night)
  front(c, -27, 27, 43, () => {
    for (const x of [6, 21, 36]) panes(c, x, 20, 10, 13, night)
    rect(c, 6, 6, 42, 8)
    for (let x = 9; x < 47; x += 4) rect(c, x, 8, 2, 4, BLACK, false)
  })
  flank(c, 27, 27, 43, () => {
    for (const x of [6, 20, 34]) panes(c, x, 14, 8, 14, night)
  })
  box(c, [-29, -22, 29, 29], 47, 43)
  box(c, [-18, -17, 15, 17], 76, 47, true)
  front(c, -18, 17, 76, () => {
    for (const x of [3, 24]) rect(c, x, 3, 5, 24)
    panes(c, 10, 5, 13, 19, night)
  })
  box(c, [-20, -19, 17, 19], 80, 76)
  c.save()
  c.translate(5, -126)
  c.rotate(-0.2 + Math.sin(t * 0.9) * 0.035)
  c.scale(1.25, 1)
  polygon(c, [[0, 0], [8, 15], [8, 52], [5, 56], [-5, 56], [-8, 52], [-8, 15]])
  polygon(c, [[-7, 16], [7, 16], [7, 43], [-7, 43]], BLACK, false)
  rect(c, -4, 17, 4, 25, WHITE, false)
  line(c, [[4, 17], [4, 42]], WHITE)
  polygon(c, [[0, 1], [3, 7], [-3, 7]], BLACK, false)
  for (const y of [45, 48, 51]) line(c, [[-7, y], [7, y]])
  c.restore()
}

function cinema(c: Canvas, t: number, night: boolean) {
  box(c, [-36, -22, 36, 31], 5)
  box(c, [-33, -19, 33, 27], 43, 5, true)
  front(c, -33, 27, 43, () => {
    for (const x of [5, 21, 37, 53]) panes(c, x, 24, 8, 13, night)
  })
  flank(c, 33, 27, 43, () => {
    for (const x of [6, 16, 26, 36]) panes(c, x, 15, 5, 18, night)
  })
  box(c, [-35, -21, 35, 29], 48, 43)
  box(c, [-24, -10, -14, 22], 66, 48)
  box(c, [14, -10, 24, 22], 66, 48)
  box(c, [-15, -13, 15, 24], 76, 48)
  box(c, [-9, -9, 9, 20], 87, 76)
  front(c, -15, 24, 76, () => {
    for (const x of [2, 5, 25, 28]) line(c, [[x, 0], [x, 25]])
    oval(c, 15, 12, 8, 8, BLACK)
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4 - t * 0.6
      oval(c, 15 + Math.cos(a) * 4.5, 12 + Math.sin(a) * 4.5, 1.4, 1.4, WHITE, false)
    }
    line(c, [[7, 21], [15, 26], [23, 21]])
    line(c, [[7, 24], [15, 29], [23, 24]])
  })
  front(c, -24, 22, 66, () => {
    for (const x of [2, 5, 42, 45]) line(c, [[x, 1], [x, 17]])
  })
  box(c, [-35, 21, 35, 36], 31, 22)
  front(c, -35, 36, 31, () => {
    rect(c, 0, 1, 70, 7, BLACK, false)
    const chase = Math.floor(t * 7) % 3
    for (let i = 0; i < 17; i++) {
      rect(c, 2 + i * 4, 3, 2, (i + chase) % 3 === 0 ? 3 : 1, WHITE, false)
    }
  })
}

function factory(c: Canvas, t: number, night: boolean) {
  box(c, [12, -32, 24, -20], 87, 0, true)
  box(c, [10, -34, 26, -18], 92, 87)
  roof(c, 92, () => rect(c, 13, -31, 10, 10, BLACK))
  const plume = t * 9
  for (let i = 2; i >= 0; i--) {
    const rise = (plume + i * 8) % 22
    const x = 46 + Math.round(rise / 3)
    const y = -98 - Math.round(rise)
    if (rise < 18) oval(c, x, y, 4 + rise / 8, 2 + rise / 10)
  }
  box(c, [-33, -23, 33, 31], 34, 0, night)
  for (const u of [-31, -10, 11]) {
    polygon(c, [point(u, 28, 50), point(u + 21, 28, 34), point(u, 28, 34)])
    polygon(c, [point(u, -20, 50), point(u + 21, -20, 34), point(u + 21, 28, 34), point(u, 28, 50)])
    for (let v = -16; v <= 25; v += 5) {
      line(c, [point(u + 2, v, 48.5), point(u + 19, v, 35.5)])
    }
    front(c, u, 31, 34, () => {
      panes(c, 3, 6, 13, 10, night)
      rect(c, 4, 23, 11, 10, BLACK)
      for (const y of [25, 28, 31]) line(c, [[5, y], [14, y]], WHITE)
    })
  }
  box(c, [-8, -8, 11, 7], 58, 34, true)
  c.save()
  c.translate(1, -78)
  c.rotate(t * 0.42)
  const teeth: Point[] = []
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2
    const radius = i % 4 === 1 || i % 4 === 2 ? 31 : 26
    teeth.push([Math.cos(angle) * radius, Math.sin(angle) * radius])
  }
  polygon(c, teeth, BLACK)
  oval(c, 0, 0, 24, 24)
  oval(c, 0, 0, 19, 19, BLACK)
  for (let i = 0; i < 5; i++) {
    c.rotate(Math.PI * 0.4)
    polygon(c, [[-2, 5], [2, 5], [5, 20], [-4, 20]], WHITE, false)
  }
  oval(c, 0, 0, 7, 7)
  oval(c, 0, 0, 3, 3, BLACK)
  c.restore()
}

function printLab(c: Canvas, t: number, night: boolean) {
  box(c, [-34, -26, 34, 30], 6)
  box(c, [-31, -22, 31, 26], 39, 6, true)
  front(c, -31, 26, 39, () => {
    for (const x of [4, 17, 43]) panes(c, x, 15, 10, 13, night)
    rect(c, 29, 13, 11, 20, BLACK)
    line(c, [[34, 15], [34, 33]], WHITE)
  })
  flank(c, 31, 26, 39, () => {
    for (const x of [5, 20, 35]) panes(c, x, 16, 9, 14, night)
  })
  box(c, [-33, -24, 33, 28], 43, 39)
  box(c, [-19, -18, -12, 13], 67, 43)
  box(c, [17, -18, 24, 13], 67, 43)
  polygon(c, [[-25, -83], [23, -59], [29, -31], [-19, -55]])
  oval(c, 25, -45, 9, 15)
  for (const [rx, ry] of [[6, 11], [3, 6]]) oval(c, 25, -45, rx, ry)
  const spoke = t * 1.7
  rect(c, 25 + Math.cos(spoke) * 5, -45 + Math.sin(spoke) * 9, 1, 2, BLACK, false)
  line(c, [[-24, -78], [19, -56]])
  line(c, [[-24, -59], [20, -37]])
  polygon(c, [[-25, -76], [17, -55], [13, -44], [-1, -37], [-11, -22], [-54, -43], [-45, -58], [-30, -66]])
  const phase = Math.floor(t * 7) % 6
  for (let i = phase; i < 17; i += 6) {
    const x = -26 - i * 0.9
    const y = -65 + i * 0.73
    line(c, [[x, y], [x + 14, y + 7]])
    line(c, [[x + 17, y + 8.5], [x + 26, y + 13]])
  }
  line(c, [[-49, -47], [-13, -29], [-9, -35], [-45, -53], [-49, -47]])
}

function macintosh(c: Canvas, t: number, night: boolean) {
  box(c, [-37, -34, 37, 37], 8)
  box(c, [-34, -28, 34, 34], 17, 8, true)
  polygon(c, [point(-35, 34, 17), point(35, 34, 17), point(35, 34, 117),
    point(32, 34, 121), point(-32, 34, 121), point(-35, 34, 117)])
  polygon(c, [point(35, 34, 17), point(35, -26, 17), point(35, -26, 112),
    point(32, -26, 121), point(32, 34, 121), point(35, 34, 117)])
  polygon(c, [point(-35, 34, 117), point(-32, 34, 121), point(32, 34, 121),
    point(32, -26, 121), point(-32, -26, 121), point(-35, -26, 117)])
  roof(c, 121, () => {
    polygon(c, chamfer(-15, -18, 30, 11, 3))
    rect(c, -10, -16, 20, 5, BLACK, false)
  })
  flank(c, 35, 34, 112, () => {
    stipple(c, 4, 4, 54, 87, night)
    line(c, [[3, 1], [3, 92]])
    line(c, [[54, 0], [54, 92]])
    rect(c, 13, 19, 33, 42)
    for (let y = 22; y < 59; y += 4) rect(c, 16, y, 27, 2, BLACK, false)
    rect(c, 42, 82, 6, 8, BLACK)
  })
  front(c, -35, 34, 121, () => {
    polygon(c, chamfer(6, 9, 58, 58, 5))
    polygon(c, chamfer(9, 12, 52, 50, 5), BLACK)
    polygon(c, chamfer(13, 16, 44, 42, 5), night ? WHITE : BLACK, false)
    const faceInk = night ? BLACK : WHITE
    const blink = (t + 0.45) % 3.9 > 3.72
    const glance = Math.round(Math.sin(t * 0.8) * 2)
    for (const x of [25, 41]) {
      rect(c, x + glance, 28, 4, blink ? 1 : 7, faceInk, false)
    }
    line(c, [[28, 42], [31, 45], [38, 45], [42, 41]], faceInk)
    rect(c, 33 + glance, 36, 2, 3, faceInk, false)
    line(c, [[15, 25], [15, 20], [21, 18]], night ? BLACK : WHITE)
    polygon(c, chamfer(31, 77, 31, 9, 2))
    rect(c, 33, 80, 26, 3, BLACK, false)
    rect(c, 60, 82, 1, 1, BLACK, false)
    const eject = (t + 2.8) % 7.5
    if (eject < 0.8) polygon(c, [[37, 82], [55, 82], [52, 88], [34, 88]])
    line(c, [[3, 70], [67, 70]])
    for (const x of [8, 12, 16, 20]) line(c, [[x, 87], [x, 93]])
    rect(c, 8, 77, 2, 2, BLACK, false)
    line(c, [[1, 98], [69, 98]])
  })
}

function observatory(c: Canvas, t: number, night: boolean) {
  box(c, [-34, -29, 34, 32], 5)
  box(c, [-28, -24, 28, 26], 29, 5, night)
  front(c, -28, 26, 29, () => {
    for (const x of [6, 23, 40]) {
      polygon(c, [[x, 18], [x, 9], [x + 3, 5], [x + 8, 5], [x + 11, 9], [x + 11, 18]], night ? WHITE : BLACK)
      line(c, [[x + 5, 6], [x + 5, 18]], night ? BLACK : WHITE)
    }
  })
  flank(c, 28, 26, 29, () => {
    for (const x of [6, 20, 34]) panes(c, x, 5, 8, 13, night)
  })
  box(c, [-30, -26, 30, 28], 35, 29)
  polygon(c, [[-39, -35], [-36, -46], [-28, -58], [-16, -66], [-6, -69], [8, -69],
    [20, -64], [30, -55], [36, -45], [38, -35], [30, -27], [13, -23], [-11, -23], [-30, -27]])
  line(c, [[-35, -41], [-24, -35], [-6, -32], [15, -33], [32, -38]])
  line(c, [[-22, -28], [-24, -39], [-20, -51], [-12, -62], [-4, -68]])
  line(c, [[1, -24], [-3, -37], [-2, -51], [2, -64], [8, -69]])
  line(c, [[22, -26], [24, -40], [20, -55], [13, -66]])
  for (let y = -44; y < -29; y += 3) stipple(c, 26, y, (0 - y) / 4 - 3, 1)
  polygon(c, [[-5, -57], [1, -68], [9, -69], [18, -62], [12, -52], [3, -49]], BLACK)
  c.save()
  c.translate(6, -59)
  c.rotate(-0.58 + Math.sin(t * 0.54) * 0.11)
  polygon(c, [[-9, -4], [10, -7], [40, -7], [45, -10], [50, -10], [50, 10],
    [45, 10], [40, 7], [10, 7], [-9, 4]])
  oval(c, 50, 0, 4, 10, BLACK)
  line(c, [[2, -4], [37, -4]])
  line(c, [[35, -6], [35, 6]])
  line(c, [[46, -8], [46, 8]])
  line(c, [[49, -5], [50, -3]], WHITE)
  c.restore()
}

function book(c: Canvas, bounds: Footprint, top: number, bottom: number, reverse: boolean) {
  const [u0, v0, u1, v1] = bounds
  box(c, [u0 + 1, v0 + 1, u1 - 2, v1 - 2], top - 2, bottom + 2)
  box(c, bounds, bottom + 2, bottom)
  box(c, bounds, top, top - 2)
  front(c, u0, v1, top, () => {
    rect(c, 0, 0, u1 - u0, top - bottom, reverse ? WHITE : BLACK)
    const ink = reverse ? BLACK : WHITE
    const band = top - bottom
    for (const x of [4, 8, u1 - u0 - 8, u1 - u0 - 4]) line(c, [[x, 1], [x, band - 1]], ink)
    polygon(c, [[15, band / 2], [20, 5], [25, band / 2], [20, band - 5]], ink, false)
  })
  flank(c, u1 - 1, v1 - 1, top, () => {
    rect(c, 0, 3, v1 - v0 - 1, top - bottom - 6)
    for (let y = 6; y < top - bottom - 4; y += 3) {
      line(c, [[1, y], [v1 - v0 - 6 - y % 5, y]])
    }
  })
}

function library(c: Canvas, t: number, night: boolean) {
  box(c, [-34, -31, 34, 35], 5)
  book(c, [-33, -27, 33, 33], 26, 5, false)
  book(c, [-28, -29, 31, 21], 46, 26, true)
  book(c, [-31, -17, 24, 25], 67, 46, false)
  roof(c, 67, () => {
    rect(c, -26, -12, 46, 32)
    rect(c, -24, -10, 42, 28)
    polygon(c, [[-17, 4], [-4, -5], [10, 4], [-4, 13]])
    polygon(c, [[-11, 4], [-4, -1], [4, 4], [-4, 9]], BLACK, false)
  })
  front(c, -33, 33, 26, () => {
    rect(c, 35, 6, 17, 14, WHITE)
    panes(c, 37, 7, 13, 13, night)
  })
  flank(c, 24, 25, 67, () => {
    const drift = Math.round(Math.sin(t * 2.4) * 2)
    polygon(c, [[10, 2], [16, 2], [17 + drift, 32], [14 + drift, 29], [11 + drift, 32]], BLACK)
    line(c, [[13, 4], [14 + drift, 26]], WHITE)
  })
}

function camera(c: Canvas, t: number, night: boolean) {
  box(c, [-34, -28, 34, 35], 7)
  box(c, [-32, -24, 32, 27], 54, 7, true)
  box(c, [-33, -25, 33, 28], 64, 54)
  front(c, -32, 27, 54, () => {
    rect(c, 1, 3, 62, 37, BLACK)
    for (let x = 4; x < 64; x += 4) {
      for (let y = 6; y < 38; y += 4) rect(c, x + y % 4, y, 1, 1, WHITE, false)
    }
  })
  flank(c, 32, 27, 54, () => {
    for (let x = 5; x < 47; x += 5) line(c, [[x, 5], [x, 39]])
    panes(c, 10, 26, 10, 12, night)
  })
  box(c, [-24, -16, -10, -2], 72, 64)
  box(c, [-4, -17, 18, 3], 78, 64)
  front(c, -4, 3, 78, () => {
    rect(c, 3, 2, 16, 9, BLACK)
    rect(c, 5, 4, 12, 5, WHITE, false)
    for (const x of [7, 10, 13, 16]) line(c, [[x, 4], [x, 9]])
  })
  front(c, -32, 28, 64, () => rect(c, 7, 2, 11, 6, BLACK))
  const extension = 8 + Math.round(Math.sin(t * 1.2) * 2)
  front(c, -32, 28, 64, () => {
    oval(c, 35, 34, 25, 25, BLACK)
    line(c, [[7, 5], [14, 5]], WHITE)
  })
  front(c, -32, 28 + extension, 64, () => {
    oval(c, 35, 34, 22, 23)
    oval(c, 35, 34, 19, 20, BLACK)
    oval(c, 35, 34, 15, 16)
    oval(c, 35, 34, 12, 13, BLACK)
    const iris = 3 + Math.sin(t * 1.2) * 2
    oval(c, 35, 34, iris, iris + 1, WHITE, false)
    line(c, [[27, 30], [29, 26], [33, 24]], WHITE)
    rect(c, 40, 39, 2, 1, WHITE, false)
  })
}

function postOffice(c: Canvas, t: number, night: boolean) {
  box(c, [-36, -23, 36, 33], 6)
  box(c, [-32, -19, 32, 29], 34, 6, night)
  front(c, -32, 29, 34, () => {
    for (const x of [5, 43]) {
      panes(c, x, 10, 15, 14, night)
      line(c, [[x - 1, 8], [x + 16, 8]])
    }
    rect(c, 25, 7, 14, 20, BLACK)
    polygon(c, [[22, 7], [32, 1], [42, 7]])
    line(c, [[32, 9], [32, 26]], WHITE)
    rect(c, 32, 16, 2, 2, WHITE, false)
  })
  flank(c, 32, 29, 34, () => {
    for (const x of [7, 20, 33]) panes(c, x, 9, 8, 13, night)
  })
  box(c, [-35, -22, 35, 32], 40, 34)
  box(c, [-25, -6, 26, 14], 47, 40)
  front(c, -31, 12, 89, () => {
    polygon(c, chamfer(0, 0, 65, 41, 3))
    line(c, [[2, 38], [24, 19]])
    line(c, [[63, 38], [41, 19]])
    polygon(c, [[1, 3], [31, 27], [35, 27], [64, 3]])
    line(c, [[5, 3], [60, 3]])
    oval(c, 33, 25, 5, 5, BLACK)
    rect(c, 31, 24, 4, 2, WHITE, false)
  })
  const [x, y] = point(24, -15, 40)
  rect(c, x, y - 63, 2, 63)
  oval(c, x + 1, y - 64, 2, 2, BLACK)
  const wave = Math.round(Math.sin(t * 3) * 3)
  polygon(c, [[x + 2, y - 61], [x + 10, y - 65 + wave], [x + 16, y - 62],
    [x + 25, y - 66 - wave], [x + 23, y - 54 - wave], [x + 16, y - 50],
    [x + 10, y - 52 + wave], [x + 2, y - 49]])
  line(c, [[x + 5, y - 56], [x + 10, y - 59 + wave], [x + 16, y - 56], [x + 21, y - 58 - wave]])
}

const buildings = [painter, cinema, factory, printLab, macintosh, observatory, library, camera, postOffice]

export function landmark(c: CanvasRenderingContext2D, id: number, t: number, night: boolean): void {
  const draw = buildings[id]
  if (!draw) return

  c.save()
  c.lineWidth = 1
  c.lineJoin = 'bevel'
  c.lineCap = 'butt'
  c.strokeStyle = BLACK
  c.setLineDash([])
  draw(c, t, night)
  c.restore()
}
