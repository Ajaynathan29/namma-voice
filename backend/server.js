const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Local data storage
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "complaints.json");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

function readComplaints() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    } catch (error) {
        console.error("Error reading complaints:", error);
        return [];
    }
}

function saveComplaints(complaints) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(complaints, null, 2));
}

function generateComplaintId(complaints) {
    const numbers = complaints.map((item) => {
        const match = item.id.match(/^NVC-(\d+)$/);
        return match ? Number(match[1]) : 0;
    });

    const nextNumber = Math.max(0, ...numbers) + 1;
    return `NVC-${String(nextNumber).padStart(4, "0")}`;
}

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "NammaVoice backend is running!",
    });
});

// Get all complaints
app.get("/api/complaints", (req, res) => {
    const complaints = readComplaints();

    res.json({
        success: true,
        count: complaints.length,
        complaints,
    });
});

// Register complaint
app.post("/api/complaints", (req, res) => {
    try {
        const { category, description, location, duration } = req.body;

        if (!category || !description || !location || !duration) {
            return res.status(400).json({
                success: false,
                message: "All complaint details are required.",
            });
        }

        const complaints = readComplaints();

        const complaint = {
            id: generateComplaintId(complaints),
            category: String(category).trim(),
            description: String(description).trim(),
            location: String(location).trim(),
            duration: String(duration).trim(),
            status: "Submitted",
            createdAt: new Date().toISOString(),
        };

        complaints.push(complaint);
        saveComplaints(complaints);

        console.log("New complaint registered:", complaint.id);

        res.status(201).json({
            success: true,
            message: "Complaint registered successfully.",
            complaint,
        });
    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to register complaint.",
        });
    }
});

// Track complaint
app.get("/api/complaints/:id", (req, res) => {
    const complaintId = req.params.id.trim().toUpperCase();
    const complaints = readComplaints();

    const complaint = complaints.find(
        (item) => item.id === complaintId
    );

    if (!complaint) {
        return res.status(404).json({
            success: false,
            message: "Complaint not found.",
        });
    }

    res.json({
        success: true,
        complaint,
    });
});

// Serve React frontend in production
const FRONTEND_DIR = path.join(__dirname, "../frontend/dist");

if (fs.existsSync(FRONTEND_DIR)) {
    app.use(express.static(FRONTEND_DIR));

    app.use((req, res, next) => {
        if (req.method === "GET" && !req.path.startsWith("/api")) {
            return res.sendFile(
                path.join(FRONTEND_DIR, "index.html")
            );
        }

        next();
    });
}

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log("-----------------------------------");
    console.log(" NammaVoice Application Started");
    console.log(` Server: http://localhost:${PORT}`);
    console.log("-----------------------------------");
});