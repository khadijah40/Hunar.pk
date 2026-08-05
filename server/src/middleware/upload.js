const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');

// ── Storage root: server/uploads (gitignored) ──────────────────────
// On Vercel only /tmp is writable and files DO NOT persist between
// invocations — swap this for Cloudinary/Vercel Blob before relying on
// uploads in production.
const UPLOADS_ROOT = process.env.VERCEL
  ? '/tmp/uploads'
  : path.resolve(__dirname, '../../uploads');

// Route by upload type into a subfolder under server/uploads.
const subfolderFor = (req) => {
  if (req.baseUrl?.includes('products')) return 'products';
  if (req.baseUrl?.includes('vendors') || req.baseUrl?.includes('vendor')) return 'vendors';
  if (req.baseUrl?.includes('riders') || req.baseUrl?.includes('rider')) return 'riders';
  if (req.baseUrl?.includes('categories')) return 'categories';
  return 'misc';
};

// ── Content sniffing ────────────────────────────────────────────────
// The browser-supplied mimetype and filename are attacker-controlled, so we
// never trust them. Instead the file's magic bytes decide the real type, and
// the on-disk extension is DERIVED FROM THAT — a file named "fake-login.html"
// containing PNG bytes is stored as ".png" and served as image/png, never as
// HTML. Anything that doesn't match a known signature is rejected outright.
const SIGNATURES = [
  // Order matters: 'mov' must be checked before 'mp4' (both start with ftyp).
  { ext: 'mov', mime: 'video/quicktime', test: (b) => b.length >= 12 && b.subarray(4, 8).toString('ascii') === 'ftyp' && b.subarray(8, 12).toString('ascii') === 'qt  ' },
  { ext: 'mp4', mime: 'video/mp4', test: (b) => b.length >= 8 && b.subarray(4, 8).toString('ascii') === 'ftyp' },
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', mime: 'image/png', test: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'gif', mime: 'image/gif', test: (b) => b.length >= 4 && b.subarray(0, 4).toString('ascii') === 'GIF8' },
  { ext: 'webp', mime: 'image/webp', test: (b) => b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
  { ext: 'pdf', mime: 'application/pdf', test: (b) => b.length >= 4 && b.subarray(0, 4).toString('ascii') === '%PDF' },
];

const detectType = (head) => SIGNATURES.find((s) => s.test(head)) || null;

const HEAD_BYTES = 64;
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// ── Custom storage engine ───────────────────────────────────────────
// Stock diskStorage would have used the client's original extension
// (e.g. "fake-login.html") in the filename. Instead we stream the file to a
// temporary ".tmp" file, sniff its real content, and only then save it under
// a server-chosen safe extension. This is enforced at the storage layer, so
// every current and future upload route is covered automatically.
const safeStorage = {
  _handleFile(req, file, cb) {
    const dir = path.join(UPLOADS_ROOT, subfolderFor(req));
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = path.join(dir, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.tmp`);

    const head = [];
    let headLen = 0;
    let size = 0;
    let overflow = false;

    const finish = (err, info) => {
      if (err) {
        fs.unlink(tmpPath, () => cb(err));
      } else {
        cb(null, info);
      }
    };

    const out = fs.createWriteStream(tmpPath, { flags: 'w' });

    file.stream.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_FILE_SIZE) overflow = true;
      if (headLen < HEAD_BYTES) {
        const need = HEAD_BYTES - headLen;
        head.push(chunk.subarray(0, Math.min(need, chunk.length)));
        headLen += Math.min(need, chunk.length);
      }
      out.write(chunk);
    });

    file.stream.on('end', () => out.end());
    file.stream.on('error', (err) => { out.destroy(); fs.unlink(tmpPath, () => cb(err)); });

    out.on('error', (err) => fs.unlink(tmpPath, () => cb(err)));

    out.on('finish', () => {
      if (overflow) {
        return finish(ApiError.badRequest(`File too large. Max size: 50MB`));
      }
      const sig = detectType(Buffer.concat(head));
      if (!sig) {
        return finish(
          ApiError.badRequest(
            'Unsupported file type — the file content could not be recognized as an allowed format (JPEG, PNG, WebP, GIF, MP4, PDF)'
          )
        );
      }
      const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${sig.ext}`;
      const finalPath = path.join(dir, filename);
      fs.rename(tmpPath, finalPath, (err) => {
        if (err) return finish(err);
        finish(null, {
          path: finalPath,
          size,
          filename,
          originalname: file.originalname,
          mimetype: sig.mime, // canonical type, not the client's claim
          encoding: file.encoding,
        });
      });
    });
  },

  _removeFile(req, file, cb) {
    if (file.path) fs.unlink(file.path, () => cb(null));
    else cb(null);
  },
};

// ── File filter ──────────────────────────────────────────────────
// Coarse first gate only — real validation happens in the storage engine
// above, which checks actual content. (File size is enforced by the engine
// and by multer's limits below.)
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'application/pdf'];
  if (!allowedTypes.includes(file.mimetype)) {
    return cb(
      ApiError.badRequest(
        `Invalid file type: ${file.mimetype}. Allowed: JPEG, PNG, WebP, GIF, MP4, PDF`
      ),
      false
    );
  }
  cb(null, true);
};

// ── Multer instance ──────────────────────────────────────────────
const upload = multer({
  storage: safeStorage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB global limit
    files: 10, // max 10 files per request
  },
});

// Public URL for a saved file, e.g. /uploads/products/123-abc.jpg.
upload.publicUrl = (file) =>
  `/uploads/${path
    .relative(UPLOADS_ROOT, file.path)
    .split(path.sep)
    .join('/')}`;

module.exports = upload;
