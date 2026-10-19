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

export const updateOrderStatusAdmin = async (req, res) => {
	const { id } = req.params;
	const staffId = req.staff.id;
	const { status } = req.body;

	const result = await OrderService.updateOrderStatusForAdmin(
		id,
		staffId,
		status,
	);

	return ApiResponse.send(
		res,
		"Cập nhật trạng thái đơn hàng thành công!",
		200,
		{
			order: result,
		},
	);
};

export const cancelOrder = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;

	await OrderService.cancelOrder(id, userId);

	return ApiResponse.send(res, "Hủy đơn hàng thành công!", 200);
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

export const getAllOrdersAdmin = async (req, res) => {
	const { page, limit, status, payment_method_id, search, sort } = req.query;

	const result = await OrderService.getAllOrdersForAdmin({
		page,
		limit,
		status,
		payment_method_id,
		search,
		sort,
	});

	return ApiResponse.send(
		res,
		"Lấy danh sách đơn hàng quản trị thành công!",
		200,
		result,
	);
};

export const getOrderByIdAdmin = async (req, res) => {
	const { id } = req.params;

	const result = await OrderService.getOrderByIdForAdmin(id);

	return ApiResponse.send(
		res,
		"Lấy thông tin chi tiết đơn hàng thành công!",
		200,
		{
			order: result,
		},
	);
};
