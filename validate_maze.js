// Quick validation script for maze dimensions
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const mazePath = path.join(__dirname, 'maze_level_1.txt');
const content = fs.readFileSync(mazePath, 'utf8');

const lines = content.split('\n').filter(l => l.trim().length > 0);
let startLine = 0;
if (lines[0].startsWith('Maze')) startLine = 1;

const mazeLines = lines.slice(startLine);
const textRows = mazeLines.length;
const textCols = Math.floor(mazeLines[0].length / 2);

console.log('='.repeat(50));
console.log('MAZE VALIDATION REPORT');
console.log('='.repeat(50));
console.log(`Total lines in file: ${lines.length}`);
console.log(`Maze header: ${lines[0]}`);
console.log(`Maze grid lines: ${textRows}`);
console.log(`First line length: ${mazeLines[0].length} chars`);
console.log(`Calculated textCols: ${textCols}`);
console.log(`Calculated textRows: ${textRows}`);
console.log('');
console.log(`textRows is ${textRows % 2 === 0 ? 'EVEN ❌' : 'ODD ✓'}`);
console.log(`textCols is ${textCols % 2 === 0 ? 'EVEN ❌' : 'ODD ✓'}`);
console.log('');

// Apply the same logic as index.html
let fixedRows = textRows;
let fixedCols = textCols;

if (textRows % 2 === 0) {
    console.log('⚠️  Auto-fix: Adding wall row for even textRows');
    fixedRows = textRows + 1;
}

if (textCols % 2 === 0) {
    console.log('⚠️  Auto-fix: Adding wall column for even textCols');
    fixedCols = textCols + 1;
}

const COLS = (fixedCols - 1) / 2;
const ROWS = (fixedRows - 1) / 2;

console.log('');
console.log('FINAL GRID DIMENSIONS:');
console.log(`COLS = (${fixedCols} - 1) / 2 = ${COLS}`);
console.log(`ROWS = (${fixedRows} - 1) / 2 = ${ROWS}`);
console.log('');
console.log(`Result: ${ROWS} × ${COLS} cell grid`);
console.log('='.repeat(50));

if (textRows % 2 === 1 && textCols % 2 === 1) {
    console.log('✅ MAZE IS VALID - No errors should occur!');
} else {
    console.log('⚠️  MAZE WILL BE AUTO-FIXED');
}
console.log('='.repeat(50));
