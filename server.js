require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const logger = require('morgan');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const axios = require('axios');

// --- IMPORT MODELS ---
// Đảm bảo bạn đã tạo đủ 4 file này trong thư mục models/
const Movie = require('./models/Movie');
const Showtime = require('./models/Showtime');
const User = require('./models/User');
const Booking = require('./models/Booking');

const app = express();
const PORT = process.env.PORT || 3000;

// --- CONFIG APP ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(logger('dev'));
app.use(express.urlencoded({ extended: true }));

// --- SESSION CONFIG ---
app.use(session({
    secret: 'secret_key_cinema_project', // Có thể đổi thành chuỗi ngẫu nhiên
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 giờ
}));

// Middleware toàn cục: Truyền biến user xuống mọi file EJS
app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    next();
});

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ DB Error:', err));

// --- EMAIL CONFIG (SMTP) ---
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    tls: {
        rejectUnauthorized: false // Quan trọng cho cPanel/Self-signed SSL
    }
});

// --- MIDDLEWARES ---
const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.role === 'admin') {
        return next();
    }
    res.status(403).send("<h1>403 Forbidden</h1><p>Bạn không có quyền truy cập trang này!</p>");
};

const requireLogin = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    next();
};

// ================= ROUTES =================

// 1. TRANG CHỦ
app.get('/', async (req, res) => {
    try {
        // --- BƯỚC 1: TỰ ĐỘNG CẬP NHẬT TRẠNG THÁI ---
        const today = new Date();
        
        // Tìm các phim đang là 'coming_soon' NHƯNG ngày chiếu đã đến hoặc đã qua
        // $lte: Less Than or Equal (Nhỏ hơn hoặc bằng ngày hôm nay)
        await Movie.updateMany(
            { 
                status: 'coming_soon', 
                releaseDate: { $lte: today } 
            },
            { 
                $set: { status: 'now_showing' } 
            }
        );
        // ---------------------------------------------

        // --- BƯỚC 2: LẤY DỮ LIỆU ĐÃ CẬP NHẬT ĐỂ HIỂN THỊ ---
        // Chỉ lấy phim có status là 'now_showing'
        const movies = await Movie.find({ status: 'now_showing' }).sort({ createdAt: -1 });
        
        res.render('index', { title: 'Phim Đang Chiếu', categoryName: 'Phim Đang Chiếu', movies });
    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

// 2. CHI TIẾT PHIM
app.get('/movie/:id', async (req, res) => {
    try {
        const movie = await Movie.findById(req.params.id);
        if (!movie) return res.send("Phim không tồn tại");

        const showtimes = await Showtime.find({ movie: req.params.id }).sort({ startTime: 1 });
        res.render('detail', { movie, showtimes });
    } catch (err) {
        console.error(err);
        res.redirect('/');
    }
});

// --- AUTHENTICATION ---

app.get('/register', (req, res) => res.render('register'));

app.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate mật khẩu
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.send("Mật khẩu yếu! Cần ít nhất 8 ký tự, 1 hoa, 1 thường, 1 số, 1 ký tự đặc biệt.");
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.send("Email đã tồn tại!");

        const token = crypto.randomBytes(32).toString('hex');
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username, email,
            password: hashedPassword,
            verificationToken: token,
            isVerified: false
        });
        await newUser.save();

        // Gửi mail xác thực
        const verifyUrl = `${process.env.BASE_URL}/verify-email?token=${token}`;
        await transporter.sendMail({
            from: `"CinemaX Support" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Xác thực tài khoản CinemaX',
            html: `
                <h3>Chào mừng ${username} đến với CinemaX!</h3>
                <p>Click vào link dưới đây để kích hoạt tài khoản:</p>
                <a href="${verifyUrl}" style="background: #0d6efd; color: white; padding: 10px 20px; text-decoration: none;">Xác thực ngay</a>
            `
        });

        res.send("Đăng ký thành công! Vui lòng kiểm tra Email để kích hoạt tài khoản.");
    } catch (err) {
        console.error(err);
        res.send("Lỗi đăng ký: " + err.message);
    }
});

app.get('/verify-email', async (req, res) => {
    try {
        const { token } = req.query;
        const user = await User.findOne({ verificationToken: token });
        if (!user) return res.send("Link không hợp lệ hoặc đã hết hạn.");

        user.isVerified = true;
        user.verificationToken = undefined;
        await user.save();

        res.send(`<h3>Xác thực thành công!</h3><a href="/login">Đăng nhập ngay</a>`);
    } catch (err) {
        console.error(err);
        res.send("Lỗi xác thực.");
    }
});

app.get('/login', (req, res) => res.render('login'));

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user) return res.send("Email không tồn tại");
        if (!user.isVerified) return res.send("Tài khoản chưa kích hoạt. Kiểm tra email!");

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.send("Sai mật khẩu");

        req.session.user = user;
        if (user.role === 'admin') return res.redirect('/admin');
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.send("Lỗi đăng nhập");
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// --- ADMIN ROUTES ---

app.get('/admin', isAdmin, async (req, res) => {
    try {
        const movies = await Movie.find().sort({ createdAt: -1 });
        res.render('admin/dashboard', { movies });
    } catch (err) {
        res.send("Lỗi lấy danh sách phim");
    }
});

app.get('/admin/add-movie', isAdmin, (req, res) => res.render('admin/add-movie'));

app.post('/admin/add-movie', isAdmin, async (req, res) => {
    try {
        // Cách viết ngắn gọn nhất, tự động lấy tất cả field từ form map vào Model
        await new Movie(req.body).save(); 
        res.redirect('/admin');
    } catch (err) {
        res.send("Lỗi thêm phim");
    }
});

app.get('/coming-soon', async (req, res) => {
    try {
        const movies = await Movie.find({ status: 'coming_soon' }).sort({ createdAt: -1 });
        // Tận dụng lại giao diện index.ejs nhưng truyền list phim khác
        res.render('index', { title: 'Phim Sắp Chiếu', categoryName: 'Phim Sắp Chiếu', movies });
    } catch (err) {
        res.redirect('/');
    }
});

app.get('/admin/schedule/:id', isAdmin, async (req, res) => {
    try {
        const movie = await Movie.findById(req.params.id);
        const showtimes = await Showtime.find({ movie: req.params.id }).sort({ startTime: 1 });
        res.render('admin/schedule', { movie, showtimes });
    } catch (err) {
        res.redirect('/admin');
    }
});

app.post('/admin/schedule/:id', isAdmin, async (req, res) => {
    try {
        const { date, time, room } = req.body;
        const startTime = new Date(`${date}T${time}`);
        
        const newShowtime = new Showtime({
            movie: req.params.id,
            room,
            startTime,
            bookedSeats: []
        });
        await newShowtime.save();
        res.redirect(`/admin/schedule/${req.params.id}`);
    } catch (err) {
        res.send("Lỗi thêm lịch chiếu");
    }
});

app.get('/admin/schedule/delete/:id', isAdmin, async (req, res) => {
    try {
        const st = await Showtime.findById(req.params.id);
        await Showtime.findByIdAndDelete(req.params.id);
        res.redirect(`/admin/schedule/${st.movie}`);
    } catch (err) {
        res.redirect('/admin');
    }
});

// --- BOOKING ROUTES ---

app.get('/booking/:id', requireLogin, async (req, res) => {
    try {
        const showtime = await Showtime.findById(req.params.id).populate('movie');
        if (!showtime) return res.send("Suất chiếu lỗi");
        res.render('booking', { showtime });
    } catch (err) {
        res.redirect('/');
    }
});

app.post('/booking/:id', requireLogin, async (req, res) => {
    try {
        const showtimeId = req.params.id;
        const selectedSeats = req.body.seats.split(',');
        const pricePerTicket = 75000;
        const totalPrice = selectedSeats.length * pricePerTicket;

        // Tạo Booking (Pending)
        const newBooking = new Booking({
            user: req.session.user._id,
            showtime: showtimeId,
            seats: selectedSeats,
            totalPrice: totalPrice,
            status: 'Pending'
        });
        await newBooking.save();

        // Giữ chỗ
        await Showtime.findByIdAndUpdate(showtimeId, {
            $push: { bookedSeats: { $each: selectedSeats } }
        });

        // Redirect sang thanh toán
        res.redirect(`/payment/${newBooking._id}`);
    } catch (err) {
        console.error(err);
        res.send("Lỗi đặt vé (Có thể ghế đã bị người khác chọn).");
    }
});

// --- PAYMENT ROUTES ---

app.get('/payment/:id', requireLogin, async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate({ path: 'showtime', populate: { path: 'movie' } });
            
        if (!booking || booking.user.toString() !== req.session.user._id.toString()) {
            return res.send("Đơn hàng không hợp lệ");
        }
        res.render('payment', { booking });
    } catch (err) {
        res.redirect('/');
    }
});

// Xử lý thanh toán (VISA + MOMO)
app.post('/payment/:id', requireLogin, async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate('user')
            .populate({ path: 'showtime', populate: { path: 'movie' } });
        
        const { paymentMethod } = req.body;

        // === CASE 1: VISA DEMO ===
        if (paymentMethod === 'VISA_DEMO') {
            booking.status = 'Confirmed';
            await booking.save();

            // Gửi Email Vé
            await sendTicketEmail(booking.user.email, booking);

            // SỬA DÒNG NÀY: Chuyển sang trang success thay vì my-tickets
            return res.redirect(`/booking-success/${booking._id}`);
        }

        // === CASE 2: MOMO ===
        if (paymentMethod === 'MOMO') {
            const partnerCode = "MOMO";
            const accessKey = "F8BBA842ECF85";
            const secretKey = "K951B6PE1waDMi640xX08PD3vg6EkVlz";
            const orderInfo = "Thanh toan ve " + booking.showtime.movie.title;
            const requestId = partnerCode + new Date().getTime();
            const orderId = requestId;
            const amount = booking.totalPrice.toString();
            const redirectUrl = `${process.env.BASE_URL}/payment/momo-callback`;
            const ipnUrl = `${process.env.BASE_URL}/payment/momo-ipn`;
            const extraData = booking._id.toString(); 

            // Tạo chữ ký HMAC SHA256
            const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=captureWallet`;
            const signature = crypto.createHmac('sha256', secretKey).update(rawSignature).digest('hex');

            const requestBody = {
                partnerCode, accessKey, requestId, amount, orderId, orderInfo,
                redirectUrl, ipnUrl, extraData, requestType: "captureWallet", signature, lang: 'vi'
            };

            // Gọi API MoMo
            const result = await axios.post('https://test-payment.momo.vn/v2/gateway/api/create', requestBody);
            
            return res.redirect(result.data.payUrl);
        }

    } catch (err) {
        console.error(err);
        res.send("Lỗi thanh toán: " + err.message);
    }
});

// Callback từ MoMo
app.get('/payment/momo-callback', async (req, res) => {
    try {
        const { resultCode, extraData } = req.query;

        if (resultCode == '0') { // Thành công
            const booking = await Booking.findById(extraData)
                .populate('user')
                .populate({ path: 'showtime', populate: { path: 'movie' } });

            if (booking) {
                booking.status = 'Confirmed';
                await booking.save();

                // Gửi Email Vé
                await sendTicketEmail(booking.user.email, booking);
                
                // SỬA DÒNG NÀY: Chuyển sang trang success thay vì my-tickets
                return res.redirect(`/booking-success/${booking._id}`);
            }
        }
        res.send("Giao dịch thất bại. <a href='/'>Về trang chủ</a>");
    } catch (err) {
        console.error(err);
        res.redirect('/');
    }
});

// --- TRANG THÔNG BÁO THÀNH CÔNG ---
app.get('/booking-success/:id', requireLogin, (req, res) => {
    // Chỉ cần render giao diện, không cần xử lý logic phức tạp
    res.render('success');
});

// --- MY TICKETS ---
app.get('/my-tickets', requireLogin, async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.session.user._id })
            .populate({ path: 'showtime', populate: { path: 'movie' } })
            .sort({ createdAt: -1 });

        res.render('my-tickets', { bookings });
    } catch (err) {
        res.redirect('/');
    }
});

// --- HÀM GỬI EMAIL VÉ (Dùng chung cho VISA & MOMO) ---
async function sendTicketEmail(toEmail, booking) {
    try {
        const mailOptions = {
            from: `"CinemaX Ticket" <${process.env.EMAIL_USER}>`,
            to: toEmail,
            subject: `Vé điện tử: ${booking.showtime.movie.title}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; padding: 20px;">
                    <h2 style="color: #0d6efd; text-align: center;">VÉ ĐIỆN TỬ / E-TICKET</h2>
                    <hr>
                    <div style="display: flex; justify-content: space-between;">
                        <div>
                            <p><strong>Phim:</strong> ${booking.showtime.movie.title}</p>
                            <p><strong>Rạp:</strong> ${booking.showtime.room}</p>
                            <p><strong>Suất:</strong> ${booking.showtime.startTime.toLocaleString('vi-VN')}</p>
                            <p><strong>Ghế:</strong> ${booking.seats.join(', ')}</p>
                        </div>
                        <img src="${booking.showtime.movie.poster}" style="width: 80px; height: 120px; object-fit: cover; border-radius: 5px;">
                    </div>
                    <hr>
                    <h3 style="text-align: right; color: #dc3545;">${booking.totalPrice.toLocaleString('vi-VN')} đ</h3>
                    <div style="text-align: center; margin-top: 20px;">
                        <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${booking._id}" alt="QR Code">
                        <p style="font-size: 12px; color: #888;">Mã vé: ${booking._id}</p>
                    </div>
                </div>
            `
        };
        await transporter.sendMail(mailOptions);
        console.log("📧 Đã gửi vé cho: " + toEmail);
    } catch (error) {
        console.error("❌ Lỗi gửi vé:", error);
    }
}

// --- DEV TOOL: Xóa sạch BẤT CHẤP (Không cần đăng nhập) ---
app.get('/dev/clear-all', async (req, res) => {
    try {
        // Xóa toàn bộ Collection Booking (Sạch bách 100%)
        await Booking.deleteMany({});
        
        console.log("🧹 Đã dọn dẹp TOÀN BỘ vé trong database!");
        res.send("<h1>Đã xóa sạch tất cả vé!</h1><a href='/'>Về trang chủ</a>");
    } catch (err) {
        console.error(err);
        res.send("Lỗi: " + err.message);
    }
});

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB');
        
        // CHUYỂN app.listen VÀO TRONG NÀY
        // Chỉ khi nào kết nối DB thành công thì mới cho Web chạy
        app.listen(PORT, () => {
            console.log(`🚀 Server running at http://localhost:${PORT}`);
        });
    })
    .catch(err => {
        console.error('❌ DB Connection Error:', err);
        // Nếu lỗi DB thì dừng luôn, không chạy web nữa
        process.exit(1); 
    });