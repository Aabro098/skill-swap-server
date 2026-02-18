const User = require("../models/User");

// 1️⃣ Send friend request
exports.sendFriendRequest = async (req, res) => {
  try {
    const { toUserId } = req.body;
    const fromUserId = req.user.id;

    if (!toUserId) {
      return res.status(400).json({ message: "User not found" });
    }

    if (fromUserId === toUserId) {
      return res.status(400).json({ message: "Cannot send request to yourself" });
    }

    const toUser = await User.findById(toUserId);
    if (!toUser) return res.status(404).json({ message: "Recipient user not found" });

    // Check if already friends or request pending
    const existingRequest = toUser.friendRequests.find(
      (req) => req.from.toString() === fromUserId
    );
    const alreadyFriend = toUser.friends.find(
      (f) => f.id.toString() === fromUserId
    );
    if (existingRequest) return res.status(400).json({ message: "Friend request already sent" });
    if (alreadyFriend) return res.status(400).json({ message: "User is already your friend" });

    // Add friend request
    toUser.friendRequests.push({ from: fromUserId });
    await toUser.save();

    // Add log entry when user sends the friend request
    const fromUser = await User.findById(fromUserId);
    const skillsText = toUser.skills && toUser.skills.length > 0 
      ? toUser.skills.join(", ") 
      : "no skills listed";
    const logEntry = `Sent friend request to ${toUser.name} with skills: ${skillsText} - ${new Date().toISOString()}`;
    fromUser.logs.push(logEntry);
    await fromUser.save();

    res.status(200).json({ message: "Friend request sent successfully" });
  } catch (error) {
    console.error("Send friend request error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

// View friend requests sent by the authenticated user
exports.viewSentFriendRequests = async (req, res) => {
  try {
    const userId = req.user.id;
    // Find all users who have a friend request from this user
    const users = await User.find({ "friendRequests.from": userId })
      .select("name email profileurl friendRequests description skills isPremiumUser")
      .lean();
    // Filter and format the requests
    const sentRequests = [];
    users.forEach(user => {
      user.friendRequests.forEach(reqObj => {
        if (reqObj.from.toString() === userId) {
          sentRequests.push({
              _id: user._id,
              name: user.name,
              email: user.email,
              profileurl: user.profileurl,
              description : user.description,
          });
        }
      });
    });

    res.status(200).json({ sentRequests });
  } catch (error) {
    console.error("View sent friend requests error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

// 2️⃣ View incoming friend requests
exports.viewFriendRequests = async (req, res) => {
  try {
    const userId = req.user.id;
    console.log("Fetching friend requests for user:", userId);
    // Find the authenticated user and populate the sender's details for each friend request
    const user = await User.findById(userId)
      .populate("friendRequests.from", "_id name email profileurl description skills isPremiumUser")
      .lean();
    if (!user) return res.status(404).json({ message: "User not found" });

    // Only include friend requests that are still pending (optional, remove filter if you want all)
    const receivedRequests = (user.friendRequests || [])
      .filter(req => req.status === "pending")
      .map(req => {
        const from = req.from || {};
        return {
          _id: from._id,
          name: from.name,
          email: from.email,
          profileurl: from.profileurl,
          description: from.description,
          skills: from.skills,
        };
      });

    res.status(200).json({ friendRequests: receivedRequests });
  } catch (error) {
    console.error("View friend requests error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

// 3️⃣ Accept friend request (simple version)
exports.respondToFriendRequest = async (req, res) => {
  try {
    const toUserId = req.user.id; // The user accepting the request
    const { userId } = req.body; // userId = the user who sent the request

    if (!userId) {
      return res.status(400).json({ message: "Invalid input" });
    }

    const toUser = await User.findById(toUserId);
    const fromUser = await User.findById(userId);
    if (!toUser || !fromUser) return res.status(404).json({ message: "User not found" });

    // Find friend request in toUser's friendRequests
    const requestIndex = toUser.friendRequests.findIndex(req => req.from.toString() === userId);
    if (requestIndex === -1) return res.status(404).json({ message: "Friend request not found" });

    // Remove the friend request
    toUser.friendRequests.splice(requestIndex, 1);

    // Add to each other's friends list
    toUser.friends.push({
      id: fromUser._id,
      name: fromUser.name,
      profile: fromUser.profileurl,
      email: fromUser.email
    });
    fromUser.friends.push({
      id: toUser._id,
      name: toUser.name,
      profile: toUser.profileurl,
      email: toUser.email
    });

    // Add log entry when user accepts the friend request
    const skillsText = fromUser.skills && fromUser.skills.length > 0 
      ? fromUser.skills.join(", ") 
      : "no skills listed";
    const logEntry = `Accepted ${fromUser.name} with skills: ${skillsText} - ${new Date().toISOString()}`;
    toUser.logs.push(logEntry);

    await fromUser.save();
    await toUser.save();

    res.status(200).json({ message: "Friend request accepted" });
  } catch (error) {
    console.error("Accept friend request error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

// 4️⃣ Get user's friends list
exports.getFriendsList = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Get all friend user IDs
    const friendIds = (user.friends || []).map(f => f.id);
    // Fetch full user details for each friend
    const friends = await User.find({ _id: { $in: friendIds } })
      .select("_id name email profileurl description skills isPremiumUser")
      .lean();

    res.status(200).json({ users: friends });
  } catch (error) {
    console.error("Get friends error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};
