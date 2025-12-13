# rssTest - Roland Structured Storage CLI

A command-line tool for inspecting, testing, and validating Roland structured storage files (MC-101/707, SH-4d, Fantom, etc.).

This CLI wraps the [Roland-Structured-Storage](./src/Roland-Structured-Storage/README.md) library to provide a quick way to:

- Inspect the internal structure of Roland project files
- Test round-trip read/write operations
- Validate file integrity with binary comparison

Support/questions at Discord https://discord.gg/nBhyWfQzBE

## Installation

```bash
npm install
```

## Usage

```bash
node src/rss.js <filename> [options]
```

### Options

| Option | Description |
|--------|-------------|
| `-dumpinput` | Display detailed file structure of input (chunks, children, hex offsets) |
| `-out <filename>` | Write the loaded project to a new file, and reload it to test the file |
| `-dumpout` | Display detailed file structure after writing (may show rearranged data) |
| `-dumpreload` | Display detailed file structure after reloading |
| `-binarycompare` | Binary compare original file with output file, report error if mismatch |
| `-h, --help` | Show help message |

### Examples

**View basic file info:**
```bash
node src/rss.js myproject.svd
```

**Inspect file structure:**
```bash
node src/rss.js myproject.mpj -dumpinput
```

**Test round-trip write/read:**
```bash
node src/rss.js myproject.mpj -out /tmp/test.mpj
```

**Validate file integrity after write:**
```bash
node src/rss.js myproject.mpj -out /tmp/test.mpj -binarycompare
```

**Full diagnostic output:**
```bash
node src/rss.js myproject.mpj -dumpinput -out /tmp/test.mpj -dumpout -binarycompare -dumpreload
```

## Output Format

The dump output shows each object in the file hierarchy with:

- **Start offset** (8-digit hex) - Position in file
- **Length** (8-digit hex) - Size of the object
- **Tree structure** - Visual hierarchy using `├─`, `└─`, `│`
- **Class name** - The object type (e.g., `SH4dPatch`, `MCClipInfo`)
- **Name** - Object name if applicable (in quotes)
- **Child summary** - Number of children or array contents

Example output:
```
=== Roland File Information ===
File Name:    myproject.SVD
File Class:   SH4dFile
File Type:    sh4dProject
Model:        SH-4d
File Size:    1234567 bytes
Num Chunks:   5

Chunks and Children:
────────────────────────────────────────────────────────────────────────────────
00000000 0012D687 ├─ Chunk: PATc (SH-4d) - ArrayType: RolandStructuredVariableArray
00000020 00025A00 │ ├─  SH4dPatch "My Patch" - 154112 bytes (3 children)
                  │     ... and 15 more SH4dPatchs
```

## Supported File Types

- **SH-4d Project Files** (`.SVD`) - SH4dFile
- **MC-101/707 Project Files** (`.MPJ`) - MCFile  
- **Zencore Tones** - Generic Roland files
- **Fantom Projects** - Generic Roland files

## Project Structure

```
rssTest/
├── src/
│   ├── rss.js          # Main CLI entry point
│   └── displayFile.js  # File structure display logic
├── src/
│   └── Roland-Structured-Storage/  # Core library (submodule)
├── sample_projects/    # Test files (gitignored)
└── package.json
```

## Development

The CLI is designed for testing the Roland-Structured-Storage library during development. Use `-binarycompare` to verify that files survive a round-trip read/write without data loss.

## License

MIT

