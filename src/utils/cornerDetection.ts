import { Corners, Point } from "./perspectiveTransform";

/**
 * Detect document corners using edge detection
 */
export const detectCorners = (
  canvas: HTMLCanvasElement
): Corners | null => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const edges = detectEdges(imageData);
  
  // Find contours in edge image
  const contours = findContours(edges, canvas.width, canvas.height);
  
  // Find largest quadrilateral contour
  const docContour = findLargestQuadrilateral(contours, canvas.width, canvas.height);
  
  if (docContour) {
    return docContour;
  }

  // Fallback: return corners with 10% margin from edges
  const margin = 0.1;
  return {
    topLeft: { x: canvas.width * margin, y: canvas.height * margin },
    topRight: { x: canvas.width * (1 - margin), y: canvas.height * margin },
    bottomRight: { x: canvas.width * (1 - margin), y: canvas.height * (1 - margin) },
    bottomLeft: { x: canvas.width * margin, y: canvas.height * (1 - margin) },
  };
};

/**
 * Simple edge detection using Sobel operator
 */
function detectEdges(imageData: ImageData): Uint8ClampedArray {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;
  const edges = new Uint8ClampedArray(width * height);

  // Convert to grayscale and apply Sobel operator
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      
      // Sobel kernels
      let gx = 0, gy = 0;
      
      // Simplified Sobel calculation
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const i = ((y + dy) * width + (x + dx)) * 4;
          const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
          
          gx += gray * dx;
          gy += gray * dy;
        }
      }
      
      const magnitude = Math.sqrt(gx * gx + gy * gy);
      edges[y * width + x] = magnitude > 50 ? 255 : 0;
    }
  }

  return edges;
}

/**
 * Find contours in binary edge image
 */
function findContours(
  edges: Uint8ClampedArray,
  width: number,
  height: number
): Point[][] {
  const contours: Point[][] = [];
  const visited = new Uint8ClampedArray(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (edges[idx] === 255 && !visited[idx]) {
        const contour = traceContour(edges, visited, x, y, width, height);
        if (contour.length > 50) {
          contours.push(contour);
        }
      }
    }
  }

  return contours;
}

/**
 * Trace a contour starting from a point
 */
function traceContour(
  edges: Uint8ClampedArray,
  visited: Uint8ClampedArray,
  startX: number,
  startY: number,
  width: number,
  height: number
): Point[] {
  const contour: Point[] = [];
  const stack: Point[] = [{ x: startX, y: startY }];

  while (stack.length > 0) {
    const point = stack.pop()!;
    const idx = point.y * width + point.x;

    if (
      point.x < 0 || point.x >= width ||
      point.y < 0 || point.y >= height ||
      visited[idx] || edges[idx] !== 255
    ) {
      continue;
    }

    visited[idx] = 1;
    contour.push(point);

    // Add 8-connected neighbors
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx !== 0 || dy !== 0) {
          stack.push({ x: point.x + dx, y: point.y + dy });
        }
      }
    }
  }

  return contour;
}

/**
 * Find largest quadrilateral in contours
 */
function findLargestQuadrilateral(
  contours: Point[][],
  width: number,
  height: number
): Corners | null {
  let maxArea = 0;
  let bestCorners: Corners | null = null;

  for (const contour of contours) {
    // Approximate contour to polygon
    const epsilon = 0.02 * arcLength(contour);
    const approx = approximatePolygon(contour, epsilon);

    // Check if it's a quadrilateral
    if (approx.length === 4) {
      const area = contourArea(approx);
      
      // Must be at least 10% of image area
      if (area > width * height * 0.1 && area > maxArea) {
        maxArea = area;
        
        // Order corners: top-left, top-right, bottom-right, bottom-left
        const sorted = sortCorners(approx);
        bestCorners = {
          topLeft: sorted[0],
          topRight: sorted[1],
          bottomRight: sorted[2],
          bottomLeft: sorted[3],
        };
      }
    }
  }

  return bestCorners;
}

/**
 * Calculate contour arc length
 */
function arcLength(contour: Point[]): number {
  let length = 0;
  for (let i = 0; i < contour.length; i++) {
    const p1 = contour[i];
    const p2 = contour[(i + 1) % contour.length];
    length += Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
  }
  return length;
}

/**
 * Approximate polygon using Douglas-Peucker algorithm
 */
function approximatePolygon(points: Point[], epsilon: number): Point[] {
  if (points.length < 3) return points;

  const douglasPeucker = (pts: Point[], eps: number): Point[] => {
    let maxDist = 0;
    let maxIndex = 0;
    const end = pts.length - 1;

    for (let i = 1; i < end; i++) {
      const dist = perpendicularDistance(pts[i], pts[0], pts[end]);
      if (dist > maxDist) {
        maxDist = dist;
        maxIndex = i;
      }
    }

    if (maxDist > eps) {
      const left = douglasPeucker(pts.slice(0, maxIndex + 1), eps);
      const right = douglasPeucker(pts.slice(maxIndex), eps);
      return [...left.slice(0, -1), ...right];
    }

    return [pts[0], pts[end]];
  };

  return douglasPeucker(points, epsilon);
}

/**
 * Calculate perpendicular distance from point to line
 */
function perpendicularDistance(point: Point, lineStart: Point, lineEnd: Point): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const norm = Math.sqrt(dx * dx + dy * dy);
  
  if (norm === 0) return 0;
  
  return Math.abs((dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x) / norm);
}

/**
 * Calculate contour area
 */
function contourArea(points: Point[]): number {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * Sort corners in order: top-left, top-right, bottom-right, bottom-left
 */
function sortCorners(points: Point[]): Point[] {
  // Calculate centroid
  const centroid = {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  };

  // Sort by angle from centroid
  const sorted = points.slice().sort((a, b) => {
    const angleA = Math.atan2(a.y - centroid.y, a.x - centroid.x);
    const angleB = Math.atan2(b.y - centroid.y, b.x - centroid.x);
    return angleA - angleB;
  });

  // Find top-left (smallest x + y sum)
  let minIdx = 0;
  let minSum = sorted[0].x + sorted[0].y;
  
  for (let i = 1; i < sorted.length; i++) {
    const sum = sorted[i].x + sorted[i].y;
    if (sum < minSum) {
      minSum = sum;
      minIdx = i;
    }
  }

  // Rotate array to start with top-left
  return [...sorted.slice(minIdx), ...sorted.slice(0, minIdx)];
}
