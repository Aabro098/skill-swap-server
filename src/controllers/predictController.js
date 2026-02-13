const axios = require('axios');
const User = require("../models/User");

// Fetch users matching predicted skills from external API
exports.getUsersByPredictedSkills = async (req, res) => {
  try {
    // Get the authenticated user's skills from the database
    const user = await User.findById(req.user.id);
    if (!user || !Array.isArray(user.skills) || user.skills.length === 0) {
      return res.status(400).json({ message: "User has no skills to recommend from." });
    }
    const predictApiUrl = "http://127.0.0.1:5002/recommend";
    const predictResponse = await axios.post(
      predictApiUrl,
      {
        skills: user.skills, // Use actual user skills
        top_k: 5
      },
      {
        headers: { 'Content-Type': 'application/json' }
      }
    );

    console.log("Predict API response:", predictResponse.data);
    // Extract recommendations from the API response
    const recommendations = predictResponse.data.recommendations || [];
    if (!Array.isArray(recommendations) || recommendations.length === 0) {
      return res.status(404).json({ message: "No recommendations found" });
    }

    // Get recommended skill names
    const recommendedSkillNames = recommendations.map(r => r.skill.toLowerCase());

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

    res.status(200).json({ users: matchedUsers });
  } catch (error) {
    console.error("Error fetching users", error.message);
    res.status(500).json({ message: error.message });
  }
};
