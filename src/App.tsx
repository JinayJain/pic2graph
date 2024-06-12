import { useEffect, useRef, useState } from "react";
import cv from "@techstark/opencv-js";
import { init, potrace } from "esm-potrace-wasm";

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const initPotrace = async () => {
      await init();
    };

    initPotrace();
  }, []);

  const onImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const image = new Image();
    image.onload = async () => {
      if (!canvasRef.current) {
        return;
      }

      const original = cv.imread(image);

      const dst = new cv.Mat();

      // cv.bilateralFilter(original, dst, 15, 150, 150);
      cv.GaussianBlur(original, dst, new cv.Size(9, 9), 0);
      // cv.cvtColor(original, original, cv.COLOR_RGBA2RGB, 0);

      const rendered = dst;
      cv.imshow(canvasRef.current, rendered);
    };
    image.src = URL.createObjectURL(file);
  };

  return (
    <>
      <h1 className="text-2xl">Pic2Graph</h1>
      <input type="file" accept="image/*" onChange={onImageSelect} />

      <div>
        <canvas id="outputCanvas" ref={canvasRef} />
      </div>
    </>
  );
}

export default App;
