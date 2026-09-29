import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

class ProductService {
	async createProduct({
		name,
		category_id,
		brand_id,
		price,
		original_price = 0,
		stock_quantity,
		description,
		specifications,
		images,
		status = 1,
	}) {
		const [categories] = await pool.execute(
			"SELECT id FROM categories WHERE id = ? AND status = 1",
			[category_id],
		);

		if (categories.length === 0) {
			throw new AppError("Danh mục không tồn tại hoặc đã bị ẩn!", 404);
		}

		const [brands] = await pool.execute(
			"SELECT id FROM brands WHERE id = ? AND status = 1",
			[brand_id],
		);

		if (brands.length === 0) {
			throw new AppError("Thương hiệu không tồn tại hoặc đã bị ẩn!", 404);
		}

		const slug = slugify(name);
		const [existingProduct] = await pool.execute(
			"SELECT id FROM products WHERE slug = ?",
			[slug],
		);

		if (existingProduct.length > 0) {
			throw new AppError("Sản phẩm với tên này đã tồn tại!", 409);
		}

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			//* Thêm sản phẩm vào bảng product
			const [productResult] = await connection.execute(
				`
					INSERT INTO products (category_id, brand_id, name, slug, original_price, price, stock_quantity, description, specifications, status) 
					VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
				`,
				[
					category_id,
					brand_id,
					name,
					slug,
					original_price || price,
					price,
					stock_quantity,
					description,
					JSON.stringify(specifications),
					status,
				],
			);

			const productId = productResult.insertId;

			//* Thêm hình ảnh vào bảng product_images
			for (let i = 0; i < images.length; i++) {
				const img = images[i];
				const isPrimary = img.is_primary ? 1 : i === 0 ? 1 : 0;

				await connection.execute(
					"INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)",
					[productId, img.image_url, isPrimary],
				);
			}

			//* Nếu không có lỗi xảy ra trong quá trình -> commit
			await connection.commit();

			return {
				id: productId,
				name,
				slug,
				price,
				stock_quantity,
			};
		} catch (error) {
			//* Nếu có lỗi xảy ra trong quá trình -> rollback
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async updateProduct(
		id,
		{
			name,
			category_id,
			brand_id,
			price,
			original_price,
			stock_quantity,
			description,
			specifications,
			status,
		},
	) {
		const [existingProducts] = await pool.execute(
			"SELECT * FROM products WHERE id = ?",
			[id],
		);

		if (existingProducts.length === 0) {
			throw new AppError("Không tìm thấy sản phẩm!", 404);
		}

		const existingProduct = existingProducts[0];

		let updatedName = existingProduct.name;
		let updatedSlug = existingProduct.slug;
		if (name && name !== existingProduct.name) {
			updatedName = name;
			updatedSlug = slugify(name);

			const [duplicateProducts] = await pool.execute(
				"SELECT id FROM products WHERE slug = ? AND id != ?",
				[updatedSlug, id],
			);

			if (duplicateProducts.length > 0) {
				throw new AppError("Tên sản phẩm này đã tồn tại!", 409);
			}
		}

		if (category_id && category_id !== existingProduct.category_id) {
			const [categories] = await pool.execute(
				"SELECT id FROM categories WHERE id = ? AND status = 1",
				[category_id],
			);

			if (categories.length === 0) {
				throw new AppError("Danh mục không tồn tại hoặc đã bị ẩn!", 404);
			}
		}

		if (brand_id && brand_id !== existingProduct.brand_id) {
			const [brands] = await pool.execute(
				"SELECT id FROM brands WHERE id = ? AND status = 1",
				[brand_id],
			);

			if (brands.length === 0) {
				throw new AppError("Thương hiệu không tồn tại hoặc đã bị ẩn!", 404);
			}
		}

		const updatedCategoryId =
			category_id !== undefined ? category_id : existingProduct.category_id;

		const updatedBrandId =
			brand_id !== undefined ? brand_id : existingProduct.brand_id;

		const updatedPrice = price !== undefined ? price : existingProduct.price;

		const updatedOriginalPrice =
			original_price !== undefined
				? original_price
				: existingProduct.original_price;

		const updatedStock =
			stock_quantity !== undefined
				? stock_quantity
				: existingProduct.stock_quantity;

		const updatedDesc =
			description !== undefined ? description : existingProduct.description;

		const updatedSpecs =
			specifications !== undefined
				? specifications
					? JSON.stringify(specifications)
					: null
				: existingProduct.specifications;

		const updatedStatus =
			status !== undefined ? status : existingProduct.status;

		await pool.execute(
			`
			  UPDATE products SET 
					category_id = ?, brand_id = ?, name = ?, slug = ?, original_price = ?, 
					price = ?, stock_quantity = ?, description = ?, specifications = ?, status = ?
				WHERE id = ?
			`,
			[
				updatedCategoryId,
				updatedBrandId,
				updatedName,
				updatedSlug,
				updatedOriginalPrice,
				updatedPrice,
				updatedStock,
				updatedDesc,
				updatedSpecs,
				updatedStatus,
				id,
			],
		);

		return {
			id: id,
			name: updatedName,
			slug: updatedSlug,
			price: updatedPrice,
			stock_quantity: updatedStock,
			status: updatedStatus,
		};
	}

	async deleteProduct(id) {
		const [rows] = await pool.execute("SELECT id FROM products WHERE id = ?", [
			id,
		]);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy sản phẩm!", 404);
		}

		await pool.execute("UPDATE products SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllProducts({
		page = 1,
		limit = 10,
		category_id,
		brand_id,
		minPrice,
		maxPrice,
		search,
		sort = "newest",
	}) {
		const offset = (Number(page) - 1) * Number(limit);

		const conditions = ["p.status = 1"];
		const params = [];

		if (category_id) {
			conditions.push("p.category_id = ?");
			params.push(Number(category_id));
		}

		if (brand_id) {
			conditions.push("p.brand_id = ?");
			params.push(Number(brand_id));
		}

		if (minPrice !== undefined && minPrice !== "") {
			conditions.push("p.price >= ?");
			params.push(Number(minPrice));
		}

		if (maxPrice !== undefined && maxPrice !== "") {
			conditions.push("p.price <= ?");
			params.push(Number(maxPrice));
		}

		if (search && search.trim() !== "") {
			conditions.push("p.name LIKE ?");
			params.push(`%${search.trim()}%`);
		}

		const whereClause =
			conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

		let orderByClause = "ORDER BY p.id DESC";
		if (sort === "price-asc") {
			orderByClause = "ORDER BY p.price ASC";
		} else if (sort === "price-desc") {
			orderByClause = "ORDER BY p.price DESC";
		} else if (sort === "oldest") {
			orderByClause = "ORDER BY p.id ASC";
		}

		const [rows] = await pool.query(
			`
				SELECT 
					p.id, p.name, p.slug, p.original_price, p.price, p.stock_quantity, p.status, p.created_at,
					c.name AS category_name, c.slug AS category_slug,
					b.name AS brand_name, b.slug AS brand_slug,
					pi.image_url AS thumbnail
				FROM products p
				JOIN categories c ON p.category_id = c.id
				JOIN brands b ON p.brand_id = b.id
				LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
				${whereClause}
				${orderByClause}
				LIMIT ? OFFSET ?
    	`,
			[...params, Number(limit), Number(offset)],
		);

		const [countResult] = await pool.query(
			`SELECT COUNT(id) AS total FROM products p ${whereClause}`,
			params,
		);

		const total = countResult[0].total;

		return {
			products: rows,
			pagination: {
				page: Number(page),
				limit: Number(limit),
				total,
				totalPage: Math.ceil(total / Number(limit)),
			},
		};
	}

	async getProductBySlug(slug) {
		const [rows] = await pool.execute(
			`
				SELECT 
					p.id, p.name, p.slug, p.original_price, p.price, p.stock_quantity, 
					p.description, p.specifications, p.status, p.created_at,
					c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
					b.id AS brand_id, b.name AS brand_name, b.slug AS brand_slug
				FROM products p
				JOIN categories c ON p.category_id = c.id
				JOIN brands b ON p.brand_id = b.id
				WHERE p.slug = ? AND p.status = 1
			`,
			[slug],
		);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy sản phẩm", 404);
		}

		const product = rows[0];

		const [images] = await pool.execute(
			"SELECT id, image_url, is_primary FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, id ASC",
			[product.id],
		);

		return {
			...product,
			specifications:
				typeof product.specifications === "string"
					? JSON.parse(product.specifications)
					: product.specifications,
			images,
		};
	}
}

export default new ProductService();
