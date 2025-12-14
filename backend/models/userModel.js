const mongoose = require('mongoose');

const userSchema = mongoose.Schema(
  {
    tourist_id: { type: String, required: true, unique: true },
    wallet_address: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    gender: { type: String, required: true },
    nationality: { type: String, required: true },
    emergency_contact: { type: String, required: true },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

// This line creates the model
const User = mongoose.model('User', userSchema);

// This line exports it so other files can use it
module.exports = User;