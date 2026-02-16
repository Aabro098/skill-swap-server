const User = require("../models/User");
const Message = require("../models/Message");

// Get chat list with last message for authenticated user
exports.getChatList = async (req, res) => {
  try {
    const userId = req.user.id;
    // Find all messages where user is sender or receiver
    const messages = await Message.find({
      $or: [
        { sender: userId },
        { receiver: userId }
      ]
    }).sort({ timestamp: -1 });

    // Map to chat partners and get last message per chat
    const chatMap = new Map();
    messages.forEach(msg => {
      const otherUserId = msg.sender.toString() === userId ? msg.receiver.toString() : msg.sender.toString();
      if (!chatMap.has(otherUserId)) {
        chatMap.set(otherUserId, msg);
      }
    });

    // Fetch user details for chat partners
    const userIds = Array.from(chatMap.keys());
    const users = await User.find({ _id: { $in: userIds } });
    const userMap = {};
    users.forEach(u => { userMap[u._id] = u; });

    // Build chat list
    const chatList = userIds.map(id => {
      const lastMsg = chatMap.get(id);
      const user = userMap[id];
      return {
        user: {
          _id: user._id,
          name: user.name,
          profileurl: user.profileurl
        },
        lastMessage: {
          content: lastMsg.content,
          timestamp: lastMsg.timestamp,
          fromSelf: lastMsg.sender.toString() === userId
        }
      };
    });

    res.status(200).json({ chats: chatList });
  } catch (error) {
    console.error("Error fetching chat list:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Get all messages for a chat (between authenticated user and another user)
exports.getChatMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const { chatId } = req.params;
    // Find all messages between user and chatId
    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: chatId },
        { sender: chatId, receiver: userId }
      ]
    }).sort({ timestamp: 1 });
    
    // Transform messages to include sentByMe flag
    const formattedMessages = messages.map(msg => ({
      _id: msg._id,
      content: msg.content,
      timestamp: msg.timestamp,
      fromSelf: msg.sender.toString() === userId
    }));
    
    res.status(200).json({ messages: formattedMessages });
  } catch (error) {
    console.error("Error fetching chat messages:", error.message);
    res.status(500).json({ message: error.message });
  }
};
