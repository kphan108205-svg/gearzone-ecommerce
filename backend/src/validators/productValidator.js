import { body } from "express-validator";
import { validate } from "../middlewares/validate.js";

export const createProductValidator = [
	body("category_id")
		.notEmpty()
		.withMessage("Vui lòng chọn danh mục!")
		.isInt({ min: 1 })
		.withMessage("ID danh mục không hợp lệ!"),

	body("brand_id")
		.notEmpty()
		.withMessage("Vui lòng chọn thương hiệu!")
		.isInt({ min: 1 })
		.withMessage("ID thương hiệu không hợp lệ!"),

	body("name")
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
		.notEmpty()
		.withMessage("Giá bán không được để trống!")
		.isFloat({ min: 0 })
		.withMessage("Giá bán phải là số lớn hơn hoặc bằng 0!"),

	body("stock_quantity")
		.notEmpty()
		.withMessage("Số lượng tồn kho không được để trống!")
		.isInt({ min: 0 })
		.withMessage("Số lượng tồn kho phải là số nguyên không âm!"),

	body("description")
		.notEmpty()
		.withMessage("Mô tả sản phẩm không được để trống!"),

	body("specifications")
		.exists({ checkNull: true })
		.withMessage("Thông số kỹ thuật không được để trống!")
		.isObject()
		.withMessage("Thông số kỹ thuật không hợp lệ!")
		.custom(value => Object.keys(value).length > 0)
		.withMessage("Thông số kỹ thuật không được rỗng!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái status phải là 0 hoặc 1!"),

	body("images")
		.isArray({ min: 1 })
		.withMessage("Sản phẩm phải có ít nhất 1 hình ảnh!"),

	body("images.*.image_url")
		.notEmpty()
		.withMessage("Đường dẫn ảnh không được để trống!")
		.isURL()
		.withMessage("Đường dẫn ảnh phải là URL hợp lệ!"),

	body("images.*.is_primary")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Giá trị phải là 0 hoặc 1!"),

	validate,
];

export const updateProductValidator = [
	body("category_id")
		.optional()
		.isInt({ min: 1 })
		.withMessage("ID danh mục không hợp lệ!"),

	body("brand_id")
		.optional()
		.isInt({ min: 1 })
		.withMessage("ID thương hiệu không hợp lệ!"),

	body("name")
		.optional()
		.trim()
		.isLength({ min: 3, max: 255 })
		.withMessage("Tên sản phẩm phải từ 3 đến 255 ký tự!"),

	body("original_price")
		.optional()
		.isFloat({ min: 0 })
		.withMessage("Giá gốc phải là số lớn hơn hoặc bằng 0!"),

	body("price")
		.optional()
		.isFloat({ min: 0 })
		.withMessage("Giá bán phải là số lớn hơn hoặc bằng 0!"),

	body("stock_quantity")
		.optional()
		.isInt({ min: 0 })
		.withMessage("Số lượng tồn kho phải là số nguyên không âm!"),

	body("description")
		.optional()
		.trim()
		.notEmpty()
		.withMessage("Mô tả sản phẩm không được để trống!"),

	body("specifications")
		.optional()
		.isObject()
		.withMessage("Thông số kỹ thuật không hợp lệ!")
		.custom(value => Object.keys(value).length > 0)
		.withMessage("Thông số kỹ thuật không được rỗng!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái status phải là 0 hoặc 1!"),

	validate,
];
