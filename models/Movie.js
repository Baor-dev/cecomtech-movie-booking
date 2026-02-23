const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    poster: String,
    genre: String,
    duration: Number,
    releaseDate: Date,
    
    // --- THÊM TRƯỜNG NÀY ---
    status: { 
        type: String, 
        enum: ['now_showing', 'coming_soon'], // Chỉ chấp nhận 2 giá trị này
        default: 'now_showing' 
    },
    // -----------------------
    
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Movie', movieSchema);