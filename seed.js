require('dotenv').config();
const mongoose = require('mongoose');
const Movie = require('./models/Movie');
const Showtime = require('./models/Showtime');

const moviesData = [
    {
        title: "Interstellar",
        description: "Một nhóm nhà du hành vũ trụ đi xuyên qua lỗ sâu để tìm kiếm ngôi nhà mới cho nhân loại.",
        poster: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
        genre: "Sci-Fi",
        duration: 169,
        rating: 8.6,
        status: "now_showing"
    },
    {
        title: "The Dark Knight",
        description: "Batman đối đầu với Joker trong cuộc chiến tâm lý đầy căng thẳng tại Gotham.",
        poster: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
        genre: "Action",
        duration: 152,
        rating: 9.0,
        status: "now_showing"
    },
    {
        title: "Inception",
        description: "Một tên trộm chuyên nghiệp đánh cắp bí mật từ tiềm thức trong giấc mơ được giao nhiệm vụ cấy ý tưởng vào tâm trí người khác.",
        poster: "https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
        genre: "Sci-Fi",
        duration: 148,
        rating: 8.8,
        status: "now_showing"
    },
    {
        title: "The Shawshank Redemption",
        description: "Hai người đàn ông bị giam trong tù kết bạn qua nhiều năm, tìm thấy sự an ủi và cứu chuộc cuối cùng thông qua những hành động từ thiện.",
        poster: "https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg",
        genre: "Drama",
        duration: 142,
        rating: 9.3,
        status: "now_showing"
    },
    {
        title: "Pulp Fiction",
        description: "Cuộc sống của hai sát thủ mafia, một võ sĩ quyền anh, vợ của một ông trùm và hai tên cướp đan xen trong bốn câu chuyện về bạo lực và cứu chuộc.",
        poster: "https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg",
        genre: "Crime",
        duration: 154,
        rating: 8.9,
        status: "now_showing"
    },
    {
        title: "Forrest Gump",
        description: "Câu chuyện về cuộc đời của Forrest Gump, một người đàn ông với chỉ số IQ 75 nhưng lại trải qua những sự kiện phi thường trong lịch sử Mỹ.",
        poster: "https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg",
        genre: "Drama",
        duration: 142,
        rating: 8.8,
        status: "now_showing"
    },
    {
        title: "The Matrix",
        description: "Một hacker máy tính biết được từ những người nổi loạn bí ẩn về bản chất thực sự của thực tại và vai trò của anh ta trong cuộc chiến chống lại những kẻ kiểm soát nó.",
        poster: "https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",
        genre: "Sci-Fi",
        duration: 136,
        rating: 8.7,
        status: "now_showing"
    },
    {
        title: "Goodfellas",
        description: "Câu chuyện về Henry Hill và cuộc sống của anh ta trong mafia, từ những năm 1950 đến 1980 khi anh ta chứng kiến sự trỗi dậy và sụp đổ của gia đình tội phạm.",
        poster: "https://image.tmdb.org/t/p/w500/aKuFiU82s5ISJpGZp7YkIr3kCUd.jpg",
        genre: "Crime",
        duration: 145,
        rating: 8.7,
        status: "now_showing"
    },
    {
        title: "Parasite",
        description: "Sự tham lam và sự phân biệt giai cấp đe dọa mối quan hệ cộng sinh mới hình thành giữa gia đình giàu có Park và gia đình nghèo khó Kim.",
        poster: "https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
        genre: "Thriller",
        duration: 132,
        rating: 8.6,
        status: "now_showing"
    },
    {
        title: "The Godfather",
        description: "Gia trưởng già của một triều đại tội phạm có tổ chức chuyển giao quyền kiểm soát đế chế bí mật của mình cho người con trai miễn cưỡng.",
        poster: "https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg",
        genre: "Crime",
        duration: 175,
        rating: 9.2,
        status: "now_showing"
    },
    {
        title: "Avatar: The Way of Water",
        description: "Jake Sully sống cùng gia đình mới của mình trên hành tinh Pandora. Khi một mối đe dọa quen thuộc quay trở lại, Jake phải làm việc với Neytiri để bảo vệ hành tinh của họ.",
        poster: "https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg",
        genre: "Sci-Fi",
        duration: 192,
        rating: 7.6,
        status: "coming_soon"
    },
    {
        title: "Dune: Part Two",
        description: "Paul Atreides hợp nhất với Chani và người Fremen trong khi tìm cách trả thù những kẻ âm mưu đã phá hủy gia đình của anh ta.",
        poster: "https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
        genre: "Sci-Fi",
        duration: 166,
        rating: 8.5,
        status: "coming_soon"
    },
    {
        title: "Oppenheimer",
        description: "Câu chuyện về nhà vật lý lý thuyết J. Robert Oppenheimer và vai trò của ông trong việc phát triển bom nguyên tử.",
        poster: "https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
        genre: "Drama",
        duration: 180,
        rating: 8.3,
        status: "coming_soon"
    },
    {
        title: "Barbie",
        description: "Barbie và Ken có một thời gian tuyệt vời tại vùng đất Barbie đầy màu sắc và dường như hoàn hảo. Tuy nhiên, khi họ có cơ hội đến thế giới thực, họ sớm khám phá ra niềm vui và nguy hiểm.",
        poster: "https://image.tmdb.org/t/p/w500/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg",
        genre: "Comedy",
        duration: 114,
        rating: 7.0,
        status: "coming_soon"
    },
    {
        title: "Spider-Man: Across the Spider-Verse",
        description: "Miles Morales trở lại trong chương tiếp theo của bộ phim hoạt hình từng đoạt giải Oscar, Spider-Man: Into the Spider-Verse.",
        poster: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
        genre: "Animation",
        duration: 140,
        rating: 8.6,
        status: "coming_soon"
    }
];

mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log('Connected to MongoDB...');
        
        // 1. Xóa dữ liệu cũ
        await Movie.deleteMany({});
        await Showtime.deleteMany({});
        console.log('Cleaned old data.');

        // 2. Tạo phim mới
        const createdMovies = await Movie.insertMany(moviesData);
        console.log(`Added ${createdMovies.length} movies.`);

        // 3. Tạo suất chiếu cho phim đang chiếu
        const showtimes = [];
        const today = new Date();
        const rooms = ["Cinema 01", "Cinema 02", "Cinema 03", "IMAX", "VIP Room"];
        const timeslots = [
            { hour: 9, minute: 0 },
            { hour: 12, minute: 30 },
            { hour: 15, minute: 0 },
            { hour: 18, minute: 30 },
            { hour: 21, minute: 0 }
        ];

        // Chỉ tạo suất chiếu cho phim đang chiếu
        const nowShowingMovies = createdMovies.filter(m => m.status === 'now_showing');
        
        nowShowingMovies.forEach((movie, index) => {
            // Mỗi phim có 2-3 suất chiếu
            const numShowtimes = 2 + Math.floor(Math.random() * 2);
            
            for (let i = 0; i < numShowtimes; i++) {
                const room = rooms[i % rooms.length];
                const timeslot = timeslots[(index + i) % timeslots.length];
                const showtimeDate = new Date(today);
                showtimeDate.setHours(timeslot.hour, timeslot.minute, 0);
                
                // Random một số ghế đã được đặt
                const bookedSeats = [];
                const numBookedSeats = Math.floor(Math.random() * 5);
                const rows = ['A', 'B', 'C', 'D', 'E'];
                for (let j = 0; j < numBookedSeats; j++) {
                    const row = rows[Math.floor(Math.random() * rows.length)];
                    const seatNum = Math.floor(Math.random() * 10) + 1;
                    bookedSeats.push(`${row}${seatNum}`);
                }

                showtimes.push({
                    movie: movie._id,
                    room: room,
                    startTime: showtimeDate,
                    bookedSeats: [...new Set(bookedSeats)] // Remove duplicates
                });
            }
        });

        await Showtime.insertMany(showtimes);
        console.log(`Added ${showtimes.length} showtimes.`);
        console.log('✅ Database seeded successfully!');

        process.exit();
    })
    .catch(err => {
        console.error('❌ Error:', err);
        process.exit(1);
    });