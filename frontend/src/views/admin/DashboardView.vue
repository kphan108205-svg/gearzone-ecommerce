<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	LayoutDashboard,
	DollarSign,
	ShoppingBag,
	Users,
	Boxes,
	AlertTriangle,
	TrendingUp,
	RotateCw,
	ChevronRight,
	PackagePlus,
	Eye,
	Loader2,
	PieChart,
	BarChart3,
} from "@lucide/vue";

const router = useRouter();
const toast = useToastStore();

const isLoading = ref(true);
const selectedPeriod = ref("7days");
const revenueViewMode = ref("day"); // 'day' | 'week' | 'month'
const productViewMode = ref("month"); // 'day' | 'week' | 'month'

const stats = ref({
	kpi: {
		total_revenue: 0,
		delivered_revenue: 0,
		total_orders: 0,
		pending_orders: 0,
		processing_orders: 0,
		shipping_orders: 0,
		delivered_orders: 0,
		cancelled_orders: 0,
		total_customers: 0,
		active_customers: 0,
		new_customers: 0,
		total_products: 0,
		total_stock: 0,
		low_stock_count: 0,
		out_of_stock_count: 0,
	},
	revenue_by_period: {
		day: [],
		week: [],
		month: [],
	},
	product_revenue_by_period: {
		day: [],
		week: [],
		month: [],
	},
	chart: [],
	top_products: [],
	low_stock_products: [],
	recent_orders: [],
});

const hoveredBar = ref(null);

const periods = [
	{ label: "Hôm nay", value: "today" },
	{ label: "7 ngày qua", value: "7days" },
	{ label: "30 ngày qua", value: "30days" },
	{ label: "Tháng này", value: "this_month" },
	{ label: "Tất cả", value: "all" },
];

const fetchDashboardStats = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/dashboard/stats", {
			params: { period: selectedPeriod.value },
		});
		stats.value = res.data || stats.value;
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const setPeriod = (period) => {
	selectedPeriod.value = period;
	fetchDashboardStats();
};

const currentRevenueData = computed(() => {
	const rev = stats.value.revenue_by_period;
	if (
		rev &&
		rev[revenueViewMode.value] &&
		rev[revenueViewMode.value].length > 0
	) {
		return rev[revenueViewMode.value];
	}
	return stats.value.chart || [];
});

const maxRevenue = computed(() => {
	const items = currentRevenueData.value;
	if (!items || items.length === 0) return 1;
	const max = Math.max(...items.map((c) => Number(c.revenue || 0)));
	return max > 0 ? max : 1;
});

const maxOrders = computed(() => {
	const items = currentRevenueData.value;
	if (!items || items.length === 0) return 1;
	const max = Math.max(...items.map((c) => Number(c.order_count || 0)));
	return max > 0 ? max : 1;
});

const trendlinePoints = computed(() => {
	const items = currentRevenueData.value;
	const count = items.length;
	if (count <= 1) return "";
	return items
		.map((item, idx) => {
			const step = 100 / (count - 1);
			const x = idx * step;
			const y = 80 - (Number(item.order_count || 0) / maxOrders.value) * 65;
			return `${x}% ${y}%`;
		})
		.join(", ");
});

const getTrendlineY = (orders) => {
	return 80 - (Number(orders || 0) / maxOrders.value) * 65;
};

const currentProductRevenueData = computed(() => {
	const prodRev = stats.value.product_revenue_by_period;
	if (
		prodRev &&
		prodRev[productViewMode.value] &&
		prodRev[productViewMode.value].length > 0
	) {
		return prodRev[productViewMode.value];
	}
	const top = stats.value.top_products || [];
	const total = top.reduce((sum, p) => sum + Number(p.revenue || 0), 0) || 1;
	return top.map((p) => ({
		...p,
		percent: Math.min(100, Math.round((Number(p.revenue || 0) / total) * 100)),
	}));
});

const totalProductGroupRevenue = computed(() => {
	const items = currentProductRevenueData.value;
	return items.reduce((sum, p) => sum + Number(p.revenue || 0), 0);
});

const orderStatusDistribution = computed(() => {
	const kpi = stats.value.kpi;
	const total = Number(kpi.total_orders) || 0;
	const safeTotal = total > 0 ? total : 1;

	const items = [
		{
			key: "delivered",
			label: "Đã giao",
			count: Number(kpi.delivered_orders) || 0,
			colorClass: "text-emerald-500",
			dotClass: "bg-emerald-500",
			textClass: "text-emerald-400",
		},
		{
			key: "shipping",
			label: "Đang giao",
			count: Number(kpi.shipping_orders) || 0,
			colorClass: "text-blue-500",
			dotClass: "bg-blue-500",
			textClass: "text-blue-400",
		},
		{
			key: "processing",
			label: "Đang xử lý",
			count: Number(kpi.processing_orders) || 0,
			colorClass: "text-amber-500",
			dotClass: "bg-amber-500",
			textClass: "text-amber-400",
		},
		{
			key: "pending",
			label: "Chờ duyệt",
			count: Number(kpi.pending_orders) || 0,
			colorClass: "text-purple-500",
			dotClass: "bg-purple-500",
			textClass: "text-purple-400",
		},
		{
			key: "cancelled",
			label: "Đã hủy",
			count: Number(kpi.cancelled_orders) || 0,
			colorClass: "text-rose-500",
			dotClass: "bg-rose-500",
			textClass: "text-rose-400",
		},
	];

	let accumulated = 0;
	return items.map((st) => {
		const percent = total > 0 ? Math.round((st.count / safeTotal) * 100) : 0;
		const offset = -accumulated;
		accumulated += percent;
		return {
			...st,
			percent,
			offset,
		};
	});
});

const formatPrice = (value) => {
	if (!value && value !== 0) return "0 ₫";
	return new Intl.NumberFormat("vi-VN", {
		style: "currency",
		currency: "VND",
	}).format(Number(value));
};

const formatDate = (dateString) => {
	if (!dateString) return "--";
	const d = new Date(dateString);
	if (isNaN(d.getTime())) return dateString;
	return d.toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
	});
};

const formatFullDate = (dateString) => {
	if (!dateString) return "--";
	const d = new Date(dateString);
	if (isNaN(d.getTime())) return "--";
	return d.toLocaleString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
};

const getOrderStatusClass = (status) => {
	switch (status) {
		case "delivered":
			return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
		case "shipping":
			return "bg-blue-500/10 text-blue-400 border-blue-500/30";
		case "processing":
			return "bg-amber-500/10 text-amber-400 border-amber-500/30";
		case "cancelled":
			return "bg-rose-500/10 text-rose-400 border-rose-500/30";
		default:
			return "bg-purple-500/10 text-purple-400 border-purple-500/30";
	}
};

const getOrderStatusText = (status) => {
	switch (status) {
		case "delivered":
			return "Giao thành công";
		case "shipping":
			return "Đang giao";
		case "processing":
			return "Đang xử lý";
		case "cancelled":
			return "Đã hủy";
		case "pending":
			return "Chờ xác nhận";
		default:
			return status;
	}
};

onMounted(() => {
	fetchDashboardStats();
});
</script>

<template>
	<div class="space-y-6">
		<div
			class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-brand-card/70 p-5 rounded-2xl border border-brand-border/80 shadow-xl backdrop-blur-md"
		>
			<div class="flex items-center gap-3.5">
				<div
					class="w-11 h-11 rounded-xl bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red shadow-lg shadow-brand-red/10 shrink-0"
				>
					<LayoutDashboard :size="24" />
				</div>
				<div>
					<h1
						class="text-xl sm:text-2xl font-black font-display text-brand-text tracking-wide uppercase flex items-center gap-2.5"
					>
						<span>BẢNG ĐIỀU KHIỂN QUẢN TRỊ</span>
					</h1>
					<p class="text-xs text-brand-muted mt-0.5">
						Báo cáo doanh thu kinh doanh, phân tích sản phẩm và theo dõi vận
						hành kho hàng
					</p>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<div
					class="flex items-center bg-[#0b0f19] p-1 rounded-xl border border-brand-border text-xs font-semibold"
				>
					<button
						v-for="p in periods"
						:key="p.value"
						type="button"
						@click="setPeriod(p.value)"
						class="px-3 py-1.5 rounded-lg transition-all cursor-pointer"
						:class="
							selectedPeriod === p.value
								? 'bg-brand-red text-white font-bold shadow-md shadow-brand-red/20'
								: 'text-brand-muted hover:text-white'
						"
					>
						{{ p.label }}
					</button>
				</div>

				<button
					type="button"
					@click="fetchDashboardStats"
					:disabled="isLoading"
					class="p-2.5 rounded-xl bg-[#0b0f19] border border-brand-border text-brand-muted hover:text-brand-cyan hover:border-brand-cyan/40 transition-colors cursor-pointer disabled:opacity-50"
					title="Làm mới dữ liệu"
				>
					<RotateCw :size="16" :class="{ 'animate-spin': isLoading }" />
				</button>
			</div>
		</div>

		<div
			v-if="isLoading && !stats.kpi.total_orders"
			class="p-24 text-center flex flex-col items-center justify-center gap-3"
		>
			<Loader2 class="animate-spin text-brand-red" :size="36" />
			<span class="text-xs text-brand-muted font-mono tracking-wider">
				Đang tổng hợp số liệu kinh doanh...
			</span>
		</div>

		<div v-else class="space-y-6">
			<div
				class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
			>
				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border hover:border-brand-border/80 transition-all shadow-lg flex flex-col justify-between h-full group"
				>
					<div>
						<div
							class="flex items-center justify-between text-brand-muted text-xs font-semibold uppercase tracking-wider mb-2"
						>
							<span>Tổng Doanh Thu</span>
							<div
								class="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20"
							>
								<DollarSign :size="16" />
							</div>
						</div>
						<div
							class="text-2xl font-black font-display text-amber-400 tracking-tight"
						>
							{{ formatPrice(stats.kpi.total_revenue) }}
						</div>
					</div>
					<div
						class="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-brand-border/80 text-brand-muted"
					>
						<span>Đã giao thành công:</span>
						<b class="text-emerald-400 font-mono">
							{{ formatPrice(stats.kpi.delivered_revenue) }}
						</b>
					</div>
				</div>

				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border hover:border-brand-border/80 transition-all shadow-lg flex flex-col justify-between h-full group"
				>
					<div>
						<div
							class="flex items-center justify-between text-brand-muted text-xs font-semibold uppercase tracking-wider mb-2"
						>
							<span>Tổng Đơn Hàng</span>
							<div
								class="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20"
							>
								<ShoppingBag :size="16" />
							</div>
						</div>
						<div
							class="text-2xl font-black font-display text-white tracking-tight"
						>
							{{ stats.kpi.total_orders }}
							<span class="text-sm font-sans font-normal text-brand-muted">
								đơn
							</span>
						</div>
					</div>
					<div
						class="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-brand-border/80"
					>
						<span
							v-if="stats.kpi.pending_orders > 0"
							class="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold font-mono text-[11px]"
						>
							{{ stats.kpi.pending_orders }} đơn chờ duyệt
						</span>
						<span v-else class="text-emerald-400 font-mono text-xs">
							0 đơn tồn đọng
						</span>
						<span class="text-brand-muted font-mono text-xs">
							{{ stats.kpi.delivered_orders }} đã giao
						</span>
					</div>
				</div>

				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border hover:border-brand-border/80 transition-all shadow-lg flex flex-col justify-between h-full group"
				>
					<div>
						<div
							class="flex items-center justify-between text-brand-muted text-xs font-semibold uppercase tracking-wider mb-2"
						>
							<span>Khách Hàng</span>
							<div
								class="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20"
							>
								<Users :size="16" />
							</div>
						</div>
						<div
							class="text-2xl font-black font-display text-brand-cyan tracking-tight"
						>
							{{ stats.kpi.total_customers }}
							<span class="text-sm font-sans font-normal text-brand-muted">
								tài khoản
							</span>
						</div>
					</div>
					<div
						class="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-brand-border/80 text-brand-muted"
					>
						<span class="text-emerald-400 font-bold font-mono">
							+{{ stats.kpi.new_customers }} mới
						</span>
						<span>
							Hoạt động:
							<b class="text-white">{{ stats.kpi.active_customers }}</b>
						</span>
					</div>
				</div>

				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border hover:border-brand-border/80 transition-all shadow-lg flex flex-col justify-between h-full group"
				>
					<div>
						<div
							class="flex items-center justify-between text-brand-muted text-xs font-semibold uppercase tracking-wider mb-2"
						>
							<span>Kho Hàng</span>
							<div
								class="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20"
							>
								<Boxes :size="16" />
							</div>
						</div>
						<div
							class="text-2xl font-black font-display text-white tracking-tight"
						>
							{{ stats.kpi.total_products }}
							<span class="text-sm font-sans font-normal text-brand-muted">
								mã hàng
							</span>
						</div>
					</div>
					<div
						class="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-brand-border/80"
					>
						<span
							v-if="stats.kpi.low_stock_count > 0"
							class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold font-mono text-[11px] flex items-center gap-1"
						>
							<span
								class="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"
							></span>
							{{ stats.kpi.low_stock_count }} món sắp hết
						</span>
						<span v-else class="text-emerald-400 font-mono text-xs">
							Kho hàng ổn định
						</span>
						<span class="text-brand-muted font-mono text-xs">
							Tồn: {{ stats.kpi.total_stock }} cái
						</span>
					</div>
				</div>
			</div>

			<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
				<div
					class="lg:col-span-7 p-5 rounded-2xl bg-brand-card border border-brand-border shadow-xl flex flex-col justify-between h-full"
				>
					<div class="space-y-4">
						<div
							class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-border/60 pb-3"
						>
							<div>
								<div class="flex items-center gap-2">
									<TrendingUp class="text-brand-red" :size="18" />
									<h2
										class="text-sm font-bold uppercase tracking-wider text-white font-display"
									>
										Xu Hướng Tổng Doanh Thu
									</h2>
								</div>
								<p class="text-xs text-brand-muted mt-0.5">
									Biểu đồ đối chiếu doanh thu thực tế và khối lượng đơn hàng
								</p>
							</div>

							<div
								class="flex items-center p-1 rounded-xl bg-[#0b0f19] border border-brand-border text-xs font-semibold self-start sm:self-auto"
							>
								<button
									type="button"
									@click="revenueViewMode = 'day'"
									class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
									:class="
										revenueViewMode === 'day'
											? 'bg-brand-red text-white font-bold shadow-md shadow-brand-red/20'
											: 'text-brand-muted hover:text-white'
									"
								>
									Theo Ngày
								</button>
								<button
									type="button"
									@click="revenueViewMode = 'week'"
									class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
									:class="
										revenueViewMode === 'week'
											? 'bg-brand-red text-white font-bold shadow-md shadow-brand-red/20'
											: 'text-brand-muted hover:text-white'
									"
								>
									Theo Tuần
								</button>
								<button
									type="button"
									@click="revenueViewMode = 'month'"
									class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
									:class="
										revenueViewMode === 'month'
											? 'bg-brand-red text-white font-bold shadow-md shadow-brand-red/20'
											: 'text-brand-muted hover:text-white'
									"
								>
									Theo Tháng
								</button>
							</div>
						</div>

						<div
							class="flex items-center justify-between text-xs text-brand-muted pt-0.5"
						>
							<div class="flex items-center gap-4">
								<span class="flex items-center gap-1.5">
									<span
										class="w-3 h-3 rounded bg-brand-red shadow-sm shadow-brand-red/40"
									></span>
									<span>Doanh thu (VND)</span>
								</span>
								<span class="flex items-center gap-1.5">
									<span
										class="w-3 h-1.5 rounded-full bg-brand-cyan shadow-sm shadow-brand-cyan/40"
									></span>
									<span>Đơn hàng (Đường xu hướng)</span>
								</span>
							</div>
							<span class="font-mono text-brand-cyan text-xs font-bold">
								{{
									revenueViewMode === "day"
										? "14 Ngày gần nhất"
										: revenueViewMode === "week"
											? "8 Tuần gần nhất"
											: "12 Tháng gần nhất"
								}}
							</span>
						</div>

						<div class="relative h-62.5 w-full pt-4 pb-2">
							<div
								class="absolute inset-x-0 top-4 flex items-center justify-between text-[11px] font-mono text-brand-muted/70 border-b border-brand-border/60 pb-1"
							>
								<span>{{ formatPrice(maxRevenue) }}</span>
								<span
									class="border-b border-dashed border-brand-border/40 flex-1 mx-3"
								></span>
								<span>{{ maxOrders }} đơn</span>
							</div>
							<div
								class="absolute inset-x-0 top-24 flex items-center justify-between text-[11px] font-mono text-brand-muted/50 border-b border-brand-border/40 pb-1"
							>
								<span>{{ formatPrice(Math.round(maxRevenue / 2)) }}</span>
								<span
									class="border-b border-dashed border-brand-border/30 flex-1 mx-3"
								></span>
								<span>{{ Math.round(maxOrders / 2) }} đơn</span>
							</div>
							<div
								class="absolute inset-x-0 bottom-8 flex items-center justify-between text-[11px] font-mono text-brand-muted/70 border-b border-brand-border pb-1"
							>
								<span>0 ₫</span>
								<span class="border-b border-brand-border flex-1 mx-3"></span>
								<span>0 đơn</span>
							</div>

							<div
								v-if="currentRevenueData.length === 0"
								class="h-full flex items-center justify-center text-xs text-brand-muted"
							>
								Chưa có số liệu doanh thu trong khoảng thời gian này
							</div>

							<div
								v-else
								class="h-full flex items-end justify-between px-4 pt-2 pb-8 gap-2 relative z-10"
							>
								<div
									v-if="hoveredBar"
									class="absolute -top-12 z-40 px-3 py-1.5 rounded-xl bg-[#080c14] border border-brand-cyan/50 text-[11px] shadow-2xl pointer-events-none whitespace-nowrap text-center space-y-0.5 transform -translate-x-1/2"
									:style="{ left: hoveredBar.xPos || '50%' }"
								>
									<span class="text-brand-muted block font-mono text-[10px]">
										{{ hoveredBar.label || hoveredBar.date }}
									</span>
									<b class="text-amber-400 font-mono block">
										{{ formatPrice(hoveredBar.revenue) }}
									</b>
									<span class="text-brand-cyan block font-mono font-bold">
										{{ hoveredBar.order_count }} đơn hàng
									</span>
								</div>

								<svg
									v-if="trendlinePoints"
									class="absolute inset-x-4 top-2 bottom-8 h-[calc(100%-40px)] w-[calc(100%-32px)] pointer-events-none z-20 overflow-visible"
								>
									<polyline
										fill="none"
										stroke="#06b6d4"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										stroke-dasharray="4 2"
										:points="trendlinePoints"
									/>
								</svg>

								<div
									v-for="(item, idx) in currentRevenueData"
									:key="idx"
									class="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
									@mouseenter="
										hoveredBar = {
											...item,
											xPos: `${(idx / (currentRevenueData.length - 1 || 1)) * 100}%`,
										}
									"
									@mouseleave="hoveredBar = null"
								>
									<div
										class="absolute w-2.5 h-2.5 rounded-full bg-brand-cyan border-2 border-brand-card shadow-md z-30 group-hover:scale-125 transition-transform"
										:style="{
											bottom: `${100 - getTrendlineY(item.order_count)}%`,
										}"
									></div>

									<div
										class="w-full max-w-8.5 rounded-t-lg bg-linear-to-t from-brand-red/70 to-brand-red group-hover:from-brand-red group-hover:to-amber-400 transition-all duration-300 relative overflow-hidden"
										:style="{
											height: `${Math.max((Number(item.revenue || 0) / maxRevenue) * 75, 8)}%`,
										}"
									>
										<div class="w-full h-1 bg-white/40"></div>
									</div>

									<span
										class="text-[11px] font-mono text-brand-muted mt-2 truncate w-full text-center"
									>
										{{ item.label || formatDate(item.date) }}
									</span>
								</div>
							</div>
						</div>
					</div>

					<div
						class="pt-2 border-t border-brand-border/60 flex items-center justify-between text-xs text-brand-muted"
					>
						<span>
							Tỷ lệ hoàn thành:
							<b class="text-emerald-400 font-mono">
								{{
									stats.kpi.total_orders > 0
										? Math.round(
												(stats.kpi.delivered_orders / stats.kpi.total_orders) *
													100,
											)
										: 100
								}}%
							</b>
						</span>
						<span class="font-mono text-xs">Cập nhật thời gian thực</span>
					</div>
				</div>

				<div
					class="lg:col-span-5 p-5 rounded-2xl bg-brand-card border border-brand-border shadow-xl flex flex-col justify-between h-full"
				>
					<div class="space-y-4">
						<div
							class="flex items-center justify-between border-b border-brand-border/60 pb-3"
						>
							<div>
								<div class="flex items-center gap-2">
									<BarChart3 class="text-brand-cyan" :size="18" />
									<h2
										class="text-sm font-bold uppercase tracking-wider text-white font-display"
									>
										Doanh Thu Từng Sản Phẩm
									</h2>
								</div>
								<p class="text-xs text-brand-muted mt-0.5">
									Xếp hạng tỷ trọng doanh số đóng góp
								</p>
							</div>

							<div
								class="flex items-center p-1 rounded-xl bg-[#0b0f19] border border-brand-border text-xs font-semibold"
							>
								<button
									type="button"
									@click="productViewMode = 'day'"
									class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
									:class="
										productViewMode === 'day'
											? 'bg-brand-cyan text-black font-bold shadow-md shadow-brand-cyan/20'
											: 'text-brand-muted hover:text-white'
									"
								>
									Ngày
								</button>
								<button
									type="button"
									@click="productViewMode = 'week'"
									class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
									:class="
										productViewMode === 'week'
											? 'bg-brand-cyan text-black font-bold shadow-md shadow-brand-cyan/20'
											: 'text-brand-muted hover:text-white'
									"
								>
									Tuần
								</button>
								<button
									type="button"
									@click="productViewMode = 'month'"
									class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
									:class="
										productViewMode === 'month'
											? 'bg-brand-cyan text-black font-bold shadow-md shadow-brand-cyan/20'
											: 'text-brand-muted hover:text-white'
									"
								>
									Tháng
								</button>
							</div>
						</div>

						<div
							v-if="currentProductRevenueData.length === 0"
							class="p-8 text-center text-xs text-brand-muted"
						>
							Chưa có phát sinh doanh thu sản phẩm trong kỳ này
						</div>

						<div v-else class="space-y-3 pt-1">
							<div
								v-for="(prod, idx) in currentProductRevenueData"
								:key="prod.id"
								class="space-y-1 p-2 rounded-xl bg-[#0b0f19] border border-brand-border text-xs hover:border-brand-border/90 transition-colors"
							>
								<div class="flex items-center justify-between">
									<div class="flex items-center gap-2 truncate">
										<span
											class="w-5 h-5 rounded bg-brand-border text-brand-text text-[11px] font-mono font-bold flex items-center justify-center shrink-0"
										>
											#{{ idx + 1 }}
										</span>
										<span
											class="font-bold text-white truncate"
											:title="prod.name"
										>
											{{ prod.name }}
										</span>
									</div>
									<b class="text-brand-cyan font-mono shrink-0 ml-2">
										{{ formatPrice(prod.revenue) }}
									</b>
								</div>

								<div
									class="flex items-center gap-2 text-[11px] text-brand-muted"
								>
									<div
										class="flex-1 h-1.5 rounded-full bg-brand-border/60 overflow-hidden"
									>
										<div
											class="h-full rounded-full bg-linear-to-r from-brand-cyan to-blue-500 transition-all duration-500"
											:style="{ width: `${prod.percent || 10}%` }"
										></div>
									</div>
									<span class="font-mono text-brand-text shrink-0">
										{{ prod.total_sold }} bán ({{ prod.percent || 0 }}%)
									</span>
								</div>
							</div>
						</div>
					</div>

					<div
						class="pt-2 border-t border-brand-border/60 flex items-center justify-between text-xs text-brand-muted"
					>
						<span>Tổng doanh số nhóm trên:</span>
						<b class="text-brand-cyan font-mono text-sm">
							{{ formatPrice(totalProductGroupRevenue) }}
						</b>
					</div>
				</div>
			</div>

			<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
				<div
					class="lg:col-span-4 p-5 rounded-2xl bg-brand-card border border-brand-border shadow-xl flex flex-col justify-between h-full"
				>
					<div>
						<div
							class="flex items-center justify-between border-b border-brand-border/60 pb-3 mb-3.5"
						>
							<div class="flex items-center gap-2">
								<TrendingUp class="text-emerald-400" :size="16" />
								<h2
									class="text-sm font-bold uppercase tracking-wider text-white font-display"
								>
									Top Bán Chạy Nhất
								</h2>
							</div>
							<span class="text-xs text-brand-muted">Số lượng bán</span>
						</div>

						<div
							v-if="!stats.top_products || stats.top_products.length === 0"
							class="p-6 text-center text-xs text-brand-muted"
						>
							Chưa có sản phẩm nào bán ra
						</div>

						<div v-else class="space-y-3">
							<div
								v-for="(prod, idx) in stats.top_products.slice(0, 3)"
								:key="prod.id"
								class="flex items-center justify-between p-2.5 rounded-xl bg-[#0b0f19] border border-brand-border text-xs"
							>
								<div class="flex items-center gap-2.5 min-w-0">
									<span
										class="w-6 h-6 rounded-lg font-bold font-mono text-xs flex items-center justify-center shrink-0"
										:class="
											idx === 0
												? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
												: idx === 1
													? 'bg-slate-300/20 text-slate-200 border border-slate-300/30'
													: 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
										"
									>
										{{ idx + 1 }}
									</span>
									<div class="truncate">
										<p class="font-bold text-white truncate" :title="prod.name">
											{{ prod.name }}
										</p>
										<p class="text-brand-muted text-[11px]">
											{{ prod.category_name || "Linh kiện" }} -
											{{ formatPrice(prod.price) }}
										</p>
									</div>
								</div>
								<div class="text-right shrink-0 ml-2">
									<b class="text-white font-mono text-sm">
										{{ prod.total_sold }}
									</b>
									<p class="text-emerald-400 font-mono text-[11px]">
										{{ formatPrice(prod.revenue) }}
									</p>
								</div>
							</div>
						</div>
					</div>

					<div class="pt-3 border-t border-brand-border/60 mt-3 text-right">
						<router-link
							to="/admin/products"
							class="text-xs text-brand-cyan hover:underline font-bold inline-flex items-center gap-1"
						>
							Xem tất cả sản phẩm
							<ChevronRight :size="13" />
						</router-link>
					</div>
				</div>

				<div
					class="lg:col-span-4 p-5 rounded-2xl bg-brand-card border border-brand-border shadow-xl flex flex-col justify-between h-full"
				>
					<div>
						<div
							class="flex items-center justify-between border-b border-brand-border/60 pb-3 mb-3.5"
						>
							<div class="flex items-center gap-2">
								<AlertTriangle class="text-rose-400" :size="16" />
								<h2
									class="text-sm font-bold uppercase tracking-wider text-white font-display"
								>
									Cảnh Báo Tồn Kho (≤ 10)
								</h2>
							</div>
							<span
								class="px-2 py-0.5 rounded text-[11px] font-bold font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30"
							>
								Cần nhập
							</span>
						</div>

						<div
							v-if="
								!stats.low_stock_products ||
								stats.low_stock_products.length === 0
							"
							class="p-6 text-center text-xs text-brand-muted"
						>
							Kho hàng ổn định, chưa có sản phẩm nào chạm ngưỡng tồn thấp
						</div>

						<div v-else class="space-y-3">
							<div
								v-for="prod in stats.low_stock_products.slice(0, 3)"
								:key="prod.id"
								class="flex items-center justify-between p-2.5 rounded-xl bg-[#0b0f19] border border-brand-border text-xs"
							>
								<div class="truncate pr-2">
									<p class="font-bold text-white truncate" :title="prod.name">
										{{ prod.name }}
									</p>
									<p class="text-brand-muted text-[11px]">
										{{ prod.category_name || "Linh kiện" }} -
										{{ formatPrice(prod.price) }}
									</p>
								</div>
								<div class="flex items-center gap-2 shrink-0">
									<span
										class="px-2 py-0.5 rounded-full font-bold font-mono text-[11px]"
										:class="
											prod.stock_quantity === 0
												? 'bg-rose-500/20 text-rose-400'
												: 'bg-amber-500/20 text-amber-400'
										"
									>
										{{
											prod.stock_quantity === 0
												? "Hết hàng"
												: `Còn ${prod.stock_quantity}`
										}}
									</span>
									<router-link
										to="/admin/inventory"
										class="p-1.5 rounded-lg bg-brand-red/10 border border-brand-red/30 text-brand-red hover:bg-brand-red hover:text-white transition-colors"
										title="Nhập hàng ngay"
									>
										<PackagePlus :size="14" />
									</router-link>
								</div>
							</div>
						</div>
					</div>

					<div class="pt-3 border-t border-brand-border/60 mt-3 text-right">
						<router-link
							to="/admin/inventory"
							class="text-xs text-rose-400 hover:underline font-bold inline-flex items-center gap-1"
						>
							Lập phiếu nhập kho
							<ChevronRight :size="13" />
						</router-link>
					</div>
				</div>

				<div
					class="lg:col-span-4 p-5 rounded-2xl bg-brand-card border border-brand-border shadow-xl flex flex-col justify-between h-full"
				>
					<div>
						<div
							class="border-b border-brand-border/60 pb-3 mb-3.5 flex items-center justify-between"
						>
							<div class="flex items-center gap-2">
								<PieChart class="text-purple-400" :size="16" />
								<h2
									class="text-sm font-bold uppercase tracking-wider text-white font-display"
								>
									Tỷ Lệ Đơn Hàng
								</h2>
							</div>
							<span class="text-xs text-brand-muted font-mono">
								Tổng {{ stats.kpi.total_orders }} đơn
							</span>
						</div>

						<div class="flex items-center gap-4 py-1">
							<div
								class="relative w-28 h-28 shrink-0 flex items-center justify-center"
							>
								<svg
									class="w-full h-full transform -rotate-90"
									viewBox="0 0 36 36"
								>
									<path
										class="text-brand-border/60"
										stroke-width="3.8"
										stroke="currentColor"
										fill="none"
										d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
									/>
									<path
										v-for="st in orderStatusDistribution"
										:key="st.key"
										:class="st.colorClass"
										:stroke-dasharray="`${st.percent}, 100`"
										:stroke-dashoffset="st.offset"
										stroke-width="3.8"
										stroke="currentColor"
										fill="none"
										d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
									/>
								</svg>
								<div
									class="absolute inset-0 flex flex-col items-center justify-center text-center"
								>
									<span
										class="text-base font-black font-mono text-white leading-none"
									>
										{{ stats.kpi.total_orders }}
									</span>
									<span class="text-[9px] text-brand-muted uppercase mt-0.5">
										Đơn
									</span>
								</div>
							</div>

							<div class="flex-1 space-y-1.5 text-[11px]">
								<div
									v-for="st in orderStatusDistribution"
									:key="st.key"
									class="flex items-center justify-between text-brand-text"
								>
									<span class="flex items-center gap-1.5">
										<span
											class="w-2 h-2 rounded-full"
											:class="st.dotClass"
										></span>
										<span>{{ st.label }} ({{ st.count }})</span>
									</span>
									<b class="font-mono" :class="st.textClass">
										{{ st.percent }}%
									</b>
								</div>
							</div>
						</div>
					</div>

					<div class="pt-3 border-t border-brand-border/60 mt-3 text-right">
						<router-link
							to="/admin/orders"
							class="text-xs text-purple-400 hover:underline font-bold inline-flex items-center gap-1"
						>
							Quản lý đơn hàng
							<ChevronRight :size="13" />
						</router-link>
					</div>
				</div>
			</div>

			<div
				class="bg-brand-card rounded-2xl border border-brand-border overflow-hidden shadow-xl"
			>
				<div
					class="flex items-center justify-between p-4.5 border-b border-brand-border/80 bg-brand-card/70"
				>
					<div class="flex items-center gap-2.5">
						<ShoppingBag :size="18" class="text-brand-red" />
						<h3
							class="text-sm font-bold text-white uppercase tracking-wider font-display"
						>
							Đơn Hàng Gần Đây
						</h3>
					</div>

					<router-link
						to="/admin/orders"
						class="text-xs text-brand-cyan hover:underline flex items-center gap-1 font-bold"
					>
						Xem tất cả đơn hàng
						<ChevronRight :size="13" />
					</router-link>
				</div>

				<div
					v-if="!stats.recent_orders || stats.recent_orders.length === 0"
					class="p-8 text-center text-xs text-brand-muted"
				>
					Chưa có đơn hàng nào phát sinh
				</div>

				<div v-else class="overflow-x-auto">
					<table class="w-full text-left text-xs">
						<thead>
							<tr
								class="border-b border-brand-border/80 bg-brand-card text-[11px] text-brand-muted uppercase tracking-wider font-semibold"
							>
								<th class="py-3 px-4">Mã đơn</th>
								<th class="py-3 px-4">Khách hàng</th>
								<th class="py-3 px-4">Ngày đặt</th>
								<th class="py-3 px-4 text-right">Tổng thanh toán</th>
								<th class="py-3 px-4 text-center">Trạng thái</th>
								<th class="py-3 px-4 text-right">Thao tác</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-brand-border/40">
							<tr
								v-for="order in stats.recent_orders"
								:key="order.id"
								class="hover:bg-brand-border/20 transition-colors"
							>
								<td class="py-3 px-4 font-bold text-white font-mono">
									#GZ-{{ String(order.id).padStart(4, "0") }}
								</td>
								<td class="py-3 px-4">
									<div class="font-bold text-white text-xs truncate max-w-xs">
										{{ order.customer_name || "Khách vãng lai" }}
									</div>
									<div
										class="text-[11px] text-brand-muted truncate max-w-xs font-mono"
									>
										{{ order.customer_email || "--" }}
									</div>
								</td>
								<td class="py-3 px-4 text-brand-muted text-[11px] font-mono">
									{{ formatFullDate(order.order_date) }}
								</td>
								<td
									class="py-3 px-4 text-right font-bold text-amber-400 font-mono text-xs"
								>
									{{ formatPrice(order.total_amount) }}
								</td>
								<td class="py-3 px-4 text-center">
									<span
										class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold border font-sans"
										:class="getOrderStatusClass(order.status)"
									>
										{{ getOrderStatusText(order.status) }}
									</span>
								</td>
								<td class="py-3 px-4 text-right">
									<router-link
										to="/admin/orders"
										class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-brand-border text-brand-muted hover:text-brand-cyan hover:border-brand-cyan/40 transition-colors text-[11px]"
									>
										<Eye :size="13" /> Chi tiết
									</router-link>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</div>
	</div>
</template>
