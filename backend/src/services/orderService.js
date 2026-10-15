import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import CouponService from "./couponService.js";

class OrderService {
	async createOrder(
		userId,
		{ payment_method_id, shipping_address, items, coupon_code },
	) {
		//* Kiểm tra phương thức thanh toán hợp lệ và còn active
		const [[paymentMethod]] = await pool.execute(
			"SELECT id FROM payment_methods WHERE id = ? AND status = 1",
			[payment_method_id],
		);

		if (!paymentMethod) {
			throw new AppError("Phương thức thanh toán không hợp lệ!", 400);
		}

		//* Kiểm tra trùng sản phẩm trong items (cùng sản phẩm 2 lần)
		const productIds = items.map((item) => item.product_id);
		const uniqueIds = new Set(productIds);

		if (uniqueIds.size !== productIds.length) {
			throw new AppError("Đơn hàng có sản phẩm bị trùng lặp!", 400);
		}

		//* Với mỗi item, kiểm tra sản phẩm tồn tại và còn kinh doanh, số lượng tồn kho đủ
		const orderItems = [];
		let subtotal = 0;

		for (const item of items) {
			const [[product]] = await pool.execute(
				"SELECT id, name, price, stock_quantity FROM products WHERE id = ? AND status = 1",
				[item.product_id],
			);

			if (!product) {
				throw new AppError(`Sản phẩm ${item.product_id} không tồn tại!`, 404);
			}

			if (product.stock_quantity < item.quantity) {
				throw new AppError(
					`Sản phẩm ${product.name} không đủ số lượng trong kho`,
					400,
				);
			}

			orderItems.push({
				product_id: item.product_id,
				quantity: item.quantity,
				price: product.price,
			});

			subtotal += product.price * item.quantity;
		}

		//* Tính giảm giá
		let couponId = null;
		let discountAmount = 0;

		if (coupon_code) {
			const couponResult = await CouponService.applyCoupon(
				coupon_code,
				subtotal,
			);

			couponId = couponResult.coupon_id;
			discountAmount = couponResult.discount_amount;
		}

		//* Tính phí vận chuyển
		const shippingFee = subtotal >= 5000000 ? 0 : 40000;

		//* Tổng thanh toán cuối cung
		const totalAmount = subtotal - discountAmount + shippingFee;

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			//* Insert bảng orders
			const [orderResult] = await connection.execute(
				`
					INSERT INTO orders
					(user_id, coupon_id, payment_method_id, total_amount, discount_amount, shipping_fee, shipping_address, status)
					VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
				`,
				[
					userId,
					couponId,
					payment_method_id,
					totalAmount,
					discountAmount,
					shippingFee,
					shipping_address,
				],
			);

			const orderId = orderResult.insertId;

			//* Insert từng item vào order_items + trừ tồn kho
			for (const item of orderItems) {
				await connection.execute(
					"INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
					[orderId, item.product_id, item.quantity, item.price],
				);

				await connection.execute(
					"UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?",
					[item.quantity, item.product_id],
				);
			}

			//* Nếu đơn hàng có áp mã giảm giá -> tăng used_count lên 1
			if (couponId) {
				await connection.execute(
					"UPDATE coupons SET used_count = used_count + 1 WHERE id = ?",
					[couponId],
				);
			}

			await connection.commit();

			return {
				id: orderId,
				coupon_id: couponId,
				discount_amount: discountAmount,
				total_amount: totalAmount,
				shipping_address,
				status: "pending",
				items: orderItems,
			};
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async getOrders(userId) {
		const [orders] = await pool.execute(
			`
				SELECT id, total_amount, discount_amount, shipping_fee, shipping_address, status, order_date, created_at
				FROM orders
				WHERE user_id = ?
				ORDER BY created_at DESC
			`,
			[userId],
		);

		return orders;
	}

	async getOrderById(id, userId) {
		const [[order]] = await pool.execute(
			`
				SELECT id, payment_method_id, total_amount, discount_amount, shipping_fee, shipping_address, status, order_date, created_at
				FROM orders 
				WHERE id = ? AND user_id = ?
			`,
			[id, userId],
		);

		if (!order) {
			throw new AppError("Không tìm thấy đơn hàng!", 404);
		}

		const [items] = await pool.execute(
			`
				SELECT oi.product_id, p.name, p.slug, oi.quantity, oi.price
				FROM order_items oi
				JOIN products p ON oi.product_id = p.id
				WHERE oi.order_id = ?
			`,
			[id],
		);

		return {
			...order,
			items,
		};
	}

	async cancelOrder(id, userId) {
		const [[order]] = await pool.execute(
			`
				SELECT id, user_id, coupon_id, status
				FROM orders 
				WHERE id = ? AND user_id = ?
			`,
			[id, userId],
		);

		if (!order) {
			throw new AppError("Không tìm thấy đơn hàng!", 404);
		}

		if (order.status !== "pending") {
			throw new AppError("Không thể hủy đơn hàng!", 400);
		}

		const [items] = await pool.execute(
			"SELECT product_id, quantity FROM order_items WHERE order_id = ?",
			[id],
		);

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			//* Cập nhật trạng thái đơn hàng -> Cancelled
			await connection.execute(
				"UPDATE orders SET status = 'cancelled' WHERE id = ?",
				[id],
			);

			//* Hoàn lại sản phẩm tồn kho cho từng sản phẩm
			for (const item of items) {
				await connection.execute(
					"UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?",
					[item.quantity, item.product_id],
				);
			}

			//* Hoàn lại 1 lượt sử dụng cho mã giảm giá (nếu đơn có dùng mã giảm giá)
			if (order.coupon_id) {
				await connection.execute(
					"UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?",
					[order.coupon_id],
				);
			}

			await connection.commit();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}

		return true;
	}
}

export default new OrderService();
