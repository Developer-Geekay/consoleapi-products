const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const releaseDir = path.join(rootDir, 'release');

console.log('🚀 [after_prepare] Packaging flat production release bundle...');

// Helper to recursively copy directories across Node versions
function copyRecursiveSync(src, dest) {
  if (!fs.existsSync(src)) return;
  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

try {
  // 1. Clean previous release folder
  if (fs.existsSync(releaseDir)) {
    fs.rmSync(releaseDir, { recursive: true, force: true });
  }
  fs.mkdirSync(releaseDir, { recursive: true });

  // 2. Copy Static Assets (public/)
  const publicSrc = path.join(rootDir, 'public');
  const publicDest = path.join(releaseDir, 'public');
  console.log('📦 Copying public/ -> release/public/');
  copyRecursiveSync(publicSrc, publicDest);

  // 3. Copy Server files to Root of release/ and rename index.js -> server.js
  const serverSrc = path.join(rootDir, 'server');
  if (fs.existsSync(serverSrc)) {
    console.log('📦 Copying server/* files to root of release/');
    copyRecursiveSync(serverSrc, releaseDir);
    
    // Rename index.js to server.js in release folder
    const releaseIndexJs = path.join(releaseDir, 'index.js');
    const releaseServerJs = path.join(releaseDir, 'server.js');
    if (fs.existsSync(releaseIndexJs)) {
      fs.renameSync(releaseIndexJs, releaseServerJs);
      console.log('🔄 Renamed release/index.js -> release/server.js');
    }
  }

  // 4. Copy Compiled Client SPA files (dist/consoleapi-products/browser/*) to Root of release/
  const clientSrc = path.join(rootDir, 'dist/consoleapi-products/browser');
  if (fs.existsSync(clientSrc)) {
    console.log('📦 Copying dist/consoleapi-products/browser/* files to root of release/');
    copyRecursiveSync(clientSrc, releaseDir);
  } else {
    console.warn('⚠️ Warning: Angular frontend build not found at dist/consoleapi-products/browser. Run "ng build" first!');
  }

  // 5. Create production package.json & package-lock.json
  const pkgSrc = path.join(rootDir, 'package.json');
  if (fs.existsSync(pkgSrc)) {
    const pkgData = JSON.parse(fs.readFileSync(pkgSrc, 'utf8'));
    
    // Set start script to point to server.js
    pkgData.scripts = {
      start: "node server.js"
    };

    fs.writeFileSync(
      path.join(releaseDir, 'package.json'),
      JSON.stringify(pkgData, null, 2),
      'utf8'
    );
    console.log('📄 Created release/package.json (start: "node server.js")');
  }

  const pkgLockSrc = path.join(rootDir, 'package-lock.json');
  if (fs.existsSync(pkgLockSrc)) {
    fs.copyFileSync(pkgLockSrc, path.join(releaseDir, 'package-lock.json'));
    console.log('📄 Copied release/package-lock.json');
  }

  // 6. Install production-only node_modules (excluding heavy devDependencies)
  console.log('📦 Installing production-only node_modules in release/ (excluding devDependencies)...');
  execSync('npm ci --omit=dev', { cwd: releaseDir, stdio: 'inherit' });

  // 7. Create deployment README inside release/
  const readmeContent = `# Production Release Bundle — ConsoleAPI Products

This folder contains the complete, self-contained flat production release bundle.

## Structure
- \`node_modules/\`: Lean production-only dependencies (no devDependencies)
- \`public/\`: Static extension pages & assets
- \`server.js\`: Express server entrypoint
- \`seedData.js\`, \`lib/\`, \`models/\`: Backend server modules
- \`index.html\`, \`main-*.js\`, \`styles-*.css\`: Production Angular SPA client build
- \`package.json\`: Production dependencies and start script

## Direct Execution on Target Server

1. **Upload / Copy** the \`release/\` directory contents to your target server.
2. **Start Production Server** (Zero installation required!):
   \`\`\`bash
   npm start
   # Or with PM2: pm2 start server.js --name "consoleapi-products"
   \`\`\`

## Environment Variables
- \`PORT\` (default: 3000)
- \`MONGODB_URI\`
- \`ADMIN_USERNAME\`
- \`ADMIN_PASSWORD\`
`;

  fs.writeFileSync(path.join(releaseDir, 'README.md'), readmeContent, 'utf8');

  console.log('\n✅ [after_prepare] Flat production release bundle (with production node_modules) created successfully at: release/');
} catch (err) {
  console.error('❌ Error during after_prepare build:', err);
  process.exit(1);
}
