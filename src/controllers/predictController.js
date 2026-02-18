const axios = require('axios');
const User = require("../models/User");

// Fetch users matching predicted skills from external API
exports.getUsersByPredictedSkills = async (req, res) => {
  try {
    // Get the authenticated user's skills and requestedSkills from the database
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(400).json({ message: "User not found." });
    }
    if (!Array.isArray(user.skills) || user.skills.length === 0) {
      return res.status(400).json({ message: "User has no skills to recommend from." });
    }
    if (!Array.isArray(user.requestedSkills) || user.requestedSkills.length === 0) {
      return res.status(400).json({ message: "User has no requested skills." });
    }

    const predictApiUrl = "https://precrucial-tenley-osteopathically.ngrok-free.dev/recommend";
    const predictResponse = await axios.post(
      predictApiUrl,
      {
        user_skills: user.skills,
        user_requested_skills: user.requestedSkills,
        description: user.description || "",
        user_interactions: Array.isArray(user.logs) ? user.logs.join(" ") : (user.logs || ""),
        top_k: 10
      },
      {
        headers: { 'Content-Type': 'application/json' }
      }
    );

    console.log("Predict API response:", predictResponse.data);
    
    // Extract recommended skills from the Python API response
    const recommendedSkills = predictResponse.data.recommended_skills || [];
    if (!Array.isArray(recommendedSkills) || recommendedSkills.length === 0) {
      return res.status(404).json({ message: "No recommendations found" });
    }

    // Convert recommended skills to lowercase for case-insensitive matching
    const recommendedSkillNames = recommendedSkills.map(skill => skill.toLowerCase());

    // Find users whose skills match any recommended skill (partial/case-insensitive)
    const allUsers = await User.find({ skills: { $exists: true, $ne: [] } });
    
    const matchedUsers = allUsers.filter(u =>
      u._id.toString() !== user._id.toString() && // Exclude own details
      Array.isArray(u.skills) && u.skills.some(userSkill =>
        recommendedSkillNames.some(recSkill =>
          recSkill.includes(userSkill.toLowerCase()) || userSkill.toLowerCase().includes(recSkill)
        )
      )
    );

    // Return only required fields
    const formattedUsers = matchedUsers.map(u => ({
      _id: u._id,
      name: u.name,
      description: u.description,
      profileurl: u.profileurl,
      skills: u.skills,
      requestedSkills: u.requestedSkills,
      email: u.email
    }));

    res.status(200).json({ users: formattedUsers });
  } catch (error) {
    console.error("Error fetching users", error.message);
    res.status(500).json({ message: error.message });
  }
};
