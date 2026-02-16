const express = require("express");
const router = express.Router();
const { createUser, getUser, completeUserProfile, getMe, getMyFriends, editProfile } = require("../controllers/userController");
const { getUsersByPredictedSkills } = require("../controllers/predictController");
const authenticateToken = require("../middleware/authenticateToken");
// POST request: fetch users by predicted skills from external API
router.post("/predict-users", authenticateToken, getUsersByPredictedSkills);
// GET request: fetch friends of authenticated user (no userID needed)
router.get("/friends", authenticateToken, getMyFriends);
// GET request: fetch authenticated user (no userID needed)
router.get("/me", authenticateToken, getMe);

// PATCH request: edit profile
router.patch("/profile", authenticateToken, editProfile);

// POST request: create user
router.post("/", createUser);



// GET request: fetch all users (optional, for admin or listing)
// router.get("/", getUsers); // Uncomment if you have a getUsers controller

// GET request: fetch user by id (protected)
router.get("/:id", authenticateToken, getUser);

// NEW: complete profile route
router.put("/complete-profile", authenticateToken, completeUserProfile);


module.exports = router;
