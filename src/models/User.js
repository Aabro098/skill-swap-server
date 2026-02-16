const mongoose = require("mongoose");


const friendSchema = new mongoose.Schema({
  id: { type: String },
  name: { type: String },
  profile: { type: String },
  email: { type: String }
  
});

const friendRequestSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  createdAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: false },
  profileurl: { type: String, required: false },
  skills: { type: [String], required: false },
  requestedSkills: { type: [String], required: false }, // Skills user wants to learn
  friends: { type: [friendSchema], default: [] },
  friendRequests: { type: [friendRequestSchema], default: [] },
  email: { type: String, required: true, unique: true },
  isProfileComplete: { type: Boolean, default: false },
  isPremiumUser: { type: Boolean, default: false },
  logs: { type: [String], default: [], maxlength: 1000000 } // Large logs storage
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
