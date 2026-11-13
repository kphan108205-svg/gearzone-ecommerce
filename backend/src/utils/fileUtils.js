import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = path.resolve(__dirname, "../../public/uploads");

export const deleteFileByUrl = async (fileUrl) => {
	if (!fileUrl || typeof fileUrl !== "string") return;

	try {
		const parts = fileUrl.split("/uploads/");
		if (parts.length < 2) return;

		const relPath = decodeURIComponent(parts[1]).replace(/\\/g, "/");
		const targetPath = path.resolve(uploadsDir, ...relPath.split("/"));

		if (!targetPath.startsWith(uploadsDir)) {
			console.warn("[fileUtils] Cảnh báo đường dẫn không hợp lệ:", fileUrl);
			return;
		}

		if (fs.existsSync(targetPath)) {
			await fs.promises.unlink(targetPath);

			const parentDir = path.dirname(targetPath);
			if (parentDir !== uploadsDir && fs.existsSync(parentDir)) {
				try {
					const remaining = await fs.promises.readdir(parentDir);
					if (remaining.length === 0) {
						await fs.promises.rmdir(parentDir);
					}
				} catch {}
			}
		}
	} catch (err) {
		console.error("[fileUtils] Lỗi khi xóa file:", fileUrl, err.message);
	}
};

export const deleteFilesByUrls = async (fileUrls) => {
	if (!Array.isArray(fileUrls) || fileUrls.length === 0) return;
	await Promise.allSettled(fileUrls.map((url) => deleteFileByUrl(url)));
};

export const deleteFolderByPath = async (subFolder) => {
	if (!subFolder || typeof subFolder !== "string") return;

	try {
		const cleanSubFolder = subFolder
			.trim()
			.replace(/\\/g, "/")
			.replace(/^\/+|\/+$/g, "");
		const targetDir = path.resolve(uploadsDir, ...cleanSubFolder.split("/"));

		if (!targetDir.startsWith(uploadsDir) || targetDir === uploadsDir) {
			return;
		}

		if (fs.existsSync(targetDir)) {
			await fs.promises.rm(targetDir, { recursive: true, force: true });
		}
	} catch (err) {
		console.error("[fileUtils] Lỗi khi xóa thư mục:", subFolder, err.message);
	}
};
