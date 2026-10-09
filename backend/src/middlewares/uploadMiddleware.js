import multer from "multer";
import path from "path";
import fs from "fs";
import AppError from "../utils/AppError.js";

//* Đường dẫn thư mục ảnh: backend/public/uploads
const uploadDir = path.join(process.cwd(), "public", "uploads");

//* Tự động tạo thư mục nếu chưa tồn tại
if (!fs.existsSync(uploadDir)) {
	fs.mkdirSync(uploadDir, { recursive: true });
}

//* Cấu hình nơi lưu và tên file
const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, uploadDir);
	},

	filename: (req, file, cb) => {
		const ext = path.extname(file.originalname).toLowerCase();
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;

		cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
	},
});

//* Bộ lọc chỉ chấp nhận file ảnh
const fileFilter = (req, file, cb) => {
	const allowedMimeTypes = [
		"image/jpg",
		"image/jpeg",
		"image/png",
		"image/webp",
		"image/gif",
	];

	if (allowedMimeTypes.includes(file.mimetype)) {
		cb(null, true);
	} else {
		cb(
			new AppError(
				"Định dạng file không được hỗ trợ! Chỉ chấp nhận ảnh (jpeg, png, webp, gif).",
				400,
			),
			false,
		);
	}
};

//* Khởi tạo multer với giới hạn 5MB
export const upload = multer({
	storage,
	fileFilter,
	limits: {
		fileSize: 5 * 1024 * 1024,
	},
});
