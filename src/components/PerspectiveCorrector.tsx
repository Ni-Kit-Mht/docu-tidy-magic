import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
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
  const previewRef = useRef<HTMLDivElement>(null);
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

  // Calculate display scale when image loads or preview resizes
  useEffect(() => {
    if (previewRef.current && imageSize.width > 0) {
      const containerWidth = previewRef.current.clientWidth;
      const scale = Math.min(1, containerWidth / imageSize.width);
      setDisplayScale(scale);
    }
  }, [imageSize]);

  const autoDetectCorners = async () => {
    setIsDetecting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 300)); // Small delay for UX
      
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

  const handleMouseDown = (corner: DragCorner) => {
    setDragCorner(corner);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragCorner && corners && previewRef.current) {
      const rect = previewRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / displayScale;
      const y = (e.clientY - rect.top) / displayScale;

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
      await new Promise(resolve => setTimeout(resolve, 100)); // Allow UI to update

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
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Scan className="w-5 h-5 text-primary" />
            Perspective Correction
          </h3>
          <p className="text-sm text-muted-foreground">
            Drag the corner points to match the document edges
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={isDetecting ? "default" : "secondary"}>
            {isDetecting ? "Detecting..." : "Ready"}
          </Badge>
        </div>
      </div>

      <div
        ref={previewRef}
        className="relative bg-muted rounded-lg overflow-hidden border-2 border-border"
        style={{ 
          width: '100%',
          aspectRatio: imageSize.width / imageSize.height || 'auto',
          maxHeight: '600px',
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
            className="w-full h-full object-contain"
            draggable={false}
          />
        )}

        {corners && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ width: displayWidth, height: displayHeight }}
          >
            {/* Draw lines between corners */}
            <line
              x1={corners.topLeft.x * displayScale}
              y1={corners.topLeft.y * displayScale}
              x2={corners.topRight.x * displayScale}
              y2={corners.topRight.y * displayScale}
              stroke="hsl(var(--primary))"
              strokeWidth="3"
            />
            <line
              x1={corners.topRight.x * displayScale}
              y1={corners.topRight.y * displayScale}
              x2={corners.bottomRight.x * displayScale}
              y2={corners.bottomRight.y * displayScale}
              stroke="hsl(var(--primary))"
              strokeWidth="3"
            />
            <line
              x1={corners.bottomRight.x * displayScale}
              y1={corners.bottomRight.y * displayScale}
              x2={corners.bottomLeft.x * displayScale}
              y2={corners.bottomLeft.y * displayScale}
              stroke="hsl(var(--primary))"
              strokeWidth="3"
            />
            <line
              x1={corners.bottomLeft.x * displayScale}
              y1={corners.bottomLeft.y * displayScale}
              x2={corners.topLeft.x * displayScale}
              y2={corners.topLeft.y * displayScale}
              stroke="hsl(var(--primary))"
              strokeWidth="3"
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
        )}

        {corners && (
          <>
            {(Object.keys(corners) as Array<keyof Corners>).map((key) => {
              const corner = corners[key];
              return (
                <div
                  key={key}
                  className={cn(
                    "absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-3 border-primary bg-background cursor-move pointer-events-auto shadow-lg transition-transform hover:scale-125",
                    dragCorner === key && "scale-125 ring-4 ring-primary/30"
                  )}
                  style={{
                    left: corner.x * displayScale,
                    top: corner.y * displayScale,
                  }}
                  onMouseDown={() => handleMouseDown(key)}
                >
                  <Hand className="w-3 h-3 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-4">
        <Button
          onClick={autoDetectCorners}
          disabled={isDetecting || isProcessing}
          variant="secondary"
        >
          <Scan className="w-4 h-4 mr-2" />
          Re-detect Corners
        </Button>

        <div className="flex gap-2">
          <Button
            onClick={onCancel}
            disabled={isProcessing}
            variant="outline"
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          
          <Button
            onClick={handleApplyCorrection}
            disabled={!corners || isProcessing}
          >
            <Check className="w-4 h-4 mr-2" />
            {isProcessing ? "Processing..." : "Apply Correction"}
          </Button>
        </div>
      </div>
    </div>
  );
};
