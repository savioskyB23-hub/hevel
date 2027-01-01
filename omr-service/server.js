const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const PORT = process.env.PORT || 8080;
const BIN = process.env.AUDIVERIS_BIN || 'Audiveris';
const TOKEN = process.env.OMR_TOKEN || '';
const MAX_BYTES = 15 * 1024 * 1024;

// Cherche un fichier dans un dossier (et ses sous-dossiers)
function findFile(dir, test) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      const found = findFile(full, test);
      if (found) return found;
    } else if (test(name)) {
      return full;
    }
  }
  return null;
}

function runAudiveris(input, outDir) {
  return new Promise((resolve, reject) => {
    execFile(BIN, ['-batch', '-export', '-output', outDir, input], { timeout: 240000 },
      (err, stdout, stderr) => {
        if (err) reject(new Error(stderr.slice(-500) || err.message));
        else resolve();
      });
  });
}

function runUnzip(zipPath, outDir) {
  return new Promise((resolve, reject) => {
    execFile('unzip', ['-o', zipPath, '-d', outDir], (err) => (err ? reject(err) : resolve()));
  });
}

async function processFile(buf, ext) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omr-'));
  try {
    const input = path.join(dir, 'input' + ext);
    const outDir = path.join(dir, 'out');
    fs.mkdirSync(outDir);
    fs.writeFileSync(input, buf);

    await runAudiveris(input, outDir);

    // Audiveris produit souvent un fichier .mxl (MusicXML compressé) : on le décompresse
    let xml = findFile(outDir, (n) => n.endsWith('.xml') || n.endsWith('.musicxml'));
    if (!xml) {
      const mxl = findFile(outDir, (n) => n.endsWith('.mxl'));
      if (!mxl) throw new Error('Aucun fichier MusicXML produit.');
      const unz = path.join(dir, 'unz');
      fs.mkdirSync(unz);
      await runUnzip(mxl, unz);
      xml = findFile(unz, (n) => n.endsWith('.xml') && n !== 'container.xml');
      if (!xml) throw new Error('MusicXML introuvable dans le fichier .mxl.');
    }
    return fs.readFileSync(xml, 'utf8');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const server = http.createServer((req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-OMR-Token, X-File-Ext',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    });
    res.end(JSON.stringify(obj));
  };

  if (req.method === 'OPTIONS') return send(204, {});
  if (req.method === 'GET' && req.url === '/health') return send(200, { ok: true });
  if (req.method !== 'POST' || req.url !== '/omr') return send(404, { error: 'Introuvable' });

  // Protection : seul votre site (qui connaît le jeton) peut utiliser le service
  if (!TOKEN || req.headers['x-omr-token'] !== TOKEN) return send(401, { error: 'Non autorisé' });

  const rawExt = String(req.headers['x-file-ext'] || '.pdf').toLowerCase();
  const ext = ['.pdf', '.png', '.jpg', '.jpeg'].includes(rawExt) ? rawExt : null;
  if (!ext) return send(400, { error: 'Format non pris en charge' });

  const chunks = [];
  let size = 0;
  let tooBig = false;

  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_BYTES) {
      tooBig = true;
      send(413, { error: 'Fichier trop grand (15 Mo maximum)' });
      req.destroy();
    } else {
      chunks.push(chunk);
    }
  });

  req.on('end', async () => {
    if (tooBig) return;
    try {
      const musicxml = await processFile(Buffer.concat(chunks), ext);
      send(200, { musicxml });
    } catch (e) {
      console.error(e);
      send(500, { error: 'Analyse impossible', detail: String(e.message).slice(0, 300) });
    }
  });

  req.on('error', () => {});
});

server.listen(PORT, () => console.log('Service OMR sur le port', PORT));
