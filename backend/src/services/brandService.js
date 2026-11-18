import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";
import { deleteFileByUrl } from "../utils/fileUtils.js";

class BrandService {
	async createBrand({ name, logo = null, status = 1 }) {
		const slug = slugify(name);

		const [[brand]] = await pool.execute(
			"SELECT id FROM brands WHERE slug = ?",
			[slug],
		);

		if (brand) {
			throw new AppError("Thương hiệu này đã tồn tại!", 409);
		}

		const [result] = await pool.execute(
			"INSERT INTO brands (name, slug, logo, status) VALUES (?, ?, ?, ?)",
			[name, slug, logo, status],
		);

		return {
			id: result.insertId,
			name,
			slug,
			logo,
			status,
		};
	}

	async updateBrand(id, { name, logo, status }) {
		const [[brand]] = await pool.execute(
			"SELECT id, name, slug, logo, status FROM brands WHERE id = ?",
			[id],
		);

		if (!brand) {
			throw new AppError("Không tìm thấy thương hiệu!", 404);
		}

		let updatedName = brand.name;
		let updatedSlug = brand.slug;

		if (name && name !== brand.name) {
			updatedName = name;
			updatedSlug = slugify(updatedName);

			const [[duplicate]] = await pool.execute(
				"SELECT id FROM brands WHERE slug = ? AND id != ?",
				[updatedSlug, id],
			);

			if (duplicate) {
				throw new AppError("Tên thương hiệu này đã tồn tại!", 409);
			}
		}

		const oldLogo = brand.logo;
		const updatedLogo = logo !== undefined ? logo : brand.logo;
		const updatedStatus = status !== undefined ? Number(status) : brand.status;

		await pool.execute(
			"UPDATE brands SET name = ?, slug = ?, logo = ?, status = ? WHERE id = ?",
			[updatedName, updatedSlug, updatedLogo, updatedStatus, id],
		);

		if (logo !== undefined && logo !== oldLogo && oldLogo) {
			deleteFileByUrl(oldLogo).catch((err) =>
				console.error("Lỗi khi xóa logo cũ của thương hiệu:", err),
			);
		}

		return {
			id: id,
			name: updatedName,
			slug: updatedSlug,
			logo: updatedLogo,
			status: updatedStatus,
		};
	}

	async deleteBrand(id) {
		const [[brand]] = await pool.execute("SELECT id FROM brands WHERE id = ?", [
			id,
		]);

		if (!brand) {
			throw new AppError("Không tìm thấy thương hiệu!", 404);
		}

		await pool.execute("UPDATE brands SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllBrands({ search } = {}) {
		if (search && String(search).trim() !== "") {
			const [brands] = await pool.execute(
				`
					SELECT DISTINCT b.id, b.name, b.slug, b.logo, b.status
					FROM brands b
					JOIN products p ON b.id = p.brand_id
					JOIN categories c ON p.category_id = c.id
					WHERE p.name LIKE ?
						AND p.status = 1
						AND p.stock_quantity > 0
						AND b.status = 1
						AND c.status = 1
					ORDER BY b.id ASC
				`,
				[`%${String(search).trim()}%`],
			);

			return brands;
		}

		const [brands] = await pool.execute(
			"SELECT id, name, slug, logo, status, created_at FROM brands ORDER BY id ASC",
		);

		return brands;
	}

	async getBrandBySlug(slug) {
		const [[brand]] = await pool.execute(
			"SELECT id, name, slug, logo, status, created_at FROM brands WHERE slug = ? AND status = 1",
			[slug],
		);

		if (!brand) {
			throw new AppError("Không tìm thấy thương hiệu!", 404);
		}

		return brand;
	}

	async getBrandsByCategory(categoryId, { search } = {}) {
		const isNumeric = !isNaN(Number(categoryId));
		const params = [isNumeric ? Number(categoryId) : categoryId];
		let searchCondition = "";

		if (search && String(search).trim() !== "") {
			searchCondition = "AND p.name LIKE ?";
			params.push(`%${String(search).trim()}%`);
		}

		const [brands] = await pool.execute(
			`
				SELECT DISTINCT b.id, b.name, b.slug, b.logo, b.status
				FROM brands b
				JOIN products p ON b.id = p.brand_id
				JOIN categories c ON p.category_id = c.id
				WHERE ${isNumeric ? "p.category_id = ?" : "c.slug = ?"}
					${searchCondition}
					AND p.status = 1
					AND p.stock_quantity > 0
					AND b.status = 1
					AND c.status = 1
				ORDER BY b.id ASC
			`,
			params,
		);

		return brands;
	}
}

export default new BrandService();
