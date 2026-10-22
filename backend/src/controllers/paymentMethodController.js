import PaymentMethodService from "../services/paymentMethodService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const getPaymentMethods = async (req, res) => {
	const result = await PaymentMethodService.getActivePaymentMethods();

	return ApiResponse.send(
		res,
		"Lấy danh sách phương thức thanh toán thành công!",
		200,
		{
			paymentMethods: result,
		},
	);
};

export const getAllPaymentMethodsAdmin = async (req, res) => {
	const result = await PaymentMethodService.getAllPaymentMethods();

	return ApiResponse.send(
		res,
		"Lấy danh sách phương thức thanh toán thành công!",
		200,
		{
			paymentMethods: result,
		},
	);
};
