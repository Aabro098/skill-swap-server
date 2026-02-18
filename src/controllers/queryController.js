const axios = require('axios');
const User = require("../models/User");

// Handles user queries and returns SkillBot response
exports.handleQuery = async (req, res) => {
  try {
    const { query } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ message: 'Query is required and must be a string.' });
    }
    const apiUrl = 'https://precrucial-tenley-osteopathically.ngrok-free.dev/query';
    const apiResponse = await axios.post(apiUrl, { query }, {
      headers: { 'Content-Type': 'application/json' }
    });
    if (!apiResponse.data || typeof apiResponse.data.response !== 'string') {
      return res.status(500).json({ message: 'No response from SkillBot API.'});
    }
    
    // Add query and response to user logs
    const logEntry = `[Query Searched: ${query}]`;
    await User.findByIdAndUpdate(
      req.user.id,
      { $push: { logs: logEntry } },
      { new: true }
    );
    
    // Return the SkillBot response to the frontend
    res.status(200).json({
      query: apiResponse.data.query,
      response: apiResponse.data.response
    });
  } catch (error) {
    console.error('Error in handleQuery:', error.message);
    res.status(500).json({ message: error.message });
  }
};
