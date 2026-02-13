const express = require("express");
const router = express.Router();
const authenticateToken = require("../middleware/authenticateToken");
const { getChatList, getChatMessages } = require("../controllers/chatController");

// Get chat list with last message
router.get("/chats", authenticateToken, getChatList);
// Get all messages for a chat
router.get("/chats/:chatId", authenticateToken, getChatMessages);

module.exports = router;
