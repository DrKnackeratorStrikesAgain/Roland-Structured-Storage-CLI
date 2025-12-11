#!/usr/bin/env node

import { readFile, writeFile } from 'fs/promises';
import { RolandStructuredFileFactory } from './Roland-Structured-Storage/RolandStructuredFileFactory.js';
import { displayFile } from './displayFile.js';

export function h32(value) {
  return "0x"+value.toString(16).toUpperCase().padStart(8, '0');
}

// show decimal and hex
export function dh32(value, alignDecimal=true) {
  let decimal = alignDecimal ? value.toString().padStart(10, ' ') : value.toString();
  return decimal + " (" + h32(value) + ")";
}

/**
 * Parse command line arguments
 * @param {string[]} args - Command line arguments
 * @returns {object} Parsed options and filename
 */
function parseArgs(args) {
  const options = {
    dumpinput: false,
    dumpout: false,
    dumpreload: false,
    binaryCompare: false,
    out: null,
    help: false,
  };
  let filename = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-dumpinput' || arg === '--dumpinput') {
      options.dumpinput = true;
    } else if (arg === '-dumpout' || arg === '--dumpout') {
      options.dumpout = true;
    } else if (arg === '-out' || arg === '--out') {
      // Next argument is the output filename
      if (i + 1 < args.length && !args[i + 1].startsWith('-')) {
        options.out = args[++i];
      } else {
        console.error('Error: -out requires a filename argument');
        process.exit(1);
      }
    } else if (arg === '-dumpreload' || arg === '--dumpreload') {
      options.dumpreload = true;
    } else if (arg === '-binarycompare' || arg === '--binarycompare') {  
      options.binaryCompare = true;
    } else if (arg === '-h' || arg === '--help') {
      options.help = true;
    } else if (!arg.startsWith('-')) {
      filename = arg;
    }
  }

  return { options, filename };
}

/**
 * Display usage information
 */
function showUsage() {
  console.log(`
Usage: node cli.js <filename> [options]

Options:
  -dumpinput       Display detailed file structure of input (chunks, children, hex offsets)
  -out <filename>  Write the loaded project to a new file, and reload it to test the file
  -dumpout         Display detailed file structure after writing (may show rearranged data)
  -dumpreload      Display detailed file structure after reloading (may show rearranged data)
  -binarycompare   Binary compare original file with output file, report error if mismatch
  -h, --help       Show this help message

Examples:
  node cli.js myproject.svd
  node cli.js myproject.mpj -dumpinput
  node cli.js myproject.mpj -out newfile.mpj
  node cli.js myproject.mpj -out newfile.mpj -binarycompare
  node cli.js myproject.mpj -out newfile.mpj -dumpout -dumpreload
`);
}

/**
 * Load a Roland file and display information about it
 * @param {string} filename - Path to the Roland file
 * @param {object} options - Command line options
 */
async function processFile(filename, options) {
  try {
    // Read the file
    const buffer = await readFile(filename);
    
    // Create the file object using the factory
    const fileObj = RolandStructuredFileFactory.createFromBuffer(buffer.buffer, filename);
    
    // Basic file info (always shown)
    console.log(`\nLoaded: ${fileObj.fileName} (${fileObj.constructor.name}) length: ${buffer.byteLength}`);
    
    // Display detailed file structure if -dumpinput option is provided
    if (options.dumpinput) {
      displayFile(fileObj);
    }
    
    // Write to output file if -out option is provided
    if (options.out) {
      console.log(`\nWriting to: ${options.out}`);
      console.log(`\n-----------------Dump of file after calculateLength:`);
      
      fileObj.calculateLength(0);
      console.log(`File length Before Write: ${dh32(fileObj.length)}`);
      console.log(`last child start/length: ${dh32(fileObj.children[fileObj.children.length-1].start)} ${dh32(fileObj.children[fileObj.children.length-1].length)}`);
      displayFile(fileObj);

        // Prepare the output data view
      const outputDataView = fileObj.prepareOutputDataView();
    
      // Convert DataView to Buffer for Node.js writeFile
      const outputBuffer = Buffer.from(outputDataView.buffer);

      // Write the file
      await writeFile(options.out, outputBuffer);
      
      console.log(`Written: ${outputBuffer.length} bytes`);

      // Binary compare if -compare option is provided
      if (options.compare) {
        console.log(`\n-----------------Binary comparison:`);
        
        if (buffer.length !== outputBuffer.length) {
          console.error(`ERROR: File size mismatch! Original: ${buffer.length} bytes, Output: ${outputBuffer.length} bytes`);
          process.exit(1);
        }
        
        let mismatchCount = 0;
        let firstMismatch = -1;
        
        for (let i = 0; i < buffer.length; i++) {
          if (buffer[i] !== outputBuffer[i]) {
            if (firstMismatch === -1) {
              firstMismatch = i;
            }
            mismatchCount++;
            // Show first 10 mismatches
            if (mismatchCount <= 10) {
              console.error(`  Mismatch at offset ${h32(i)}: original=${h32(buffer[i])} output=${h32(outputBuffer[i])}`);
            }
          }
        }
        
        if (mismatchCount > 0) {
          if (mismatchCount > 10) {
            console.error(`  ... and ${mismatchCount - 10} more mismatches`);
          }
          console.error(`ERROR: Binary comparison failed! ${mismatchCount} bytes differ (first at ${h32(firstMismatch)})`);
          process.exit(1);
        } else {
          console.log(`OK: Files are identical (${buffer.length} bytes)`);
        }
      }

      // Re-load the written file to test the file
        
      console.log(`\n-----------------Reload file:`);
      const reloadedBuffer = await readFile(options.out);
      const reloadedFileObj = RolandStructuredFileFactory.createFromBuffer(reloadedBuffer.buffer, options.out);
      console.log(`\n-----------------Reload ok:`);

      // Display file structure after writing if -dumpout option is provided
      if (options.dumpout) {
        console.log(`\n-----------------Dump of Reloaded file:`);
        displayFile(reloadedFileObj);
      }
    }
    
  } catch (error) {
    console.error(`Error processing file "${filename}":`, error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Parse command line arguments
const { options, filename } = parseArgs(process.argv.slice(2));

if (options.help) {
  showUsage();
  process.exit(0);
}

if (!filename) {
  console.error('Error: No filename provided');
  showUsage();
  process.exit(1);
}

// Process the file
processFile(filename, options);
