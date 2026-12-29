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

export function isPointInsideObstacle(
  obstacles: WalkableRect[],
  x: number,
  y: number,
  obstacleMargin: number = 0
): boolean {
  for (const obs of obstacles) {
    if (
      x >= obs.x - obstacleMargin &&
      x <= obs.x + obs.width + obstacleMargin &&
      y >= obs.y - obstacleMargin &&
      y <= obs.y + obs.height + obstacleMargin
    ) {
      return true;
    }
  }
  return false;
}

export function isPointOnWalkablePath(
  pathPolygons: WalkableRect[],
  x: number,
  y: number,
  margin: number = 0,
  obstacles: WalkableRect[] = [],
  obstacleMargin: number = 0
): boolean {
  if (obstacles.length > 0 && isPointInsideObstacle(obstacles, x, y, obstacleMargin)) {
    return false;
  }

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

function pushOutOfObstacles(
  pathPolygons: WalkableRect[],
  obstacles: WalkableRect[],
  x: number,
  y: number,
  internalMargin: number,
  obstaclePad: number
): { x: number; y: number } {
  if (obstacles.length === 0 || !isPointInsideObstacle(obstacles, x, y, obstaclePad)) {
    return { x, y };
  }

  // Generate candidate points along the padded perimeter of each overlapping obstacle
  // and pick the closest candidate that lies cleanly on a walkable polygon outside all obstacles.
  const candidates: { x: number; y: number }[] = [];

  for (const obs of obstacles) {
    const left = obs.x - obstaclePad - 0.5;
    const right = obs.x + obs.width + obstaclePad + 0.5;
    const top = obs.y - obstaclePad - 0.5;
    const bottom = obs.y + obs.height + obstaclePad + 0.5;

    const clampedX = clamp(x, left, right);
    const clampedY = clamp(y, top, bottom);

    candidates.push(
      { x: left, y: clampedY },
      { x: right, y: clampedY },
      { x: clampedX, y: top },
      { x: clampedX, y: bottom },
      { x: left, y: top },
      { x: right, y: top },
      { x: left, y: bottom },
      { x: right, y: bottom }
    );
  }

  let bestX = x;
  let bestY = y;
  let minDistSq = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    if (
      isPointOnWalkablePath(
        pathPolygons,
        cand.x,
        cand.y,
        -internalMargin,
        obstacles,
        obstaclePad
      )
    ) {
      const dSq = (cand.x - x) * (cand.x - x) + (cand.y - y) * (cand.y - y);
      if (dSq < minDistSq) {
        minDistSq = dSq;
        bestX = cand.x;
        bestY = cand.y;
      }
    }
  }

  if (minDistSq < Number.POSITIVE_INFINITY) {
    return { x: bestX, y: bestY };
  }

  // Fallback: relax internal polygon margin to 0 if corridor around obstacle is snug
  for (const cand of candidates) {
    if (isPointOnWalkablePath(pathPolygons, cand.x, cand.y, 0, obstacles, obstaclePad)) {
      const dSq = (cand.x - x) * (cand.x - x) + (cand.y - y) * (cand.y - y);
      if (dSq < minDistSq) {
        minDistSq = dSq;
        bestX = cand.x;
        bestY = cand.y;
      }
    }
  }

  return { x: bestX, y: bestY };
}

export function getClosestPointOnWalkablePath(
  pathPolygons: WalkableRect[],
  x: number,
  y: number,
  obstacles: WalkableRect[] = [],
  internalMargin: number = 4,
  obstaclePad: number = 2
): { x: number; y: number } {
  if (pathPolygons.length === 0) {
    return { x, y };
  }

  let bestX = x;
  let bestY = y;
  let minDistanceSq = Number.POSITIVE_INFINITY;

  for (const poly of pathPolygons) {
    // Clamp with a small internal margin so the point is safely inside the corridor
    const minX = poly.x + internalMargin;
    const maxX = poly.x + poly.width - internalMargin;
    const minY = poly.y + internalMargin;
    const maxY = poly.y + poly.height - internalMargin;

    const clampedX = minX <= maxX ? clamp(x, minX, maxX) : poly.x + poly.width / 2;
    const clampedY = minY <= maxY ? clamp(y, minY, maxY) : poly.y + poly.height / 2;

    const adjusted = pushOutOfObstacles(
      pathPolygons,
      obstacles,
      clampedX,
      clampedY,
      Math.min(internalMargin, 1),
      obstaclePad
    );

    if (
      obstacles.length > 0 &&
      isPointInsideObstacle(obstacles, adjusted.x, adjusted.y, obstaclePad * 0.5)
    ) {
      continue;
    }

    const dSq = (x - adjusted.x) * (x - adjusted.x) + (y - adjusted.y) * (y - adjusted.y);
    if (dSq < minDistanceSq) {
      minDistanceSq = dSq;
      bestX = adjusted.x;
      bestY = adjusted.y;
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
  margin: number = 0,
  obstacles: WalkableRect[] = [],
  obstacleMargin: number = 0,
  sampleStep: number = 4
): boolean {
  if (!isPointOnWalkablePath(pathPolygons, x2, y2, margin, obstacles, obstacleMargin)) {
    return false;
  }

  const dist = distanceBetween(x1, y1, x2, y2);
  if (dist < 0.001) {
    return isPointOnWalkablePath(pathPolygons, x1, y1, margin, obstacles, obstacleMargin);
  }

  const steps = Math.max(1, Math.ceil(dist / sampleStep));
  const dx = (x2 - x1) / steps;
  const dy = (y2 - y1) / steps;

  for (let i = 1; i < steps; i++) {
    const sx = x1 + dx * i;
    const sy = y1 + dy * i;
    if (!isPointOnWalkablePath(pathPolygons, sx, sy, margin, obstacles, obstacleMargin)) {
      return false;
    }
  }

  return true;
}

export function findPath(
  pathPolygons: WalkableRect[],
  canvasW: number,
  canvasH: number,
  tileSize: number,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  obstacles: WalkableRect[] = [],
  obstacleMargin: number = 0
): { x: number; y: number }[] {
  const sampleStep = Math.max(0.5, Math.min(4, tileSize * 0.4));

  const cellMargin = Math.min(2, tileSize * 0.15);

  // 1. Direct Line-of-Sight check (fastest path: ~0ms)
  if (
    hasDirectLineOfSight(
      pathPolygons,
      startX,
      startY,
      targetX,
      targetY,
      cellMargin,
      obstacles,
      obstacleMargin,
      sampleStep
    )
  ) {
    return [{ x: targetX, y: targetY }];
  }

  // 2. Orthogonal + Diagonal A* Grid Pathfinding
  const COLS = Math.max(1, Math.ceil(canvasW / tileSize));
  const ROWS = Math.max(1, Math.ceil(canvasH / tileSize));
  const TOTAL_CELLS = COLS * ROWS;

  const toCell = (x: number, y: number) => ({
    c: clamp(Math.floor(x / tileSize), 0, COLS - 1),
    r: clamp(Math.floor(y / tileSize), 0, ROWS - 1),
  });

  const startCell = toCell(startX, startY);
  const targetCell = toCell(targetX, targetY);
  const isCellWalkable = (c: number, r: number): boolean => {
    const cx = c * tileSize + tileSize / 2;
    const cy = r * tileSize + tileSize / 2;
    return isPointOnWalkablePath(pathPolygons, cx, cy, cellMargin, obstacles, obstacleMargin);
  };

  const getNearestWalkableCell = (orig: { c: number; r: number }, refX: number, refY: number) => {
    if (isCellWalkable(orig.c, orig.r)) return orig;
    let best: { c: number; r: number } | null = null;
    let bestDistSq = Number.POSITIVE_INFINITY;
    for (let radius = 1; radius <= 6; radius++) {
      for (let dc = -radius; dc <= radius; dc++) {
        for (let dr = -radius; dr <= radius; dr++) {
          const nc = orig.c + dc;
          const nr = orig.r + dr;
          if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && isCellWalkable(nc, nr)) {
            const cx = nc * tileSize + tileSize / 2;
            const cy = nr * tileSize + tileSize / 2;
            const dSq = (cx - refX) * (cx - refX) + (cy - refY) * (cy - refY);
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              best = { c: nc, r: nr };
            }
          }
        }
      }
      if (best) return best;
    }
    return orig;
  };

  const actualStart = getNearestWalkableCell(startCell, startX, startY);
  const actualTarget = getNearestWalkableCell(targetCell, targetX, targetY);

  if (actualStart.c === actualTarget.c && actualStart.r === actualTarget.r) {
    if (
      isPointOnWalkablePath(pathPolygons, targetX, targetY, cellMargin, obstacles, obstacleMargin)
    ) {
      return [{ x: targetX, y: targetY }];
    }
    return [];
  }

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
    Math.hypot(c - actualTarget.c, r - actualTarget.r);

  let found = false;
  let iterations = 0;
  const maxIterations = Math.max(5000, TOTAL_CELLS * 2);

  const dirs = [
    { dc: 1, dr: 0, cost: 1 },
    { dc: -1, dr: 0, cost: 1 },
    { dc: 0, dr: 1, cost: 1 },
    { dc: 0, dr: -1, cost: 1 },
    { dc: 1, dr: 1, cost: Math.SQRT2 },
    { dc: 1, dr: -1, cost: Math.SQRT2 },
    { dc: -1, dr: 1, cost: Math.SQRT2 },
    { dc: -1, dr: -1, cost: Math.SQRT2 },
  ];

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

    for (const d of dirs) {
      const nc = currC + d.dc;
      const nr = currR + d.dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nbId = nr * COLS + nc;
      if (inClosed[nbId]) continue;
      if (!isCellWalkable(nc, nr)) continue;

      // Prevent diagonal corner-cutting past blocked orthogonal neighbors
      if (d.dc !== 0 && d.dr !== 0) {
        if (!isCellWalkable(currC + d.dc, currR) || !isCellWalkable(currC, currR + d.dr)) {
          continue;
        }
      }

      const tentativeG = currG + d.cost;
      if (tentativeG < gScore[nbId]) {
        cameFrom[nbId] = currentId;
        gScore[nbId] = tentativeG;
        const fScore = tentativeG + heuristic(nc, nr);
        pushHeap(nbId, fScore);
      }
    }
  }

  if (!found) {
    return [];
  }

  // Reconstruct path, preserving cell centers so corners around obstacles are never clipped
  const cellPoints: { x: number; y: number }[] = [];
  let curr = targetId;
  while (curr !== -1) {
    const c = curr % COLS;
    const r = Math.floor(curr / COLS);
    cellPoints.push({ x: c * tileSize + tileSize / 2, y: r * tileSize + tileSize / 2 });
    if (curr === startId) break;
    curr = cameFrom[curr];
  }
  cellPoints.reverse();

  // Drop start/end cell centers if they sit behind start or past target to prevent initial backtracking
  if (cellPoints.length >= 2) {
    const c0 = cellPoints[0];
    const c1 = cellPoints[1];
    const dotStart = (c0.x - startX) * (c1.x - startX) + (c0.y - startY) * (c1.y - startY);
    if (dotStart <= 0) {
      cellPoints.shift();
    }
  }
  if (cellPoints.length >= 2) {
    const cLast = cellPoints[cellPoints.length - 1];
    const cPrev = cellPoints[cellPoints.length - 2];
    const dotEnd = (cLast.x - targetX) * (cPrev.x - targetX) + (cLast.y - targetY) * (cPrev.y - targetY);
    if (dotEnd <= 0) {
      cellPoints.pop();
    }
  }

  const rawPoints: { x: number; y: number }[] = [
    { x: startX, y: startY },
    ...cellPoints,
    { x: targetX, y: targetY },
  ];

  // 3. String-Pulling / Line-of-Sight smoothing (respecting obstacles)
  const smoothed: { x: number; y: number }[] = [];
  let currentIndex = 0;

  while (currentIndex < rawPoints.length - 1) {
    let furthestVisible = currentIndex + 1;
    for (let k = rawPoints.length - 1; k > currentIndex + 1; k--) {
      if (
        hasDirectLineOfSight(
          pathPolygons,
          rawPoints[currentIndex].x,
          rawPoints[currentIndex].y,
          rawPoints[k].x,
          rawPoints[k].y,
          cellMargin,
          obstacles,
          obstacleMargin,
          sampleStep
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
