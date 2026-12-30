require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

const postSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true },
  imagePublicId: { type: String, required: true },
  text: { type: String, required: true },
  link: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now }
});

const Post = mongoose.model("Post", postSchema);

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "misti_app" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, dbState: mongoose.connection.readyState });
});

app.get("/api/posts", async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: "পোস্ট লোড করা যায়নি" });
  }
});

app.post("/api/posts", upload.single("image"), async (req, res) => {
  try {
    const text = (req.body.text || "").trim();
    const link = (req.body.link || "").trim();

    if (!req.file) return res.status(400).json({ error: "ছবি আবশ্যক" });
    if (!text) return res.status(400).json({ error: "টেক্সট আবশ্যক" });

    const uploaded = await uploadToCloudinary(req.file.buffer);
    const post = await Post.create({
      imageUrl: uploaded.secure_url,
      imagePublicId: uploaded.public_id,
      text,
      link
    });

    res.status(201).json(post);
  } catch (err) {
    console.error("POST /api/posts error:", err);
    res.status(500).json({
      error: "পোস্ট সেভ করা যায়নি",
      detail: err && err.message ? err.message : String(err)
    });
  }
});

app.delete("/api/posts/:id", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "পোস্ট পাওয়া যায়নি" });

    await cloudinary.uploader.destroy(post.imagePublicId);
    await post.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "ডিলিট করা যায়নি" });
  }
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
