import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createProductValidator = [
	body("category_id").isInt({ min: 1 }).withMessage("Danh mục không hợp lệ!"),

	body("brand_id").isInt({ min: 1 }).withMessage("Thương hiệu không hợp lệ!"),

	body("name")
		.isString()
		.withMessage("Tên sản phẩm phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên sản phẩm không được để trống!")
		.isLength({ min: 3, max: 255 })
		.withMessage("Tên sản phẩm phải từ 3 đến 255 ký tự!"),

	body("original_price")
		.optional()
		.isFloat({ min: 0 })
		.withMessage("Giá gốc phải là số lớn hơn hoặc bằng 0!"),

	body("price")
		.isFloat({ min: 0 })
		.withMessage("Giá bán phải là số lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			const origPrice = Number(req.body.original_price);
			if (origPrice > 0 && Number(value) > origPrice) {
				throw new Error("Giá bán không được lớn hơn giá gốc!");
			}
			return true;
		}),

	body("stock_quantity")
		.isInt({ min: 0 })
		.withMessage("Số lượng tồn kho phải là số nguyên không âm!"),

	body("description")
		.isString()
		.withMessage("Mô tả sản phẩm phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Mô tả sản phẩm không được để trống!"),

	body("specifications").custom((value) => {
		if (!value || typeof value !== "object" || Array.isArray(value)) {
			throw new Error("Thông số kỹ thuật không được để trống!");
		}

		if (Object.keys(value).length === 0) {
			throw new Error("Thông số kỹ thuật không hợp lệ!");
		}

		return true;
	}),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	body("images")
		.isArray({ min: 1 })
		.withMessage("Sản phẩm phải có ít nhất 1 hình ảnh!"),

	body("images.*.image_url")
		.isString()
		.withMessage("Đường dẫn ảnh phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Đường dẫn ảnh không được để trống!")
		.isURL({ require_tld: false })
		.withMessage("Đường dẫn ảnh không hợp lệ!"),

	body("images.*.is_primary")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateProductValidator = [
	param("id").isInt({ min: 1 }).withMessage("Sản phẩm không hợp lệ!"),

	body("category_id")
		.optional()
		.isInt({ min: 1 })
		.withMessage("Danh mục không hợp lệ!"),

	body("brand_id")
		.optional()
		.isInt({ min: 1 })
		.withMessage("Thương hiệu không hợp lệ!"),

	body("name")
		.optional()
		.isString()
		.withMessage("Tên sản phẩm phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên sản phẩm không được để trống!")
		.isLength({ min: 3, max: 255 })
		.withMessage("Tên sản phẩm phải từ 3 đến 255 ký tự!"),

	body("original_price")
		.optional()
		.isFloat({ min: 0 })
		.withMessage("Giá gốc phải là số lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			if (req.body.price !== undefined) {
				const sellPrice = Number(req.body.price);
				if (Number(value) > 0 && sellPrice > 0 && Number(value) < sellPrice) {
					throw new Error("Giá gốc phải lớn hơn hoặc bằng giá bán!");
				}
			}
			return true;
		}),

	body("price")
		.optional()
		.isFloat({ min: 0 })
		.withMessage("Giá bán phải là số lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			if (req.body.original_price !== undefined) {
				const origPrice = Number(req.body.original_price);
				if (origPrice > 0 && Number(value) > origPrice) {
					throw new Error("Giá bán không được lớn hơn giá gốc!");
				}
			}
			return true;
		}),

	body("stock_quantity")
		.optional()
		.isInt({ min: 0 })
		.withMessage("Số lượng tồn kho phải là số nguyên không âm!"),

	body("description")
		.optional()
		.isString()
		.withMessage("Mô tả sản phẩm phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Mô tả sản phẩm không được để trống!"),

	body("specifications")
		.optional()
		.custom((value) => {
			if (!value || typeof value !== "object" || Array.isArray(value)) {
				throw new Error("Thông số kỹ thuật không được để trống!");
			}

			if (Object.keys(value).length === 0) {
				throw new Error("Thông số kỹ thuật không hợp lệ!");
			}

			return true;
		}),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	body("images")
		.optional()
		.isArray({ min: 1 })
		.withMessage("Danh sách ảnh phải là mảng và có ít nhất 1 hình ảnh!"),

	body("images.*.image_url")
		.optional()
		.isString()
		.withMessage("Đường dẫn ảnh phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Đường dẫn ảnh không được để trống!")
		.isURL({ require_tld: false })
		.withMessage("Đường dẫn ảnh không hợp lệ!"),

	body("images.*.is_primary")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const deleteProductValidator = [
	param("id").isInt({ min: 1 }).withMessage("Sản phẩm không hợp lệ!"),

	validate,
];
