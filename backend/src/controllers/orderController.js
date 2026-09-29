import OrderService from "../services/orderService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createOrder = async (req, res) => {
	const userId = req.user.id;
	const { payment_method_id, shipping_address, items, coupon_code } = req.body;

	const result = await OrderService.createOrder(userId, {
		payment_method_id,
		shipping_address,
		items,
		coupon_code,
	});

	return ApiResponse.send(res, "Đặt hàng thành công!", 201, {
		order: result,
	});
};

export const getOrders = async (req, res) => {
	const userId = req.user.id;

	const result = await OrderService.getOrders(userId);

	return ApiResponse.send(res, "Lấy danh sách đơn hàng thành công!", 200, {
		orders: result,
	});
};

export const getOrderById = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;

	const result = await OrderService.getOrderById(id, userId);

	return ApiResponse.send(res, "Lấy chi tiết đơn hàng thành công!", 200, {
		order: result,
	});
};

export const cancelOrder = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;

	await OrderService.cancelOrder(id, userId);

	return ApiResponse.send(res, "Hủy đơn hàng thành công!", 200);
};
