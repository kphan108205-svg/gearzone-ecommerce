import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";
import { deleteFilesByUrls } from "../utils/fileUtils.js";
import AIService from "./aiService.js";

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
		const [[category]] = await pool.execute(
			"SELECT id FROM categories WHERE id = ? AND status = 1",
			[category_id],
		);

		if (!category) {
			throw new AppError("Danh mục không tồn tại hoặc đã bị ẩn!", 404);
		}

		const [[brand]] = await pool.execute(
			"SELECT id FROM brands WHERE id = ? AND status = 1",
			[brand_id],
		);

		if (!brand) {
			throw new AppError("Thương hiệu không tồn tại hoặc đã bị ẩn!", 404);
		}

		const slug = slugify(name);

		const [[product]] = await pool.execute(
			"SELECT id FROM products WHERE slug = ?",
			[slug],
		);

		if (product) {
			throw new AppError("Sản phẩm với tên này đã tồn tại!", 409);
		}

		if (Number(original_price) > 0 && Number(price) > Number(original_price)) {
			throw new AppError("Giá bán không được lớn hơn giá gốc!", 400);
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

			//* Thêm hình ảnh vào bảng product_images (Đảm bảo duy nhất 1 ảnh làm primary)
			let primaryIndex = images.findIndex(
				(img) => Number(img.is_primary) === 1,
			);
			if (primaryIndex === -1) {
				primaryIndex = 0;
			}

			for (let i = 0; i < images.length; i++) {
				const img = images[i];
				const isPrimary = i === primaryIndex ? 1 : 0;

				await connection.execute(
					"INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)",
					[productId, img.image_url, isPrimary],
				);
			}

			//* Nếu không có lỗi xảy ra trong quá trình -> commit
			await connection.commit();
			AIService.invalidateCache();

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
			images,
			status,
		},
	) {
		const [[product]] = await pool.execute(
			"SELECT * FROM products WHERE id = ?",
			[id],
		);

		if (!product) {
			throw new AppError("Không tìm thấy sản phẩm!", 404);
		}

		let updatedName = product.name;
		let updatedSlug = product.slug;

		if (name && name !== product.name) {
			updatedName = name;
			updatedSlug = slugify(name);

			const [[duplicate]] = await pool.execute(
				"SELECT id FROM products WHERE slug = ? AND id != ?",
				[updatedSlug, id],
			);

			if (duplicate) {
				throw new AppError("Tên sản phẩm này đã tồn tại!", 409);
			}
		}

		if (category_id && category_id !== product.category_id) {
			const [[category]] = await pool.execute(
				"SELECT id FROM categories WHERE id = ? AND status = 1",
				[category_id],
			);

			if (!category) {
				throw new AppError("Danh mục không tồn tại hoặc đã bị ẩn!", 404);
			}
		}

		if (brand_id && brand_id !== product.brand_id) {
			const [[brand]] = await pool.execute(
				"SELECT id FROM brands WHERE id = ? AND status = 1",
				[brand_id],
			);

			if (!brand) {
				throw new AppError("Thương hiệu không tồn tại hoặc đã bị ẩn!", 404);
			}
		}

		const updatedCategoryId =
			category_id !== undefined ? Number(category_id) : product.category_id;
		const updatedBrandId =
			brand_id !== undefined ? Number(brand_id) : product.brand_id;
		const updatedPrice = price !== undefined ? Number(price) : product.price;
		const updatedOriginalPrice =
			original_price !== undefined
				? Number(original_price)
				: product.original_price;
		const updatedStock =
			stock_quantity !== undefined
				? Number(stock_quantity)
				: product.stock_quantity;
		const updatedDesc = description ?? product.description;
		const updatedSpecs = specifications
			? JSON.stringify(specifications)
			: product.specifications;
		const updatedStatus =
			status !== undefined ? Number(status) : product.status;

		if (
			Number(updatedOriginalPrice) > 0 &&
			Number(updatedPrice) > Number(updatedOriginalPrice)
		) {
			throw new AppError("Giá bán không được lớn hơn giá gốc!", 400);
		}

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			await connection.execute(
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

			let removedImages = [];
			if (Array.isArray(images) && images.length > 0) {
				const [currentImages] = await connection.execute(
					"SELECT image_url FROM product_images WHERE product_id = ?",
					[id],
				);

				const newUrls = new Set(images.map((img) => img.image_url));
				removedImages = currentImages
					.map((row) => row.image_url)
					.filter((url) => url && !newUrls.has(url));

				await connection.execute(
					"DELETE FROM product_images WHERE product_id = ?",
					[id],
				);

				let primaryIndex = images.findIndex(
					(img) => Number(img.is_primary) === 1,
				);
				if (primaryIndex === -1) {
					primaryIndex = 0;
				}

				for (let i = 0; i < images.length; i++) {
					const img = images[i];
					const isPrimary = i === primaryIndex ? 1 : 0;

					await connection.execute(
						"INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)",
						[id, img.image_url, isPrimary],
					);
				}
			}

			await connection.commit();
			AIService.invalidateCache();

			if (removedImages.length > 0) {
				deleteFilesByUrls(removedImages).catch((err) =>
					console.error("Lỗi khi xóa file ảnh cũ sau khi cập nhật sản phẩm:", err),
				);
			}

			return {
				id: id,
				name: updatedName,
				slug: updatedSlug,
				price: updatedPrice,
				stock_quantity: updatedStock,
				status: updatedStatus,
			};
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async deleteProduct(id) {
		const [[product]] = await pool.execute(
			"SELECT id FROM products WHERE id = ?",
			[id],
		);

		if (!product) {
			throw new AppError("Không tìm thấy sản phẩm!", 404);
		}

		await pool.execute("UPDATE products SET status = 0 WHERE id = ?", [id]);
		AIService.invalidateCache();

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
		status,
		in_stock,
	}) {
		const offset = (Number(page) - 1) * Number(limit);

		const conditions = [];
		const params = [];

		if (status !== undefined && status !== "" && status !== "all") {
			conditions.push("p.status = ?");
			params.push(Number(status));
		} else if (status === undefined) {
			conditions.push("p.status = 1");
		}

		if (
			in_stock === true ||
			in_stock === "true" ||
			Number(in_stock) === 1
		) {
			conditions.push("p.stock_quantity > 0");
		}

		if (category_id) {
			conditions.push("p.category_id = ?");
			params.push(Number(category_id));
		}

		if (brand_id) {
			const brandIds = String(brand_id)
				.split(",")
				.map((id) => Number(id.trim()))
				.filter((id) => !isNaN(id) && id > 0);
			if (brandIds.length === 1) {
				conditions.push("p.brand_id = ?");
				params.push(brandIds[0]);
			} else if (brandIds.length > 1) {
				conditions.push(
					`p.brand_id IN (${brandIds.map(() => "?").join(", ")})`,
				);
				params.push(...brandIds);
			}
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

		if (sort === "flash_sale" || sort === "featured") {
			const [allRows] = await pool.query(
				`
					SELECT 
						p.id, p.category_id, p.brand_id, p.name, p.slug, p.original_price, p.price, p.stock_quantity,
						p.description, p.specifications, p.status, p.created_at,
						c.name AS category_name, c.slug AS category_slug,
						b.name AS brand_name, b.slug AS brand_slug,
						pi.image_url AS thumbnail
					FROM products p
					JOIN categories c ON p.category_id = c.id
					JOIN brands b ON p.brand_id = b.id
					LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
					${whereClause}
					ORDER BY p.id DESC
				`,
				params,
			);

			const parseSpecs = (prod) => {
				let specs = {};
				try {
					specs =
						typeof prod.specifications === "string"
							? JSON.parse(prod.specifications || "{}")
							: prod.specifications || {};
				} catch {
					specs = {};
				}
				return { ...prod, specifications: specs };
			};

			const pickFlashSale = (rows, targetCount = 4) => {
				const discounted = [...rows]
					.filter((p) => Number(p.original_price) > Number(p.price))
					.sort((a, b) => {
						const ratioA =
							(Number(a.original_price) - Number(a.price)) /
							Number(a.original_price);
						const ratioB =
							(Number(b.original_price) - Number(b.price)) /
							Number(b.original_price);
						return ratioB - ratioA || b.id - a.id;
					});

				const selected = [];
				const usedCategories = new Set();

				for (const item of discounted) {
					if (!usedCategories.has(item.category_id)) {
						usedCategories.add(item.category_id);
						selected.push(item);
						if (selected.length >= targetCount) break;
					}
				}

				if (selected.length < targetCount) {
					const selectedIds = new Set(selected.map((i) => i.id));
					for (const item of discounted) {
						if (!selectedIds.has(item.id)) {
							selected.push(item);
							if (selected.length >= targetCount) break;
						}
					}
				}

				return selected;
			};

			const targetLimit = Number(limit) || (sort === "flash_sale" ? 4 : 8);

			if (sort === "flash_sale") {
				const flashItems = pickFlashSale(allRows, targetLimit).map(parseSpecs);
				return {
					products: flashItems,
					pagination: {
						page: 1,
						limit: targetLimit,
						total: flashItems.length,
						totalPage: 1,
					},
				};
			}

			const flashIds = new Set(pickFlashSale(allRows, 4).map((p) => p.id));
			const candidates = allRows.filter((p) => !flashIds.has(p.id));

			const byCategory = new Map();
			for (const item of candidates) {
				if (!byCategory.has(item.category_id)) {
					byCategory.set(item.category_id, []);
				}
				byCategory.get(item.category_id).push(item);
			}

			const featuredItems = [];
			let round = 0;
			const priorityOrder = [1, 8, 4, 5, 3, 9, 6, 7, 2];
			const categoryQueues = Array.from(byCategory.entries())
				.sort((a, b) => {
					const idxA = priorityOrder.indexOf(Number(a[0]));
					const idxB = priorityOrder.indexOf(Number(b[0]));
					return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
				})
				.map((entry) => entry[1]);

			while (featuredItems.length < targetLimit && categoryQueues.length > 0) {
				let addedInRound = false;
				for (const queue of categoryQueues) {
					if (round < queue.length) {
						featuredItems.push(queue[round]);
						addedInRound = true;
						if (featuredItems.length >= targetLimit) break;
					}
				}
				if (!addedInRound) break;
				round++;
			}

			const parsedFeatured = featuredItems.map(parseSpecs);
			return {
				products: parsedFeatured,
				pagination: {
					page: 1,
					limit: targetLimit,
					total: parsedFeatured.length,
					totalPage: 1,
				},
			};
		}

		let orderByClause = "ORDER BY p.id DESC";
		if (sort === "price-asc" || sort === "price_asc") {
			orderByClause = "ORDER BY p.price ASC";
		} else if (sort === "price-desc" || sort === "price_desc") {
			orderByClause = "ORDER BY p.price DESC";
		} else if (sort === "oldest") {
			orderByClause = "ORDER BY p.id ASC";
		}

		const [products] = await pool.query(
			`
				SELECT 
					p.id, p.category_id, p.brand_id, p.name, p.slug, p.original_price, p.price, p.stock_quantity,
					p.description, p.specifications, p.status, p.created_at,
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
			`SELECT COUNT(p.id) AS total FROM products p ${whereClause}`,
			params,
		);

		const total = countResult[0].total;

		const parsedProducts = products.map((prod) => {
			let specs = {};
			try {
				specs =
					typeof prod.specifications === "string"
						? JSON.parse(prod.specifications || "{}")
						: prod.specifications || {};
			} catch {
				specs = {};
			}
			return {
				...prod,
				specifications: specs,
			};
		});

		return {
			products: parsedProducts,
			pagination: {
				page: Number(page),
				limit: Number(limit),
				total,
				totalPage: Math.ceil(total / Number(limit)),
			},
		};
	}

	async getProductBySlug(slug) {
		const [[product]] = await pool.execute(
			`
				SELECT 
					p.id, p.name, p.slug, p.original_price, p.price, p.stock_quantity, 
					p.description, p.specifications, p.status, p.created_at,
					c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
					b.id AS brand_id, b.name AS brand_name, b.slug AS brand_slug
				FROM products p
				JOIN categories c ON p.category_id = c.id
				JOIN brands b ON p.brand_id = b.id
				WHERE p.slug = ?
			`,
			[slug],
		);

		if (!product) {
			throw new AppError("Không tìm thấy sản phẩm", 404);
		}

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
