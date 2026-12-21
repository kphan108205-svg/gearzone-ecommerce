import { getIO } from "../socket/index.js";
import NotificationService from "./notificationService.js";
import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import CouponService from "./couponService.js";
import PayosService from "./payosService.js";
import AIService from "./aiService.js";

class OrderService {
	async createOrder(
		userId,
		{ payment_method_id, shipping_address, items, coupon_code },
	) {
		//* Kiểm tra phương thức thanh toán hợp lệ và còn active
		const [[paymentMethod]] = await pool.execute(
			"SELECT id, name FROM payment_methods WHERE id = ? AND status = 1",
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
				name: product.name,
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
				userId,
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

			//* Trừ tồn kho trước để giữ X-Lock độc quyền, tránh Deadlock foreign key
			for (const item of orderItems) {
				const [stockUpdate] = await connection.execute(
					"UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?",
					[item.quantity, item.product_id, item.quantity],
				);

				if (stockUpdate.affectedRows === 0) {
					throw new AppError(
						`Sản phẩm "${item.name}" vừa hết hàng hoặc không đủ số lượng trong kho!`,
						400,
					);
				}

				await connection.execute(
					"INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
					[orderId, item.product_id, item.quantity, item.price],
				);
			}

			//* Nếu đơn hàng có áp mã giảm giá -> tăng used_count lên 1 có kiểm tra giới hạn lượt dùng
			if (couponId) {
				const [couponUpdate] = await connection.execute(
					"UPDATE coupons SET used_count = used_count + 1 WHERE id = ? AND (usage_limit = 0 OR used_count < usage_limit)",
					[couponId],
				);

				if (couponUpdate.affectedRows === 0) {
					throw new AppError("Mã giảm giá vừa hết lượt sử dụng!", 400);
				}
			}

			//* Nếu phương thức thanh toán là chuyển khoản
			let payosData = null;

			if (Number(payment_method_id) === 2) {
				const orderCode = Number(
					String(Date.now()).slice(-6) + String(orderId),
				);

				const payosRes = await PayosService.createPaymentLink({
					orderId,
					orderCode,
					amount: totalAmount,
					items: orderItems,
				});

				await connection.execute(
					"UPDATE orders SET payos_order_code = ?, payos_payment_link_id = ?, payos_qr_code = ?, payos_account_number = ? WHERE id = ?",
					[
						orderCode,
						payosRes.paymentLinkId,
						payosRes.qrCode,
						payosRes.accountNumber,
						orderId,
					],
				);

				payosData = {
					checkoutUrl: payosRes.checkoutUrl,
					qrCode: payosRes.qrCode,
					accountNumber: payosRes.accountNumber,
					accountName: payosRes.accountName,
					bin: payosRes.bin,
					amount: payosRes.amount,
					description: payosRes.description,
					orderCode: payosRes.orderCode,
				};
			}

			await connection.commit();
			AIService.invalidateCache();

			try {
				await NotificationService.createNotification({
					targetType: "admin",
					title: "Đơn hàng mới #" + orderId,
					content:
						"Khách hàng vừa đặt đơn hàng #" +
						orderId +
						" trị giá " +
						Number(totalAmount).toLocaleString("vi-VN") +
						"đ.",
					type: "order_created",
					link: "/admin/orders",
				});

				await NotificationService.createNotification({
					userId,
					targetType: "user",
					title: "Đặt hàng thành công #" + orderId,
					content:
						"Đơn hàng #" +
						orderId +
						" trị giá " +
						Number(totalAmount).toLocaleString("vi-VN") +
						"đ đã được tiếp nhận và đang chờ xử lý.",
					type: "order_created",
					link: "/orders",
				});

				for (const item of orderItems) {
					const [[prod]] = await pool.execute(
						"SELECT name, stock_quantity FROM products WHERE id = ?",
						[item.product_id],
					);
					if (prod && prod.stock_quantity <= 10) {
						NotificationService.createNotification({
							targetType: "admin",
							title: "Cảnh báo tồn kho thấp",
							content:
								'Sản phẩm "' +
								prod.name +
								'" hiện chỉ còn ' +
								prod.stock_quantity +
								" sản phẩm trong kho!",
							type: "low_stock",
							link: "/admin/inventory",
						}).catch(() => {});
					}
				}
			} catch (notifErr) {
				console.error("[Notification Error on createOrder]:", notifErr.message);
			}

			try {
				const io = getIO();
				io.to("staff_room").emit("admin_order_created", {
					orderId,
					totalAmount,
					createdAt: new Date(),
				});
			} catch (socketErr) {
				console.warn("[Socket admin_order_created]:", socketErr.message);
			}

			return {
				id: orderId,
				coupon_id: couponId,
				discount_amount: discountAmount,
				total_amount: totalAmount,
				shipping_address,
				status: "pending",
				payment_status: "unpaid",
				payment_method_id,
				payment_method_name: paymentMethod.name,
				payos: payosData,
				items: orderItems,
			};
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async updateOrderStatusForAdmin(id, staffId, newStatus) {
		const validStatuses = [
			"pending",
			"processing",
			"shipping",
			"delivered",
			"cancelled",
		];

		if (!validStatuses.includes(newStatus)) {
			throw new AppError("Trạng thái đơn hàng không hợp lệ!", 400);
		}

		const [[order]] = await pool.execute(
			`
				SELECT 
					o.id, 
					o.user_id, 
					o.coupon_id, 
					o.status, 
					o.payment_status, 
					o.payment_method_id, 
					pm.name AS payment_method_name
				FROM orders o
				LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
				WHERE o.id = ?
			`,
			[id],
		);

		if (!order) {
			throw new AppError("Không tìm thấy đơn hàng!", 404);
		}

		if (order.status === "cancelled") {
			throw new AppError(
				"Đơn hàng này đã bị hủy trước đó, không thể thay đổi trạng thái!",
				400,
			);
		}

		if (order.status === "delivered" && newStatus !== "delivered") {
			throw new AppError(
				"Đơn hàng đã được giao thành công, không thể chuyển đổi trạng thái!",
				400,
			);
		}

		if (order.status === newStatus) {
			return this.getOrderByIdForAdmin(id);
		}

		const isOnlinePayment = Number(order.payment_method_id) === 2;

		if (
			isOnlinePayment &&
			order.payment_status !== "paid" &&
			newStatus !== "cancelled"
		) {
			throw new AppError(
				"Đơn hàng thanh toán trực tuyến chưa hoàn tất thanh toán!",
				400,
			);
		}

		const isCodDelivered =
			newStatus === "delivered" &&
			(Number(order.payment_method_id) === 1 ||
				order.payment_method_name === "COD");

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			if (newStatus === "cancelled") {
				const [items] = await connection.execute(
					"SELECT product_id, quantity FROM order_items WHERE order_id = ?",
					[id],
				);

				for (const item of items) {
					await connection.execute(
						"UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?",
						[item.quantity, item.product_id],
					);
				}

				if (order.coupon_id) {
					await connection.execute(
						"UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE id = ?",
						[order.coupon_id],
					);
				}
			}

			const deliveryDateSql =
				newStatus === "delivered" ? ", delivery_date = NOW()" : "";

			const paymentStatusSql = isCodDelivered
				? ", payment_status = 'paid'"
				: "";

			await connection.execute(
				`
					UPDATE orders 
					SET status = ?, 
						processed_by = ?, 
						processed_at = NOW()
						${deliveryDateSql}
						${paymentStatusSql}
					WHERE id = ?
				`,
				[newStatus, staffId, id],
			);

			await connection.commit();
			AIService.invalidateCache();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}

		const statusMap = {
			pending: "Chờ xử lý",
			processing: "Đang xử lý / Đóng gói",
			shipping: "Đang vận chuyển",
			delivered: "Giao hàng thành công",
			cancelled: "Đã hủy đơn hàng",
		};
		const statusText = statusMap[newStatus] || newStatus;

		try {
			await NotificationService.createNotification({
				userId: order.user_id,
				targetType: "user",
				title: "Cập nhật đơn hàng #" + id,
				content:
					"Đơn hàng #" +
					id +
					' của bạn đã chuyển sang trạng thái: "' +
					statusText +
					'".',
				type: "order_status",
				link: "/orders",
			});
		} catch (notifErr) {
			console.error(
				"[Notification Error on updateOrderStatus]:",
				notifErr.message,
			);
		}

		try {
			const io = getIO();
			const finalPaymentStatus = isCodDelivered ? "paid" : order.payment_status;

			io.to("user_" + order.user_id).emit("order_status_updated", {
				orderId: Number(id),
				status: newStatus,
				paymentStatus: finalPaymentStatus,
				updatedAt: new Date(),
			});
			io.to("staff_room").emit("admin_order_updated", {
				orderId: Number(id),
				status: newStatus,
				paymentStatus: finalPaymentStatus,
				updatedAt: new Date(),
			});
		} catch (socketErr) {
			console.warn("[Socket order_status_updated]:", socketErr.message);
		}

		return this.getOrderByIdForAdmin(id);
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
			AIService.invalidateCache();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}

		try {
			await NotificationService.createNotification({
				targetType: "admin",
				title: "Đơn hàng #" + id + " đã bị hủy",
				content: "Khách hàng đã hủy đơn hàng #" + id + ".",
				type: "order_status",
				link: "/admin/orders",
			});
		} catch (notifErr) {
			console.error("[Notification Error on cancelOrder]:", notifErr.message);
		}

		try {
			const io = getIO();
			io.to("user_" + userId).emit("order_status_updated", {
				orderId: Number(id),
				status: "cancelled",
				updatedAt: new Date(),
			});
			io.to("staff_room").emit("admin_order_updated", {
				orderId: Number(id),
				status: "cancelled",
				updatedAt: new Date(),
			});
		} catch (socketErr) {
			console.warn("[Socket cancelOrder]:", socketErr.message);
		}

		return true;
	}

	async getOrders(userId) {
		const [orders] = await pool.execute(
			`
				SELECT 
					o.id,
					o.payment_method_id,
					pm.name AS payment_method_name,
					pm.description AS payment_method_desc,
					o.total_amount,
					o.discount_amount,
					o.shipping_fee,
					o.shipping_address,
					o.status,
					o.payment_status,
					o.payos_order_code,
					o.payos_payment_link_id,
					o.order_date,
					o.created_at
				FROM orders o
				LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
				WHERE o.user_id = ?
				ORDER BY o.created_at DESC
			`,
			[userId],
		);

		if (orders.length === 0) {
			return [];
		}

		const orderIds = orders.map((o) => o.id);
		const placeholders = orderIds.map(() => "?").join(",");

		const [items] = await pool.execute(
			`
				SELECT 
					oi.order_id,
					oi.product_id,
					p.name,
					p.slug,
					b.name AS brand_name,
					oi.quantity,
					oi.price,
					COALESCE(
						(SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1),
						(SELECT image_url FROM product_images WHERE product_id = p.id LIMIT 1),
						''
					) AS image_url
				FROM order_items oi
				JOIN products p ON oi.product_id = p.id
				LEFT JOIN brands b ON p.brand_id = b.id
				WHERE oi.order_id IN (${placeholders})
			`,
			orderIds,
		);

		const itemsByOrderId = {};
		for (const item of items) {
			if (!itemsByOrderId[item.order_id]) {
				itemsByOrderId[item.order_id] = [];
			}
			itemsByOrderId[item.order_id].push(item);
		}

		return orders.map((order) => ({
			...order,
			items: itemsByOrderId[order.id] || [],
		}));
	}

	async getOrderById(id, userId) {
		const [[order]] = await pool.execute(
			`
				SELECT 
					o.id,
					o.payment_method_id,
					pm.name AS payment_method_name,
					pm.description AS payment_method_desc,
					o.total_amount,
					o.discount_amount,
					o.shipping_fee,
					o.shipping_address,
					o.status,
					o.payment_status,
					o.payos_order_code,
					o.payos_payment_link_id,
					o.order_date,
					o.created_at
				FROM orders o
				LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
				WHERE o.id = ? AND o.user_id = ?
			`,
			[id, userId],
		);

		if (!order) {
			throw new AppError("Không tìm thấy đơn hàng!", 404);
		}

		const [items] = await pool.execute(
			`
				SELECT 
					oi.product_id,
					p.name,
					p.slug,
					b.name AS brand_name,
					oi.quantity,
					oi.price,
					COALESCE(
						(SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1),
						(SELECT image_url FROM product_images WHERE product_id = p.id LIMIT 1),
						''
					) AS image_url
				FROM order_items oi
				JOIN products p ON oi.product_id = p.id
				LEFT JOIN brands b ON p.brand_id = b.id
				WHERE oi.order_id = ?
			`,
			[id],
		);

		return {
			...order,
			items,
		};
	}

	async getAllOrdersForAdmin({
		page = 1,
		limit = 10,
		status = "all",
		payment_method_id = "all",
		search = "",
		sort = "newest",
	} = {}) {
		const pageNum = Math.max(1, Number(page) || 1);
		const limitNum = Math.max(1, Number(limit) || 10);
		const offset = (pageNum - 1) * limitNum;

		const whereClauses = [];
		const params = [];

		if (status && status !== "all") {
			whereClauses.push("o.status = ?");
			params.push(status);
		}

		if (payment_method_id && payment_method_id !== "all") {
			whereClauses.push("o.payment_method_id = ?");
			params.push(Number(payment_method_id));
		}

		if (search && search.trim()) {
			const cleanKeyword = search.trim().replace(/^#?GZ/i, "");
			const exactId = Number(cleanKeyword);

			if (!isNaN(exactId) && exactId > 0) {
				whereClauses.push(
					"(o.id = ? OR u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR o.shipping_address LIKE ?)",
				);
				params.push(
					exactId,
					`%${search.trim()}%`,
					`%${search.trim()}%`,
					`%${search.trim()}%`,
					`%${search.trim()}%`,
				);
			} else {
				whereClauses.push(
					"(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR o.shipping_address LIKE ?)",
				);
				params.push(
					`%${search.trim()}%`,
					`%${search.trim()}%`,
					`%${search.trim()}%`,
					`%${search.trim()}%`,
				);
			}
		}

		const whereSql =
			whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

		let orderSql = "ORDER BY o.created_at DESC";
		if (sort === "oldest") orderSql = "ORDER BY o.created_at ASC";
		else if (sort === "total_desc") orderSql = "ORDER BY o.total_amount DESC";
		else if (sort === "total_asc") orderSql = "ORDER BY o.total_amount ASC";

		const [[countResult]] = await pool.execute(
			`
				SELECT COUNT(*) AS total
				FROM orders o
				JOIN users u ON o.user_id = u.id
				LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
				${whereSql}
			`,
			params,
		);
		const total = countResult ? countResult.total : 0;
		const totalPages = Math.ceil(total / limitNum) || 1;

		const querySql = `
			SELECT 
				o.id,
				o.user_id,
				u.name AS customer_name,
				u.email AS customer_email,
				u.phone AS customer_phone,
				o.coupon_id,
				c.code AS coupon_code,
				o.payment_method_id,
				pm.name AS payment_method_name,
				o.processed_by,
				s.full_name AS processor_name,
				o.total_amount,
				o.discount_amount,
				o.shipping_fee,
				o.shipping_address,
				o.order_date,
				o.delivery_date,
				o.processed_at,
				o.status,
				o.payment_status,
				o.payos_order_code,
				o.payos_payment_link_id,
				o.created_at,
				o.updated_at,
				(SELECT COUNT(*) FROM order_items WHERE order_id = o.id) AS total_items
			FROM orders o
			JOIN users u ON o.user_id = u.id
			LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
			LEFT JOIN coupons c ON o.coupon_id = c.id
			LEFT JOIN staffs s ON o.processed_by = s.id
			${whereSql}
			${orderSql}
			LIMIT ? OFFSET ?
		`;

		const [orders] = await pool.execute(querySql, [
			...params,
			String(limitNum),
			String(offset),
		]);

		const [statusRows] = await pool.execute(`
			SELECT status, COUNT(*) AS count
			FROM orders
			GROUP BY status
		`);

		const statusCounts = {
			all: 0,
			pending: 0,
			processing: 0,
			shipping: 0,
			delivered: 0,
			cancelled: 0,
		};

		statusRows.forEach((row) => {
			if (statusCounts[row.status] !== undefined) {
				statusCounts[row.status] = Number(row.count);
			}
			statusCounts.all += Number(row.count);
		});

		const [paymentMethods] = await pool.execute(
			"SELECT id, name FROM payment_methods WHERE status = 1",
		);

		return {
			orders,
			pagination: {
				total,
				totalPages,
				currentPage: pageNum,
				limit: limitNum,
			},
			statusCounts,
			paymentMethods,
		};
	}

	async getOrderByIdForAdmin(id) {
		const [[order]] = await pool.execute(
			`
				SELECT 
					o.id,
					o.user_id,
					u.name AS customer_name,
					u.email AS customer_email,
					u.phone AS customer_phone,
					o.coupon_id,
					c.code AS coupon_code,
					c.discount_type,
					c.discount_value,
					o.payment_method_id,
					pm.name AS payment_method_name,
					pm.description AS payment_method_desc,
					o.processed_by,
					s.full_name AS processor_name,
					o.total_amount,
					o.discount_amount,
					o.shipping_fee,
					o.shipping_address,
					o.order_date,
					o.delivery_date,
					o.processed_at,
					o.status,
					o.payment_status,
					o.payos_order_code,
					o.payos_payment_link_id,
					o.created_at,
					o.updated_at
				FROM orders o
				JOIN users u ON o.user_id = u.id
				LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
				LEFT JOIN coupons c ON o.coupon_id = c.id
				LEFT JOIN staffs s ON o.processed_by = s.id
				WHERE o.id = ?
			`,
			[id],
		);

		if (!order) {
			throw new AppError("Không tìm thấy đơn hàng!", 404);
		}

		const [items] = await pool.execute(
			`
				SELECT 
					oi.id,
					oi.order_id,
					oi.product_id,
					p.name AS product_name,
					p.slug AS product_slug,
					p.stock_quantity AS current_stock,
					oi.quantity,
					oi.price,
					(oi.quantity * oi.price) AS subtotal,
					COALESCE(
						(SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = 1 LIMIT 1),
						(SELECT image_url FROM product_images WHERE product_id = p.id LIMIT 1),
						''
					) AS product_image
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
}

export default new OrderService();
