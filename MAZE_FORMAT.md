# Maze Upload Guide

You can upload your own custom maze layouts to the **Maze Race** application to test the algorithms on specific challenges.

## 1. File Format
*   **File Extension:** `.txt`
*   **Encoding:** UTF-8 (Recommended)

## 2. Grid Rules
For the maze algorithms to work correctly, your maze must follow these structural rules:
1.  **Odd Dimensions**: The total number of rows and columns must be **odd numbers** (e.g., 11x11, 21x21, 31x31).
2.  **Borders**: The maze should generally be surrounded by walls.

## 3. Symbols
Use the following characters to define your maze:

| Symbol | Meaning | Description |
| :--- | :--- | :--- |
| `█` or `#` | **Wall** | An impassable barrier. ( `█` is visually better) |
| ` ` (Space) | **Path** | Walkable empty space. |
| `S` | **Start** | The starting point (Green). |
| `G` | **Goal** | The destination (Red). |

> **Note:** Each cell in the text file occupies **2 characters** width to make it look square.
> *   Wall: `██` or `##`
> *   Path: `  ` (two spaces)
> *   Start: `S `
> *   Goal: `G `

## 4. Example File Content
Here is a sample 11x11 maze. You can copy this into a new `.txt` file.

```text
Maze (11x11)
██████████████████████
██S   ██            ██
██  ████  ████████  ██
██        ██    ██  ██
████████  ██  ████  ██
██    ██            ██
██  ██████████████  ██
██        ██        ██
████████  ██  ████████
██        ██      G ██
██████████████████████
```

## 5. How to Upload
1.  Launch the application (Web or Localhost).
2.  Click the **"Upload Maze"** button in the controls bar.
3.  Select your `.txt` file.
4.  The maze will be instantly parsed and rendered on the 4 canvas boards.
5.  Click **"Start Race"** to watch the algorithms solve it!
