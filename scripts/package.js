/**
 * Package script for creating Chrome extension zip file
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = path.resolve(__dirname, '../dist');
const OUTPUT_DIR = path.resolve(__dirname, '../build');
const PACKAGE_NAME = 'fab-free-asset-claimer';

// Files and directories to include in the package
const INCLUDE_FILES = [
  'manifest.json',
  'dist/',
  'icons/',
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getVersion() {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../manifest.json'), 'utf8'));
  return manifest.version;
}

function createPackage() {
  const version = getVersion();
  const zipName = `${PACKAGE_NAME}-v${version}.zip`;
  
  ensureDir(OUTPUT_DIR);
  
  console.log(`Creating package: ${zipName}`);
  
  // Create zip file using PowerShell on Windows
  const rootDir = path.resolve(__dirname, '..');
  const outputPath = path.join(OUTPUT_DIR, zipName);
  
  // Remove existing zip if present
  if (fs.existsSync(outputPath)) {
    fs.unlinkSync(outputPath);
  }
  
  // Use PowerShell Compress-Archive
  const filesToZip = INCLUDE_FILES.join(',');
  const command = `Compress-Archive -Path ${filesToZip} -DestinationPath "${outputPath}"`;
  
  try {
    execSync(command, { cwd: rootDir, shell: 'powershell.exe' });
    console.log(`Package created: ${outputPath}`);
  } catch (error) {
    console.error('Failed to create package:', error.message);
    process.exit(1);
  }
}

createPackage();
