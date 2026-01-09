import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, Zap, Crown } from 'lucide-react';

const MazeRaceGame = () => {
    const GRID_SIZE = 15;
    const CELL_SIZE = 35;

    const [maze, setMaze] = useState([]);
    const [players, setPlayers] = useState([
        { id: 1, x: 0, y: 0, color: '#ef4444', name: 'Red', score: 0, wins: 0 },
        { id: 2, x: 0, y: 0, color: '#3b82f6', name: 'Blue', score: 0, wins: 0 }
    ]);
    const [goal, setGoal] = useState({ x: GRID_SIZE - 1, y: GRID_SIZE - 1 });
    const [coins, setCoins] = useState([]);
    const [powerups, setPowerups] = useState([]);
    const [gameState, setGameState] = useState('menu'); // menu, playing, finished
    const [winner, setWinner] = useState(null);
    const [countdown, setCountdown] = useState(3);
    const [playerCount, setPlayerCount] = useState(2);
    const [obstacles, setObstacles] = useState([]);
    const [activeEffects, setActiveEffects] = useState({});

    const playerColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
    const playerNames = ['Red', 'Blue', 'Green', 'Orange', 'Purple', 'Pink'];

    const generateMaze = useCallback(() => {
        const newMaze = Array(GRID_SIZE).fill(null).map(() =>
            Array(GRID_SIZE).fill(0)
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
                if (nx > 0 && nx < GRID_SIZE - 1 && ny > 0 && ny < GRID_SIZE - 1 && !visited.has(`${nx},${ny}`)) {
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

        // Ensure start and end are open
        // Ensure start and end are open and connected
        newMaze[0][0] = 1;
        newMaze[0][1] = 1; // Open path from start
        newMaze[1][0] = 1; // Open path from start
        newMaze[GRID_SIZE - 1][GRID_SIZE - 1] = 1;
        newMaze[GRID_SIZE - 2][GRID_SIZE - 1] = 1; // Open path to goal
        newMaze[GRID_SIZE - 1][GRID_SIZE - 2] = 1; // Open path to goal

        return newMaze;
    }, []);

    const generateCoins = useCallback((maze) => {
        const newCoins = [];
        for (let i = 0; i < 15; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * GRID_SIZE);
                y = Math.floor(Math.random() * GRID_SIZE);
            } while (maze[y][x] === 0 || (x === 0 && y === 0) || (x === GRID_SIZE - 1 && y === GRID_SIZE - 1));
            newCoins.push({ x, y, id: i, value: 10 });
        }
        return newCoins;
    }, []);

    const generatePowerups = useCallback((maze) => {
        const types = ['speed', 'teleport', 'shield'];
        const newPowerups = [];
        for (let i = 0; i < 5; i++) {
            let x, y;
            do {
                x = Math.floor(Math.random() * GRID_SIZE);
                y = Math.floor(Math.random() * GRID_SIZE);
            } while (maze[y][x] === 0 || (x === 0 && y === 0) || (x === GRID_SIZE - 1 && y === GRID_SIZE - 1));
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
                x = Math.floor(Math.random() * GRID_SIZE);
                y = Math.floor(Math.random() * GRID_SIZE);
            } while (maze[y][x] === 0 || (x === 0 && y === 0) || (x === GRID_SIZE - 1 && y === GRID_SIZE - 1));
            newObstacles.push({ x, y, id: i });
        }
        return newObstacles;
    }, []);

    const startGame = () => {
        const newMaze = generateMaze();
        setMaze(newMaze);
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
        if (gameState !== 'playing') return;

        setPlayers(prev => prev.map(player => {
            if (player.id !== playerId) return player;

            const speed = activeEffects[playerId]?.speed ? 2 : 1;
            let newX = player.x + dx * speed;
            let newY = player.y + dy * speed;

            // Boundary check
            newX = Math.max(0, Math.min(GRID_SIZE - 1, newX));
            newY = Math.max(0, Math.min(GRID_SIZE - 1, newY));

            // Wall collision
            if (maze[newY] && maze[newY][newX] === 0) {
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
                    // Teleport to random location
                    let tx, ty;
                    do {
                        tx = Math.floor(Math.random() * GRID_SIZE);
                        ty = Math.floor(Math.random() * GRID_SIZE);
                    } while (maze[ty][tx] === 0);
                    newX = tx;
                    newY = ty;
                } else {
                    setActiveEffects(prev => ({
                        ...prev,
                        [playerId]: { ...prev[playerId], [powerup.type]: true }
                    }));
                    setTimeout(() => {
                        setActiveEffects(prev => ({
                            ...prev,
                            [playerId]: { ...prev[playerId], [powerup.type]: false }
                        }));
                    }, 5000);
                }
                player = { ...player, score: player.score + 20 };
            }

            // Check win condition
            if (newX === goal.x && newY === goal.y) {
                setWinner(player);
                setGameState('finished');
                return { ...player, x: newX, y: newY, score: player.score + 100, wins: player.wins + 1 };
            }

            return { ...player, x: newX, y: newY };
        }));
    };

    useEffect(() => {
        const handleKeyPress = (e) => {
            if (gameState !== 'playing') return;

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

            // Player 3 - IJKL
            if (e.key === 'i') movePlayer(3, 0, -1);
            if (e.key === 'k') movePlayer(3, 0, 1);
            if (e.key === 'j') movePlayer(3, -1, 0);
            if (e.key === 'l') movePlayer(3, 1, 0);

            // Player 4 - Numpad
            if (e.key === '8') movePlayer(4, 0, -1);
            if (e.key === '5') movePlayer(4, 0, 1);
            if (e.key === '4') movePlayer(4, -1, 0);
            if (e.key === '6') movePlayer(4, 1, 0);
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [gameState, maze, coins, powerups, obstacles, activeEffects]);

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
                                    className={`flex-1 py-3 rounded-lg transition ${playerCount === num
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                        }`}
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
                            {playerCount >= 3 && <p>🟢 Player 3: I/J/K/L</p>}
                            {playerCount >= 4 && <p>🟠 Player 4: Numpad 8/4/5/6</p>}
                        </div>
                    </div>

                    <div className="bg-slate-700 rounded-lg p-4 mb-6 text-sm text-slate-300">
                        <h3 className="font-semibold text-white mb-2">Items:</h3>
                        <div className="space-y-1">
                            <p>🪙 Coins: +10 points</p>
                            <p>⚡ Speed Boost: Move faster (5s)</p>
                            <p>🔮 Teleport: Random location</p>
                            <p>🛡️ Shield: Ignore obstacles (5s)</p>
                            <p>🚧 Obstacles: -20 points</p>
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

    if (gameState === 'countdown') {
        return (
            <div className="w-full h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-9xl font-bold text-white animate-pulse">
                        {countdown}
                    </div>
                    <p className="text-2xl text-slate-300 mt-4">Get Ready!</p>
                </div>
            </div>
        );
    }

    if (gameState === 'finished') {
        return (
            <div className="w-full h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
                <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl text-center">
                    <Crown className="w-20 h-20 text-yellow-400 mx-auto mb-4 animate-bounce" />
                    <h2 className="text-4xl font-bold text-white mb-4">
                        {winner?.name} Wins!
                    </h2>

                    <div className="bg-slate-700 rounded-lg p-6 mb-6">
                        <h3 className="text-xl font-semibold text-white mb-4">Final Scores</h3>
                        <div className="space-y-3">
                            {players.sort((a, b) => b.score - a.score).map((player, index) => (
                                <div
                                    key={player.id}
                                    className="flex items-center justify-between bg-slate-600 rounded-lg p-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="text-2xl">{index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}</span>
                                        <div
                                            className="w-6 h-6 rounded-full"
                                            style={{ backgroundColor: player.color }}
                                        ></div>
                                        <span className="text-white font-semibold">{player.name}</span>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-yellow-400 font-bold">{player.score} pts</div>
                                        <div className="text-xs text-slate-400">{player.wins} wins</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <button
                        onClick={startGame}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-lg font-bold text-lg hover:from-blue-700 hover:to-purple-700 transition mb-3"
                    >
                        Play Again
                    </button>
                    <button
                        onClick={() => setGameState('menu')}
                        className="w-full bg-slate-700 text-white py-3 rounded-lg hover:bg-slate-600 transition"
                    >
                        Main Menu
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4 overflow-hidden">
            <div className="max-w-7xl mx-auto h-full flex flex-col">
                <div className="flex justify-between items-center mb-4">
                    <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                        <Trophy className="text-yellow-400" /> Maze Race
                    </h1>
                    <button
                        onClick={() => setGameState('menu')}
                        className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg transition"
                    >
                        Menu
                    </button>
                </div>

                <div className="flex gap-4 flex-1 min-h-0">
                    {/* Scoreboard */}
                    <div className="w-64 bg-slate-800 rounded-lg p-4 space-y-3">
                        <h2 className="text-xl font-bold text-white mb-4">Players</h2>
                        {players.map(player => (
                            <div
                                key={player.id}
                                className="bg-slate-700 rounded-lg p-3"
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    <div
                                        className="w-6 h-6 rounded-full"
                                        style={{ backgroundColor: player.color }}
                                    ></div>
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

                        <div className="pt-4 border-t border-slate-600 text-sm text-slate-300 space-y-2">
                            <p className="flex items-center gap-2">🪙 Coins: {coins.length}</p>
                            <p className="flex items-center gap-2">⚡ Powerups: {powerups.length}</p>
                        </div>
                    </div>

                    {/* Game Board */}
                    <div className="flex-1 bg-slate-800 rounded-lg p-6 flex items-center justify-center overflow-auto">
                        <svg
                            width={GRID_SIZE * CELL_SIZE}
                            height={GRID_SIZE * CELL_SIZE}
                            className="border-4 border-slate-700 rounded-lg"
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
                                        fill={cell === 0 ? '#1e293b' : '#334155'}
                                        stroke="#475569"
                                        strokeWidth="0.5"
                                    />
                                ))
                            )}

                            {/* Draw goal */}
                            <rect
                                x={goal.x * CELL_SIZE + 5}
                                y={goal.y * CELL_SIZE + 5}
                                width={CELL_SIZE - 10}
                                height={CELL_SIZE - 10}
                                fill="#fbbf24"
                                className="animate-pulse"
                            />
                            <text
                                x={goal.x * CELL_SIZE + CELL_SIZE / 2}
                                y={goal.y * CELL_SIZE + CELL_SIZE / 2 + 4}
                                textAnchor="middle"
                                fontSize="20"
                            >
                                🏁
                            </text>

                            {/* Draw coins */}
                            {coins.map(coin => (
                                <text
                                    key={coin.id}
                                    x={coin.x * CELL_SIZE + CELL_SIZE / 2}
                                    y={coin.y * CELL_SIZE + CELL_SIZE / 2 + 4}
                                    textAnchor="middle"
                                    fontSize="18"
                                >
                                    🪙
                                </text>
                            ))}

                            {/* Draw powerups */}
                            {powerups.map(powerup => (
                                <text
                                    key={powerup.id}
                                    x={powerup.x * CELL_SIZE + CELL_SIZE / 2}
                                    y={powerup.y * CELL_SIZE + CELL_SIZE / 2 + 4}
                                    textAnchor="middle"
                                    fontSize="18"
                                >
                                    {powerup.type === 'speed' ? '⚡' : powerup.type === 'teleport' ? '🔮' : '🛡️'}
                                </text>
                            ))}

                            {/* Draw obstacles */}
                            {obstacles.map(obstacle => (
                                <text
                                    key={obstacle.id}
                                    x={obstacle.x * CELL_SIZE + CELL_SIZE / 2}
                                    y={obstacle.y * CELL_SIZE + CELL_SIZE / 2 + 4}
                                    textAnchor="middle"
                                    fontSize="18"
                                >
                                    🚧
                                </text>
                            ))}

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
                                    {activeEffects[player.id]?.shield && (
                                        <circle
                                            cx={player.x * CELL_SIZE + CELL_SIZE / 2}
                                            cy={player.y * CELL_SIZE + CELL_SIZE / 2}
                                            r={CELL_SIZE / 2}
                                            fill="none"
                                            stroke="#60a5fa"
                                            strokeWidth="2"
                                            className="animate-pulse"
                                        />
                                    )}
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
