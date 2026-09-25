import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

class BrandService {
	async createBrand({ name, logo, status = 1 }) {
		const slug = slugify(name);

		const [rows] = await pool.execute("SELECT id FROM brands WHERE slug = ?", [
			slug,
		]);

		if (rows.length > 0) {
			throw new AppError("Thương hiệu này đã tồn tại!", 409);
		}

		const [result] = await pool.execute(
			"INSERT INTO brands (name, slug, logo, status) VALUES (?, ?, ?, ?)",
			[name, slug, logo || null, status],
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
		const [rows1] = await pool.execute(
			"SELECT id, name, slug, logo, status FROM brands WHERE id = ?",
			[id],
		);

		if (rows1.length === 0) {
			throw new AppError("Không tìm thấy thương hiệu!", 404);
		}

		const existingBrand = rows1[0];

		let updatedName = existingBrand.name;
		let updatedSlug = existingBrand.slug;
		let updatedLogo = existingBrand.logo;

		if (name && name !== existingBrand.name) {
			updatedName = name;
			updatedSlug = slugify(name);

			const [rows2] = await pool.execute(
				"SELECT id FROM brands WHERE slug = ? AND id != ?",
				[updatedSlug, id],
			);

			if (rows2.length > 0) {
				throw new AppError("Tên thương hiệu này đã tồn tại!", 409);
			}
		}

		if (logo && logo !== existingBrand.logo) {
			updatedLogo = logo;
		}

		const updatedStatus = status !== undefined ? status : existingBrand.status;

		await pool.execute(
			"UPDATE brands SET name = ?, slug = ?, logo = ?, status = ? WHERE id = ?",
			[updatedName, updatedSlug, updatedLogo, updatedStatus, id],
		);

		return {
			id: Number(id),
			name: updatedName,
			slug: updatedSlug,
			logo: updatedLogo,
			status: updatedStatus,
		};
	}

	async deleteBrand(id) {
		const [rows] = await pool.execute("SELECT id FROM brands WHERE id = ?", [
			id,
		]);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy thương hiệu!", 404);
		}

		await pool.execute("UPDATE brands SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllBrands() {
		const [rows] = await pool.execute(
			"SELECT id, name, slug, logo, status, created_at FROM brands WHERE status = 1 ORDER BY id ASC",
		);

		return rows;
	}

	async getBrandBySlug(slug) {
		const [rows] = await pool.execute(
			"SELECT id, name, slug, logo, status, created_at FROM brands WHERE slug = ? AND status = 1",
			[slug],
		);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy thương hiệu!", 404);
		}

		return rows[0];
	}

	async getBrandsByCategory(categoryId) {
		const [rows] = await pool.execute(
			`
				SELECT DISTINCT b.id, b.name, b.slug, b.logo
				FROM brands b
				JOIN products p ON b.id = p.brand_id
				WHERE p.category_id = ? AND p.status = 1
			`,
			[categoryId],
		);

		return rows;
	}
}

export default new BrandService();
