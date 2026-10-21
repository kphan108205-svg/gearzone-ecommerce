<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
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
	ExternalLink,
	CheckCircle2,
	Clock,
	Truck,
	XCircle,
	PackagePlus,
	Eye,
	ArrowUpRight,
	Loader2,
} from "@lucide/vue";

const router = useRouter();
const toast = useToastStore();

// ====================================================

const isLoading = ref(true);
const selectedPeriod = ref("7days");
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

// ====================================================

const fetchDashboardStats = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/dashboard/stats", {
			params: { period: selectedPeriod.value },
		});
		stats.value = res.data || stats.value;
	} catch (error) {
		toast.error(error.message || "Không thể tải số liệu bảng điều khiển!");
	} finally {
		isLoading.value = false;
	}
};

const setPeriod = (period) => {
	selectedPeriod.value = period;
	fetchDashboardStats();
};

// ====================================================

const maxRevenue = computed(() => {
	if (!stats.value.chart || stats.value.chart.length === 0) return 1;
	const max = Math.max(...stats.value.chart.map((c) => c.revenue));
	return max > 0 ? max : 1;
});

const orderStatusDistribution = computed(() => {
	const kpi = stats.value.kpi;
	const total = kpi.total_orders || 1;

	return [
		{
			key: "delivered",
			label: "Đã giao thành công",
			count: kpi.delivered_orders,
			percent: Math.round((kpi.delivered_orders / total) * 100),
			barClass: "bg-emerald-500",
			textClass: "text-emerald-400",
			borderClass: "border-emerald-500/30",
		},
		{
			key: "shipping",
			label: "Đang vận chuyển",
			count: kpi.shipping_orders,
			percent: Math.round((kpi.shipping_orders / total) * 100),
			barClass: "bg-blue-500",
			textClass: "text-blue-400",
			borderClass: "border-blue-500/30",
		},
		{
			key: "processing",
			label: "Đang đóng gói / xử lý",
			count: kpi.processing_orders,
			percent: Math.round((kpi.processing_orders / total) * 100),
			barClass: "bg-amber-500",
			textClass: "text-amber-400",
			borderClass: "border-amber-500/30",
		},
		{
			key: "pending",
			label: "Chờ xác nhận",
			count: kpi.pending_orders,
			percent: Math.round((kpi.pending_orders / total) * 100),
			barClass: "bg-purple-500",
			textClass: "text-purple-400",
			borderClass: "border-purple-500/30",
		},
		{
			key: "cancelled",
			label: "Đã hủy đơn",
			count: kpi.cancelled_orders,
			percent: Math.round((kpi.cancelled_orders / total) * 100),
			barClass: "bg-rose-500",
			textClass: "text-rose-400",
			borderClass: "border-rose-500/30",
		},
	];
});

// ====================================================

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
	if (isNaN(d.getTime())) return "--";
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
			class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-brand-card/50 p-6 rounded-2xl border border-brand-border/80 shadow-lg"
		>
			<div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text tracking-wide uppercase flex items-center gap-3"
				>
					<LayoutDashboard class="text-brand-red" :size="24" />
					Bảng Điều Khiển Tổng Quan
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Báo cáo doanh thu bán hàng, tình trạng đơn hàng, hiệu suất sản phẩm và
					cảnh báo kho
				</p>
			</div>

			<!-- Time Range Filter & Refresh Button -->
			<div class="flex flex-wrap items-center gap-2">
				<div
					class="flex items-center bg-[#0b0f19] p-1 rounded-xl border border-brand-border text-xs"
				>
					<button
						v-for="p in periods"
						:key="p.value"
						type="button"
						@click="setPeriod(p.value)"
						class="px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer"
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
			class="p-20 text-center flex flex-col items-center justify-center gap-3"
		>
			<Loader2 class="animate-spin text-brand-red" :size="36" />
			<span class="text-xs text-brand-muted font-mono">
				Đang tổng hợp số liệu kinh doanh...
			</span>
		</div>

		<div v-else class="space-y-6">
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm relative overflow-hidden group hover:border-brand-border/80 transition-all"
				>
					<div class="flex items-center justify-between">
						<span
							class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
						>
							Doanh thu thực tế
						</span>
						<div
							class="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center"
						>
							<DollarSign :size="15" />
						</div>
					</div>
					<div class="space-y-1">
						<div
							class="text-xl sm:text-2xl font-black font-display text-amber-400 truncate"
							:title="formatPrice(stats.kpi.total_revenue)"
						>
							{{ formatPrice(stats.kpi.total_revenue) }}
						</div>
						<div class="text-[10px] text-brand-muted truncate">
							Đã giao:
							<b class="text-emerald-400 font-mono">
								{{ formatPrice(stats.kpi.delivered_revenue) }}
							</b>
						</div>
					</div>
				</div>

				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm relative overflow-hidden group hover:border-brand-border/80 transition-all"
				>
					<div class="flex items-center justify-between">
						<span
							class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
						>
							Tổng đơn hàng
						</span>
						<div
							class="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center"
						>
							<ShoppingBag :size="15" />
						</div>
					</div>
					<div class="space-y-1">
						<div class="text-xl sm:text-2xl font-black font-display text-white">
							{{ stats.kpi.total_orders }}
							<span class="text-xs font-normal text-brand-muted font-sans">
								đơn
							</span>
						</div>
						<div class="text-[10px] text-brand-muted flex items-center gap-1">
							<span
								v-if="stats.kpi.pending_orders > 0"
								class="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-bold font-mono"
							>
								{{ stats.kpi.pending_orders }} chờ duyệt
							</span>
							<span v-else class="text-emerald-400 font-mono">
								0 đơn tồn đọng
							</span>
						</div>
					</div>
				</div>

				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm relative overflow-hidden group hover:border-brand-border/80 transition-all"
				>
					<div class="flex items-center justify-between">
						<span
							class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
						>
							Khách hàng
						</span>
						<div
							class="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center"
						>
							<Users :size="15" />
						</div>
					</div>
					<div class="space-y-1">
						<div
							class="text-xl sm:text-2xl font-black font-display text-brand-text"
						>
							{{ stats.kpi.total_customers }}
							<span class="text-xs font-normal text-brand-muted font-sans">
								tài khoản
							</span>
						</div>
						<div class="text-[10px] text-brand-muted font-mono">
							+{{ stats.kpi.new_customers }} mới trong kỳ
						</div>
					</div>
				</div>

				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm relative overflow-hidden group hover:border-brand-border/80 transition-all"
				>
					<div class="flex items-center justify-between">
						<span
							class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
						>
							Sản phẩm đang bán
						</span>
						<div
							class="w-7 h-7 rounded-lg bg-brand-cyan/10 border border-brand-cyan/20 text-brand-cyan flex items-center justify-center"
						>
							<Boxes :size="15" />
						</div>
					</div>
					<div class="space-y-1">
						<div
							class="text-xl sm:text-2xl font-black font-display text-brand-cyan"
						>
							{{ stats.kpi.total_products }}
							<span class="text-xs font-normal text-brand-muted font-sans">
								mã
							</span>
						</div>
						<div class="text-[10px] text-brand-muted truncate font-mono">
							Tồn kho: <b class="text-white">{{ stats.kpi.total_stock }}</b> cái
						</div>
					</div>
				</div>

				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm relative overflow-hidden group hover:border-brand-border/80 transition-all"
				>
					<div class="flex items-center justify-between">
						<span
							class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
						>
							Cảnh báo tồn kho
						</span>
						<div
							class="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center"
						>
							<AlertTriangle :size="15" />
						</div>
					</div>
					<div class="space-y-1">
						<div
							class="text-xl sm:text-2xl font-black font-display text-rose-400"
						>
							{{ stats.kpi.low_stock_count }}
							<span class="text-xs font-normal text-brand-muted font-sans">
								món
							</span>
						</div>
						<div class="text-[10px] text-brand-muted font-mono">
							{{ stats.kpi.out_of_stock_count }} món đã hết hàng
						</div>
					</div>
				</div>
			</div>

			<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
				<div
					class="lg:col-span-2 bg-brand-card border border-brand-border rounded-2xl p-5 shadow-xl space-y-4"
				>
					<div
						class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border/60 pb-3"
					>
						<div>
							<h2
								class="text-sm font-bold text-white uppercase tracking-wider font-display flex items-center gap-2"
							>
								<TrendingUp class="text-brand-red" :size="16" />
								Biểu Đồ Doanh Thu & Đơn Hàng Theo Ngày
							</h2>
							<p class="text-[11px] text-brand-muted mt-0.5">
								Di chuột vào các cột để xem chi tiết doanh thu và số lượng đơn
							</p>
						</div>

						<div class="flex items-center gap-3 text-[11px]">
							<span class="flex items-center gap-1.5 text-brand-muted">
								<span class="w-2.5 h-2.5 rounded bg-brand-red"></span> Doanh thu
							</span>
							<span class="flex items-center gap-1.5 text-brand-muted">
								<span class="w-2.5 h-2.5 rounded bg-brand-cyan"></span> Đơn hàng
							</span>
						</div>
					</div>

					<div
						v-if="!stats.chart || stats.chart.length === 0"
						class="h-64 flex items-center justify-center text-xs text-brand-muted"
					>
						Chưa có dữ liệu đơn hàng trong khoảng thời gian này
					</div>

					<div
						v-else
						class="relative h-64 flex items-end gap-2 sm:gap-4 pt-8 pb-6 px-2"
					>
						<div
							v-if="hoveredBar"
							class="absolute top-0 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-xl bg-[#070a11] border border-brand-cyan/40 shadow-xl text-center pointer-events-none text-xs space-y-0.5"
						>
							<div class="text-[10px] text-brand-muted font-mono">
								Ngày {{ hoveredBar.date }}
							</div>
							<div class="font-bold text-amber-400 font-mono">
								{{ formatPrice(hoveredBar.revenue) }}
							</div>
							<div class="text-[10px] text-brand-cyan font-mono">
								{{ hoveredBar.order_count }} đơn hàng
							</div>
						</div>

						<div
							class="absolute inset-x-0 bottom-6 border-b border-brand-border/80"
						></div>
						<div
							class="absolute inset-x-0 bottom-24 border-b border-brand-border/30 border-dashed"
						></div>
						<div
							class="absolute inset-x-0 bottom-44 border-b border-brand-border/30 border-dashed"
						></div>

						<div
							v-for="(item, idx) in stats.chart"
							:key="idx"
							class="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
							@mouseenter="hoveredBar = item"
							@mouseleave="hoveredBar = null"
						>
							<div
								class="w-full max-w-9 rounded-t-lg bg-linear-to-t from-brand-red/60 to-brand-red group-hover:from-red-500 group-hover:to-orange-500 transition-all relative overflow-hidden"
								:style="{
									height: `${Math.max((item.revenue / maxRevenue) * 100, 6)}%`,
								}"
							>
								<div class="w-full h-1 bg-white/40"></div>
							</div>

							<span
								class="text-[10px] text-brand-muted font-mono mt-2 truncate w-full text-center"
							>
								{{ formatDate(item.date) }}
							</span>
						</div>
					</div>
				</div>

				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-5 shadow-xl space-y-4 flex flex-col justify-between"
				>
					<div>
						<div class="border-b border-brand-border/60 pb-3">
							<h2
								class="text-sm font-bold text-white uppercase tracking-wider font-display flex items-center gap-2"
							>
								<ShoppingBag class="text-brand-cyan" :size="16" />
								Tình Trạng Đơn Hàng
							</h2>
							<p class="text-[11px] text-brand-muted mt-0.5">
								Tỷ lệ đơn hàng theo quy trình xử lý
							</p>
						</div>

						<div
							class="w-full h-3 rounded-full bg-[#0b0f19] border border-brand-border overflow-hidden flex my-4"
						>
							<div
								v-for="st in orderStatusDistribution"
								:key="st.key"
								:style="{ width: `${st.percent}%` }"
								:class="st.barClass"
								:title="`${st.label}: ${st.count} (${st.percent}%)`"
								class="h-full transition-all"
							></div>
						</div>

						<div class="space-y-2.5 text-xs">
							<div
								v-for="st in orderStatusDistribution"
								:key="st.key"
								class="flex items-center justify-between p-2 rounded-xl bg-[#0b0f19] border border-brand-border/60"
							>
								<div class="flex items-center gap-2">
									<span
										class="w-2.5 h-2.5 rounded-full"
										:class="st.barClass"
									></span>
									<span class="text-brand-text text-[11px] font-medium">
										{{ st.label }}
									</span>
								</div>
								<div class="flex items-center gap-2">
									<b class="font-mono text-white text-xs">{{ st.count }}</b>
									<span
										class="text-[10px] font-mono text-brand-muted font-normal w-9 text-right"
									>
										{{ st.percent }}%
									</span>
								</div>
							</div>
						</div>
					</div>

					<router-link
						to="/admin/orders"
						class="w-full py-2.5 px-3 rounded-xl bg-[#0b0f19] hover:bg-brand-border/40 border border-brand-border text-center text-xs text-brand-cyan font-bold transition-all flex items-center justify-center gap-1.5"
					>
						<span>Đi tới Quản lý Đơn hàng</span>
						<ArrowUpRight :size="14" />
					</router-link>
				</div>
			</div>

			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-5 shadow-xl space-y-4"
				>
					<div
						class="flex items-center justify-between border-b border-brand-border/60 pb-3"
					>
						<h2
							class="text-sm font-bold text-white uppercase tracking-wider font-display flex items-center gap-2"
						>
							<TrendingUp class="text-emerald-400" :size="16" />
							Top 5 Sản Phẩm Bán Chạy Nhất
						</h2>
						<router-link
							to="/admin/products"
							class="text-[11px] text-brand-muted hover:text-brand-cyan transition-colors flex items-center gap-1"
						>
							Tất cả <ChevronRight :size="12" />
						</router-link>
					</div>

					<div
						v-if="!stats.top_products || stats.top_products.length === 0"
						class="p-8 text-center text-xs text-brand-muted"
					>
						Chưa có đơn hàng nào được bán ra trong kỳ
					</div>

					<div v-else class="space-y-3">
						<div
							v-for="(prod, idx) in stats.top_products"
							:key="prod.id"
							class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#0b0f19] border border-brand-border/60 hover:border-brand-border transition-colors text-xs"
						>
							<div class="flex items-center gap-3 min-w-0">
								<span
									class="w-6 h-6 rounded-lg flex items-center justify-center font-black font-mono text-xs shrink-0"
									:class="
										idx === 0
											? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
											: idx === 1
												? 'bg-slate-300/20 text-slate-200 border border-slate-300/30'
												: idx === 2
													? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
													: 'text-brand-muted'
									"
								>
									#{{ idx + 1 }}
								</span>

								<div
									class="w-10 h-10 rounded-lg bg-black border border-brand-border shrink-0 overflow-hidden flex items-center justify-center"
								>
									<img
										v-if="prod.thumbnail"
										:src="prod.thumbnail"
										:alt="prod.name"
										class="w-full h-full object-cover"
									/>
									<Boxes v-else class="text-brand-muted/40" :size="16" />
								</div>

								<div class="min-w-0">
									<h4
										class="font-bold text-white truncate text-xs"
										:title="prod.name"
									>
										{{ prod.name }}
									</h4>
									<div
										class="flex items-center gap-2 text-[10px] text-brand-muted mt-0.5"
									>
										<span>{{ prod.category_name || "Linh kiện" }}</span>
										<span>•</span>
										<span class="text-amber-400 font-mono font-medium">
											{{ formatPrice(prod.price) }}
										</span>
									</div>
								</div>
							</div>

							<div class="text-right shrink-0">
								<div class="font-bold text-white font-mono text-xs">
									{{ prod.total_sold }}
									<span class="text-[10px] text-brand-muted font-normal">
										đã bán
									</span>
								</div>
								<div
									class="text-[11px] text-emerald-400 font-mono font-semibold"
								>
									{{ formatPrice(prod.revenue) }}
								</div>
							</div>
						</div>
					</div>
				</div>

				<div
					class="bg-brand-card border border-brand-border rounded-2xl p-5 shadow-xl space-y-4"
				>
					<div
						class="flex items-center justify-between border-b border-brand-border/60 pb-3"
					>
						<h2
							class="text-sm font-bold text-white uppercase tracking-wider font-display flex items-center gap-2"
						>
							<AlertTriangle class="text-rose-400" :size="16" />
							Cảnh Báo Tồn Kho Sắp Hết (≤ 10 cái)
						</h2>
						<router-link
							to="/admin/inventory"
							class="text-[11px] text-brand-muted hover:text-brand-cyan transition-colors flex items-center gap-1"
						>
							Lập phiếu nhập kho <ChevronRight :size="12" />
						</router-link>
					</div>

					<div
						v-if="
							!stats.low_stock_products || stats.low_stock_products.length === 0
						"
						class="p-8 text-center text-xs text-brand-muted"
					>
						Kho hàng ổn định, chưa có sản phẩm nào chạm ngưỡng tồn thấp
					</div>

					<div v-else class="space-y-3">
						<div
							v-for="prod in stats.low_stock_products"
							:key="prod.id"
							class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#0b0f19] border border-brand-border/60 text-xs"
						>
							<div class="flex items-center gap-3 min-w-0">
								<div
									class="w-10 h-10 rounded-lg bg-black border border-brand-border shrink-0 overflow-hidden flex items-center justify-center"
								>
									<img
										v-if="prod.thumbnail"
										:src="prod.thumbnail"
										:alt="prod.name"
										class="w-full h-full object-cover"
									/>
									<Boxes v-else class="text-brand-muted/40" :size="16" />
								</div>

								<div class="min-w-0">
									<h4
										class="font-bold text-white truncate text-xs"
										:title="prod.name"
									>
										{{ prod.name }}
									</h4>
									<div
										class="flex items-center gap-2 text-[10px] text-brand-muted mt-0.5"
									>
										<span>{{ prod.category_name || "Linh kiện" }}</span>
										<span>•</span>
										<span class="font-mono">{{ formatPrice(prod.price) }}</span>
									</div>
								</div>
							</div>

							<div class="flex items-center gap-3 shrink-0">
								<span
									class="px-2 py-0.5 rounded-full font-mono text-[11px] font-bold"
									:class="
										prod.stock_quantity === 0
											? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
											: 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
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
									class="p-1.5 rounded-lg bg-brand-red/10 border border-brand-red/30 text-brand-red hover:bg-brand-red hover:text-white transition-colors cursor-pointer"
									title="Nhập thêm hàng vào kho"
								>
									<PackagePlus :size="14" />
								</router-link>
							</div>
						</div>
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
						class="text-xs text-brand-cyan hover:underline flex items-center gap-1 font-medium"
					>
						Xem tất cả đơn hàng <ChevronRight :size="13" />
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
									#DH-{{ String(order.id).padStart(4, "0") }}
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
