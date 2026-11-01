import pool from "../config/database.js";

class DashboardService {
	async getDashboardStats({ period = "7days" } = {}) {
		let startDate = null;
		const now = new Date();

		if (period === "today") {
			startDate = new Date(
				now.getFullYear(),
				now.getMonth(),
				now.getDate(),
				0,
				0,
				0,
			);
		} else if (period === "7days") {
			startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		} else if (period === "30days") {
			startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
		} else if (period === "this_month") {
			startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
		}

		let orderWhere = "";
		const orderParams = [];
		if (startDate) {
			orderWhere = "WHERE order_date >= ?";
			orderParams.push(startDate);
		}

		const [[orderKpi]] = await pool.execute(
			`
				SELECT 
					COUNT(id) AS total_orders,
					COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
					COALESCE(SUM(CASE WHEN status = 'delivered' THEN total_amount ELSE 0 END), 0) AS delivered_revenue,
					COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_orders,
					COUNT(CASE WHEN status = 'processing' THEN 1 END) AS processing_orders,
					COUNT(CASE WHEN status = 'shipping' THEN 1 END) AS shipping_orders,
					COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered_orders,
					COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled_orders
				FROM orders
				${orderWhere}
			`,
			orderParams,
		);

		const [[customerKpi]] = await pool.execute(
			`
				SELECT 
					COUNT(id) AS total_customers,
					COUNT(CASE WHEN status = 1 THEN 1 END) AS active_customers,
					COUNT(CASE WHEN created_at >= ? THEN 1 END) AS new_customers
				FROM users
			`,
			[startDate || new Date(0)],
		);

		const [[productKpi]] = await pool.execute(
			`
				SELECT 
					COUNT(id) AS total_products,
					COALESCE(SUM(stock_quantity), 0) AS total_stock,
					COUNT(CASE WHEN stock_quantity <= 10 THEN 1 END) AS low_stock_count,
					COUNT(CASE WHEN stock_quantity = 0 THEN 1 END) AS out_of_stock_count
				FROM products
				WHERE status = 1
			`,
		);

		//* Biểu đồ tổng doanh thu theo ngày (14 ngày gần nhất)
		const [dayRows] = await pool.execute(
			`
				SELECT 
					DATE_FORMAT(order_date, '%d/%m') AS label,
					DATE_FORMAT(order_date, '%Y-%m-%d') AS date,
					COUNT(id) AS order_count,
					COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS revenue
				FROM orders
				WHERE order_date >= DATE_SUB(NOW(), INTERVAL 14 DAY)
				GROUP BY DATE_FORMAT(order_date, '%Y-%m-%d'), label
				ORDER BY date ASC
			`,
		);

		//* Biểu đồ tổng doanh thu theo tuần (8 tuần gần nhất)
		const [weekRows] = await pool.execute(
			`
				SELECT 
					CONCAT('Tuần ', WEEK(order_date, 1)) AS label,
					YEARWEEK(order_date, 1) AS yw,
					COUNT(id) AS order_count,
					COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS revenue
				FROM orders
				WHERE order_date >= DATE_SUB(NOW(), INTERVAL 8 WEEK)
				GROUP BY yw, label
				ORDER BY yw ASC
			`,
		);

		//* Biểu đồ tổng doanh thu theo tháng (12 tháng gần nhất)
		const [monthRows] = await pool.execute(
			`
				SELECT 
					DATE_FORMAT(order_date, 'T%m/%y') AS label,
					DATE_FORMAT(order_date, '%Y-%m') AS ym,
					COUNT(id) AS order_count,
					COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS revenue
				FROM orders
				WHERE order_date >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
				GROUP BY ym, label
				ORDER BY ym ASC
			`,
		);

		//* Helper function lấy top doanh thu theo sản phẩm
		const fetchProductRevenueByDays = async (intervalDays) => {
			const [rows] = await pool.execute(
				`
					SELECT 
						p.id,
						p.name,
						p.price,
						c.name AS category_name,
						COALESCE(SUM(oi.quantity), 0) AS total_sold,
						COALESCE(SUM(oi.quantity * oi.price), 0) AS revenue
					FROM order_items oi
					JOIN orders o ON oi.order_id = o.id
					JOIN products p ON oi.product_id = p.id
					LEFT JOIN categories c ON p.category_id = c.id
					WHERE o.status != 'cancelled' AND o.order_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
					GROUP BY p.id
					ORDER BY revenue DESC
					LIMIT 5
				`,
				[intervalDays],
			);

			const totalRev =
				rows.reduce((sum, r) => sum + Number(r.revenue || 0), 0) || 1;
			return rows.map((r) => ({
				id: r.id,
				name: r.name,
				price: Number(r.price || 0),
				category_name: r.category_name,
				total_sold: Number(r.total_sold || 0),
				revenue: Number(r.revenue || 0),
				percent: Math.min(
					100,
					Math.round((Number(r.revenue || 0) / totalRev) * 100),
				),
			}));
		};

		const prodRevDay = await fetchProductRevenueByDays(7);
		const prodRevWeek = await fetchProductRevenueByDays(30);
		const prodRevMonth = await fetchProductRevenueByDays(180);

		//* Top 5 sản phẩm bán chạy nhất tổng thể
		const [topProducts] = await pool.execute(
			`
				SELECT 
					p.id,
					p.name,
					p.slug,
					p.price,
					p.stock_quantity,
					c.name AS category_name,
					(
						SELECT image_url 
						FROM product_images 
						WHERE product_id = p.id 
						ORDER BY is_primary DESC, id ASC 
						LIMIT 1
					) AS thumbnail,
					COALESCE(SUM(oi.quantity), 0) AS total_sold,
					COALESCE(SUM(oi.quantity * oi.price), 0) AS revenue
				FROM order_items oi
				JOIN orders o ON oi.order_id = o.id
				JOIN products p ON oi.product_id = p.id
				LEFT JOIN categories c ON p.category_id = c.id
				WHERE o.status != 'cancelled'
				GROUP BY p.id
				ORDER BY total_sold DESC
				LIMIT 5
			`,
		);

		//* Sản phẩm sắp hết hàng (tồn kho <= 10)
		const [lowStockProducts] = await pool.execute(
			`
				SELECT 
					p.id,
					p.name,
					p.slug,
					p.price,
					p.stock_quantity,
					c.name AS category_name,
					(
						SELECT image_url 
						FROM product_images 
						WHERE product_id = p.id 
						ORDER BY is_primary DESC, id ASC 
						LIMIT 1
					) AS thumbnail
				FROM products p
				LEFT JOIN categories c ON p.category_id = c.id
				WHERE p.status = 1 AND p.stock_quantity <= 10
				ORDER BY p.stock_quantity ASC
				LIMIT 5
			`,
		);

		//* 5 Đơn hàng gần đây nhất
		const [recentOrders] = await pool.execute(
			`
				SELECT 
					o.id,
					o.total_amount,
					o.status,
					o.order_date,
					u.name AS customer_name,
					u.email AS customer_email
				FROM orders o
				LEFT JOIN users u ON o.user_id = u.id
				ORDER BY o.id DESC
				LIMIT 5
			`,
		);

		return {
			period,
			kpi: {
				total_revenue: Number(orderKpi?.total_revenue || 0),
				delivered_revenue: Number(orderKpi?.delivered_revenue || 0),
				total_orders: Number(orderKpi?.total_orders || 0),
				pending_orders: Number(orderKpi?.pending_orders || 0),
				processing_orders: Number(orderKpi?.processing_orders || 0),
				shipping_orders: Number(orderKpi?.shipping_orders || 0),
				delivered_orders: Number(orderKpi?.delivered_orders || 0),
				cancelled_orders: Number(orderKpi?.cancelled_orders || 0),
				total_customers: Number(customerKpi?.total_customers || 0),
				active_customers: Number(customerKpi?.active_customers || 0),
				new_customers: Number(customerKpi?.new_customers || 0),
				total_products: Number(productKpi?.total_products || 0),
				total_stock: Number(productKpi?.total_stock || 0),
				low_stock_count: Number(productKpi?.low_stock_count || 0),
				out_of_stock_count: Number(productKpi?.out_of_stock_count || 0),
			},
			revenue_by_period: {
				day: dayRows.map((r) => ({
					label: r.label,
					date: r.date,
					order_count: Number(r.order_count || 0),
					revenue: Number(r.revenue || 0),
				})),
				week: weekRows.map((r) => ({
					label: r.label,
					yw: r.yw,
					order_count: Number(r.order_count || 0),
					revenue: Number(r.revenue || 0),
				})),
				month: monthRows.map((r) => ({
					label: r.label,
					ym: r.ym,
					order_count: Number(r.order_count || 0),
					revenue: Number(r.revenue || 0),
				})),
			},
			product_revenue_by_period: {
				day: prodRevDay,
				week: prodRevWeek,
				month: prodRevMonth,
			},
			chart: dayRows.map((r) => ({
				date: r.date,
				label: r.label,
				order_count: Number(r.order_count || 0),
				revenue: Number(r.revenue || 0),
			})),
			top_products: topProducts.map((p) => ({
				...p,
				price: Number(p.price || 0),
				stock_quantity: Number(p.stock_quantity || 0),
				total_sold: Number(p.total_sold || 0),
				revenue: Number(p.revenue || 0),
			})),
			low_stock_products: lowStockProducts.map((p) => ({
				...p,
				price: Number(p.price || 0),
				stock_quantity: Number(p.stock_quantity || 0),
			})),
			recent_orders: recentOrders.map((o) => ({
				...o,
				total_amount: Number(o.total_amount || 0),
			})),
		};
	}
}

export default new DashboardService();
