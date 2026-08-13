import { useEffect, useRef } from 'react';
import * as faceapi from 'face-api.js';

interface FaceCanvasProps {
  imageUrl: string;
  detections: faceapi.WithAge<faceapi.WithGender<faceapi.WithFaceDescriptor<faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }, faceapi.FaceLandmarks68>>>>[];
}

export const FaceCanvas = ({ imageUrl, detections }: FaceCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const drawDetections = async () => {
      if (!canvasRef.current || !imageRef.current || !detections.length) return;

      const img = imageRef.current;
      const canvas = canvasRef.current;

      // Wait for image to load
      if (!img.complete) {
        await new Promise((resolve) => {
          img.onload = resolve;
        });
      }

      const displaySize = { width: img.width, height: img.height };
      faceapi.matchDimensions(canvas, displaySize);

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

        // Draw label background - positioned below the box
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
    };

    drawDetections();
  }, [detections, imageUrl]);

  return (
    <div className="relative w-full">
      <img
        ref={imageRef}
        src={imageUrl}
        alt="Uploaded"
        className="w-full h-auto rounded-lg"
      />
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full"
      />
    </div>
  );
};
