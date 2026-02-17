const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Root route
app.get("/", (req, res) => {
  res.send("Server is running successfully");
});

// Routes
app.use("/api/user", require("./routes/userRoutes"));

// Auth route
app.use("/api/auth", require("./routes/authRoutes"));


// Friend request route
app.use("/api/friends", require("./routes/friendRoutes"));

// Chat routes

app.use("/api/chat", require("./routes/chatRoutes"));
// SkillBot query route
app.use("/api/query", require("./routes/queryRoutes"));




module.exports = app;
