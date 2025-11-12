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
 * Ensures no pixel loss by using bilinear interpolation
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
  const ctx = outputCanvas.getContext('2d', { willReadFrequently: true });
  
  if (!ctx) throw new Error('Could not get canvas context');

  // Get source image data
  const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sourceCtx) throw new Error('Could not get source canvas context');
  
  const sourceData = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const outputData = ctx.createImageData(targetWidth, targetHeight);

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

  // Calculate inverse transformation matrix (from destination to source)
  const invTransform = getInverseTransformMatrix(src, dst);

  // Apply transformation with bilinear interpolation
  for (let y = 0; y < targetHeight; y++) {
    for (let x = 0; x < targetWidth; x++) {
      // Transform destination coordinates to source coordinates
      const srcPoint = transformPoint(x, y, invTransform);
      
      // Use bilinear interpolation for better quality
      const pixel = bilinearInterpolate(sourceData, srcPoint.x, srcPoint.y);
      
      const dstIndex = (y * targetWidth + x) * 4;
      outputData.data[dstIndex] = pixel.r;
      outputData.data[dstIndex + 1] = pixel.g;
      outputData.data[dstIndex + 2] = pixel.b;
      outputData.data[dstIndex + 3] = pixel.a;
    }
  }

  ctx.putImageData(outputData, 0, 0);
  return outputCanvas;
};

/**
 * Bilinear interpolation for smooth pixel sampling
 */
function bilinearInterpolate(
  imageData: ImageData,
  x: number,
  y: number
): { r: number; g: number; b: number; a: number } {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;

  // Clamp coordinates to image bounds
  x = Math.max(0, Math.min(x, width - 1));
  y = Math.max(0, Math.min(y, height - 1));

  const x1 = Math.floor(x);
  const y1 = Math.floor(y);
  const x2 = Math.min(x1 + 1, width - 1);
  const y2 = Math.min(y1 + 1, height - 1);

  const dx = x - x1;
  const dy = y - y1;

  // Get pixel values at four corners
  const getPixel = (px: number, py: number) => {
    const idx = (py * width + px) * 4;
    return {
      r: data[idx],
      g: data[idx + 1],
      b: data[idx + 2],
      a: data[idx + 3],
    };
  };

  const p11 = getPixel(x1, y1);
  const p21 = getPixel(x2, y1);
  const p12 = getPixel(x1, y2);
  const p22 = getPixel(x2, y2);

  // Bilinear interpolation
  const interpolate = (v11: number, v21: number, v12: number, v22: number) => {
    const v1 = v11 * (1 - dx) + v21 * dx;
    const v2 = v12 * (1 - dx) + v22 * dx;
    return v1 * (1 - dy) + v2 * dy;
  };

  return {
    r: Math.round(interpolate(p11.r, p21.r, p12.r, p22.r)),
    g: Math.round(interpolate(p11.g, p21.g, p12.g, p22.g)),
    b: Math.round(interpolate(p11.b, p21.b, p12.b, p22.b)),
    a: Math.round(interpolate(p11.a, p21.a, p12.a, p22.a)),
  };
}

/**
 * Calculate inverse perspective transformation matrix
 */
function getInverseTransformMatrix(src: number[], dst: number[]): number[] {
  // We want to go from dst to src, so swap the parameters
  return getTransformMatrix(dst, src);
}

/**
 * Calculate perspective transformation matrix
 */
function getTransformMatrix(src: number[], dst: number[]): number[] {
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
 * Solve system of linear equations using Gaussian elimination with partial pivoting
 */
function gaussianElimination(A: number[][], b: number[]): number[] {
  const n = A.length;
  const augmented = A.map((row, i) => [...row, b[i]]);

  // Forward elimination with partial pivoting
  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(augmented[k][i]) > Math.abs(augmented[maxRow][i])) {
        maxRow = k;
      }
    }
    
    // Swap rows
    [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];

    // Check for singular matrix
    if (Math.abs(augmented[i][i]) < 1e-10) {
      throw new Error("Singular matrix - cannot solve");
    }

    // Eliminate below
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