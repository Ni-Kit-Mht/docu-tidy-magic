import { useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { ImageEditor } from "@/components/ImageEditor";
import { FileCheck } from "lucide-react";

const Index = () => {
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);

  const handleImageUpload = (file: File) => {
    setUploadedImage(file);
  };

  const handleReset = () => {
    setUploadedImage(null);
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="p-3 bg-primary/10 rounded-xl">
              <FileCheck className="w-10 h-10 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-foreground">
            Document Scanner & Corrector
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload, correct inclination, and fit your documents to standard paper sizes
          </p>
        </header>

        <main>
          {!uploadedImage ? (
            <ImageUploader onImageUpload={handleImageUpload} />
          ) : (
            <ImageEditor imageFile={uploadedImage} onReset={handleReset} />
          )}
        </main>
      </div>
    </div>
  );
};

export default Index;
