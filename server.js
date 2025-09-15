const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure 'uploads' folder exists or create it
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Enable CORS to allow React frontend requests
app.use(cors());

// Parse JSON bodies and URL-encoded form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded photos statically
app.use("/uploads", express.static(uploadsDir));

// MongoDB connection string
const mongoURI = "mongodb+srv://karramaniroshan:K.SUNNY@cluster0.wevewww.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

// Connect to MongoDB without deprecated options
mongoose
  .connect(mongoURI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Mongoose schema definition for reports
const reportSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  photoUrl: String,
  latitude: Number,
  longitude: Number,
  chatMessage: String,
  createdAt: { type: Date, default: Date.now },
});

const Report = mongoose.model("Report", reportSchema);

// Multer storage configuration for saving uploaded photos
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)), // unique filename
});

const upload = multer({ storage });

// POST endpoint receiving report data with photo upload
app.post("/api/reports", upload.single("photo"), async (req, res) => {
  try {
    const { title, description, latitude, longitude, chatMessage } = req.body;

    // Validate required fields
    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and description required" });
    }

    // Convert lat/lon to numbers if provided
    const latNum = latitude ? parseFloat(latitude) : undefined;
    const lonNum = longitude ? parseFloat(longitude) : undefined;

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    // Create new report document
    const newReport = new Report({
      title,
      description,
      photoUrl,
      latitude: latNum,
      longitude: lonNum,
      chatMessage,
    });

    // Save report to database
    const savedReport = await newReport.save();

    console.log("Report saved:", savedReport);

    res.json({ success: true, report: savedReport });
  } catch (error) {
    console.error("Error saving report:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Start the backend server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
