import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

const KEY_TITLES = {
	vga: "CARD ĐỒ HỌA (VGA/GPU)",
	gpu: "CARD ĐỒ HỌA (VGA/GPU)",
	chipset: "DÒNG CHIP GPU / CHIPSET",
	cpu: "VI XỬ LÝ (CPU)",
	ram: "DUNG LƯỢNG RAM",
	ssd: "Ổ CỨNG (SSD)",
	screen: "MÀN HÌNH",
	panel: "TẤM NỀN",
	refresh_rate: "TẦN SỐ QUÉT",
	resolution: "ĐỘ PHÂN GIẢI",
	response_time: "TỐC ĐỘ PHẢN HỒI",
	hdr: "CHUẨN HDR",
	switch: "LOẠI SWITCH",
	layout: "LAYOUT PHÍM",
	connection: "KẾT NỐI",
	connectivity: "KẾT NỐI",
	sensor: "CẢM BIẾN",
	dpi: "ĐỘ NHẠY (DPI)",
	weight: "TRỌNG LƯỢNG",
	battery: "THỜI LƯỢNG PIN",
	anc: "CHỐNG ỒN (ANC)",
	mic: "MICROPHONE",
	sound: "ÂM THANH",
	vram: "BỘ NHỚ VRAM",
	wattage: "CÔNG SUẤT",
	standard: "CHUẨN NGUỒN",
	capacity: "DUNG LƯỢNG",
	socket: "SOCKET CPU",
	cooling: "TẢN NHIỆT",
	sync: "CÔNG NGHỆ ĐỒNG BỘ",
	rapid_trigger: "RAPID TRIGGER",
	keycap: "CHẤT LIỆU KEYCAP",
	mount: "KIỂU MOUNT",
	polling_rate: "TẦN SỐ QUÉT (POLLING)",
};

const PRIORITY_KEYS = [
	"vga",
	"gpu",
	"chipset",
	"cpu",
	"ram",
	"vram",
	"ssd",
	"screen",
	"panel",
	"refresh_rate",
	"resolution",
	"switch",
	"layout",
	"connection",
	"connectivity",
	"sensor",
	"dpi",
	"weight",
	"capacity",
	"wattage",
	"standard",
];

const extractCleanOption = (key, rawVal) => {
	if (!rawVal || typeof rawVal !== "string") return [];
	const text = rawVal.trim();
	if (!text) return [];

	const normKey = key.toLowerCase();

	if (normKey.includes("connect")) {
		return text
			.split(/[\/,]/)
			.map((s) => {
				const c = s.trim();
				if (/wireless|không dây|2\.4g/i.test(c)) return "Wireless";
				if (/bluetooth/i.test(c)) return "Bluetooth";
				if (/type-?c/i.test(c)) return "Type-C";
				if (/3\.5mm/i.test(c)) return "Jack 3.5mm";
				if (/usb/i.test(c)) return "USB";
				return c;
			})
			.filter(Boolean);
	}

	if (normKey === "ram" || normKey === "vram") {
		const match = text.match(/\b(\d+GB)\b/i);
		if (match) return [match[1].toUpperCase()];
	}

	if (normKey === "vga" || normKey === "gpu" || normKey === "chipset") {
		const match = text.match(
			/\b(RTX\s*\d{4}(?:\s*(?:Ti|SUPER|OC))?|GTX\s*\d{4}|RX\s*\d{4}(?:\s*XT)?)\b/i,
		);
		if (match) return [match[1].replace(/\s+/g, " ").toUpperCase()];
	}

	if (normKey === "cpu") {
		const matchUltra = text.match(/Core\s+Ultra\s+\d/i);
		if (matchUltra) return [matchUltra[0].replace(/\s+/g, " ")];
		const matchCore = text.match(/Core\s+i[3579]/i);
		if (matchCore) return [matchCore[0].replace(/\s+/g, " ")];
		const matchRyzen = text.match(/Ryzen\s+[3579]/i);
		if (matchRyzen) return [matchRyzen[0].replace(/\s+/g, " ")];
	}

	if (normKey === "layout") {
		if (/full-?size|104/i.test(text)) return ["Full-size"];
		if (/tkl|87/i.test(text)) return ["TKL"];
		const matchPercent = text.match(/\b(\d{2}%)\b/);
		if (matchPercent) return [matchPercent[1]];
	}

	if (normKey === "panel") {
		const panels = [];
		if (/QD-OLED/i.test(text)) panels.push("QD-OLED");
		else if (/OLED/i.test(text)) panels.push("OLED");
		if (/Mini\s*LED/i.test(text)) panels.push("Mini LED");
		if (/Fast\s*IPS/i.test(text)) panels.push("Fast IPS");
		else if (
			/IPS/i.test(text) &&
			!panels.includes("QD-OLED") &&
			!panels.includes("OLED")
		)
			panels.push("IPS");
		if (panels.length > 0) return panels;
	}

	if (normKey === "refresh_rate" || normKey === "polling_rate") {
		const match = text.match(/\b(\d+Hz)\b/i);
		if (match) return [match[1].toUpperCase()];
	}

	if (normKey === "weight") {
		const match = text.match(/\b(\d+g)\b/i);
		if (match) return [match[1].toLowerCase()];
	}

	if (normKey === "switch") {
		const types = [];
		if (/Hall\s*Effect|từ tính|Magnetic/i.test(text)) types.push("Magnetic");
		if (/Linear/i.test(text)) types.push("Linear");
		if (/Tactile/i.test(text)) types.push("Tactile");
		if (/Clicky/i.test(text)) types.push("Clicky");
		if (/Optical/i.test(text)) types.push("Optical");
		if (/Mechanical/i.test(text) && types.length === 0)
			types.push("Mechanical");
		if (types.length > 0) return types;
	}

	if (text.includes(",") && normKey === "sync") {
		return text
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
	}

	if (text.length <= 40) {
		return [text];
	}

	const parts = text.split(/[-–,;\/]/);
	if (parts[0] && parts[0].trim().length <= 40) {
		return [parts[0].trim()];
	}

	return [text.slice(0, 40)];
};

class CategoryService {
	async createCategory({ name, status = 1 }) {
		const slug = slugify(name);

		const [[category]] = await pool.execute(
			"SELECT id FROM categories WHERE slug = ?",
			[slug],
		);

		if (category) {
			throw new AppError("Danh mục này đã tồn tại!", 409);
		}

		const [result] = await pool.execute(
			"INSERT INTO categories (name, slug, status) VALUES (?, ?, ?)",
			[name, slug, status],
		);

		return {
			id: result.insertId,
			name,
			slug,
			status,
		};
	}

	async updateCategory(id, { name, status }) {
		const [[category]] = await pool.execute(
			"SELECT id, name, slug, status FROM categories WHERE id = ?",
			[id],
		);

		if (!category) {
			throw new AppError("Không tìm thấy danh mục!", 404);
		}

		let updatedName = category.name;
		let updatedSlug = category.slug;

		if (name && name !== category.name) {
			updatedName = name;
			updatedSlug = slugify(updatedName);

			const [[duplicate]] = await pool.execute(
				"SELECT id FROM categories WHERE slug = ? AND id != ?",
				[updatedSlug, id],
			);

			if (duplicate) {
				throw new AppError("Tên danh mục này đã tồn tại!", 409);
			}
		}

		const updatedStatus =
			status !== undefined ? Number(status) : category.status;

		await pool.execute(
			"UPDATE categories SET name = ?, slug = ?, status = ? WHERE id = ?",
			[updatedName, updatedSlug, updatedStatus, id],
		);

		return {
			id: id,
			name: updatedName,
			slug: updatedSlug,
			status: updatedStatus,
		};
	}

	async deleteCategory(id) {
		const [[category]] = await pool.execute(
			"SELECT id FROM categories WHERE id = ?",
			[id],
		);

		if (!category) {
			throw new AppError("Không tìm thấy danh mục!", 404);
		}

		await pool.execute("UPDATE categories SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllCategories() {
		const [categories] = await pool.execute(
			"SELECT id, name, slug, status, created_at FROM categories ORDER BY id ASC",
		);

		return categories;
	}

	async getCategoryBySlug(slug) {
		const [[category]] = await pool.execute(
			"SELECT id, name, slug, status, created_at FROM categories WHERE slug = ? AND status = 1",
			[slug],
		);

		if (!category) {
			throw new AppError("Không tìm thấy danh mục!", 404);
		}

		return category;
	}

	async getCategorySpecifications(idOrSlug) {
		const isNumeric =
			!isNaN(Number(idOrSlug)) && String(idOrSlug).trim() !== "";
		const query = isNumeric
			? "SELECT id, name, slug FROM categories WHERE id = ? AND status = 1"
			: "SELECT id, name, slug FROM categories WHERE slug = ? AND status = 1";
		const param = isNumeric ? Number(idOrSlug) : String(idOrSlug);

		const [[category]] = await pool.execute(query, [param]);

		if (!category) {
			return [];
		}

		const [products] = await pool.execute(
			"SELECT specifications FROM products WHERE category_id = ? AND status = 1 AND specifications IS NOT NULL",
			[category.id],
		);

		const specGroups = {};

		for (const p of products) {
			let specs = {};
			try {
				specs =
					typeof p.specifications === "string"
						? JSON.parse(p.specifications || "{}")
						: p.specifications || {};
			} catch {
				specs = {};
			}

			if (specs && typeof specs === "object") {
				for (const [k, v] of Object.entries(specs)) {
					if (!k || v === undefined || v === null) continue;
					const normKey = k.toLowerCase().trim();
					if (!specGroups[normKey]) {
						specGroups[normKey] = new Set();
					}

					const cleanOpts = extractCleanOption(normKey, String(v));
					cleanOpts.forEach((opt) => {
						if (opt && opt.trim()) {
							specGroups[normKey].add(opt.trim());
						}
					});
				}
			}
		}

		const result = [];

		for (const [key, valuesSet] of Object.entries(specGroups)) {
			const options = Array.from(valuesSet);
			if (options.length === 0) continue;

			const title =
				KEY_TITLES[key] ||
				key
					.replace(/_/g, " ")
					.replace(/\b\w/g, (c) => c.toUpperCase())
					.toUpperCase();

			result.push({
				key,
				title,
				options,
			});
		}

		result.sort((a, b) => {
			const idxA = PRIORITY_KEYS.indexOf(a.key);
			const idxB = PRIORITY_KEYS.indexOf(b.key);
			if (idxA !== -1 && idxB !== -1) return idxA - idxB;
			if (idxA !== -1) return -1;
			if (idxB !== -1) return 1;
			return a.title.localeCompare(b.title);
		});

		return result;
	}
}

export default new CategoryService();
