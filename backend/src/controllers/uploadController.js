// ============================================================
// Image upload.
//   - If Cloudinary env vars are set  -> upload to Cloudinary (CDN, persistent)
//   - Otherwise (local dev)           -> save to /uploads on disk
// Either way the handler returns { url } with a public, absolute URL.
// ============================================================

const path = require('path');
const fs = require('fs');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;

// Is Cloudinary configured?
const useCloudinary = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (useCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
if (!useCloudinary) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Cloudinary needs the file in memory; disk mode writes straight to /uploads.
const storage = useCloudinary
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (req, file, cb) => cb(null, UPLOAD_DIR),
      filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
      },
    });

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

// Upload a buffer to Cloudinary and resolve with the secure URL.
function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'wholesale-store' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });
}

async function handleUpload(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });

    if (useCloudinary) {
      const url = await uploadToCloudinary(req.file.buffer);
      return res.status(201).json({ url });
    }

    // Local disk: build an absolute URL so it loads from any frontend domain.
    const base =
      process.env.BACKEND_PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
    return res.status(201).json({ url: `${base}/uploads/${req.file.filename}` });
  } catch (err) {
    return res.status(500).json({ error: 'Upload failed: ' + err.message });
  }
}

module.exports = { upload, handleUpload };
