export interface WalkableRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function distanceBetween(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function isPointOnWalkablePath(
  pathPolygons: WalkableRect[],
  x: number,
  y: number,
  margin: number = 0
): boolean {
  for (const poly of pathPolygons) {
    const minX = poly.x - margin;
    const maxX = poly.x + poly.width + margin;
    const minY = poly.y - margin;
    const maxY = poly.y + poly.height + margin;
    if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
      return true;
    }
  }
  return false;
}

export function getClosestPointOnWalkablePath(
  pathPolygons: WalkableRect[],
  x: number,
  y: number
): { x: number; y: number } {
  if (pathPolygons.length === 0) {
    return { x, y };
  }

  let bestX = x;
  let bestY = y;
  let minDistanceSq = Number.POSITIVE_INFINITY;

  for (const poly of pathPolygons) {
    // Clamp with a small internal margin so the point is safely inside the corridor
    const minX = poly.x + 4;
    const maxX = poly.x + poly.width - 4;
    const minY = poly.y + 4;
    const maxY = poly.y + poly.height - 4;

    const clampedX = minX <= maxX ? clamp(x, minX, maxX) : poly.x + poly.width / 2;
    const clampedY = minY <= maxY ? clamp(y, minY, maxY) : poly.y + poly.height / 2;

    const dSq = (x - clampedX) * (x - clampedX) + (y - clampedY) * (y - clampedY);
    if (dSq < minDistanceSq) {
      minDistanceSq = dSq;
      bestX = clampedX;
      bestY = clampedY;
    }
  }

  return { x: bestX, y: bestY };
}

export function hasDirectLineOfSight(
  pathPolygons: WalkableRect[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  margin: number = 0
): boolean {
  const dist = distanceBetween(x1, y1, x2, y2);
  if (dist < 6) return true;

  const stepSize = 10;
  const steps = Math.ceil(dist / stepSize);
  const dx = (x2 - x1) / steps;
  const dy = (y2 - y1) / steps;

  for (let i = 1; i < steps; i++) {
    const sx = x1 + dx * i;
    const sy = y1 + dy * i;
    if (!isPointOnWalkablePath(pathPolygons, sx, sy, margin)) {
      return false;
    }
  }

  return isPointOnWalkablePath(pathPolygons, x2, y2, margin);
}

export function findPath(
  pathPolygons: WalkableRect[],
  canvasW: number,
  canvasH: number,
  tileSize: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number
): { x: number; y: number }[] {
  // 1. Direct Line-of-Sight check (fastest path: ~0ms)
  if (hasDirectLineOfSight(pathPolygons, startX, startY, targetX, targetY, 0)) {
    return [{ x: targetX, y: targetY }];
  }

  // 2. Orthogonal A* Grid Pathfinding
  const COLS = Math.ceil(canvasW / tileSize);
  const ROWS = Math.ceil(canvasH / tileSize);
  const TOTAL_CELLS = COLS * ROWS;

  const toCell = (x: number, y: number) => ({
    c: clamp(Math.floor(x / tileSize), 0, COLS - 1),
    r: clamp(Math.floor(y / tileSize), 0, ROWS - 1),
  });

  const startCell = toCell(startX, startY);
  const targetCell = toCell(targetX, targetY);

  if (startCell.c === targetCell.c && startCell.r === targetCell.r) {
    return [{ x: targetX, y: targetY }];
  }

  const isCellWalkable = (c: number, r: number): boolean => {
    const cx = c * tileSize + tileSize / 2;
    const cy = r * tileSize + tileSize / 2;
    return isPointOnWalkablePath(pathPolygons, cx, cy, 2);
  };

  const getNearestWalkableCell = (orig: { c: number; r: number }) => {
    if (isCellWalkable(orig.c, orig.r)) return orig;
    for (let radius = 1; radius <= 4; radius++) {
      for (let dc = -radius; dc <= radius; dc++) {
        for (let dr = -radius; dr <= radius; dr++) {
          const nc = orig.c + dc;
          const nr = orig.r + dr;
          if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && isCellWalkable(nc, nr)) {
            return { c: nc, r: nr };
          }
        }
      }
    }
    return orig;
  };

  const actualStart = getNearestWalkableCell(startCell);
  const actualTarget = getNearestWalkableCell(targetCell);

  const startId = actualStart.r * COLS + actualStart.c;
  const targetId = actualTarget.r * COLS + actualTarget.c;

  const gScore = new Float32Array(TOTAL_CELLS).fill(1e9);
  const cameFrom = new Int32Array(TOTAL_CELLS).fill(-1);
  const inClosed = new Uint8Array(TOTAL_CELLS);

  const heapIds: number[] = [startId];
  const heapScores: number[] = [0];

  const pushHeap = (id: number, f: number) => {
    heapIds.push(id);
    heapScores.push(f);
    let idx = heapIds.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heapScores[idx] < heapScores[parent]) {
        const tid = heapIds[idx];
        heapIds[idx] = heapIds[parent];
        heapIds[parent] = tid;
        const ts = heapScores[idx];
        heapScores[idx] = heapScores[parent];
        heapScores[parent] = ts;
        idx = parent;
      } else {
        break;
      }
    }
  };

  const popHeap = (): number => {
    const topId = heapIds[0];
    const lastId = heapIds.pop()!;
    const lastScore = heapScores.pop()!;
    if (heapIds.length > 0) {
      heapIds[0] = lastId;
      heapScores[0] = lastScore;
      let idx = 0;
      const len = heapIds.length;
      while (true) {
        const left = (idx << 1) + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && heapScores[left] < heapScores[smallest]) smallest = left;
        if (right < len && heapScores[right] < heapScores[smallest]) smallest = right;
        if (smallest !== idx) {
          const tid = heapIds[idx];
          heapIds[idx] = heapIds[smallest];
          heapIds[smallest] = tid;
          const ts = heapScores[idx];
          heapScores[idx] = heapScores[smallest];
          heapScores[smallest] = ts;
          idx = smallest;
        } else {
          break;
        }
      }
    }
    return topId;
  };

  gScore[startId] = 0;
  const heuristic = (c: number, r: number) =>
    Math.abs(c - actualTarget.c) + Math.abs(r - actualTarget.r);

  let found = false;
  let iterations = 0;
  const maxIterations = 2500;

  while (heapIds.length > 0 && iterations++ < maxIterations) {
    const currentId = popHeap();
    if (currentId === targetId) {
      found = true;
      break;
    }

    if (inClosed[currentId]) continue;
    inClosed[currentId] = 1;

    const currC = currentId % COLS;
    const currR = Math.floor(currentId / COLS);
    const currG = gScore[currentId];

    const neighbors = [
      { c: currC + 1, r: currR },
      { c: currC - 1, r: currR },
      { c: currC, r: currR + 1 },
      { c: currC, r: currR - 1 },
    ];

    for (const nb of neighbors) {
      if (nb.c < 0 || nb.c >= COLS || nb.r < 0 || nb.r >= ROWS) continue;
      const nbId = nb.r * COLS + nb.c;
      if (inClosed[nbId]) continue;
      if (!isCellWalkable(nb.c, nb.r)) continue;

      const tentativeG = currG + 1;
      if (tentativeG < gScore[nbId]) {
        cameFrom[nbId] = currentId;
        gScore[nbId] = tentativeG;
        const fScore = tentativeG + heuristic(nb.c, nb.r);
        pushHeap(nbId, fScore);
      }
    }
  }

  if (!found) {
    return [{ x: targetX, y: targetY }];
  }

  // Reconstruct path
  const rawPoints: { x: number; y: number }[] = [];
  let curr = targetId;
  while (curr !== -1) {
    const c = curr % COLS;
    const r = Math.floor(curr / COLS);
    rawPoints.push({ x: c * tileSize + tileSize / 2, y: r * tileSize + tileSize / 2 });
    if (curr === startId) break;
    curr = cameFrom[curr];
  }
  rawPoints.reverse();

  if (rawPoints.length <= 1) {
    return [{ x: targetX, y: targetY }];
  }

  rawPoints[0] = { x: startX, y: startY };
  rawPoints[rawPoints.length - 1] = { x: targetX, y: targetY };

  // 3. String-Pulling / Line-of-Sight smoothing
  const smoothed: { x: number; y: number }[] = [];
  let currentIndex = 0;

  while (currentIndex < rawPoints.length - 1) {
    let furthestVisible = currentIndex + 1;
    for (let k = rawPoints.length - 1; k > currentIndex; k--) {
      if (
        hasDirectLineOfSight(
          pathPolygons,
          rawPoints[currentIndex].x,
          rawPoints[currentIndex].y,
          rawPoints[k].x,
          rawPoints[k].y,
          0
        )
      ) {
        furthestVisible = k;
        break;
      }
    }
    smoothed.push(rawPoints[furthestVisible]);
    currentIndex = furthestVisible;
  }

  if (smoothed.length > 0) {
    smoothed[smoothed.length - 1] = { x: targetX, y: targetY };
  } else {
    smoothed.push({ x: targetX, y: targetY });
  }

  return smoothed;
}
