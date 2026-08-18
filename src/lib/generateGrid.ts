import type { Cell } from "./components/Boardcell.svelte";


export function generateGrid(rows: number, cols: number): Cell[][] {
    const grid: Cell[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 'empty'));

    const scatterElement = (element: Cell, frac: number) => {
        const threashold = (Math.random() / frac);
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (Math.random() < threashold) grid[y][x] = element;
            }
        }
    }

    scatterElement('house', 2.5);
    scatterElement('rock', 5);

    return grid
}



const TILE_MAP: Record<Cell, string> = { 'empty': '.', 'house': 'h', 'rock': 'r' };
const REV_MAP: Record<string, Cell> = Object.fromEntries(Object.entries(TILE_MAP).map(x => x.reverse()));

export const GRID_SIZE = { min: 1, max: 100 };


export function loadLevelFromString(levelStr: string): { levelName: string, towerAmount: number, towerShapeNumber: number, grid: Cell[][] } {
    const [levelNameStr, colsStr, towerAmountStr, towerShapeNumberStr, gridString] = levelStr.split('_');

    const grid: Cell[][] = [];

    const cols = clamp(parseInt(colsStr), GRID_SIZE.min, GRID_SIZE.max);
    for (let r = 0; r * cols < gridString.length; r++) {
        const rowString = gridString.slice(r * cols, (r + 1) * cols);
        const row = rowString.split('').map(x => REV_MAP[x] ?? 'empty');

        // if the row wasn't long enough, pad it with 'empty's
        while (row.length < cols) row.push('empty');
        grid.push(row);
    }

    if (grid.length === 0) grid.push(Array(cols).fill('empty'));

    return { levelName: decodeURIComponent(levelNameStr), towerAmount: parseInt(towerAmountStr), towerShapeNumber: parseFloat(towerShapeNumberStr), grid };
}


export function levelToString(levelName: string, towerAmount: number, towerShapeNumber: number, grid: Cell[][]): string {
    let gridStr = grid.flat().map(x => TILE_MAP[x]).join('');
    const cols = grid[0].length;

    // Omit trailing '.' on the last row past the first element
    const minLength = (grid.length - 1) * cols + 1;
    while (gridStr.length > minLength && gridStr.endsWith('.')) {
        gridStr = gridStr.slice(0, -1);
    }

    return [encodeURIComponent(levelName.replaceAll('_', '-')), cols, towerAmount, towerShapeNumber, gridStr].join('_');
}


export function clamp(num: number, min: number, max: number, default_: number = 0) {
    return Math.min(Math.max(num ?? default_, min), max)
}