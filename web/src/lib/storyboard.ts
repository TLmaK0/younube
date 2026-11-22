import type { Storyboard } from '../../../server/src/types';

export interface Frame {
  sheet: string;
  x: number;
  y: number;
}

// Which sprite sheet, and where in it, holds the frame for second `time` of the video.
export function frameAt(board: Storyboard, time: number): Frame {
  const perSheet = board.cols * board.rows;
  const index = Math.max(0, Math.floor(time / board.interval));
  const sheet = Math.min(Math.floor(index / perSheet), board.sheets.length - 1);
  const cell = Math.min(index - sheet * perSheet, perSheet - 1);
  return {
    sheet: String(board.sheets[sheet]),
    x: (cell % board.cols) * board.width,
    y: Math.floor(cell / board.cols) * board.height,
  };
}
