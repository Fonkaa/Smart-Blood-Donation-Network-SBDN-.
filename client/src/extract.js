import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Recursively get all .js and .jsx files, skipping node_modules and build dirs
function getAllFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      if (!['node_modules', '.git', 'dist', 'build'].includes(file)) {
        getAllFiles(filePath, fileList);
      }
    } else if (file.endsWith('.jsx') || file.endsWith('.js')) {
      fileList.push(filePath);
    }
  });
  return fileList;
}

const files = getAllFiles('.');
const stringsSet = new Set();

// Regex patterns to capture text inside quotes and JSX tags
const quoteRegex = /(['"`])((?:(?!\1)[^\\]|\\.)*?)\1/g;
const jsxTextRegex = />\s*([A-Za-z0-9\s,\.\?\!_-]{2,})\s*</g;

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  
  let match;
  while ((match = quoteRegex.exec(content)) !== null) {
    const str = match[2].trim();
    if (
      str.length > 2 && 
      /[A-Za-z]/.test(str) && 
      !str.startsWith('http') && 
      !str.startsWith('/') && 
      !str.includes('px') &&
      !['flex', 'grid', 'hidden', 'block', 'relative', 'absolute', 'password', 'email', 'text'].includes(str.toLowerCase())
    ) {
      stringsSet.add(str);
    }
  }

  while ((match = jsxTextRegex.exec(content)) !== null) {
    const str = match[1].trim();
    if (str.length > 1 && /[A-Za-z]/.test(str)) {
      stringsSet.add(str);
    }
  }
});

const sortedStrings = Array.from(stringsSet).sort();

console.log(`\n--- FOUND ${sortedStrings.length} UNIQUE ENGLISH STRINGS ---\n`);
sortedStrings.forEach(s => console.log(`"${s}"`));

fs.writeFileSync('extracted_strings.json', JSON.stringify(sortedStrings, null, 2));
console.log(`\n✅ Saved all strings to 'extracted_strings.json' in your client folder!`);
