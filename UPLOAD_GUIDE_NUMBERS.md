# Maze Upload Guide (Number Format)

Use this guide to create and upload your own mazes using the **Binary Number Format**.

## 1. File Details
*   **Format:** Plain Text (`.txt`)
*   **Encoding:** UTF-8

## 2. The Number Key (Legend)
When creating your file, use these exact characters:

| Character | Meaning | Description |
| :--- | :--- | :--- |
| **1** | **Wall** | A solid block that players cannot pass through. |
| **0** | **Path** | Walkable empty space. |
| **S** | **Start** | Where the players begin (Top-Left is default). |
| **E** | **Goal** | The destination flag (Checkered Flag). |

## 3. Creating Your Maze (9x9 Example)
Copy and paste this into a `.txt` file to test:

```text
111111111
1S0000001
101111101
101000101
101010101
100010001
111011111
1000000E1
111111111
```

## 4. Steps to Upload
1.  Open [http://localhost:5173/](http://localhost:5173/)
2.  Click the Green **"Upload Maze"** button in the header.
3.  Select your text file.
4.  The maze will automatically resize and load!
5.  Click **"Start Race"** or use the **AI Solver**.
