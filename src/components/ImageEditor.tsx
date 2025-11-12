import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { RotateCw, Download, Wand2, Maximize2 } from "lucide-react";
import { toast } from "sonner";
import { PerspectiveCorrector } from "@/components/PerspectiveCorrector";

interface ImageEditorProps {
  imageFile: File;
  onReset: () => void;
}

type PaperSize = "a4" | "4x6";

const PAPER_SIZES = {
  a4: { width: 2480, height: 3508, label: "A4 (210 × 297 mm)" },
  "4x6": { width: 1200, height: 1800, label: '4×6 inch (4" × 6")' },
};

export const ImageEditor = ({ imageFile, onReset }: ImageEditorProps) => {
  const [paperSize, setPaperSize] = useState<PaperSize>("a4");
  const [rotation, setRotation] = useState(0);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [showPerspectiveCorrector, setShowPerspectiveCorrector] = useState(true);
  const [currentImageFile, setCurrentImageFile] = useState<File>(imageFile);
  const [isPerspectiveCorrected, setIsPerspectiveCorrected] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(currentImageFile);
    setImageUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [currentImageFile]);

  useEffect(() => {
    if (imageUrl && canvasRef.current && !showPerspectiveCorrector) {
      const img = new Image();
      img.onload = () => {
        imageRef.current = img;
        drawImage();
      };
      img.src = imageUrl;
    }
  }, [imageUrl, rotation, paperSize, showPerspectiveCorrector]);

  const drawImage = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = PAPER_SIZES[paperSize];
    canvas.width = size.width;
    canvas.height = size.height;

    // Fill with white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // If image is already perspective corrected and matches paper size ratio, fit it perfectly
    const paperRatio = size.width / size.height;
    const imageRatio = img.width / img.height;
    
    let scale, scaledWidth, scaledHeight, x, y;
    
    if (isPerspectiveCorrected && Math.abs(paperRatio - imageRatio) < 0.01) {
      // Perfect fit - image is already corrected to this paper size
      scaledWidth = canvas.width;
      scaledHeight = canvas.height;
      x = 0;
      y = 0;
    } else {
      // Scale to fit while maintaining aspect ratio
      scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      scaledWidth = img.width * scale;
      scaledHeight = img.height * scale;
      x = (canvas.width - scaledWidth) / 2;
      y = (canvas.height - scaledHeight) / 2;
    }

    // Apply rotation
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    ctx.drawImage(img, x, y, scaledWidth, scaledHeight);
    ctx.restore();
  };

  const handleAutoCorrect = () => {
    const img = imageRef.current;
    if (!img) return;

    // Auto-rotate to nearest 90° angle
    const nearestAngle = Math.round(rotation / 90) * 90;
    setRotation(nearestAngle);
    toast.success("Auto-correction applied");
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `document-${paperSize}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Image downloaded successfully");
    });
  };

  const handlePerspectiveCorrected = (correctedBlob: Blob) => {
    const file = new File([correctedBlob], "corrected.png", { type: "image/png" });
    setCurrentImageFile(file);
    setShowPerspectiveCorrector(false);
    setIsPerspectiveCorrected(true);
    toast.success("Perspective correction applied");
  };

  if (showPerspectiveCorrector) {
    const size = PAPER_SIZES[paperSize];
    return (
      <div className="w-full max-w-6xl mx-auto">
        <PerspectiveCorrector
          imageFile={currentImageFile}
          onCorrected={handlePerspectiveCorrected}
          onCancel={() => {
            setShowPerspectiveCorrector(false);
            setIsPerspectiveCorrected(false);
          }}
          targetWidth={size.width}
          targetHeight={size.height}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Controls Bar */}
      <div className="bg-card rounded-xl p-4 border shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <Select value={paperSize} onValueChange={(v) => setPaperSize(v as PaperSize)}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select paper size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="a4">{PAPER_SIZES.a4.label}</SelectItem>
              <SelectItem value="4x6">{PAPER_SIZES["4x6"].label}</SelectItem>
            </SelectContent>
          </Select>

          <Button 
            onClick={() => {
              setShowPerspectiveCorrector(true);
              setIsPerspectiveCorrected(false);
            }} 
            variant="secondary"
          >
            <Maximize2 className="w-4 h-4 mr-2" />
            Adjust Perspective
          </Button>

          <Button onClick={handleAutoCorrect} variant="secondary">
            <Wand2 className="w-4 h-4 mr-2" />
            Auto-Correct
          </Button>

          <div className="flex-1" />

          <Button onClick={handleDownload} variant="default" size="lg">
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>

          <Button onClick={onReset} variant="outline">
            Upload New
          </Button>
        </div>
      </div>

      {/* Rotation Control */}
      <div className="bg-card rounded-xl p-6 border shadow-sm">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium flex items-center gap-2">
              <RotateCw className="w-4 h-4" />
              Rotation: {rotation}°
            </label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRotation(0)}
            >
              Reset
            </Button>
          </div>
          <Slider
            value={[rotation]}
            onValueChange={(v) => setRotation(v[0])}
            min={-45}
            max={45}
            step={1}
            className="w-full"
          />
        </div>
      </div>

      {/* Preview */}
      <div className="bg-card rounded-xl p-6 border shadow-sm">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Preview</h3>
          <div className="bg-muted rounded-lg p-8 flex items-center justify-center min-h-[400px]">
            <canvas
              ref={canvasRef}
              className="max-w-full h-auto shadow-xl rounded"
              style={{ maxHeight: "70vh" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};