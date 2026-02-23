const mongoose = require('mongoose');

const showtimeSchema = new mongoose.Schema({
    movie: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Movie', 
        required: true 
    }, // Liên kết với bảng Movie
    room: { type: String, required: true },     // Ví dụ: "Phòng 01"
    startTime: { type: Date, required: true },  // Giờ chiếu (Ví dụ: 2024-02-20 19:00)
    bookedSeats: { type: [String], default: [] } // Mảng ghế đã đặt ["A1", "B2"]
});

module.exports = mongoose.model('Showtime', showtimeSchema);