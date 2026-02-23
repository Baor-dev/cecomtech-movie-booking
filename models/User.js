const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    
    // --- BỔ SUNG CHO XÁC THỰC EMAIL ---
    isVerified: { type: Boolean, default: false }, // Mặc định là chưa xác thực
    verificationToken: String, // Lưu token gửi qua email
    // ----------------------------------
    
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);