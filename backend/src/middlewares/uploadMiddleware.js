import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import AppError from "../utils/AppError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//* Khởi tạo thư mục gốc: backend/public/uploads
const baseUploadDir = path.resolve(__dirname, "../../public/uploads");

if (!fs.existsSync(baseUploadDir)) {
	fs.mkdirSync(baseUploadDir, { recursive: true });
}

//* Cấu hình nơi lưu và tên file
const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		let folder = (req.query.folder || "general")
			.toString()
			.trim()
			.toLowerCase()
			.replace(/\\/g, "/")
			.replace(/[^a-z0-9_\-\/]/g, "")
			.replace(/\/{2,}/g, "/")
			.replace(/^\/+|\/+$/g, "");

		if (!folder) folder = "general";

		const targetDir = path.join(baseUploadDir, ...folder.split("/"));

		if (!fs.existsSync(targetDir)) {
			fs.mkdirSync(targetDir, { recursive: true });
		}

		req.uploadSubFolder = folder;
		cb(null, targetDir);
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
