import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { URL } from 'url';

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const CSV_PATH = path.join(DATA_DIR, 'retractions.csv');

// Retraction Watch database is available via Crossref
const DOWNLOAD_URL = 'https://api.labs.crossref.org/data/retractionwatch?mailto=retraction-explorer@example.com';

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (fs.existsSync(CSV_PATH)) {
  const stats = fs.statSync(CSV_PATH);
  const sizeMB = (stats.size / 1024 / 1024).toFixed(1);
  console.log(`CSV already exists at ${CSV_PATH} (${sizeMB} MB). Delete it to re-download.`);
  process.exit(0);
}

function download(url: string, destPath: string, redirectCount = 0): Promise<void> {
  if (redirectCount > 5) {
    return Promise.reject(new Error('Too many redirects'));
  }

  return new Promise((resolve, reject) => {
    console.log(`Downloading from: ${url}`);

    const parsedUrl = new URL(url);
    const client = parsedUrl.protocol === 'https:' ? https : http;

    const req = client.get(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        console.log(`Redirecting to: ${res.headers.location}`);
        resolve(download(res.headers.location, destPath, redirectCount + 1));
        return;
      }

      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
        return;
      }

      const contentLength = res.headers['content-length'];
      const totalBytes = contentLength ? parseInt(contentLength, 10) : 0;
      let downloadedBytes = 0;

      const file = fs.createWriteStream(destPath);

      res.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;
        if (totalBytes > 0) {
          const pct = ((downloadedBytes / totalBytes) * 100).toFixed(1);
          const mb = (downloadedBytes / 1024 / 1024).toFixed(1);
          process.stdout.write(`\rDownloading: ${mb} MB (${pct}%)    `);
        } else {
          const mb = (downloadedBytes / 1024 / 1024).toFixed(1);
          process.stdout.write(`\rDownloading: ${mb} MB    `);
        }
      });

      res.pipe(file);

      file.on('finish', () => {
        file.close();
        console.log(`\nDownload complete: ${destPath}`);
        resolve();
      });

      file.on('error', (err) => {
        fs.unlinkSync(destPath);
        reject(err);
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });
  });
}

download(DOWNLOAD_URL, CSV_PATH)
  .then(() => {
    const stats = fs.statSync(CSV_PATH);
    console.log(`File size: ${(stats.size / 1024 / 1024).toFixed(1)} MB`);
  })
  .catch((err) => {
    console.error('Download failed:', err.message);
    console.log('\nAlternative: Download manually from https://api.labs.crossref.org/data/retractionwatch');
    console.log(`Save the CSV file to: ${CSV_PATH}`);
    process.exit(1);
  });
