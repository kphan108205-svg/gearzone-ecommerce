import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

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
}

export default new CategoryService();
