// Fetch friends of authenticated user (from token)
exports.getMyFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ friends: user.friends });
  } catch (error) {
    console.error("Error fetching friends:", error.message);
    res.status(500).json({ message: error.message });
  }
};
// Fetch authenticated user (from token)
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    console.error("Error fetching user:", error.message);
    res.status(500).json({ message: error.message });
  }
};
const User = require("../models/User");

// Create a new user
exports.createUser = async (req, res) => {
  try {
    const { name, email, description, profileurl, skills, friends, isPremiumUser } = req.body;

    if (!name || !email) {
      return res.status(401).json({ message: "Name and email are required" });
    }

    // Determine if profile is complete
    const isProfileComplete =
      description && description.trim() !== "" &&
      Array.isArray(skills) && skills.length > 0;

    const user = await User.create({
      name,
      email,
      description: description || "",
      profileurl: profileurl,
      skills: skills || [],
      friends: friends || [],
      isProfileComplete,
      isPremiumUser: isPremiumUser || false
    });

    console.log("User created:", user);
    res.status(200).json(user);
  } catch (error) {
    console.error("Error creating user:", error.message);
    res.status(400).json({ message: error.message });
  }
};

// Fetch user by ID
exports.getUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    console.error("Error fetching user:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Complete user profile
exports.completeUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { description, skills } = req.body;

    // Validate required fields
    if (
      !description ||
      !Array.isArray(skills) ||
      skills.length === 0
    ) {
      return res.status(400).json({
        message: "Description and at least one skill are required"
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update profile
    user.description = description;
    user.skills = skills;
    user.isProfileComplete = true;

    await user.save();

    res.status(200).json({
      message: "Profile completed successfully",
      user
    });

  } catch (error) {
    console.error("Complete profile error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};