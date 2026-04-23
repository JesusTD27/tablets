import { useRef, useEffect, useState, forwardRef, useImperativeHandle } from "react";

export interface FirmaCanvasRef {
  getDataURL: () => string;
  limpiar: () => void;
  estaVacio: () => boolean;
}

interface FirmaCanvasProps {
  width?: number;
  height?: number;
}

const FirmaCanvas = forwardRef<FirmaCanvasRef, FirmaCanvasProps>(
  ({ width = 400, height = 150 }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const dibujando = useRef(false);
    const [vacio, setVacio] = useState(true);

    useImperativeHandle(ref, () => ({
      getDataURL: () => canvasRef.current?.toDataURL("image/png") ?? "",
      limpiar: () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (canvas && ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          setVacio(true);
        }
      },
      estaVacio: () => vacio,
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.strokeStyle = "#1e3a5f";
      ctx.lineWidth = 2.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const getPos = (e: MouseEvent | TouchEvent) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        if ("touches" in e) {
          return {
            x: (e.touches[0].clientX - rect.left) * scaleX,
            y: (e.touches[0].clientY - rect.top) * scaleY,
          };
        }
        return {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY,
        };
      };

      const iniciar = (e: MouseEvent | TouchEvent) => {
        e.preventDefault();
        dibujando.current = true;
        const pos = getPos(e);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
      };

      const dibujar = (e: MouseEvent | TouchEvent) => {
        e.preventDefault();
        if (!dibujando.current) return;
        const pos = getPos(e);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        setVacio(false);
      };

      const terminar = () => {
        dibujando.current = false;
        ctx.beginPath();
      };

      canvas.addEventListener("mousedown", iniciar);
      canvas.addEventListener("mousemove", dibujar);
      canvas.addEventListener("mouseup", terminar);
      canvas.addEventListener("mouseleave", terminar);
      canvas.addEventListener("touchstart", iniciar, { passive: false });
      canvas.addEventListener("touchmove", dibujar, { passive: false });
      canvas.addEventListener("touchend", terminar);

      return () => {
        canvas.removeEventListener("mousedown", iniciar);
        canvas.removeEventListener("mousemove", dibujar);
        canvas.removeEventListener("mouseup", terminar);
        canvas.removeEventListener("mouseleave", terminar);
        canvas.removeEventListener("touchstart", iniciar);
        canvas.removeEventListener("touchmove", dibujar);
        canvas.removeEventListener("touchend", terminar);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full border-2 border-blue-200 rounded-lg bg-white cursor-crosshair touch-none"
        style={{ height: `${height}px` }}
      />
    );
  }
);

FirmaCanvas.displayName = "FirmaCanvas";
export default FirmaCanvas;
