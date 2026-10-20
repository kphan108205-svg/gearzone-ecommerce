import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createCategoryValidator = [
	body("name").trim().notEmpty().isLength({ min: 2, max: 100 }),
	body("status").optional().isIn([0, 1]),
	validate,
];

export const updateCategoryValidator = [
	param("id").isInt({ min: 1 }),
	body("name").optional().trim().notEmpty().isLength({ min: 2, max: 100 }),
	body("status").optional().isIn([0, 1]),
	validate,
];

export const deleteCategoryValidator = [
	param("id").isInt({ min: 1 }),
	validate,
];
