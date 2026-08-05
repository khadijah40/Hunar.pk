const multer = require('multer');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const ApiError = require('../utils/ApiError');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const cloudinaryConfigured = () =>
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET;

// Route by upload type into a subfolder under the hunar/ folder in Cloudinary.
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
// the stored format is DERIVED FROM THAT — a file named "fake-login.html"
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

// mp4/mov go through Cloudinary's video pipeline; everything else (including
// PDF) is handled by the image pipeline.
const resourceTypeFor = (ext) => (ext === 'mp4' || ext === 'mov' ? 'video' : 'image');

const HEAD_BYTES = 64;
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// ── Custom storage engine: buffer → sniff → Cloudinary ──────────────
// The file is buffered in memory (never written to disk — Vercel's filesystem
// is read-only), its real content type is sniffed from magic bytes, and only
// then is it streamed to Cloudinary under a server-chosen public_id/format.
// This is enforced at the storage layer, so every current and future upload
// route is covered automatically.
const cloudinaryStorage = {
  _handleFile(req, file, cb) {
    if (!cloudinaryConfigured()) {
      return cb(
        ApiError.internal(
          'File storage is not configured (CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET missing)'
        )
      );
    }

    const chunks = [];
    let size = 0;
    let overflow = false;

    file.stream.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_FILE_SIZE) overflow = true;
      if (!overflow) chunks.push(chunk);
    });

    file.stream.on('error', (err) => cb(err));

    file.stream.on('end', () => {
      if (overflow) {
        return cb(ApiError.badRequest('File too large. Max size: 50MB'));
      }
      const buffer = Buffer.concat(chunks);
      const sig = detectType(buffer.subarray(0, HEAD_BYTES));
      if (!sig) {
        return cb(
          ApiError.badRequest(
            'Unsupported file type — the file content could not be recognized as an allowed format (JPEG, PNG, WebP, GIF, MP4, PDF)'
          )
        );
      }

      const resourceType = resourceTypeFor(sig.ext);
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `hunar/${subfolderFor(req)}`,
          public_id: `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`,
          resource_type: resourceType,
          format: sig.ext,
          overwrite: false,
        },
        (err, result) => {
          if (err) {
            console.error('Cloudinary upload failed:', err.message);
            return cb(ApiError.internal('File upload failed, please try again'));
          }
          cb(null, {
            path: result.secure_url,
            size,
            filename: result.public_id,
            resourceType: result.resource_type,
            originalname: file.originalname,
            mimetype: sig.mime, // canonical type, not the client's claim
            encoding: file.encoding,
          });
        }
      );
      uploadStream.end(buffer);
    });
  },

  // Called by multer when a later file in the same request fails — best-effort
  // cleanup of the already-uploaded asset.
  _removeFile(req, file, cb) {
    if (!file.filename) return cb(null);
    cloudinary.uploader.destroy(
      file.filename,
      { resource_type: file.resourceType || 'image' },
      () => cb(null)
    );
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
  storage: cloudinaryStorage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB global limit
    files: 10, // max 10 files per request
  },
});

// Public URL for a saved file — the absolute Cloudinary secure_url.
upload.publicUrl = (file) => file.path;

module.exports = upload;
