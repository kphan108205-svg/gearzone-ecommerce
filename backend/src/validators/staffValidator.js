import { param, body } from "express-validator";
import { validate } from "../middlewares/validate.js";

export const staffLoginValidator = [
	body("email")
		.isString()
		.withMessage("Email phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Email không được để trống!")
		.isEmail()
		.withMessage("Địa chỉ email không đúng định dạng!")
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password")
		.isString()
		.withMessage("Mật khẩu phải là chuỗi ký tự!")
		.notEmpty()
		.withMessage("Mật khẩu không được để trống!"),

	validate,
];

export const createStaffValidator = [
	body("role_id").isInt({ min: 1 }).withMessage("Vai trò không hợp lệ!"),

	body("full_name")
		.isString()
		.withMessage("Họ và tên phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Họ và tên không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Họ và tên phải từ 2 đến 100 ký tự!"),

	body("email")
		.isString()
		.withMessage("Email phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Email không được để trống!")
		.isEmail()
		.withMessage("Địa chỉ email không đúng định dạng!")
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password")
		.isString()
		.withMessage("Mật khẩu phải là chuỗi ký tự!")
		.notEmpty()
		.withMessage("Mật khẩu không được để trống!")
		.isLength({ min: 6 })
		.withMessage("Mật khẩu phải chứa ít nhất 6 ký tự!"),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("gender")
		.optional({ values: "falsy" })
		.isIn(["male", "female"])
		.withMessage("Giới tính phải là 'nam' hoặc 'nữ'!"),

	body("date_of_birth")
		.optional({ values: "falsy" })
		.isDate({ format: "YYYY-MM-DD" })
		.withMessage("Ngày sinh phải đúng định dạng YYYY-MM-DD!")
		.custom((val) => {
			const dob = new Date(val);
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			if (dob >= today) {
				throw new Error("Ngày sinh không được ở trong tương lai!");
			}
			return true;
		}),

	body("address")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Địa chỉ phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 255 })
		.withMessage("Địa chỉ tối đa 255 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateStaffValidator = [
	param("id").isInt({ min: 1 }).withMessage("Nhân viên không hợp lệ!"),

	body("role_id")
		.optional()
		.isInt({ min: 1 })
		.withMessage("Vai trò không hợp lệ!"),

	body("full_name")
		.optional()
		.isString()
		.withMessage("Họ và tên phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Họ và tên không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Họ và tên phải từ 2 đến 100 ký tự!"),

	body("password")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Mật khẩu phải là chuỗi ký tự!")
		.isLength({ min: 6 })
		.withMessage("Mật khẩu mới phải chứa ít nhất 6 ký tự!"),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("gender")
		.optional({ values: "falsy" })
		.isIn(["male", "female"])
		.withMessage("Giới tính phải là 'nam' hoặc 'nữ'!"),

	body("date_of_birth")
		.optional({ values: "falsy" })
		.isDate({ format: "YYYY-MM-DD" })
		.withMessage("Ngày sinh phải đúng định dạng YYYY-MM-DD!")
		.custom((val) => {
			const dob = new Date(val);
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			if (dob >= today) {
				throw new Error("Ngày sinh không được ở trong tương lai!");
			}
			return true;
		}),

	body("address")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Địa chỉ phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 255 })
		.withMessage("Địa chỉ tối đa 255 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const staffIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Nhân viên không hợp lệ!"),

	validate,
];
