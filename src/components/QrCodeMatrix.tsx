import React, { useMemo } from 'react';
import { PaymentLogo, PaymentLogoId } from './PaymentLogos';

interface QrCodeMatrixProps {
  value: string;
  size?: number;
  centerLogoId?: PaymentLogoId;
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function isFinderZone(row: number, col: number, grid: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= grid - 7;
  const inBottomLeft = row >= grid - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isFinderFilled(row: number, col: number, grid: number): boolean {
  const localRow = row >= grid - 7 ? row - (grid - 7) : row;
  const localCol = col >= grid - 7 ? col - (grid - 7) : col;
  if (localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6) return true;
  if (localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4) return true;
  return false;
}

export const QrCodeMatrix: React.FC<QrCodeMatrixProps> = ({
  value,
  size = 180,
  centerLogoId,
}) => {
  const grid = 25;

  const cells = useMemo(() => {
    const seed = hashString(value || 'paygate-receive');
    const matrix: boolean[][] = [];
    const centerStart = Math.floor(grid / 2) - 2;
    const centerEnd = Math.floor(grid / 2) + 2;

    for (let r = 0; r < grid; r++) {
      const rowCells: boolean[] = [];
      for (let c = 0; c < grid; c++) {
        if (centerLogoId && r >= centerStart && r <= centerEnd && c >= centerStart && c <= centerEnd) {
          rowCells.push(false);
        } else if (isFinderZone(r, c, grid)) {
          rowCells.push(isFinderFilled(r, c, grid));
        } else if (r === 6 || c === 6) {
          rowCells.push((r + c) % 2 === 0);
        } else {
          const idx = r * grid + c;
          const bitHash = hashString(
            `${seed}-${idx}-${value.charCodeAt(idx % Math.max(1, value.length))}`
          );
          rowCells.push((bitHash & 1) === 1 || bitHash % 5 === 0);
        }
      }
      matrix.push(rowCells);
    }
    return matrix;
  }, [value, centerLogoId]);

  const cellSize = 100 / grid;

  return (
    <div
      className="relative bg-white p-3.5 rounded-[18px] inline-flex items-center justify-center shadow-sm"
      aria-label={`QR code for ${value}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        shapeRendering="crispEdges"
        role="img"
      >
        <rect width="100" height="100" fill="#FFFFFF" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize + 0.08}
                height={cellSize + 0.08}
                fill="#0B0E14"
              />
            ) : null
          )
        )}
      </svg>

      {centerLogoId && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-[8px] p-1 shadow-xs flex items-center justify-center">
            <PaymentLogo id={centerLogoId} size={Math.round(size * 0.2)} />
          </div>
        </div>
      )}
    </div>
  );
};
