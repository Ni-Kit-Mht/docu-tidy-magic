export interface Point {
  x: number;
  y: number;
}

export interface Corners {
  topLeft: Point;
  topRight: Point;
  bottomLeft: Point;
  bottomRight: Point;
}

/**
 * Apply perspective transformation to an image using 4 corner points
 */
export const applyPerspectiveTransform = (
  sourceCanvas: HTMLCanvasElement,
  corners: Corners,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement => {
  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = targetWidth;
  outputCanvas.height = targetHeight;
  const ctx = outputCanvas.getContext('2d');
  
  if (!ctx) throw new Error('Could not get canvas context');

  // Source points (from detected corners)
  const src = [
    corners.topLeft.x, corners.topLeft.y,
    corners.topRight.x, corners.topRight.y,
    corners.bottomRight.x, corners.bottomRight.y,
    corners.bottomLeft.x, corners.bottomLeft.y,
  ];

  // Destination points (perfect rectangle)
  const dst = [
    0, 0,
    targetWidth, 0,
    targetWidth, targetHeight,
    0, targetHeight,
  ];

  // Calculate transformation matrix
  const transform = getTransformMatrix(src, dst);

  // Apply transformation pixel by pixel
  const sourceData = sourceCanvas.getContext('2d')?.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  if (!sourceData) throw new Error('Could not get source image data');

  const outputData = ctx.createImageData(targetWidth, targetHeight);

  for (let y = 0; y < targetHeight; y++) {
    for (let x = 0; x < targetWidth; x++) {
      // Transform destination coordinates to source coordinates
      const srcPoint = transformPoint(x, y, transform);
      
      const srcX = Math.round(srcPoint.x);
      const srcY = Math.round(srcPoint.y);

      // Check if source point is within bounds
      if (srcX >= 0 && srcX < sourceCanvas.width && srcY >= 0 && srcY < sourceCanvas.height) {
        const srcIndex = (srcY * sourceCanvas.width + srcX) * 4;
        const dstIndex = (y * targetWidth + x) * 4;

        // Copy pixel data
        outputData.data[dstIndex] = sourceData.data[srcIndex];
        outputData.data[dstIndex + 1] = sourceData.data[srcIndex + 1];
        outputData.data[dstIndex + 2] = sourceData.data[srcIndex + 2];
        outputData.data[dstIndex + 3] = sourceData.data[srcIndex + 3];
      }
    }
  }

  ctx.putImageData(outputData, 0, 0);
  return outputCanvas;
};

/**
 * Calculate perspective transformation matrix
 */
function getTransformMatrix(src: number[], dst: number[]): number[] {
  // Solve system of linear equations for perspective transform
  // Using 8-parameter perspective transformation
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = src[i * 2];
    const sy = src[i * 2 + 1];
    const dx = dst[i * 2];
    const dy = dst[i * 2 + 1];

    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dx, dy);
  }

  // Solve using Gaussian elimination
  return gaussianElimination(A, b);
}

/**
 * Transform a point using the transformation matrix
 */
function transformPoint(x: number, y: number, matrix: number[]): Point {
  const w = matrix[6] * x + matrix[7] * y + 1;
  return {
    x: (matrix[0] * x + matrix[1] * y + matrix[2]) / w,
    y: (matrix[3] * x + matrix[4] * y + matrix[5]) / w,
  };
}

/**
 * Solve system of linear equations using Gaussian elimination
 */
function gaussianElimination(A: number[][], b: number[]): number[] {
  const n = A.length;
  const augmented = A.map((row, i) => [...row, b[i]]);

  // Forward elimination
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(augmented[k][i]) > Math.abs(augmented[maxRow][i])) {
        maxRow = k;
      }
    }
    [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];

    for (let k = i + 1; k < n; k++) {
      const factor = augmented[k][i] / augmented[i][i];
      for (let j = i; j <= n; j++) {
        augmented[k][j] -= factor * augmented[i][j];
      }
    }
  }

  // Back substitution
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = augmented[i][n];
    for (let j = i + 1; j < n; j++) {
      x[i] -= augmented[i][j] * x[j];
    }
    x[i] /= augmented[i][i];
  }

  return x;
}
