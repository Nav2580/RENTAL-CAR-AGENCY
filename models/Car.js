const mongoose = require('mongoose');

const carSchema = new mongoose.Schema({
  model: { type: String, required: true },
  rent: { type: Number, required: true },
  type: { type: String, default: 'Sedan' },
  image: { type: String, default: 'https://via.placeholder.com/300x200/4CAF50/white?text=Car+Image' },
  availability: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Car', carSchema);
