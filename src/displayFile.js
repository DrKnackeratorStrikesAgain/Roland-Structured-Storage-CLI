import { dh32 } from './rss.js';

/**
 * Display detailed information about a Roland Structured File
 * @param {RolandStructuredFile} fileObj - The file object to display
 */
export function displayFile(fileObj) {
  // Display file information
  console.log('\n=== Roland File Information ===');
  console.log(`File Name:    ${fileObj.fileName}`);
  console.log(`File Class:   ${fileObj.constructor.name}`);
  console.log(`File Type:    ${fileObj.fileType}`);
  const firstChunkModel = fileObj.chunkHeaders.length > 0 ? fileObj.chunkHeaders[0].model : 'N/A';
  console.log(`Model:        ${firstChunkModel}`);
  console.log(`File Size:    ${fileObj.length} bytes`);
  console.log(`Num Chunks:   ${fileObj.numChunks}`);
  console.log('\nChunks and Children:');
  console.log('─'.repeat(80));
  
  // Track which object types we've seen to only show children the first time
  const seenTypes = new Set();
  
  /**
   * Get a unique key for an object type
   * For fixed arrays, combine array class name with child type name
   * @param {RolandStructuredObject} obj - The object
   * @returns {string} Unique key for this object type
   */
  function getTypeKey(obj) {
    const className = obj.constructor.name;
    
    // For RolandFixedArray and its subclasses, include child type
    if (obj.constructor.name === 'RolandFixedArray' || 
        obj.childType !== undefined && obj.childType !== null) {
      const childTypeName = obj.childType ? obj.childType.name : 'Unknown';
      return `${className}+${childTypeName}`;
    }
    
    return className;
  }
  
  /**
   * Recursively walk through children and display them
   * @param {RolandStructuredObject} obj - The object to walk
   * @param {number} depth - Current depth level
   * @param {string} prefix - Prefix for tree display
   */
  function walkChildren(obj, depth = 0, prefix = '') {
    if (!obj) return;
    
    const indent = '  '.repeat(depth);
    const connector = depth > 0 ? (prefix.endsWith('└') ? '  ' : '│ ') : '';
    const displayPrefix = depth > 0 ? prefix : '';
    
    // Get object name if available
    let name = '';
    if (obj.getName && typeof obj.getName === 'function') {
      try {
        name = obj.getName();
        if (name) name = ` "${name}"`;
      } catch (e) {
        // getName might not be available or might throw
      }
    }
    
    // Display object info
    const className = obj.constructor.name;
    const propsName = obj.propertiesName ? ` [${obj.propertiesName}]` : '';
    
    const size = obj.length ? `${obj.length} bytes` : '';
    const childCount = obj.children ? obj.children.length : 0;
    
    // Check if this is a fixed array (RolandFixedArray or subclass)
    // Fixed arrays have childObjectLength and childObjectCount set
    const isFixedArray = obj.childObjectLength !== undefined && 
                        obj.childObjectLength !== null && 
                        obj.childObjectLength > 0 &&
                        obj.childObjectCount !== undefined &&
                        obj.childObjectCount !== null;
    
    // Get type key for tracking
    const typeKey = getTypeKey(obj);
    const isFirstTime = !seenTypes.has(typeKey);
    
    // Mark this type as seen
    if (isFirstTime) {
      seenTypes.add(typeKey);
    }
    
    // For fixed arrays, show summary with child type and size
    // Recursively show nested fixed arrays
    let childInfo = '';
    let nestedLines = [];
    if (isFixedArray && obj.childType) {
      const childTypeName = obj.childType.name || 'Unknown';
      const childSize = obj.childObjectLength ? `${obj.childObjectLength} bytes` : '';
      // Get propertiesName from first child if available
      const childPropsName = (obj.children && obj.children.length > 0 && obj.children[0].propertiesName) 
        ? ` [${obj.children[0].propertiesName}]` : '';
      
      // Recursively check for nested fixed arrays
      // Get the nested structure from the first child if available
      if (obj.children && obj.children.length > 0) {
        const firstChild = obj.children[0];
        const isFirstChildFixedArray = firstChild.childObjectLength !== undefined && 
                                      firstChild.childObjectLength !== null &&
                                      firstChild.childObjectLength > 0 &&
                                      firstChild.childObjectCount !== undefined &&
                                      firstChild.childObjectCount !== null;
        
        if (isFirstChildFixedArray) {
          const nestedChildTypeName = firstChild.childType ? firstChild.childType.name : 'Unknown';
          const nestedChildSize = firstChild.childObjectLength ? `${firstChild.childObjectLength} bytes` : '';
          // Get propertiesName from nested child if available
          const nestedChildPropsName = (firstChild.children && firstChild.children.length > 0 && firstChild.children[0].propertiesName) 
            ? ` [${firstChild.children[0].propertiesName}]` : '';
          
          // Check if the nested child is also a fixed array (go one level deeper)
          let deeperNestedInfo = '';
          if (firstChild.children && firstChild.children.length > 0) {
            const secondLevelChild = firstChild.children[0];
            const isSecondLevelFixedArray = secondLevelChild.childObjectLength !== undefined && 
                                          secondLevelChild.childObjectLength !== null &&
                                          secondLevelChild.childObjectLength > 0 &&
                                          secondLevelChild.childObjectCount !== undefined &&
                                          secondLevelChild.childObjectCount !== null;
            
            if (isSecondLevelFixedArray) {
              const secondLevelTypeName = secondLevelChild.childType ? secondLevelChild.childType.name : 'Unknown';
              const secondLevelSize = secondLevelChild.childObjectLength ? `${secondLevelChild.childObjectLength} bytes` : '';
              // Get propertiesName from second level child if available
              const secondLevelPropsName = (secondLevelChild.children && secondLevelChild.children.length > 0 && secondLevelChild.children[0].propertiesName) 
                ? ` [${secondLevelChild.children[0].propertiesName}]` : '';
              deeperNestedInfo = `which contains ${secondLevelChild.childObjectCount} children of ${secondLevelTypeName}${secondLevelPropsName} - ${secondLevelSize}`;
            }
          }
          
          // Store nested info for separate lines
          nestedLines.push(`(${obj.childObjectCount} children of ${childTypeName}${childPropsName} - ${childSize}`);
          nestedLines.push(`which contains ${firstChild.childObjectCount} children of ${nestedChildTypeName}${nestedChildPropsName} - ${nestedChildSize}`);
          if (deeperNestedInfo) {
            nestedLines.push(deeperNestedInfo);
          }
          // Close the parentheses on the last line
          if (nestedLines.length > 0) {
            nestedLines[nestedLines.length - 1] += ')';
          }
        } else {
          childInfo = ` (${obj.childObjectCount} children of ${childTypeName}${childPropsName} - ${childSize})`;
        }
      } else {
        childInfo = ` (${obj.childObjectCount} children of ${childTypeName} - ${childSize})`;
      }
    } else {
      // Determine if we should skip children
      // Skip if we've seen this type before (but still show structure the first time)
      const skipChildren = !isFirstTime;
      
      // Add special note for skipped children
      if (skipChildren) {
        childInfo = childCount > 0 ? ` (${childCount} children, not displayed)` : '';
      } else {
        childInfo = childCount > 0 ? ` (${childCount} children)` : '';
      }
    }
    
    // Format start offset as 0-padded 32-bit hex (8 hex digits)
    const startHex = obj.start !== undefined && obj.start !== null ? dh32(obj.start,true) : '00000000';
    
    // Format length as 0-padded 32-bit hex (8 hex digits)
    const lengthHex = obj.length !== undefined && obj.length !== null ? dh32(obj.length,true) : '00000000';
    
    // If we have nested lines for fixed arrays, print them separately
    if (nestedLines.length > 0) {
      // First line: object name and size, then first part of nested info
      console.log(`${startHex} ${lengthHex} ${displayPrefix}${indent}${className}${propsName}${name} - ${size} ${nestedLines[0]}`);
      // Subsequent lines: nested structure with progressive indentation
      for (let i = 1; i < nestedLines.length; i++) {
        // Each nested level gets more indentation (4 spaces per level)
        const nestedIndent = indent + '    '.repeat(i);
        console.log(`${startHex} ${lengthHex} ${displayPrefix}${nestedIndent}${nestedLines[i]}`);
      }
    } else {
      console.log(`${startHex} ${lengthHex} ${displayPrefix}${indent}${className}${propsName}${name} - ${size}${childInfo}`);
    }
    
    // For fixed arrays, don't walk children (we've already shown the summary)
    // For other objects, recursively walk children only if first time seeing this type
    if (!isFixedArray) {
      const skipChildren = !isFirstTime;
      if (!skipChildren && obj.children && obj.children.length > 0) {
        obj.children.forEach((child, idx) => {
          // Always use │ for consistent vertical alignment
          const nextPrefix = depth === 0
            ? '│ '
            : prefix + '│ ';
          
          walkChildren(child, depth + 1, nextPrefix);
        });
      }
    }
  }
  
  // Walk through each chunk and its children
  fileObj.chunkHeaders.forEach((ch, idx) => {
    const chunk = ch.structuredObject;
    const isLastChunk = idx === fileObj.chunkHeaders.length - 1;
    const chunkPrefix = isLastChunk ? '└─' : '├─';
    
    // Format chunk start offset as 0-padded 32-bit hex (8 hex digits)
    const chunkStartHex = dh32(ch.start);
    // Format chunk length as 0-padded 32-bit hex (8 hex digits)
    const chunkLengthHex = dh32(ch.length);
    
    console.log(`${chunkStartHex} ${chunkLengthHex} ${chunkPrefix} Chunk: ${ch.tagName} (${ch.model}) - ArrayType: ${chunk.constructor.name} ${chunk.headerSize>16 ? 'extra:'+(chunk.headerSize-16) : ''}`);
    
    if (chunk && chunk.children && chunk.children.length > 0) {
      // Only show the first child with full detail
      const firstChild = chunk.children[0];
      const remainingCount = chunk.children.length - 1;
      
      const childPrefix = isLastChunk ? '  └─' : '│ ├─';
      const nextPrefix = isLastChunk ? '  │ ' : '│ │ ';
      
      // Show first child with full structure
      walkChildren(firstChild, 1, nextPrefix);
      
      // Show summary of remaining children if any
      if (remainingCount > 0) {
        const summaryPrefix = isLastChunk ? '  ' : '│ ';
        const firstChildName = firstChild.getName && typeof firstChild.getName === 'function' 
          ? (() => { try { return firstChild.getName(); } catch(e) { return ''; } })()
          : '';
        const className = firstChild.constructor.name;
        const propsName = firstChild.propertiesName ? ` [${firstChild.propertiesName}]` : '';
        const summaryName = firstChildName ? ` "${firstChildName}"` : '';
        
        // Format first child start offset and length as hex for consistency
        const summaryStartHex = firstChild.start !== undefined && firstChild.start !== null ? dh32(firstChild.start): '00000000';
        const summaryLengthHex = firstChild.length !== undefined && firstChild.length !== null ? dh32(firstChild.length) : '00000000';
        
        console.log(`${summaryStartHex} ${summaryLengthHex} ${summaryPrefix}   ... and ${remainingCount} more ${className}${propsName}${summaryName ? ' items' : 's'}`);
      }
    }
  });
  
  console.log('─'.repeat(80));
  console.log();
}

