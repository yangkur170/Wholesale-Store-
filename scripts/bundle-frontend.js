// ============================================================
// Builds the React frontend and copies the output into
// backend/public, which the backend serves in production.
// Run from the repo root:  npm run bundle
// Then: git add -A && git commit -m "update" && git push
// ============================================================

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const frontend = path.join(root, 'frontend');
const dist = path.join(frontend, 'dist');
const pub = path.join(root, 'backend', 'public');

console.log('▶ Installing & building the frontend…');
execSync('npm install', { cwd: frontend, stdio: 'inherit' });
execSync('npm run build', { cwd: frontend, stdio: 'inherit' });

console.log('▶ Copying frontend/dist → backend/public…');
fs.rmSync(pub, { recursive: true, force: true });
fs.cpSync(dist, pub, { recursive: true });

console.log('✅ Done. Now commit & push to deploy:');
console.log('   git add -A && git commit -m "update frontend" && git push');
