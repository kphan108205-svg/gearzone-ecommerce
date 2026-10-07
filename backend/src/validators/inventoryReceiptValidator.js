import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createInventoryReceiptValidator = [
	body("supplier_id")
		.isInt({ min: 1 })
		.withMessage("Nhà cung cấp không hợp lệ!"),

	body("note")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Ghi chú phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 1000 })
		.withMessage("Ghi chú tối đa 1000 ký tự!"),

	body("items")
		.isArray({ min: 1 })
		.withMessage("Phiếu nhập kho phải có ít nhất một sản phẩm!"),

	body("items.*.product_id")
		.isInt({ min: 1 })
		.withMessage("Sản phẩm không hợp lệ!"),

	body("items.*.quantity")
		.isInt({ min: 1 })
		.withMessage("Số lượng nhập phải là số nguyên lớn hơn 0!"),

	body("items.*.import_price")
		.isFloat({ min: 0 })
		.withMessage("Giá nhập phải là số lớn hơn hoặc bằng 0!"),

	validate,
];

export const inventoryReceiptIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Phiếu nhập kho không hợp lệ!"),

	validate,
];
