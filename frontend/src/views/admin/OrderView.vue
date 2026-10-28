<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { initSocket, getSocket } from "../../services/socket.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	ShoppingBag,
	Search,
	Eye,
	Clock,
	Package,
	Truck,
	CheckCircle2,
	XCircle,
	AlertCircle,
	AlertTriangle,
	ChevronLeft,
	ChevronRight,
	Tag,
	Loader2,
	X,
	ShieldCheck,
} from "@lucide/vue";

const toast = useToastStore();

const orders = ref([]);

const pagination = ref({
	total: 0,
	totalPages: 1,
	currentPage: 1,
	limit: 10,
});

const statusCounts = ref({
	all: 0,
	pending: 0,
	processing: 0,
	shipping: 0,
	delivered: 0,
	cancelled: 0,
});

const paymentMethods = ref([]);

const isLoading = ref(false);
const isUpdatingStatus = ref(false);

const isDetailModalOpen = ref(false);
const isLoadingDetail = ref(false);
const selectedOrder = ref(null);

const isCancelModalOpen = ref(false);
const orderToCancel = ref(null);

const searchQuery = ref("");
const activeStatusTab = ref("all");
const selectedPaymentMethod = ref("all");
const selectedSort = ref("newest");
let searchTimeout = null;

const statusTabs = [
	{
		key: "all",
		label: "Tất cả đơn",
		countKey: "all",
		activeClass: "bg-brand-red text-white",
	},
	{
		key: "pending",
		label: "Chờ xác nhận",
		countKey: "pending",
		activeClass: "bg-brand-amber text-black font-black",
	},
	{
		key: "processing",
		label: "Đang chuẩn bị",
		countKey: "processing",
		activeClass: "bg-brand-cyan text-black font-black",
	},
	{
		key: "shipping",
		label: "Đang vận chuyển",
		countKey: "shipping",
		activeClass: "bg-purple-600 text-white font-black",
	},
	{
		key: "delivered",
		label: "Giao thành công",
		countKey: "delivered",
		activeClass: "bg-emerald-600 text-white font-black",
	},
	{
		key: "cancelled",
		label: "Đã hủy",
		countKey: "cancelled",
		activeClass: "bg-rose-600 text-white font-black",
	},
];

const onSearchInput = () => {
	clearTimeout(searchTimeout);
	searchTimeout = setTimeout(() => {
		pagination.value.currentPage = 1;
		fetchOrders();
	}, 400);
};

const onFilterChange = () => {
	pagination.value.currentPage = 1;
	fetchOrders();
};

const setStatusTab = (tabKey) => {
	activeStatusTab.value = tabKey;
	pagination.value.currentPage = 1;
	fetchOrders();
};

const goToPage = (page) => {
	if (page >= 1 && page <= pagination.value.totalPages) {
		pagination.value.currentPage = page;
		fetchOrders();
	}
};

const getStatusLabel = (status) => {
	switch (status) {
		case "pending":
			return "Chờ xác nhận";
		case "processing":
			return "Đang chuẩn bị";
		case "shipping":
			return "Đang vận chuyển";
		case "delivered":
			return "Giao thành công";
		case "cancelled":
			return "Đã hủy";
		default:
			return status || "--";
	}
};

const getStatusBadgeClass = (status) => {
	switch (status) {
		case "pending":
			return "bg-brand-amber/15 text-brand-amber border border-brand-amber/30";
		case "processing":
			return "bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/30";
		case "shipping":
			return "bg-purple-500/15 text-purple-400 border border-purple-500/30";
		case "delivered":
			return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
		case "cancelled":
			return "bg-rose-500/15 text-rose-400 border border-rose-500/30";
		default:
			return "bg-brand-border/40 text-brand-muted border border-brand-border";
	}
};

const getStatusIcon = (status) => {
	switch (status) {
		case "pending":
			return Clock;
		case "processing":
			return Package;
		case "shipping":
			return Truck;
		case "delivered":
			return CheckCircle2;
		case "cancelled":
			return XCircle;
		default:
			return Package;
	}
};

const formatPrice = (value) => {
	if (value === null || value === undefined) return "0 ₫";
	return new Intl.NumberFormat("vi-VN", {
		style: "currency",
		currency: "VND",
	}).format(value);
};

const formatDateTime = (dateString) => {
	if (!dateString) return "--";
	return new Date(dateString).toLocaleString("vi-VN", {
		hour: "2-digit",
		minute: "2-digit",
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const fetchOrders = async () => {
	isLoading.value = true;

	try {
		const params = {
			page: pagination.value.currentPage,
			limit: pagination.value.limit,
			sort: selectedSort.value,
		};

		if (searchQuery.value.trim()) {
			params.search = searchQuery.value.trim();
		}

		if (activeStatusTab.value !== "all") {
			params.status = activeStatusTab.value;
		}

		if (selectedPaymentMethod.value !== "all") {
			params.payment_method_id = selectedPaymentMethod.value;
		}

		const res = await api.get("/orders/admin/all", { params });

		orders.value = res.data?.orders || [];
		if (res.data?.pagination) {
			pagination.value = {
				...pagination.value,
				total: res.data.pagination.total,
				totalPages: res.data.pagination.totalPages,
				currentPage: res.data.pagination.currentPage,
			};
		}
		if (res.data?.statusCounts) {
			statusCounts.value = res.data.statusCounts;
		}
		if (res.data?.paymentMethods) {
			paymentMethods.value = res.data.paymentMethods;
		}
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const openDetailModal = async (order) => {
	isDetailModalOpen.value = true;
	isLoadingDetail.value = true;
	selectedOrder.value = null;

	try {
		const res = await api.get(`/orders/admin/${order.id}`);
		selectedOrder.value = res.data?.order || order;
	} catch (error) {
		toast.error(error.message);
		closeDetailModal();
	} finally {
		isLoadingDetail.value = false;
	}
};

const closeDetailModal = () => {
	isDetailModalOpen.value = false;
	selectedOrder.value = null;
};

const handleUpdateStatus = async (orderId, newStatus) => {
	isUpdatingStatus.value = true;

	try {
		const res = await api.patch(`/orders/admin/${orderId}/status`, {
			status: newStatus,
		});

		toast.success(res.message);

		if (selectedOrder.value && selectedOrder.value.id === orderId) {
			selectedOrder.value = res.data?.order || {
				...selectedOrder.value,
				status: newStatus,
			};
		}

		await fetchOrders();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isUpdatingStatus.value = false;
	}
};

const openCancelModal = (order) => {
	orderToCancel.value = order;
	isCancelModalOpen.value = true;
};

const closeCancelModal = () => {
	isCancelModalOpen.value = false;
	orderToCancel.value = null;
};

const confirmCancelOrder = async () => {
	if (!orderToCancel.value) return;

	await handleUpdateStatus(orderToCancel.value.id, "cancelled");
	closeCancelModal();
};

const handleAdminOrderEvent = () => {
	fetchOrders();
};

onMounted(() => {
	fetchOrders();
	const s = initSocket();
	if (s) {
		s.on("admin_order_created", handleAdminOrderEvent);
		s.on("admin_order_updated", handleAdminOrderEvent);
	}
});

onUnmounted(() => {
	const s = getSocket();
	if (s) {
		s.off("admin_order_created", handleAdminOrderEvent);
		s.off("admin_order_updated", handleAdminOrderEvent);
	}
});
</script>

<template>
	<div class="space-y-6">
		<div
			class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-card/50 p-6 rounded-2xl border border-brand-border/80 shadow-lg"
		>
			<div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text tracking-wide uppercase flex items-center gap-3"
				>
					<ShoppingBag class="text-brand-red" :size="24" />
					Quản Lý Đơn Hàng
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Theo dõi quy trình đặt hàng, đóng gói vận chuyển, thanh toán và xử lý
					trạng thái đơn hàng của khách
				</p>
			</div>

			<div class="flex items-center gap-2">
				<span
					class="px-3.5 py-2 rounded-xl bg-brand-card border border-brand-border text-xs text-brand-muted font-mono"
				>
					Tổng đơn hệ thống:
					<b class="text-brand-cyan">{{ statusCounts.all }}</b>
				</span>
			</div>
		</div>

		<div
			class="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold no-scrollbar"
		>
			<button
				v-for="tab in statusTabs"
				:key="tab.key"
				type="button"
				@click="setStatusTab(tab.key)"
				class="px-4 py-2.5 rounded-xl transition-all shrink-0 cursor-pointer flex items-center gap-2 border"
				:class="
					activeStatusTab === tab.key
						? `${tab.activeClass} border-transparent shadow-lg`
						: 'bg-brand-card hover:bg-brand-card/80 text-brand-muted hover:text-brand-text border-brand-border'
				"
			>
				<span>{{ tab.label }}</span>
				<span
					class="text-[10px] px-2 py-0.5 rounded-full font-mono"
					:class="
						activeStatusTab === tab.key
							? 'bg-black/30 text-white'
							: 'bg-brand-border/60 text-brand-muted'
					"
				>
					{{ statusCounts[tab.countKey] || 0 }}
				</span>
			</button>
		</div>

		<div
			class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-brand-card p-4 rounded-xl border border-brand-border"
		>
			<div class="relative flex-1 max-w-md">
				<Search
					:size="16"
					class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
				/>
				<input
					v-model="searchQuery"
					@input="onSearchInput"
					type="text"
					placeholder="Tìm mã đơn (#GZ4), tên khách, email, SĐT, địa chỉ..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<select
					v-model="selectedPaymentMethod"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả phương thức</option>
					<option v-for="pm in paymentMethods" :key="pm.id" :value="pm.id">
						{{ pm.name }}
					</option>
				</select>

				<select
					v-model="selectedSort"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="newest">Mới nhất trước</option>
					<option value="oldest">Cũ nhất trước</option>
					<option value="total_desc">Tổng tiền: Cao đến thấp</option>
					<option value="total_asc">Tổng tiền: Thấp đến cao</option>
				</select>

				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium shrink-0"
				>
					Kết quả: <b class="text-brand-text">{{ pagination.total }}</b>
				</span>
			</div>
		</div>

		<div
			class="bg-brand-card rounded-2xl border border-brand-border overflow-hidden shadow-xl"
		>
			<div class="overflow-x-auto">
				<table class="w-full text-left border-collapse text-xs">
					<thead>
						<tr
							class="border-b border-brand-border bg-brand-card/90 text-brand-muted uppercase font-bold text-[11px] tracking-wider"
						>
							<th class="py-3.5 px-4 w-24 text-center">Mã đơn</th>
							<th class="py-3.5 px-4">Khách hàng</th>
							<th class="py-3.5 px-4 max-w-55">Địa chỉ giao</th>
							<th class="py-3.5 px-4 text-center">Thanh toán</th>
							<th class="py-3.5 px-4 text-right">Tổng tiền</th>
							<th class="py-3.5 px-4 text-center">Thời gian</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
							<th class="py-3.5 px-4 text-right">Thao tác</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/50">
						<tr v-if="isLoading">
							<td colspan="8" class="py-14 text-center text-brand-muted">
								<Loader2
									class="animate-spin inline-block text-brand-red mb-2"
									:size="26"
								/>
								<p>Đang tải danh sách đơn hàng...</p>
							</td>
						</tr>

						<tr v-else-if="orders.length === 0">
							<td colspan="8" class="py-14 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="30"
								/>
								<p>Không tìm thấy đơn hàng nào phù hợp với bộ lọc!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="order in orders"
							:key="order.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3.5 px-4 text-center">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#GZ{{ order.id }}
								</span>
							</td>

							<td class="py-3.5 px-4">
								<div class="space-y-0.5">
									<div
										class="font-bold text-brand-text flex items-center gap-1.5"
									>
										<span>{{ order.customer_name }}</span>
									</div>
									<div
										v-if="order.customer_phone"
										class="text-brand-muted text-[11px] flex items-center gap-1 font-mono"
									>
										<span>{{ order.customer_phone }}</span>
									</div>
									<div
										v-if="order.customer_email"
										class="text-brand-muted/70 text-[10px] flex items-center gap-1"
									>
										<span class="truncate max-w-37.5">
											{{ order.customer_email }}
										</span>
									</div>
								</div>
							</td>

							<td class="py-3.5 px-4 max-w-55">
								<div
									class="flex items-start gap-1.5 text-brand-muted text-[11px]"
									:title="order.shipping_address"
								>
									<span class="line-clamp-2">{{ order.shipping_address }}</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center">
								<div class="inline-flex flex-col items-center gap-1">
									<span
										class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg font-mono text-[10px] font-bold border"
										:class="
											order.payment_method_name === 'COD'
												? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
												: 'bg-brand-cyan/10 text-brand-cyan border-brand-cyan/20'
										"
									>
										{{ order.payment_method_name || "COD" }}
									</span>
									<span
										v-if="order.payment_status === 'paid'"
										class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
									>
										<ShieldCheck :size="10" />
										Đã thanh toán
									</span>
									<span
										v-else
										class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand-muted/15 text-brand-muted border border-brand-border"
									>
										Chưa thanh toán
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-right">
								<div class="space-y-0.5">
									<span
										class="font-mono font-black text-sm text-brand-red block"
									>
										{{ formatPrice(order.total_amount) }}
									</span>
									<span
										v-if="order.coupon_code"
										class="text-[10px] text-emerald-400 flex items-center justify-end gap-1 font-mono"
									>
										<Tag :size="10" />
										-{{ formatPrice(order.discount_amount) }}
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center text-brand-muted text-[11px]">
								<div class="flex items-center justify-center gap-1">
									<span>
										{{ formatDateTime(order.order_date || order.created_at) }}
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center">
								<span
									class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
									:class="getStatusBadgeClass(order.status)"
								>
									{{ getStatusLabel(order.status) }}
								</span>
							</td>

							<td class="py-3.5 px-4 text-right space-x-1.5 shrink-0">
								<button
									type="button"
									@click="openDetailModal(order)"
									class="p-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer"
									title="Xem chi tiết đơn hàng"
								>
									<Eye :size="15" />
								</button>

								<button
									v-if="order.status === 'pending'"
									type="button"
									@click="handleUpdateStatus(order.id, 'processing')"
									:disabled="isUpdatingStatus"
									class="p-1.5 rounded-lg bg-brand-cyan/15 hover:bg-brand-cyan text-brand-cyan hover:text-black transition-colors cursor-pointer"
									title="Xác nhận & Chuẩn bị hàng"
								>
									<Package :size="15" />
								</button>

								<button
									v-if="order.status === 'processing'"
									type="button"
									@click="handleUpdateStatus(order.id, 'shipping')"
									:disabled="isUpdatingStatus"
									class="p-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500 text-purple-400 hover:text-white transition-colors cursor-pointer"
									title="Bắt đầu giao hàng"
								>
									<Truck :size="15" />
								</button>

								<button
									v-if="order.status === 'shipping'"
									type="button"
									@click="handleUpdateStatus(order.id, 'delivered')"
									:disabled="isUpdatingStatus"
									class="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-white transition-colors cursor-pointer"
									title="Xác nhận đã giao thành công"
								>
									<CheckCircle2 :size="15" />
								</button>

								<button
									v-if="
										['pending', 'processing', 'shipping'].includes(order.status)
									"
									type="button"
									@click="openCancelModal(order)"
									class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
									title="Hủy đơn hàng (hoàn kho)"
								>
									<XCircle :size="15" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="orders.length > 0"
				class="px-4 py-3 border-t border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-brand-card/60"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text">
						{{ (pagination.currentPage - 1) * pagination.limit + 1 }}
					</b>
					-
					<b class="text-brand-text">
						{{
							Math.min(
								pagination.currentPage * pagination.limit,
								pagination.total,
							)
						}}
					</b>
					trên tổng số
					<b class="text-brand-text">{{ pagination.total }}</b> đơn hàng
				</span>

				<div class="flex items-center gap-1.5">
					<button
						type="button"
						@click="goToPage(pagination.currentPage - 1)"
						:disabled="pagination.currentPage === 1"
						class="p-1.5 rounded-lg border border-brand-border bg-brand-card hover:bg-brand-border/40 text-brand-muted hover:text-brand-text disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
						title="Trang trước"
					>
						<ChevronLeft :size="16" />
					</button>

					<button
						v-for="page in pagination.totalPages"
						:key="page"
						type="button"
						@click="goToPage(page)"
						class="w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition-all cursor-pointer"
						:class="
							pagination.currentPage === page
								? 'bg-brand-red text-white shadow-sm'
								: 'border border-brand-border bg-brand-card text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
						"
					>
						{{ page }}
					</button>

					<button
						type="button"
						@click="goToPage(pagination.currentPage + 1)"
						:disabled="pagination.currentPage === pagination.totalPages"
						class="p-1.5 rounded-lg border border-brand-border bg-brand-card hover:bg-brand-border/40 text-brand-muted hover:text-brand-text disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
						title="Trang sau"
					>
						<ChevronRight :size="16" />
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isDetailModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto"
			>
				<div
					class="px-6 py-4 border-b border-brand-border flex items-center justify-between bg-brand-card/90 shrink-0"
				>
					<div class="flex items-center gap-3">
						<div
							class="w-9 h-9 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red"
						>
							<ShoppingBag :size="18" />
						</div>
						<div>
							<h2
								class="text-base sm:text-lg font-bold font-display text-brand-text flex items-center gap-2.5"
							>
								Chi Tiết Đơn Hàng #GZ{{ selectedOrder?.id }}
								<span
									v-if="selectedOrder"
									class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
									:class="getStatusBadgeClass(selectedOrder.status)"
								>
									<component
										:is="getStatusIcon(selectedOrder.status)"
										:size="11"
									/>
									{{ getStatusLabel(selectedOrder.status) }}
								</span>
							</h2>
							<p class="text-[11px] text-brand-muted mt-0.5">
								Thông tin người nhận, hình thức thanh toán và các mặt hàng trong
								đơn
							</p>
						</div>
					</div>

					<button
						type="button"
						@click="closeDetailModal"
						class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/40 transition-colors"
					>
						<X :size="18" />
					</button>
				</div>

				<div class="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
					<div
						v-if="isLoadingDetail"
						class="py-14 text-center text-brand-muted"
					>
						<Loader2
							class="animate-spin inline-block text-brand-red mb-2"
							:size="26"
						/>
						<p>Đang tải thông tin chi tiết đơn hàng...</p>
					</div>

					<template v-else-if="selectedOrder">
						<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
							<div
								class="bg-[#0b0f19] border border-brand-border/70 rounded-xl p-4 space-y-2.5"
							>
								<span
									class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
								>
									Khách hàng
								</span>
								<p class="text-sm font-bold text-brand-text truncate">
									{{ selectedOrder.customer_name }}
								</p>
								<div class="space-y-1 text-xs text-brand-muted">
									<p class="font-mono">
										{{ selectedOrder.customer_phone || "Chưa cập nhật SĐT" }}
									</p>
									<p class="truncate text-brand-muted/80">
										{{ selectedOrder.customer_email }}
									</p>
								</div>
							</div>

							<div
								class="bg-[#0b0f19] border border-brand-border/70 rounded-xl p-4 space-y-2"
							>
								<span
									class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
								>
									Thanh toán
								</span>
								<div class="flex items-center gap-2 flex-wrap">
									<span class="text-sm font-bold text-brand-text">
										{{ selectedOrder.payment_method_name || "COD" }}
									</span>
									<span
										v-if="selectedOrder.payment_status === 'paid'"
										class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
									>
										<ShieldCheck :size="11" />
										Đã thanh toán
									</span>
									<span
										v-else
										class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-brand-amber/15 text-brand-amber border border-brand-amber/30"
									>
										Chưa thanh toán
									</span>
								</div>
								<p
									v-if="selectedOrder.payos_order_code"
									class="text-[11px] font-mono text-brand-cyan"
								>
									Mã GD: #{{ selectedOrder.payos_order_code }}
								</p>
								<p
									class="text-xs text-brand-muted leading-relaxed line-clamp-2"
									:title="selectedOrder.shipping_address"
								>
									{{ selectedOrder.shipping_address }}
								</p>
							</div>

							<div
								class="bg-[#0b0f19] border border-brand-border/70 rounded-xl p-4 space-y-2.5"
							>
								<span
									class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
								>
									Nhân viên xử lý
								</span>
								<p class="text-sm font-bold text-brand-text">
									{{ selectedOrder.processor_name || "Chưa phân công" }}
								</p>
								<div class="space-y-1 text-xs text-brand-muted">
									<p v-if="selectedOrder.processed_at">
										Duyệt: {{ formatDateTime(selectedOrder.processed_at) }}
									</p>
									<p v-if="selectedOrder.delivery_date">
										Giao: {{ formatDateTime(selectedOrder.delivery_date) }}
									</p>
									<p
										v-if="
											!selectedOrder.processed_at &&
											!selectedOrder.delivery_date
										"
										class="italic text-brand-muted/60"
									>
										Chờ xử lý
									</p>
								</div>
							</div>

							<div
								class="bg-[#0b0f19] border border-brand-border/70 rounded-xl p-4 space-y-2.5"
							>
								<span
									class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
								>
									Tổng thanh toán
								</span>
								<p
									class="text-base font-bold font-mono text-brand-text tracking-tight"
								>
									{{ formatPrice(selectedOrder.total_amount) }}
								</p>
								<div class="space-y-1 text-xs text-brand-muted">
									<div
										v-if="selectedOrder.coupon_code"
										class="flex items-center justify-between"
									>
										<span>Mã giảm ({{ selectedOrder.coupon_code }}):</span>
										<span class="font-mono text-emerald-400">
											-{{ formatPrice(selectedOrder.discount_amount) }}
										</span>
									</div>
									<div class="flex items-center justify-between">
										<span>Phí vận chuyển:</span>
										<span class="font-mono">
											{{
												Number(selectedOrder.shipping_fee) === 0
													? "Miễn phí"
													: formatPrice(selectedOrder.shipping_fee)
											}}
										</span>
									</div>
								</div>
							</div>
						</div>

						<div class="space-y-3">
							<h3
								class="font-bold text-brand-text uppercase tracking-wider text-[11px] flex items-center gap-2"
							>
								<Package :size="14" class="text-brand-cyan" />
								Mặt Hàng Trong Đơn ({{ selectedOrder.items?.length || 0 }})
							</h3>

							<div
								class="border border-brand-border rounded-xl overflow-hidden bg-[#0b0f19]"
							>
								<table class="w-full text-left border-collapse text-xs">
									<thead>
										<tr
											class="border-b border-brand-border bg-brand-card/90 text-brand-muted uppercase font-bold text-[10px] tracking-wider"
										>
											<th class="py-2.5 px-3 w-10 text-center">STT</th>
											<th class="py-2.5 px-3 w-14 text-center">Ảnh</th>
											<th class="py-2.5 px-3">Tên sản phẩm</th>
											<th class="py-2.5 px-3 text-center w-24">Tồn kho</th>
											<th class="py-2.5 px-3 text-right w-32">Đơn giá</th>
											<th class="py-2.5 px-3 text-center w-20">SL</th>
											<th class="py-2.5 px-3 text-right w-36">Thành tiền</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-brand-border/40">
										<tr
											v-for="(item, idx) in selectedOrder.items"
											:key="item.id || idx"
											class="hover:bg-brand-card/30 transition-colors"
										>
											<td
												class="py-2.5 px-3 text-center text-brand-muted font-mono"
											>
												{{ idx + 1 }}
											</td>
											<td class="py-2.5 px-3 text-center">
												<div
													class="w-10 h-10 rounded-lg bg-brand-border/40 overflow-hidden border border-brand-border mx-auto shrink-0 flex items-center justify-center"
												>
													<img
														v-if="item.product_image"
														:src="item.product_image"
														:alt="item.product_name"
														class="w-full h-full object-cover"
													/>
													<Package
														v-else
														:size="16"
														class="text-brand-muted/60"
													/>
												</div>
											</td>
											<td class="py-2.5 px-3">
												<span class="font-bold text-brand-text block">
													{{ item.product_name }}
												</span>
												<span
													v-if="item.product_slug"
													class="text-[10px] font-mono text-brand-muted/70 block"
												>
													{{ item.product_slug }}
												</span>
											</td>
											<td
												class="py-2.5 px-3 text-center font-mono text-brand-muted"
											>
												{{ item.current_stock ?? "--" }}
											</td>
											<td
												class="py-2.5 px-3 text-right font-mono text-brand-muted"
											>
												{{ formatPrice(item.price) }}
											</td>
											<td
												class="py-2.5 px-3 text-center font-mono font-bold text-brand-text"
											>
												{{ item.quantity }}
											</td>
											<td
												class="py-2.5 px-3 text-right font-mono font-bold text-brand-cyan"
											>
												{{ formatPrice(item.subtotal) }}
											</td>
										</tr>
									</tbody>
								</table>
							</div>
						</div>
					</template>
				</div>

				<div
					class="px-6 py-4 border-t border-brand-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-brand-card/90 shrink-0 text-xs"
				>
					<div class="flex flex-wrap items-center gap-2">
						<template v-if="selectedOrder?.status === 'pending'">
							<button
								type="button"
								@click="handleUpdateStatus(selectedOrder.id, 'processing')"
								:disabled="isUpdatingStatus"
								class="flex items-center gap-1.5 px-4 py-2 bg-brand-cyan hover:bg-brand-cyan/90 text-black font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
							>
								<Loader2
									v-if="isUpdatingStatus"
									class="animate-spin"
									:size="14"
								/>
								<Package v-else :size="14" />
								<span>Xác Nhận & Chuẩn Bị Hàng</span>
							</button>

							<button
								type="button"
								@click="openCancelModal(selectedOrder)"
								:disabled="isUpdatingStatus"
								class="flex items-center gap-1.5 px-4 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
							>
								<XCircle :size="14" />
								<span>Hủy Đơn Hàng</span>
							</button>
						</template>

						<template v-else-if="selectedOrder?.status === 'processing'">
							<button
								type="button"
								@click="handleUpdateStatus(selectedOrder.id, 'shipping')"
								:disabled="isUpdatingStatus"
								class="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
							>
								<Loader2
									v-if="isUpdatingStatus"
									class="animate-spin"
									:size="14"
								/>
								<Truck v-else :size="14" />
								<span>Bắt Đầu Giao Hàng</span>
							</button>

							<button
								type="button"
								@click="openCancelModal(selectedOrder)"
								:disabled="isUpdatingStatus"
								class="flex items-center gap-1.5 px-4 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
							>
								<XCircle :size="14" />
								<span>Hủy Đơn Hàng</span>
							</button>
						</template>

						<template v-else-if="selectedOrder?.status === 'shipping'">
							<button
								type="button"
								@click="handleUpdateStatus(selectedOrder.id, 'delivered')"
								:disabled="isUpdatingStatus"
								class="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
							>
								<Loader2
									v-if="isUpdatingStatus"
									class="animate-spin"
									:size="14"
								/>
								<CheckCircle2 v-else :size="14" />
								<span>Giao Thành Công</span>
							</button>

							<button
								type="button"
								@click="openCancelModal(selectedOrder)"
								:disabled="isUpdatingStatus"
								class="flex items-center gap-1.5 px-4 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
							>
								<XCircle :size="14" />
								<span>Khách Từ Chối / Hủy Đơn</span>
							</button>
						</template>

						<div
							v-else-if="selectedOrder?.status === 'delivered'"
							class="text-emerald-400 font-bold flex items-center gap-1.5"
						>
							<CheckCircle2 :size="15" />
							<span
								>Đơn hàng đã được giao thành công và hoàn tất giao dịch.</span
							>
						</div>

						<div
							v-else-if="selectedOrder?.status === 'cancelled'"
							class="text-rose-400 font-bold flex items-center gap-1.5"
						>
							<XCircle :size="15" />
							<span>
								Đơn hàng đã bị hủy. Toàn bộ sản phẩm đã được hoàn lại tồn kho.
							</span>
						</div>
					</div>

					<button
						type="button"
						@click="closeDetailModal"
						class="px-5 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors font-medium cursor-pointer"
					>
						Đóng
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isCancelModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
			>
				<div class="flex items-start gap-3.5">
					<div
						class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0"
					>
						<AlertTriangle :size="22" />
					</div>
					<div>
						<h3 class="text-base font-bold font-display text-brand-text">
							Xác Nhận Hủy Đơn Hàng
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							Bạn có chắc chắn muốn hủy đơn hàng
							<b class="text-brand-red">#GZ{{ orderToCancel?.id }}</b> của khách
							hàng
							<b class="text-brand-text">{{ orderToCancel?.customer_name }}</b
							>?
						</p>
					</div>
				</div>

				<div
					class="bg-rose-500/5 border border-rose-500/20 rounded-xl p-3 text-[11px] text-rose-300 space-y-1"
				>
					<p class="font-bold">Lưu ý khi hủy đơn:</p>
					<p>
						Hệ thống sẽ tự động cộng hoàn lại toàn bộ số lượng sản phẩm trong
						đơn vào kho hàng, đồng thời hoàn lại lượt sử dụng mã giảm giá (nếu
						có).
					</p>
				</div>

				<div class="flex items-center justify-end gap-3 pt-2">
					<button
						type="button"
						@click="closeCancelModal"
						:disabled="isUpdatingStatus"
						class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors text-xs font-medium cursor-pointer"
					>
						Không, giữ lại
					</button>
					<button
						type="button"
						@click="confirmCancelOrder"
						:disabled="isUpdatingStatus"
						class="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-lg cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isUpdatingStatus" class="animate-spin" :size="14" />
						<span>
							{{ isUpdatingStatus ? "Đang hủy..." : "Xác Nhận Hủy Đơn" }}
						</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
