# AI Search Algorithms (Python + Maze Pathfinder)

This project implements foundational search strategies applied to a grid maze pathfinding problem: navigating from start to goal using graph traversal and heuristic guidance.

## Algorithms Implemented

*   **Breadth-First Search (BFS)** – explores breadth-wise to ensure the shortest path.
*   **Depth-First Search (DFS)** – aggressively dives deep into paths before backtracking.
*   **A* Search (A-Star)** – combines cost and heuristic to find optimal paths efficiently.

## Tech Stack

*   **Python**: CLI version with terminal visualization.
*   **HTML/JavaScript**: Interactive web demonstration with race mode.

## Usage

### Python Version
Run the script to see the algorithms solve a random maze in your terminal:
```bash
python maze_solver.py
```

### Web Version
Open `index.html` in your browser to view the interactive maze race.

## Custom Mazes
You can upload your own custom `.txt` maze files to test specific scenarios.
Please read **[MAZE_FORMAT.md](./MAZE_FORMAT.md)** for the required file structure and symbols.