import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, Zap, Crown, BrainCircuit, X } from 'lucide-react';

const MazeRaceGame = () => {
    const [gridSize, setGridSize] = useState(21);
    const CELL_SIZE = 25;

    const [maze, setMaze] = useState([]);
    const [players, setPlayers] = useState([
        { id: 1, x: 0, y: 0, color: '#ef4444', name: 'Red', score: 0, wins: 0 },
        { id: 2, x: 0, y: 0, color: '#3b82f6', name: 'Blue', score: 0, wins: 0 }
    ]);
    const [goal, setGoal] = useState({ x: 20, y: 20 });
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const [coins, setCoins] = useState([]);
    const [powerups, setPowerups] = useState([]);
    const [gameState, setGameState] = useState('menu'); // menu, playing, finished
    const [winner, setWinner] = useState(null);
    const [countdown, setCountdown] = useState(3);
    const [playerCount, setPlayerCount] = useState(2);
    const [obstacles, setObstacles] = useState([]);
    const [activeEffects, setActiveEffects] = useState({});

    // New state for AI solvers
    const [solver, setSolver] = useState('bfs'); // 'bfs', 'dfs', 'dijkstra', 'astar', 'greedy'
    const [isSolving, setIsSolving] = useState(false);
    const [visitedNodes, setVisitedNodes] = useState(null);
    const [solutionPath, setSolutionPath] = useState(null);
    const [algorithmStats, setAlgorithmStats] = useState(null);
    const [gameSpeed, setGameSpeed] = useState(1); // 0.5 to 2
    const [theme, setTheme] = useState('neon'); // neon, retro, midnight
    const [leaderboard, setLeaderboard] = useState(() => {
        const saved = localStorage.getItem('mazeLeaderboard');
        return saved ? JSON.parse(saved) : [];
    });

    const themes = {
        neon: {
            wall: '#0f172a',
            path: '#1e293b',
            wallGlow: '0 0 10px #3b82f6',
            accent: '#fde047',
            playerStroke: '#ffffff'
        },
        retro: {
            wall: '#000000',
            path: '#111827',
            wallGlow: 'none',
            accent: '#10b981',
            playerStroke: '#000000'
        },
        midnight: {
            wall: '#110c1d',
            path: '#1a1429',
            wallGlow: '0 0 15px #8b5cf6',
            accent: '#ec4899',
            playerStroke: '#ffffff'
        }
    };

    // Priority Queue (Min-Heap) for weighted algorithms
    class PriorityQueue {
        constructor() {
            this.heap = [];
        }

        push(item, priority) {
            this.heap.push({ item, priority });
            this.bubbleUp(this.heap.length - 1);
        }

        pop() {
            if (this.heap.length === 0) return null;
            const min = this.heap[0];
            const last = this.heap.pop();
            if (this.heap.length > 0) {
                this.heap[0] = last;
                this.bubbleDown(0);
            }
            return min.item;
        }

        bubbleUp(index) {
            while (index > 0) {
                const parent = Math.floor((index - 1) / 2);
                if (this.heap[parent].priority <= this.heap[index].priority) break;
                [this.heap[parent], this.heap[index]] = [this.heap[index], this.heap[parent]];
                index = parent;
            }
        }

        bubbleDown(index) {
            const length = this.heap.length;
            while (true) {
                let smallest = index;
                const left = 2 * index + 1;
                const right = 2 * index + 2;
                if (left < length && this.heap[left].priority < this.heap[smallest].priority) smallest = left;
                if (right < length && this.heap[right].priority < this.heap[smallest].priority) smallest = right;
                if (smallest === index) break;
                [this.heap[smallest], this.heap[index]] = [this.heap[index], this.heap[smallest]];
                index = smallest;
            }
        }

        isEmpty() { return this.heap.length === 0; }
    }

    // Heuristic function (Manhattan distance)
    const heuristic = (x1, y1, x2, y2) => Math.abs(x1 - x2) + Math.abs(y1 - y2);

    const playerColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
    const playerNames = ['Red', 'Blue', 'Green', 'Orange', 'Purple', 'Pink'];

    const generateMaze = useCallback(() => {
        const newMaze = Array(gridSize).fill(null).map(() =>
            Array(gridSize).fill(0)
        );

        // Carve paths using randomized DFS
        const stack = [[1, 1]];
        const visited = new Set();
        visited.add('1,1');
        newMaze[1][1] = 1;

        const directions = [[0, 2], [2, 0], [0, -2], [-2, 0]];

        while (stack.length > 0) {
            const [x, y] = stack[stack.length - 1];
            const neighbors = [];

            for (const [dx, dy] of directions) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx > 0 && nx < gridSize - 1 && ny > 0 && ny < gridSize - 1 && !visited.has(`${nx},${ny}`)) {
                    neighbors.push([nx, ny, x + dx / 2, y + dy / 2]);
                }
            }

            if (neighbors.length > 0) {
                const [nx, ny, wx, wy] = neighbors[Math.floor(Math.random() * neighbors.length)];
                newMaze[ny][nx] = 1;
                newMaze[wy][wx] = 1;
                visited.add(`${nx},${ny}`);
                stack.push([nx, ny]);
            } else {
                stack.pop();
            }
        }

        // Ensure start and end are open and connected
        newMaze[0][0] = 1;
        newMaze[0][1] = 1;
        newMaze[1][0] = 1;
        newMaze[gridSize - 1][gridSize - 1] = 1;
        newMaze[gridSize - 2][gridSize - 1] = 1;
        newMaze[gridSize - 1][gridSize - 2] = 1;

        return newMaze;
    }, [gridSize]);

    const generateCoins = useCallback((maze) => {
        const newCoins = [];
        for (let i = 0; i < 15; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * gridSize);
                y = Math.floor(Math.random() * gridSize);
            } while (maze[y] && (maze[y][x] === 0 || (x === 0 && y === 0) || (x === gridSize - 1 && y === gridSize - 1)));
            newCoins.push({ x, y, id: i, value: 10 });
        }
        return newCoins;
    }, []);

    const generatePowerups = useCallback((maze) => {
        const types = ['speed', 'teleport', 'shield', 'ghost'];
        const newPowerups = [];
        for (let i = 0; i < 5; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * gridSize);
                y = Math.floor(Math.random() * gridSize);
            } while (maze[y] && (maze[y][x] === 0 || (x === 0 && y === 0) || (x === gridSize - 1 && y === gridSize - 1)));
            newPowerups.push({
                x, y,
                id: i,
                type: types[Math.floor(Math.random() * types.length)]
            });
        }
        return newPowerups;
    }, []);

    const generateObstacles = useCallback((maze) => {
        const newObstacles = [];
        for (let i = 0; i < 8; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * gridSize);
                y = Math.floor(Math.random() * gridSize);
            } while (maze[y] && (maze[y][x] === 0 || (x === 0 && y === 0) || (x === gridSize - 1 && y === gridSize - 1)));
            newObstacles.push({ x, y, id: i });
        }
        return newObstacles;
    }, []);

    const startGame = () => {
        const newMaze = generateMaze();
        setMaze(newMaze);
        setGoal({ x: gridSize - 1, y: gridSize - 1 });
        setStartPos({ x: 0, y: 0 });
        setCoins(generateCoins(newMaze));
        setPowerups(generatePowerups(newMaze));
        setObstacles(generateObstacles(newMaze));

        const newPlayers = Array(playerCount).fill(null).map((_, i) => ({
            id: i + 1,
            x: 0,
            y: 0,
            color: playerColors[i],
            name: playerNames[i],
            score: players[i]?.score || 0,
            wins: players[i]?.wins || 0
        }));
        setPlayers(newPlayers);
        setActiveEffects({});
        setCountdown(3);
        setGameState('countdown');
        clearSolver();
    };

    useEffect(() => {
        if (gameState === 'countdown') {
            if (countdown > 0) {
                const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
                return () => clearTimeout(timer);
            } else {
                setGameState('playing');
            }
        }
    }, [countdown, gameState]);

    const movePlayer = (playerId, dx, dy) => {
        if (gameState !== 'playing' || isSolving) return;

        setPlayers(prev => prev.map(player => {
            if (player.id !== playerId) return player;

            const speed = activeEffects[playerId]?.speed ? 2 : 1;
            let newX = player.x + dx * speed;
            let newY = player.y + dy * speed;

            // Boundary check
            newX = Math.max(0, Math.min(gridSize - 1, newX));
            newY = Math.max(0, Math.min(gridSize - 1, newY));

            // Wall collision (unless Ghost effect is active)
            if (!activeEffects[playerId]?.ghost && maze[newY] && maze[newY][newX] === 0) {
                return player;
            }

            // Check obstacles
            if (!activeEffects[playerId]?.shield) {
                const hitObstacle = obstacles.find(obs => obs.x === newX && obs.y === newY);
                if (hitObstacle) {
                    return { ...player, score: Math.max(0, player.score - 20) };
                }
            }

            // Collect coins
            const coinIndex = coins.findIndex(coin => coin.x === newX && coin.y === newY);
            if (coinIndex !== -1) {
                setCoins(prev => prev.filter((_, i) => i !== coinIndex));
                player = { ...player, score: player.score + coins[coinIndex].value };
            }

            // Collect powerups
            const powerupIndex = powerups.findIndex(p => p.x === newX && p.y === newY);
            if (powerupIndex !== -1) {
                const powerup = powerups[powerupIndex];
                setPowerups(prev => prev.filter((_, i) => i !== powerupIndex));

                if (powerup.type === 'teleport') {
                    let tx, ty;
                    do {
                        tx = Math.floor(Math.random() * gridSize);
                        ty = Math.floor(Math.random() * gridSize);
                    } while (maze[ty] && maze[ty][tx] === 0);
                    newX = tx;
                    newY = ty;
                } else if (powerup.type === 'ghost') {
                    setActiveEffects(prev => ({ ...prev, [playerId]: { ...prev[playerId], ghost: true } }));
                    setTimeout(() => {
                        setActiveEffects(prev => ({ ...prev, [playerId]: { ...prev[playerId], ghost: false } }));
                    }, 5000);
                } else {
                    setActiveEffects(prev => ({ ...prev, [playerId]: { ...prev[playerId], [powerup.type]: true } }));
                    setTimeout(() => {
                        setActiveEffects(prev => ({ ...prev, [playerId]: { ...prev[playerId], [powerup.type]: false } }));
                    }, 5000);
                }
                player = { ...player, score: player.score + 20 };
            }

            if (newX === goal.x && newY === goal.y) {
                setWinner(player);
                setGameState('finished');
                return { ...player, x: newX, y: newY, score: player.score + 100, wins: player.wins + 1 };
            }

            return { ...player, x: newX, y: newY };
        }));
    };

    const handleUpload = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target.result;
            const lines = content.split('\n').filter(l => l.trim() && !l.includes('Maze'));

            const newMaze = [];
            let startPos = { x: 0, y: 0 };
            let goalPos = { x: 0, y: 0 };
            let maxW = 0;

            lines.forEach((line, y) => {
                const row = [];
                const isTwoChar = line.includes('##') || line.includes('██') || line.includes('  ');
                const increment = isTwoChar ? 2 : 1;

                for (let x = 0; x < line.trimEnd().length; x += increment) {
                    const char = line.substring(x, x + increment).trim();
                    if (char === 'S') {
                        startPos = { x: row.length, y };
                        row.push(1);
                    } else if (char === 'G' || char === 'E') {
                        goalPos = { x: row.length, y };
                        row.push(1);
                    } else if (char === '1' || char === '#' || char === '█') {
                        row.push(0); // Wall
                    } else {
                        row.push(1); // Path
                    }
                }
                if (row.length > 0) {
                    newMaze.push(row);
                    maxW = Math.max(maxW, row.length);
                }
            });

            if (newMaze.length > 0) {
                setGridSize(Math.max(newMaze.length, maxW));
                setMaze(newMaze);
                setGoal(goalPos);
                setStartPos(startPos);
                setPlayers(prev => prev.map(p => ({ ...p, x: startPos.x, y: startPos.y })));
                setCoins(generateCoins(newMaze));
                setPowerups(generatePowerups(newMaze));
                setObstacles(generateObstacles(newMaze));
                setGameState('playing');
                clearSolver();
            }
        };
        reader.readAsText(file);
    };

    useEffect(() => {
        const handleKeyPress = (e) => {
            if (gameState !== 'playing' || isSolving) return;

            // Player 1 - WASD
            if (e.key === 'w') movePlayer(1, 0, -1);
            if (e.key === 's') movePlayer(1, 0, 1);
            if (e.key === 'a') movePlayer(1, -1, 0);
            if (e.key === 'd') movePlayer(1, 1, 0);

            // Player 2 - Arrow Keys
            if (e.key === 'ArrowUp') { movePlayer(2, 0, -1); e.preventDefault(); }
            if (e.key === 'ArrowDown') { movePlayer(2, 0, 1); e.preventDefault(); }
            if (e.key === 'ArrowLeft') { movePlayer(2, -1, 0); e.preventDefault(); }
            if (e.key === 'ArrowRight') { movePlayer(2, 1, 0); e.preventDefault(); }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [gameState, isSolving, maze, coins, powerups, obstacles, activeEffects]);


    const downloadMaze = () => {
        if (!maze.length) return;

        let content = `Maze (${gridSize}x${gridSize})\n`;
        for (let y = 0; y < gridSize; y++) {
            let line = "";
            for (let x = 0; x < gridSize; x++) {
                if (x === startPos.x && y === startPos.y) line += "S";
                else if (x === goal.x && y === goal.y) line += "G";
                else if (maze[y] && maze[y][x] === 0) line += "1"; // 1 for Wall
                else line += "0"; // 0 for Path
            }
            content += line + "\n";
        }

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const timestamp = new Date().getTime();
        link.download = `maze_${gridSize}x${gridSize}_${timestamp}.txt`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const clearSolver = () => {
        setVisitedNodes(null);
        setSolutionPath(null);
        setAlgorithmStats(null);
        setIsSolving(false);
    };

    const solveMaze = async () => {
        if (!maze.length) return;
        clearSolver();
        setIsSolving(true);

        const startTime = performance.now();
        const start = { x: players[0].x, y: players[0].y };
        const end = goal;

        const cameFrom = {};
        const visitedOrder = [];
        let pathFound = false;
        const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];

        const isValid = (x, y, visited) =>
            x >= 0 && x < gridSize && y >= 0 && y < gridSize &&
            maze[y][x] === 1 && !visited.has(`${x},${y}`);

        // BFS Algorithm
        const bfs = () => {
            const queue = [[start.x, start.y]];
            const visited = new Set([`${start.x},${start.y}`]);
            cameFrom[`${start.x},${start.y}`] = null;

            while (queue.length > 0) {
                const [x, y] = queue.shift();
                visitedOrder.push({ x, y });

                if (x === end.x && y === end.y) { pathFound = true; break; }

                for (const [dx, dy] of directions) {
                    const nx = x + dx, ny = y + dy;
                    if (isValid(nx, ny, visited)) {
                        visited.add(`${nx},${ny}`);
                        cameFrom[`${nx},${ny}`] = { x, y };
                        queue.push([nx, ny]);
                    }
                }
            }
        };

        // DFS Algorithm
        const dfs = () => {
            const stack = [[start.x, start.y]];
            const visited = new Set([`${start.x},${start.y}`]);
            cameFrom[`${start.x},${start.y}`] = null;

            while (stack.length > 0) {
                const [x, y] = stack.pop();
                visitedOrder.push({ x, y });

                if (x === end.x && y === end.y) { pathFound = true; break; }

                for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
                    const nx = x + dx, ny = y + dy;
                    if (isValid(nx, ny, visited)) {
                        visited.add(`${nx},${ny}`);
                        cameFrom[`${nx},${ny}`] = { x, y };
                        stack.push([nx, ny]);
                    }
                }
            }
        };

        // Dijkstra's Algorithm (uniform cost - all edges weight 1)
        const dijkstra = () => {
            const pq = new PriorityQueue();
            const visited = new Set();
            const gScore = { [`${start.x},${start.y}`]: 0 };
            cameFrom[`${start.x},${start.y}`] = null;
            pq.push([start.x, start.y], 0);

            while (!pq.isEmpty()) {
                const [x, y] = pq.pop();
                const key = `${x},${y}`;

                if (visited.has(key)) continue;
                visited.add(key);
                visitedOrder.push({ x, y });

                if (x === end.x && y === end.y) { pathFound = true; break; }

                for (const [dx, dy] of directions) {
                    const nx = x + dx, ny = y + dy;
                    const nKey = `${nx},${ny}`;
                    if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && maze[ny][nx] === 1) {
                        const tentativeG = gScore[key] + 1;
                        if (gScore[nKey] === undefined || tentativeG < gScore[nKey]) {
                            gScore[nKey] = tentativeG;
                            cameFrom[nKey] = { x, y };
                            pq.push([nx, ny], tentativeG);
                        }
                    }
                }
            }
        };

        // A* Algorithm
        const astar = () => {
            const pq = new PriorityQueue();
            const visited = new Set();
            const gScore = { [`${start.x},${start.y}`]: 0 };
            cameFrom[`${start.x},${start.y}`] = null;
            pq.push([start.x, start.y], heuristic(start.x, start.y, end.x, end.y));

            while (!pq.isEmpty()) {
                const [x, y] = pq.pop();
                const key = `${x},${y}`;

                if (visited.has(key)) continue;
                visited.add(key);
                visitedOrder.push({ x, y });

                if (x === end.x && y === end.y) { pathFound = true; break; }

                for (const [dx, dy] of directions) {
                    const nx = x + dx, ny = y + dy;
                    const nKey = `${nx},${ny}`;
                    if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && maze[ny][nx] === 1) {
                        const tentativeG = gScore[key] + 1;
                        if (gScore[nKey] === undefined || tentativeG < gScore[nKey]) {
                            gScore[nKey] = tentativeG;
                            cameFrom[nKey] = { x, y };
                            const fScore = tentativeG + heuristic(nx, ny, end.x, end.y);
                            pq.push([nx, ny], fScore);
                        }
                    }
                }
            }
        };

        // Greedy Best-First Search
        const greedy = () => {
            const pq = new PriorityQueue();
            const visited = new Set([`${start.x},${start.y}`]);
            cameFrom[`${start.x},${start.y}`] = null;
            pq.push([start.x, start.y], heuristic(start.x, start.y, end.x, end.y));

            while (!pq.isEmpty()) {
                const [x, y] = pq.pop();
                visitedOrder.push({ x, y });

                if (x === end.x && y === end.y) { pathFound = true; break; }

                for (const [dx, dy] of directions) {
                    const nx = x + dx, ny = y + dy;
                    const nKey = `${nx},${ny}`;
                    if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize &&
                        maze[ny][nx] === 1 && !visited.has(nKey)) {
                        visited.add(nKey);
                        cameFrom[nKey] = { x, y };
                        pq.push([nx, ny], heuristic(nx, ny, end.x, end.y));
                    }
                }
            }
        };

        // Execute selected algorithm
        switch (solver) {
            case 'bfs': bfs(); break;
            case 'dfs': dfs(); break;
            case 'dijkstra': dijkstra(); break;
            case 'astar': astar(); break;
            case 'greedy': greedy(); break;
            default: bfs();
        }

        // Animate visited nodes
        for (let i = 0; i < visitedOrder.length; i++) {
            await new Promise(res => setTimeout(res, 20 / gameSpeed));
            setVisitedNodes(new Set(visitedOrder.slice(0, i + 1).map(n => `${n.x},${n.y}`)));
        }

        let pathLength = 0;
        if (pathFound) {
            // Reconstruct path
            const path = [];
            let current = end;
            while (current.x !== start.x || current.y !== start.y) {
                path.unshift(current);
                current = cameFrom[`${current.x},${current.y}`];
            }
            path.unshift(start);
            pathLength = path.length;
            setSolutionPath(path);
        }

        const endTime = performance.now();
        setAlgorithmStats({
            nodesExplored: visitedOrder.length,
            pathLength: pathLength,
            timeMs: (endTime - startTime).toFixed(2)
        });

        setIsSolving(false);
    };


    if (gameState === 'menu') {
        return (
            <div className="w-full h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
                <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl">
                    <div className="text-center mb-6">
                        <Trophy className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
                        <h1 className="text-4xl font-bold text-white mb-2">Maze Race</h1>
                        <p className="text-slate-300">Compete to reach the goal first!</p>
                    </div>

                    <div className="mb-6">
                        <label className="block text-white mb-2 font-semibold">Number of Players</label>
                        <div className="flex gap-2">
                            {[2, 3, 4].map(num => (
                                <button
                                    key={num}
                                    onClick={() => setPlayerCount(num)}
                                    className={`flex-1 py-3 rounded-lg transition ${playerCount === num ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                                >
                                    {num} Players
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-slate-700 rounded-lg p-4 mb-6 text-sm text-slate-300">
                        <h3 className="font-semibold text-white mb-2">Controls:</h3>
                        <div className="space-y-1">
                            <p>🔴 Player 1: W/A/S/D</p>
                            <p>🔵 Player 2: Arrow Keys</p>
                        </div>
                    </div>

                    <button
                        onClick={startGame}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-lg font-bold text-lg hover:from-blue-700 hover:to-purple-700 transition transform hover:scale-105"
                    >
                        Start Game
                    </button>
                </div>
            </div>
        );
    }

    if (gameState === 'countdown' || gameState === 'finished') {
        const isFinished = gameState === 'finished';
        return (
            <div className="w-full h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
                <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl text-center">
                    {isFinished ? (
                        <>
                            <Crown className="w-20 h-20 text-yellow-400 mx-auto mb-4 animate-bounce" />
                            <h2 className="text-4xl font-bold text-white mb-4">{winner?.name} Wins!</h2>
                            <div className="bg-slate-700 rounded-lg p-6 mb-6">
                                <h3 className="text-xl font-semibold text-white mb-4">Final Scores</h3>
                                <div className="space-y-3">
                                    {players.sort((a, b) => b.score - a.score).map((p, i) => (
                                        <div key={p.id} className="flex items-center justify-between bg-slate-600 rounded-lg p-3">
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                                                <div className="w-6 h-6 rounded-full" style={{ backgroundColor: p.color }}></div>
                                                <span className="text-white font-semibold">{p.name}</span>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-yellow-400 font-bold">{p.score} pts</div>
                                                <div className="text-xs text-slate-400">{p.wins} wins</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="text-9xl font-bold text-white animate-pulse">{countdown}</div>
                            <p className="text-2xl text-slate-300 mt-4">Get Ready!</p>
                        </>
                    )}
                    <button onClick={startGame} className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-lg font-bold text-lg hover:from-blue-700 hover:to-purple-700 transition mb-3">
                        Play Again
                    </button>
                    <button onClick={() => setGameState('menu')} className="w-full bg-slate-700 text-white py-3 rounded-lg hover:bg-slate-600 transition">
                        Main Menu
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4 overflow-hidden">
            <div className="max-w-7xl mx-auto h-full flex flex-col">
                <header className="flex justify-between items-center mb-4 flex-shrink-0">
                    <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                        <Trophy className="text-yellow-400" /> Maze Race
                    </h1>
                    <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition shadow-lg cursor-pointer">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                            Upload Maze
                            <input type="file" accept=".txt" onChange={handleUpload} className="hidden" />
                        </label>

                        <button
                            onClick={downloadMaze}
                            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition shadow-lg"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                            Download
                        </button>

                        <button onClick={() => setGameState('menu')} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition">
                            Menu
                        </button>
                    </div>
                </header>

                <div className="flex gap-4 flex-1 min-h-0">
                    {/* Left Panel */}
                    <div className="w-64 bg-slate-800 rounded-lg p-4 flex flex-col">
                        <h2 className="text-xl font-bold text-white mb-4">Players</h2>
                        <div className="space-y-3 mb-4">
                            {players.map(player => (
                                <div key={player.id} className="bg-slate-700 rounded-lg p-3">
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="w-6 h-6 rounded-full" style={{ backgroundColor: player.color }}></div>
                                        <span className="text-white font-semibold">{player.name}</span>
                                        {activeEffects[player.id]?.speed && <Zap className="w-4 h-4 text-yellow-400" />}
                                        {activeEffects[player.id]?.shield && <span className="text-blue-400">🛡️</span>}
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-300">Score:</span>
                                        <span className="text-yellow-400 font-bold">{player.score}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-300">Wins:</span>
                                        <span className="text-green-400 font-bold">{player.wins}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="pt-4 border-t border-slate-600 mt-auto">
                            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><BrainCircuit size={20} /> AI Solver</h2>
                            <div className="space-y-3">
                                <select
                                    disabled={isSolving}
                                    value={solver}
                                    onChange={(e) => setSolver(e.target.value)}
                                    className="w-full bg-slate-700 text-white p-2 rounded-md border-slate-600 border focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <option value="bfs">Breadth-First Search</option>
                                    <option value="dfs">Depth-First Search</option>
                                    <option value="dijkstra">Dijkstra's Algorithm</option>
                                    <option value="astar">A* Algorithm</option>
                                    <option value="greedy">Greedy Best-First</option>
                                </select>

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={solveMaze}
                                        disabled={isSolving}
                                        className="bg-green-600 text-white py-2 rounded-lg font-bold hover:bg-green-700 transition disabled:bg-slate-500 shadow-lg active:transform active:scale-95"
                                    >
                                        {isSolving ? 'Solving...' : 'Solve'}
                                    </button>
                                    <button
                                        onClick={clearSolver}
                                        disabled={isSolving}
                                        className="flex items-center justify-center gap-2 bg-slate-700 text-white py-2 rounded-lg font-bold hover:bg-slate-600 transition disabled:bg-slate-500 border border-slate-600 shadow-lg active:transform active:scale-95"
                                    >
                                        <X size={18} /> Clear
                                    </button>
                                </div>

                                {algorithmStats && (
                                    <div className="bg-slate-900/50 rounded-lg p-3 space-y-2 border border-slate-700 animate-in fade-in slide-in-from-top-2">
                                        <div className="flex justify-between text-xs">
                                            <span className="text-slate-400 font-medium">Nodes Explored:</span>
                                            <span className="text-blue-400 font-bold">{algorithmStats.nodesExplored}</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-slate-400 font-medium">Path Length:</span>
                                            <span className="text-green-400 font-bold">{algorithmStats.pathLength}</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-slate-400 font-medium">Time Taken:</span>
                                            <span className="text-yellow-400 font-bold">{algorithmStats.timeMs}ms</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Identification Guide - English */}
                        <div className="mt-4 pt-4 border-t border-slate-600 text-[11px]">
                            <h3 className="text-white font-semibold mb-2">Identification Guide</h3>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="flex items-center gap-2 text-slate-300">
                                    <span className="w-4 h-4 bg-slate-900 border border-slate-700 flex items-center justify-center font-bold text-blue-400">1</span>
                                    <span>Wall</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-300">
                                    <span className="w-4 h-4 bg-slate-700 border border-slate-600 flex items-center justify-center font-bold text-slate-400">0</span>
                                    <span>Path</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-300">
                                    <span className="w-4 h-4 flex items-center justify-center font-bold text-green-400">S</span>
                                    <span>Start</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-300">
                                    <span className="w-4 h-4 flex items-center justify-center font-bold text-red-500 text-lg">🏁</span>
                                    <span>Goal (G)</span>
                                </div>
                            </div>
                        </div>

                        {/* Pro Features: Themes & Speed */}
                        <div className="mt-4 pt-4 border-t border-slate-600">
                            <h3 className="text-white font-semibold mb-3">Game Settings</h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs text-slate-400 block mb-1">Theme (Skins)</label>
                                    <div className="flex gap-1">
                                        {['neon', 'retro', 'midnight'].map(t => (
                                            <button
                                                key={t}
                                                onClick={() => setTheme(t)}
                                                className={`flex-1 py-1 text-[10px] rounded border ${theme === t ? 'bg-blue-600 border-blue-400 text-white' : 'bg-slate-700 border-slate-600 text-slate-400'}`}
                                            >
                                                {t.toUpperCase()}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-slate-400 block mb-1">AI Solve Speed: {gameSpeed}x</label>
                                    <input
                                        type="range" min="0.5" max="5" step="0.5"
                                        value={gameSpeed}
                                        onChange={(e) => setGameSpeed(parseFloat(e.target.value))}
                                        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Leaderboard */}
                        <div className="mt-auto pt-4 border-t border-slate-600">
                            <h3 className="text-white font-semibold mb-2 flex items-center gap-2"><Trophy size={16} className="text-yellow-400" /> Best Scores</h3>
                            <div className="space-y-1">
                                {players.sort((a, b) => b.wins - a.wins).map(p => (
                                    <div key={p.id} className="flex justify-between text-xs py-1 px-2 bg-slate-900/40 rounded">
                                        <span className="text-slate-300 font-medium">{p.name}</span>
                                        <span className="text-yellow-400 font-bold">{p.wins} Wins</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Game Board */}
                    <div className="flex-1 bg-slate-800 rounded-lg p-6 flex items-center justify-center overflow-auto">
                        <svg
                            width={gridSize * CELL_SIZE}
                            height={gridSize * CELL_SIZE}
                            className="border-4 border-slate-700 rounded-lg"
                            style={{ minWidth: gridSize * CELL_SIZE, minHeight: gridSize * CELL_SIZE }}
                        >
                            {/* Draw maze */}
                            {maze.map((row, y) =>
                                row.map((cell, x) => (
                                    <rect
                                        key={`${x}-${y}`}
                                        x={x * CELL_SIZE}
                                        y={y * CELL_SIZE}
                                        width={CELL_SIZE}
                                        height={CELL_SIZE}
                                        fill={cell === 0 ? themes[theme].wall : themes[theme].path}
                                        style={{ filter: cell === 0 ? themes[theme].wallGlow : 'none' }}
                                    />
                                ))
                            )}

                            {/* Draw Visited Nodes */}
                            {visitedNodes && Array.from(visitedNodes).map(key => {
                                const [x, y] = key.split(',').map(Number);
                                return (
                                    <rect
                                        key={`visited-${x}-${y}`}
                                        x={x * CELL_SIZE}
                                        y={y * CELL_SIZE}
                                        width={CELL_SIZE}
                                        height={CELL_SIZE}
                                        fill="rgba(88, 28, 135, 0.4)"
                                    />
                                )
                            })}

                            {/* Draw Solution Path */}
                            {solutionPath && solutionPath.map((pos, i) => (
                                <rect
                                    key={`path-${i}`}
                                    x={pos.x * CELL_SIZE + CELL_SIZE / 4}
                                    y={pos.y * CELL_SIZE + CELL_SIZE / 4}
                                    width={CELL_SIZE / 2}
                                    height={CELL_SIZE / 2}
                                    fill="#fde047"
                                    rx="3"
                                />
                            ))}

                            {/* Draw goal */}
                            <text x={goal.x * CELL_SIZE + CELL_SIZE / 2} y={goal.y * CELL_SIZE + CELL_SIZE / 2 + 4} textAnchor="middle" fontSize="20">🏁</text>

                            {/* Draw players */}
                            {players.map(player => (
                                <g key={player.id}>
                                    <circle
                                        cx={player.x * CELL_SIZE + CELL_SIZE / 2}
                                        cy={player.y * CELL_SIZE + CELL_SIZE / 2}
                                        r={CELL_SIZE / 2 - 5}
                                        fill={player.color}
                                        stroke="white"
                                        strokeWidth="2"
                                    />
                                </g>
                            ))}
                        </svg>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MazeRaceGame;
