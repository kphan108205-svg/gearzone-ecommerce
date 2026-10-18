import ApiResponse from "../utils/ApiResponse.js";
import AppError from "../utils/AppError.js";

export const uploadSingleImage = async (req, res) => {
	if (!req.file) {
		throw new AppError("Vui lòng chọn một file ảnh để tải lên!", 400);
	}

	const subFolder = req.uploadSubFolder ? `${req.uploadSubFolder}/` : "";
	const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${subFolder}${req.file.filename}`;

	return ApiResponse.send(res, "Tải ảnh lên thành công!", 201, {
		url: fileUrl,
		filename: req.file.filename,
		size: req.file.size,
	});
};

export const uploadMultipleImages = async (req, res) => {
	if (!req.files || req.files.length === 0) {
		throw new AppError("Vui lòng chọn ít nhất một file ảnh để tải lên!", 400);
	}

	const subFolder = req.uploadSubFolder ? `${req.uploadSubFolder}/` : "";
	const uploadedFiles = req.files.map((file) => ({
		url: `${req.protocol}://${req.get("host")}/uploads/${subFolder}${file.filename}`,
		filename: file.filename,
		size: file.size,
	}));

	return ApiResponse.send(res, "Tải nhiều ảnh lên thành công!", 201, {
		total: uploadedFiles.length,
		images: uploadedFiles,
	});
};
