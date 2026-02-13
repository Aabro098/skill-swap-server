const express = require("express");
const router = express.Router();
const {
  sendFriendRequest,
  viewFriendRequests,
  respondToFriendRequest,
  getFriendsList,
  viewSentFriendRequests
} = require("../controllers/friendController");
const authenticateToken = require("../middleware/authenticateToken");

// Send request (protected)
router.post("/request", authenticateToken, sendFriendRequest);

// requests sent by authenticated user
router.get("/sent-requests", authenticateToken, viewSentFriendRequests);

// View incoming requests (protected)
router.get("/get-requests", authenticateToken, viewFriendRequests);

// Respond to request (protected)
router.put("/respond", authenticateToken, respondToFriendRequest);

// Get friend list (protected)
router.get("/friend-list", authenticateToken, getFriendsList);

module.exports = router;
