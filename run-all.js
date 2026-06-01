import { spawn } from 'child_process';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('==================================================');
console.log('  Initializing Workspace Server Stack');
console.log('==================================================');

// 1. Spawn Backend API Process
console.log('[Backend] Spawning API Server (node src/server.js)...');
const backendProcess = spawn('node', ['src/server.js'], {
  cwd: path.join(__dirname, 'backend'),
  stdio: 'inherit',
  shell: true
});

backendProcess.on('close', (code) => {
  console.log(`[Backend] API process exited with code ${code}`);
  process.exit(code);
});

// Helper function to serve static directories
function startStaticServer(name, folderPath, port) {
  const app = express();
  app.use(express.static(folderPath));
  
  // Fallback to index.html for Single Page Application navigation
  app.get('*', (req, res) => {
    res.sendFile(path.join(folderPath, 'index.html'));
  });

  app.listen(port, () => {
    console.log(`[Frontend] ${name.padEnd(20)} -> Running at http://localhost:${port}`);
  });
}

// 2. Start Super Admin Frontend on Port 3001
startStaticServer(
  'Super Admin Portal',
  path.join(__dirname, 'super-admin-frontend'),
  3001
);

// 3. Start Org Admin Frontend on Port 3002
startStaticServer(
  'Org Admin Portal',
  path.join(__dirname, 'admin-frontend'),
  3002
);

// 4. Start User Frontend on Port 3003
startStaticServer(
  'End User Portal',
  path.join(__dirname, 'user-frontend'),
  3003
);
