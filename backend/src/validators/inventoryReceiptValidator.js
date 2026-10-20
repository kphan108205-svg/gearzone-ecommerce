import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createInventoryReceiptValidator = [
	body("supplier_id").isInt({ min: 1 }),

	body("note").optional({ values: "falsy" }).trim().isLength({ max: 1000 }),

	body("items").isArray({ min: 1 }),
	body("items.*.product_id").isInt({ min: 1 }),
	body("items.*.quantity").isInt({ min: 1 }),
	body("items.*.import_price").isFloat({ min: 0 }),

	validate,
];

export const inventoryReceiptIdValidator = [
	param("id").isInt({ min: 1 }),
	validate,
];
