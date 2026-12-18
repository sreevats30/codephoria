import { useMemo } from "react";
import QRCode from "qrcode";

interface QrMatrixProps {
  value: string;
  size?: number;
  accentColor?: string;
  className?: string;
}

export function QrMatrix({
  value,
  size = 76,
  accentColor = "#22D3EE",
  className = "",
}: QrMatrixProps) {
  const { modules, count } = useMemo(() => {
    const qr = QRCode.create(value || "https://codephoria.dev", {
      errorCorrectionLevel: "M",
    });
    const sz = qr.modules.size;
    const cells: Array<{ x: number; y: number; finder: boolean }> = [];
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        if (qr.modules.get(x, y)) {
          const isFinder =
            (x < 7 && y < 7) || (x >= sz - 7 && y < 7) || (x < 7 && y >= sz - 7);
          cells.push({ x, y, finder: isFinder });
        }
      }
    }
    return { modules: cells, count: sz };
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-1 -1 ${count + 2} ${count + 2}`}
      className={`rounded border border-white/10 bg-[#07050D]/90 p-1 ${className}`}
      role="img"
      aria-label={`QR code for ${value}`}
    >
      {modules.map((m, idx) => (
        <rect
          key={idx}
          x={m.x}
          y={m.y}
          width={0.86}
          height={0.86}
          rx={0.14}
          fill={m.finder ? accentColor : "#F4F2FA"}
          fillOpacity={m.finder ? 0.95 : 0.88}
        />
      ))}
    </svg>
  );
}
