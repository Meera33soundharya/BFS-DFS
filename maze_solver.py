import random
import heapq
import collections
import time
import os
import sys
import threading

# Configuration
ROWS = 21
COLS = 21
WALL = '#'
EMPTY = ' '
START_CHAR = 'S'
GOAL_CHAR = 'G'

class MazeSolver:
    def __init__(self, rows, cols):
        self.rows = rows
        self.cols = cols
        self.grid = [[WALL for _ in range(cols)] for _ in range(rows)]
        self.start = (1, 1)
        self.goal = (rows - 2, cols - 2)

    def generate_maze(self, algorithm='recursive'):
        for r in range(self.rows):
            for c in range(self.cols):
                self.grid[r][c] = WALL
        
        if algorithm == 'prim':
            self._generate_prims()
        else:
            self._generate_recursive_backtracker()
            
        self.grid[self.start[0]][self.start[1]] = START_CHAR
        self.grid[self.goal[0]][self.goal[1]] = GOAL_CHAR

    def _generate_recursive_backtracker(self):
        
        def get_neighbors(r, c):
            neighbors = []
            directions = [(-2, 0), (2, 0), (0, -2), (0, 2)]
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                if 0 < nr < self.rows - 1 and 0 < nc < self.cols - 1:
                    neighbors.append((nr, nc))
            return neighbors

        stack = [(1, 1)]
        self.grid[1][1] = EMPTY
        visited = set([(1, 1)])

        while stack:
            current = stack[-1]
            neighbors = [n for n in get_neighbors(*current) if n not in visited]
            
            if neighbors:
                next_cell = random.choice(neighbors)
                visited.add(next_cell)
                stack.append(next_cell)
                
                # Remove wall between current and next
                wall_r = (current[0] + next_cell[0]) // 2
                wall_c = (current[1] + next_cell[1]) // 2
                self.grid[wall_r][wall_c] = EMPTY
                self.grid[next_cell[0]][next_cell[1]] = EMPTY
            else:
                stack.pop()

    def _generate_prims(self):
        start_cell = (1, 1)
        self.grid[start_cell[0]][start_cell[1]] = EMPTY
        frontier = set()
        
        def add_frontier(r, c):
            directions = [(-2, 0), (2, 0), (0, -2), (0, 2)]
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                if 0 < nr < self.rows - 1 and 0 < nc < self.cols - 1:
                    if self.grid[nr][nc] == WALL:
                        frontier.add((nr, nc))

        add_frontier(*start_cell)
        
        while frontier:
            current = random.choice(list(frontier))
            frontier.remove(current)
            
            neighbors = []
            directions = [(-2, 0), (2, 0), (0, -2), (0, 2)]
            r, c = current
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                if 0 < nr < self.rows - 1 and 0 < nc < self.cols - 1:
                    if self.grid[nr][nc] == EMPTY:
                        neighbors.append((nr, nc))
            
            if neighbors:
                neighbor = random.choice(neighbors)
                self.grid[current[0]][current[1]] = EMPTY
                wall_r = (current[0] + neighbor[0]) // 2
                wall_c = (current[1] + neighbor[1]) // 2
                self.grid[wall_r][wall_c] = EMPTY
                add_frontier(*current)

    def print_maze(self, path=None, visited=None):
        os.system('cls' if os.name == 'nt' else 'clear')
        print(f"Maze ({self.rows}x{self.cols}) - AI Search Algorithms")
        for r in range(self.rows):
            line = ""
            for c in range(self.cols):
                if (r, c) == self.start:
                    line += "S "
                elif (r, c) == self.goal:
                    line += "G "
                elif path and (r, c) in path:
                    line += "• "
                elif visited and (r, c) in visited:
                    line += "░ "
                elif self.grid[r][c] == WALL:
                    line += "██"
                else:
                    line += "  "
            print(line)
        print("\n")

    def get_neighbors_search(self, node):
        r, c = node
        directions = [(-1, 0), (1, 0), (0, -1), (0, 1)]
        neighbors = []
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 <= nr < self.rows and 0 <= nc < self.cols and self.grid[nr][nc] != WALL:
                neighbors.append((nr, nc))
        return neighbors

    def bfs(self, visualize=False):
        queue = collections.deque([self.start])
        visited = {self.start: None}
        while queue:
            current = queue.popleft()
            if visualize:
                self.print_maze(visited=set(visited.keys()))
                time.sleep(0.02)
            if current == self.goal: break
            for next_node in self.get_neighbors_search(current):
                if next_node not in visited:
                    visited[next_node] = current
                    queue.append(next_node)
        return self.reconstruct_path(visited), len(visited)

    def dfs(self, visualize=False):
        stack = [self.start]
        visited = {self.start: None}
        while stack:
            current = stack.pop()
            if visualize:
                self.print_maze(visited=set(visited.keys()))
                time.sleep(0.02)
            if current == self.goal: break
            for next_node in self.get_neighbors_search(current):
                if next_node not in visited:
                    visited[next_node] = current
                    stack.append(next_node)
        return self.reconstruct_path(visited), len(visited)

    def heuristic_manhattan(self, a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1])

    def heuristic_euclidean(self, a, b):
        return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5

    def a_star(self, visualize=False, heuristic_func=None):
        if heuristic_func is None:
            heuristic_func = self.heuristic_manhattan
        frontier = []
        heapq.heappush(frontier, (0, self.start))
        came_from = {self.start: None}
        cost_so_far = {self.start: 0}
        while frontier:
            _, current = heapq.heappop(frontier)
            if visualize:
                self.print_maze(visited=set(came_from.keys()))
                time.sleep(0.02)
            if current == self.goal: break
            for next_node in self.get_neighbors_search(current):
                new_cost = cost_so_far[current] + 1
                if next_node not in cost_so_far or new_cost < cost_so_far[next_node]:
                    cost_so_far[next_node] = new_cost
                    priority = new_cost + heuristic_func(next_node, self.goal)
                    heapq.heappush(frontier, (priority, next_node))
                    came_from[next_node] = current
        return self.reconstruct_path(came_from), len(came_from)

    def reconstruct_path(self, came_from):
        if self.goal not in came_from: return []
        current = self.goal
        path = []
        while current != self.start:
            path.append(current)
            current = came_from[current]
        path.append(self.start)
        path.reverse()
        return path

    def save_maze(self, filename):
        try:
            with open(filename, 'w', encoding='utf-8') as f:
                f.write(f"Maze ({self.rows}x{self.cols})\n")
                for r in range(self.rows):
                    line = ""
                    for c in range(self.cols):
                        if (r, c) == self.start:
                            line += "S "
                        elif (r, c) == self.goal:
                            line += "G "
                        elif self.grid[r][c] == WALL:
                            line += "██"
                        else:
                            line += "  "
                    f.write(line + "\n")
            print(f"Maze saved to {filename}")
        except Exception as e:
            print(f"Error saving maze: {e}")

    def load_maze(self, filename):
        if not os.path.exists(filename):
            print(f"File {filename} not found.")
            return False
        try:
            with open(filename, 'r', encoding='utf-8') as f:
                lines = f.readlines()
            
            start_idx = 0
            if lines and lines[0].startswith("Maze"):
                start_idx = 1
            
            grid_lines = [line.rstrip('\n') for line in lines[start_idx:] if line.strip()]
            if not grid_lines: return False
            
            self.rows = len(grid_lines)
            self.cols = len(grid_lines[0]) // 2
            self.grid = [[WALL for _ in range(self.cols)] for _ in range(self.rows)]
            
            for r, line in enumerate(grid_lines):
                for c in range(self.cols):
                    chunk = line[c*2 : c*2+2]
                    if 'S' in chunk:
                        self.start = (r, c)
                        self.grid[r][c] = START_CHAR
                    elif 'G' in chunk:
                        self.goal = (r, c)
                        self.grid[r][c] = GOAL_CHAR
                    elif '█' in chunk:
                        self.grid[r][c] = WALL
                    else:
                        self.grid[r][c] = EMPTY
            print(f"Maze loaded from {filename}")
            return True
        except Exception as e:
            print(f"Error loading maze: {e}")
            return False

if __name__ == "__main__":
    solver = None
    loaded = False

    if input("Load maze from file? (y/n): ").lower().startswith('y'):
        filename = input("Enter filename (default: maze.txt): ").strip() or "maze.txt"
        solver = MazeSolver(0, 0)
        if solver.load_maze(filename):
            loaded = True
        else:
            print("Falling back to maze generation...")

    if not loaded:
        try:
            r_input = input(f"Enter maze rows (default {ROWS}): ")
            rows = int(r_input) if r_input.strip() else ROWS
            c_input = input(f"Enter maze cols (default {COLS}): ")
            cols = int(c_input) if c_input.strip() else COLS
            
            if rows % 2 == 0: rows += 1
            if cols % 2 == 0: cols += 1
        except ValueError:
            rows, cols = ROWS, COLS

        solver = MazeSolver(rows, cols)
        
        algo_input = input("Select maze generation algorithm - (R)ecursive Backtracker or (P)rim's: ").lower()
        algo = 'prim' if algo_input.startswith('p') else 'recursive'
        solver.generate_maze(algo)
        
        if input("Save maze to file? (y/n): ").lower().startswith('y'):
            filename = input("Enter filename (default: maze.txt): ").strip() or "maze.txt"
            solver.save_maze(filename)

    mode = input("Select mode - (S)equential or (R)ace: ").lower()
    
    if mode == 'r':
        solver.print_maze()
        print("Starting Race Mode (Parallel Execution)...")
        results = []
        lock = threading.Lock()

        def run_algo(name, func):
            start_time = time.time()
            path, visited = func(visualize=False)
            end_time = time.time()
            with lock:
                results.append((name, len(path), visited, end_time - start_time))
                print(f"{name} finished in {end_time - start_time:.4f}s | Path: {len(path)} | Visited: {visited}")

        threads = []
        algos = [
            ("BFS", solver.bfs),
            ("DFS", solver.dfs),
            ("A* (Manhattan)", lambda visualize=False: solver.a_star(visualize, solver.heuristic_manhattan)),
            ("A* (Euclidean)", lambda visualize=False: solver.a_star(visualize, solver.heuristic_euclidean))
        ]
        for name, func in algos:
            t = threading.Thread(target=run_algo, args=(name, func))
            threads.append(t)
            t.start()

        for t in threads:
            t.join()
            
        print("\n" + "="*75)
        print(f"{' RACE DASHBOARD ':=^75}")
        print("="*75)
        print(f"{'Rank':<6} | {'Algorithm':<20} | {'Time (s)':<12} | {'Path Len':<10} | {'Visited':<10}")
        print("-" * 75)
        for i, (name, length, visited, duration) in enumerate(sorted(results, key=lambda x: x[3])):
            print(f"{i+1:<6} | {name:<20} | {duration:<12.6f} | {length:<10} | {visited:<10}")
        print("="*75 + "\n")
            
    else:
        visualize = input("Visualize steps? (y/n): ").lower().startswith('y')
        
        algos = [
            ("BFS", solver.bfs),
            ("DFS", solver.dfs),
            ("A* (Manhattan)", lambda visualize=False: solver.a_star(visualize, solver.heuristic_manhattan)),
            ("A* (Euclidean)", lambda visualize=False: solver.a_star(visualize, solver.heuristic_euclidean))
        ]
        for name, func in algos:
            print(f"Running {name}...")
            path, visited = func(visualize)
            solver.print_maze(path=set(path))
            print(f"{name} Path Length: {len(path)}, Nodes Visited: {visited}")
            time.sleep(1.5)