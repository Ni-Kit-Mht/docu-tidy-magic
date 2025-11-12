import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Scan, Hand, Check, X } from "lucide-react";
import { toast } from "sonner";
import { detectCorners } from "@/utils/cornerDetection";
import { applyPerspectiveTransform, Corners, Point } from "@/utils/perspectiveTransform";
import { cn } from "@/lib/utils";

interface PerspectiveCorrectorProps {
  imageFile: File;
  onCorrected: (correctedImage: Blob) => void;
  onCancel: () => void;
  targetWidth: number;
  targetHeight: number;
}

type DragCorner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | null;

export const PerspectiveCorrector = ({
  imageFile,
  onCorrected,
  onCancel,
  targetWidth,
  targetHeight,
}: PerspectiveCorrectorProps) => {
  const [imageUrl, setImageUrl] = useState<string>("");
  const [corners, setCorners] = useState<Corners | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragCorner, setDragCorner] = useState<DragCorner>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [displayScale, setDisplayScale] = useState(1);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(imageFile);
    setImageUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [imageFile]);

  useEffect(() => {
    if (imageUrl) {
      const img = new Image();
      img.onload = () => {
        imageRef.current = img;
        setImageSize({ width: img.width, height: img.height });
        
        // Draw to canvas
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
          }
        }

        // Auto-detect corners
        autoDetectCorners();
      };
      img.src = imageUrl;
    }
  }, [imageUrl]);

  // Calculate display scale when image loads or container resizes
  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current && imageSize.width > 0) {
        const containerWidth = containerRef.current.clientWidth;
        const containerHeight = window.innerHeight * 0.6; // Max 60vh
        const scaleX = (containerWidth - 32) / imageSize.width; // 32px padding
        const scaleY = containerHeight / imageSize.height;
        const scale = Math.min(scaleX, scaleY, 1); // Never scale up
        setDisplayScale(scale);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [imageSize]);

  const autoDetectCorners = async () => {
    setIsDetecting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const canvas = canvasRef.current;
      if (canvas) {
        const detected = detectCorners(canvas);
        if (detected) {
          setCorners(detected);
          toast.success("Corners detected! Adjust them if needed.");
        } else {
          toast.error("Could not detect corners. Using default positions.");
        }
      }
    } catch (error) {
      console.error("Corner detection error:", error);
      toast.error("Corner detection failed");
    } finally {
      setIsDetecting(false);
    }
  };

  const handleMouseDown = (corner: DragCorner, e: React.MouseEvent) => {
    e.stopPropagation();
    setDragCorner(corner);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragCorner && corners && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min((e.clientX - rect.left) / displayScale, imageSize.width));
      const y = Math.max(0, Math.min((e.clientY - rect.top) / displayScale, imageSize.height));

      setCorners({
        ...corners,
        [dragCorner]: { x, y },
      });
    }
  };

  const handleMouseUp = () => {
    setDragCorner(null);
  };

  const handleApplyCorrection = async () => {
    if (!corners || !canvasRef.current) {
      toast.error("Please adjust the corners first");
      return;
    }

    setIsProcessing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 100));

      const correctedCanvas = applyPerspectiveTransform(
        canvasRef.current,
        corners,
        targetWidth,
        targetHeight
      );

      correctedCanvas.toBlob((blob) => {
        if (blob) {
          onCorrected(blob);
          toast.success("Perspective corrected!");
        } else {
          toast.error("Failed to process image");
        }
        setIsProcessing(false);
      }, 'image/png');
    } catch (error) {
      console.error("Perspective correction error:", error);
      toast.error("Failed to apply correction");
      setIsProcessing(false);
    }
  };

  const displayWidth = imageSize.width * displayScale;
  const displayHeight = imageSize.height * displayScale;

  return (
    <div className="w-full space-y-6">
      {/* Fixed Header */}
      <div className="flex items-center justify-between bg-background/95 backdrop-blur-sm sticky top-0 z-10 pb-4 border-b">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Scan className="w-5 h-5 text-primary" />
            Perspective Correction
          </h3>
          <p className="text-sm text-muted-foreground">
            Drag the corner points to match the document edges
          </p>
        </div>

        <Badge variant={isDetecting ? "default" : "secondary"}>
          {isDetecting ? "Detecting..." : "Ready"}
        </Badge>
      </div>

      {/* Image Container */}
      <div
        ref={containerRef}
        className="relative bg-muted rounded-lg overflow-hidden border-2 border-border mx-auto"
        style={{ 
          width: 'fit-content',
          maxWidth: '100%',
          maxHeight: '60vh',
        }}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas ref={canvasRef} className="hidden" />
        
        {imageUrl && (
          <img
            src={imageUrl}
            alt="Document"
            style={{
              width: `${displayWidth}px`,
              height: `${displayHeight}px`,
              display: 'block',
            }}
            draggable={false}
          />
        )}

        {corners && (
          <>
            {/* SVG Overlay for lines */}
            <svg
              className="absolute inset-0 pointer-events-none"
              style={{ width: displayWidth, height: displayHeight }}
            >
              {/* Draw lines between corners */}
              <line
                x1={corners.topLeft.x * displayScale}
                y1={corners.topLeft.y * displayScale}
                x2={corners.topRight.x * displayScale}
                y2={corners.topRight.y * displayScale}
                stroke="hsl(var(--primary))"
                strokeWidth="2"
              />
              <line
                x1={corners.topRight.x * displayScale}
                y1={corners.topRight.y * displayScale}
                x2={corners.bottomRight.x * displayScale}
                y2={corners.bottomRight.y * displayScale}
                stroke="hsl(var(--primary))"
                strokeWidth="2"
              />
              <line
                x1={corners.bottomRight.x * displayScale}
                y1={corners.bottomRight.y * displayScale}
                x2={corners.bottomLeft.x * displayScale}
                y2={corners.bottomLeft.y * displayScale}
                stroke="hsl(var(--primary))"
                strokeWidth="2"
              />
              <line
                x1={corners.bottomLeft.x * displayScale}
                y1={corners.bottomLeft.y * displayScale}
                x2={corners.topLeft.x * displayScale}
                y2={corners.topLeft.y * displayScale}
                stroke="hsl(var(--primary))"
                strokeWidth="2"
              />

              {/* Semi-transparent overlay */}
              <polygon
                points={`
                  ${corners.topLeft.x * displayScale},${corners.topLeft.y * displayScale}
                  ${corners.topRight.x * displayScale},${corners.topRight.y * displayScale}
                  ${corners.bottomRight.x * displayScale},${corners.bottomRight.y * displayScale}
                  ${corners.bottomLeft.x * displayScale},${corners.bottomLeft.y * displayScale}
                `}
                fill="hsl(var(--primary))"
                fillOpacity="0.1"
              />
            </svg>

            {/* Corner Handles */}
            {(Object.keys(corners) as Array<keyof Corners>).map((key) => {
              const corner = corners[key];
              return (
                <div
                  key={key}
                  className={cn(
                    "absolute w-8 h-8 -ml-4 -mt-4 rounded-full border-3 border-primary bg-background cursor-move shadow-lg transition-transform hover:scale-110 flex items-center justify-center z-20",
                    dragCorner === key && "scale-110 ring-4 ring-primary/30"
                  )}
                  style={{
                    left: corner.x * displayScale,
                    top: corner.y * displayScale,
                    pointerEvents: 'auto',
                  }}
                  onMouseDown={(e) => handleMouseDown(key, e)}
                >
                  <Hand className="w-4 h-4 text-primary" />
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Fixed Footer */}
      <div className="flex items-center justify-between gap-4 bg-background/95 backdrop-blur-sm sticky bottom-0 z-10 pt-4 border-t">
        <Button
          onClick={autoDetectCorners}
          disabled={isDetecting || isProcessing}
          variant="secondary"
          size="lg"
        >
          <Scan className="w-4 h-4 mr-2" />
          Re-detect Corners
        </Button>

        <div className="flex gap-2">
          <Button
            onClick={onCancel}
            disabled={isProcessing}
            variant="outline"
            size="lg"
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          
          <Button
            onClick={handleApplyCorrection}
            disabled={!corners || isProcessing}
            size="lg"
          >
            <Check className="w-4 h-4 mr-2" />
            {isProcessing ? "Processing..." : "Apply Correction"}
          </Button>
        </div>
      </div>
    </div>
  );
};