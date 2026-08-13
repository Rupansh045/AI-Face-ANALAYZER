import { useState, useEffect } from 'react';
import * as faceapi from 'face-api.js';
import { ImageUpload } from '@/components/ImageUpload';
import { FaceCanvas } from '@/components/FaceCanvas';
import { WebcamDetection } from '@/components/WebcamDetection';
import { Loader2, CheckCircle2, Brain, Upload, Video } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';

type Detection = faceapi.WithAge<faceapi.WithGender<faceapi.WithFaceDescriptor<faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }, faceapi.FaceLandmarks68>>>>;

const Index = () => {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
          faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
        toast({
          title: "Models loaded successfully",
          description: "Ready to analyze faces!",
        });
      } catch (error) {
        console.error('Error loading models:', error);
        toast({
          title: "Error loading models",
          description: "Please check your internet connection and refresh.",
          variant: "destructive",
        });
      }
    };

    loadModels();
  }, [toast]);

  const handleImageSelect = async (file: File) => {
    setIsProcessing(true);
    setDetections([]);

    const url = URL.createObjectURL(file);
    setImageUrl(url);

    try {
      // First check if it's an animal
      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
      });

      const base64Image = await base64Promise;

      // Check for animal breed
      const { data: animalData, error: animalError } = await supabase.functions.invoke('detect-animal', {
        body: { imageBase64: base64Image }
      });

      if (animalError) {
        console.error('Animal detection error:', animalError);
      }

      if (animalData?.isAnimal) {
        toast({
          title: `${animalData.animalType} detected!`,
          description: `Breed: ${animalData.breed} (${animalData.confidence}% confident)`,
        });
        setIsProcessing(false);
        return;
      }

      // If not an animal, proceed with face detection
      const img = await faceapi.fetchImage(url);
      
      const options = new faceapi.TinyFaceDetectorOptions({ 
        inputSize: 416,
        scoreThreshold: 0.3 
      });
      
      const results = await faceapi
        .detectAllFaces(img, options)
        .withFaceLandmarks()
        .withFaceDescriptors()
        .withAgeAndGender();

      console.log('Detection results:', results);

      if (results.length === 0) {
        toast({
          title: "No faces detected",
          description: "Try a clearer image with visible faces.",
        });
      } else {
        setDetections(results);
        toast({
          title: `${results.length} face${results.length > 1 ? 's' : ''} detected`,
          description: "Analysis complete!",
        });
      }
    } catch (error) {
      console.error('Error detecting faces:', error);
      toast({
        title: "Error processing image",
        description: "Please try with a different image.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container max-w-5xl mx-auto px-4 py-8 md:py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-primary mb-6 shadow-elevated">
            <Brain className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
            AI Face Analyzer
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload an image and let our AI detect faces, predict age, and identify gender with advanced machine learning
          </p>
        </div>

        {/* Status */}
        <div className="mb-8">
          <div className="bg-card rounded-lg p-4 shadow-card border border-border">
            <div className="flex items-center justify-center gap-3">
              {!modelsLoaded ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-sm font-medium">Loading AI models...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium text-foreground">AI models ready</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mode Selector */}
        <Tabs defaultValue="upload" className="w-full max-w-3xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Upload Image
            </TabsTrigger>
            <TabsTrigger value="camera" className="flex items-center gap-2">
              <Video className="w-4 h-4" />
              Live Camera
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-6">
            {/* Upload */}
            {!imageUrl && (
              <div className="max-w-2xl mx-auto">
                <ImageUpload
                  onImageSelect={handleImageSelect}
                  isProcessing={!modelsLoaded || isProcessing}
                />
              </div>
            )}

            {/* Results */}
            {imageUrl && (
              <div className="space-y-6">
                <div className="bg-card rounded-lg p-6 shadow-card border border-border">
                  {isProcessing ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                      <Loader2 className="w-12 h-12 animate-spin text-primary" />
                      <p className="text-muted-foreground">Analyzing faces...</p>
                    </div>
                  ) : (
                    <FaceCanvas imageUrl={imageUrl} detections={detections} />
                  )}
                </div>

                {/* Results Table */}
                {!isProcessing && detections.length > 0 && (
                  <div className="bg-card rounded-lg p-6 shadow-card border border-border">
                    <h3 className="text-xl font-semibold mb-4">Analysis Results</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Face #</th>
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Gender</th>
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Confidence</th>
                            <th className="text-left py-3 px-4 font-semibold text-foreground">Age</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detections.map((detection, index) => (
                            <tr key={index} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                              <td className="py-3 px-4 text-muted-foreground">Face {index + 1}</td>
                              <td className="py-3 px-4 font-medium text-foreground capitalize">{detection.gender}</td>
                              <td className="py-3 px-4 text-muted-foreground">{Math.round(detection.genderProbability * 100)}%</td>
                              <td className="py-3 px-4 text-muted-foreground">{Math.round(detection.age)} years</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <button
                    onClick={() => {
                      setImageUrl(null);
                      setDetections([]);
                    }}
                    className="px-6 py-3 bg-gradient-primary text-white rounded-lg font-medium hover:opacity-90 transition-opacity shadow-card"
                  >
                    Analyze Another Image
                  </button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="camera">
            <WebcamDetection modelsLoaded={modelsLoaded} onImageCapture={handleImageSelect} />
          </TabsContent>
        </Tabs>

        {/* Instructions */}
        <div className="mt-12 max-w-2xl mx-auto">
          <div className="bg-card rounded-lg p-6 shadow-card border border-border">
            <h2 className="text-xl font-semibold mb-4">How it works</h2>
            <ol className="space-y-3 text-muted-foreground">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-primary text-white text-sm font-semibold flex items-center justify-center">
                  1
                </span>
                <span>Upload a clear image containing one or more faces</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-primary text-white text-sm font-semibold flex items-center justify-center">
                  2
                </span>
                <span>Our AI will automatically detect all faces in the image</span>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-primary text-white text-sm font-semibold flex items-center justify-center">
                  3
                </span>
                <span>View predictions for age and gender with confidence scores</span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
