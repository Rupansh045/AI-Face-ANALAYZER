import { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Button } from './ui/button';
import { Video, VideoOff, Camera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface WebcamDetectionProps {
  modelsLoaded: boolean;
  onImageCapture?: (file: File) => void;
}

export const WebcamDetection = ({ modelsLoaded, onImageCapture }: WebcamDetectionProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<number | null>(null);
  const { toast } = useToast();

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsStreaming(true);
        
        toast({
          title: "Camera started",
          description: "Real-time face detection is active",
        });

        // Start detection after video is playing
        videoRef.current.onloadedmetadata = () => {
          startDetection();
        };
      }
    } catch (error) {
      console.error('Error accessing webcam:', error);
      toast({
        title: "Camera error",
        description: "Could not access your camera. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    
    canvas.toBlob((blob) => {
      if (blob && onImageCapture) {
        const file = new File([blob], `webcam-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        onImageCapture(file);
        toast({
          title: "Photo captured",
          description: "Analyzing the captured image...",
        });
      }
    }, 'image/jpeg', 0.95);
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }

    setIsStreaming(false);
    toast({
      title: "Camera stopped",
      description: "Face detection has been disabled",
    });
  };

  const startDetection = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    // Wait for video to be ready
    if (video.readyState < 2) {
      video.addEventListener('loadeddata', () => startDetection(), { once: true });
      return;
    }

    const detectFaces = async () => {
      if (!video || !canvas || video.paused || video.ended || !isStreaming) return;

      const displaySize = { width: video.videoWidth, height: video.videoHeight };
      faceapi.matchDimensions(canvas, displaySize);

      try {
        const options = new faceapi.TinyFaceDetectorOptions({
          inputSize: 416,
          scoreThreshold: 0.3
        });

        const detections = await faceapi
          .detectAllFaces(video, options)
          .withFaceLandmarks()
          .withFaceDescriptors()
          .withAgeAndGender();

        const resizedDetections = faceapi.resizeResults(detections, displaySize);

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        resizedDetections.forEach((detection) => {
          const { box } = detection.detection;
          const { age, gender, genderProbability } = detection;

          // Draw bounding box
          ctx.strokeStyle = 'hsl(210, 98%, 48%)';
          ctx.lineWidth = 3;
          ctx.strokeRect(box.x, box.y, box.width, box.height);

          // Draw label background
          const label = `${gender} (${Math.round(genderProbability * 100)}%)`;
          const ageLabel = `Age: ${Math.round(age)}`;

          const labelY = box.y + box.height + 10;
          const labelHeight = 55;

          ctx.fillStyle = 'hsl(210, 98%, 48%)';
          ctx.fillRect(box.x, labelY, box.width, labelHeight);

          // Draw text
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 18px Outfit, sans-serif';
          ctx.fillText(label, box.x + 10, labelY + 25);
          ctx.fillText(ageLabel, box.x + 10, labelY + 47);
        });
      } catch (error) {
        console.error('Detection error:', error);
      }
    };

    // Run detection every 100ms for smooth real-time updates
    detectionIntervalRef.current = window.setInterval(detectFaces, 100);
  };

  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-center gap-4">
        {!isStreaming ? (
          <Button
            onClick={startWebcam}
            disabled={!modelsLoaded}
            className="bg-gradient-primary text-white px-8 py-6 text-lg shadow-elevated hover:opacity-90 transition-opacity"
          >
            <Video className="w-6 h-6 mr-2" />
            Start Camera
          </Button>
        ) : (
          <>
            <Button
              onClick={capturePhoto}
              className="bg-gradient-primary text-white px-8 py-6 text-lg shadow-elevated hover:opacity-90 transition-opacity"
            >
              <Camera className="w-6 h-6 mr-2" />
              Capture Photo
            </Button>
            <Button
              onClick={stopWebcam}
              variant="destructive"
              className="px-8 py-6 text-lg shadow-elevated"
            >
              <VideoOff className="w-6 h-6 mr-2" />
              Stop Camera
            </Button>
          </>
        )}
      </div>

      <div className="relative w-full max-w-4xl mx-auto bg-black rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-auto rounded-lg block ${isStreaming ? '' : 'hidden'}`}
          style={{ transform: 'scaleX(-1)' }}
        />
        <canvas
          ref={canvasRef}
          className={`absolute top-0 left-0 w-full h-full pointer-events-none ${isStreaming ? '' : 'hidden'}`}
          style={{ transform: 'scaleX(-1)' }}
        />
      </div>
    </div>
  );
};
