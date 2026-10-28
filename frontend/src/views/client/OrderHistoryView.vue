<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { initSocket, getSocket } from "../../services/socket.js";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "../../stores/auth.js";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import OrderReviewModal from "../../components/client/OrderReviewModal.vue";
import api from "../../services/api.js";
import {
	Clock,
	Package,
	Truck,
	CheckCircle2,
	XCircle,
	Star,
	PackageX,
	Sparkles,
	Loader2,
	AlertTriangle,
	X,
	ShieldCheck,
	QrCode,
} from "@lucide/vue";

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const cartStore = useCartStore();
const toast = useToastStore();

const orders = ref([]);
const isLoading = ref(true);
const highlightedOrderId = ref(null);

const handleOrderStatusUpdated = (data) => {
	if (!data || !data.orderId) return;

	const target = orders.value.find(
		(o) => Number(o.id) === Number(data.orderId),
	);
	if (target) {
		target.status = data.status;
		if (data.paymentStatus) {
			target.payment_status = data.paymentStatus;
		}

		// Kích hoạt hiệu ứng nổi bật đơn hàng vừa cập nhật trong 4.5 giây
		highlightedOrderId.value = Number(data.orderId);
		setTimeout(() => {
			if (highlightedOrderId.value === Number(data.orderId)) {
				highlightedOrderId.value = null;
			}
		}, 4500);
	} else {
		fetchOrders();
	}
};
const activeStatus = ref("all");

const isReviewModalOpen = ref(false);
const orderToReview = ref(null);

const openReviewModal = (order) => {
	orderToReview.value = order;
	isReviewModalOpen.value = true;
};

const closeReviewModal = () => {
	isReviewModalOpen.value = false;
	orderToReview.value = null;
};

const isCancelModalOpen = ref(false);
const orderToCancel = ref(null);
const isCancelling = ref(false);

const statusTabs = [
	{ key: "all", label: "Tất cả" },
	{ key: "pending", label: "Chờ xác nhận" },
	{ key: "processing", label: "Đang xử lý" },
	{ key: "shipping", label: "Đang giao" },
	{ key: "delivered", label: "Đã giao" },
	{ key: "cancelled", label: "Đã hủy" },
];

const filteredOrders = computed(() => {
	if (activeStatus.value === "all") return orders.value;
	return orders.value.filter((o) => o.status === activeStatus.value);
});

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const formatDate = (dateStr) => {
	if (!dateStr) return "--";
	const d = new Date(dateStr);
	return d.toLocaleString("vi-VN", {
		hour: "2-digit",
		minute: "2-digit",
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const getStatusCount = (statusKey) => {
	if (statusKey === "all") return orders.value.length;
	return orders.value.filter((o) => o.status === statusKey).length;
};

const getStatusLabel = (status) => {
	switch (status) {
		case "pending":
			return "Chờ xác nhận";
		case "processing":
			return "Đang chuẩn bị hàng";
		case "shipping":
			return "Đang vận chuyển";
		case "delivered":
			return "Giao thành công";
		case "cancelled":
			return "Đã hủy";
		default:
			return status;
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

const getStatusBadgeClass = (status) => {
	switch (status) {
		case "pending":
			return "bg-brand-amber/15 text-brand-amber border-brand-amber/30";
		case "processing":
			return "bg-brand-cyan/15 text-brand-cyan border-brand-cyan/30";
		case "shipping":
			return "bg-purple-500/15 text-purple-400 border-purple-500/30";
		case "delivered":
			return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
		case "cancelled":
			return "bg-brand-red/15 text-brand-red border-brand-red/30";
		default:
			return "bg-brand-border text-brand-muted border-brand-border";
	}
};

const fetchOrders = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/orders");
		orders.value = res.data?.orders || [];
	} catch (error) {
		console.error("Không thể tải danh sách đơn hàng:", error);
		toast.error(error.message);
	} finally {
		isLoading.value = false;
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

	isCancelling.value = true;
	try {
		const res = await api.patch(`/orders/${orderToCancel.value.id}/cancel`);
		toast.success(res.message);
		closeCancelModal();
		await fetchOrders();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isCancelling.value = false;
	}
};

const isPayingOrderId = ref(null);

const handlePayOrder = async (order) => {
	isPayingOrderId.value = order.id;
	try {
		const res = await api.get(`/payment/order/${order.id}/status`);
		const checkoutUrl = res.data?.payos?.checkoutUrl;
		if (checkoutUrl) {
			window.location.href = checkoutUrl;
		} else {
			toast.error("Không thể mở liên kết thanh toán!");
		}
	} catch (error) {
		console.error("Lỗi khi mở thanh toán:", error);
		toast.error(error.message || "Không thể thực hiện thanh toán!");
	} finally {
		isPayingOrderId.value = null;
	}
};

const repurchaseOrder = (order) => {
	if (!order.items || order.items.length === 0) return;

	for (const item of order.items) {
		cartStore.addItem(
			{
				id: item.product_id,
				name: item.name,
				slug: item.slug,
				brand_name: item.brand_name || "",
				price: item.price,
				stock_quantity: 99,
				image_url: item.image_url,
			},
			item.quantity,
		);
	}
	toast.success("Đã thêm các sản phẩm trong đơn vào giỏ hàng!");
	router.push("/cart");
};

onMounted(async () => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để xem lịch sử đơn hàng!");
		router.push({ path: "/login", query: { redirect: "/orders" } });
		return;
	}

	const queryOrderId = route.query.orderId;
	const isCancel = route.query.cancel === "true";

	if (queryOrderId) {
		try {
			const res = await api.get(`/payment/order/${queryOrderId}/status`);
			if (res.data?.order?.payment_status === "paid") {
				toast.success(`Đơn hàng #${queryOrderId} đã thanh toán thành công!`);
			}
		} catch (err) {
			console.warn("Không thể đồng bộ trạng thái đơn hàng:", err);
		}
		router.replace({ path: "/orders" });
	} else if (isCancel) {
		toast.info(
			"Giao dịch thanh toán chưa hoàn tất. Bạn có thể thanh toán lại bất kỳ lúc nào!",
		);
		router.replace({ path: "/orders" });
	}

	await fetchOrders();

	const s = initSocket();
	if (s) {
		s.on("order_status_updated", handleOrderStatusUpdated);
	}
});

onUnmounted(() => {
	const s = getSocket();
	if (s) {
		s.off("order_status_updated", handleOrderStatusUpdated);
	}
});
</script>

<template>
	<div class="max-w-5xl mx-auto space-y-6">
		<div
			class="flex items-center justify-between pb-3 border-b border-brand-border/60"
		>
			<div class="flex items-center gap-3">
				<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0"></div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider"
				>
					ĐƠN MUA CỦA TÔI
				</h1>
			</div>
			<span class="text-xs text-brand-muted">
				{{ filteredOrders.length }} đơn hàng
			</span>
		</div>

		<div
			class="flex items-center gap-2 overflow-x-auto pb-2 border-b border-brand-border/60 text-xs font-bold no-scrollbar"
		>
			<button
				v-for="tab in statusTabs"
				:key="tab.key"
				type="button"
				@click="activeStatus = tab.key"
				class="px-4 py-2.5 rounded-xl transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
				:class="
					activeStatus === tab.key
						? 'bg-brand-red text-white shadow-md'
						: 'bg-brand-card hover:bg-brand-card-hover text-brand-muted hover:text-brand-text border border-brand-border'
				"
			>
				<span>{{ tab.label }}</span>
				<span
					class="text-[10px] px-1.5 py-0.2 rounded-full"
					:class="
						activeStatus === tab.key
							? 'bg-white/20 text-white'
							: 'bg-brand-border text-brand-muted'
					"
				>
					{{ getStatusCount(tab.key) }}
				</span>
			</button>
		</div>

		<div
			v-if="isLoading"
			class="py-24 text-center space-y-3 bg-brand-card rounded-2xl border border-brand-border shadow-lg"
		>
			<Loader2 class="animate-spin text-brand-red mx-auto" :size="32" />
			<p class="text-xs text-brand-muted">Đang tải lịch sử đơn hàng...</p>
		</div>

		<div v-else-if="filteredOrders.length > 0" class="space-y-4">
			<div
				v-for="order in filteredOrders"
				:key="order.id"
				class="p-5 rounded-2xl bg-brand-card border space-y-4 shadow-lg transition-all duration-500"
				:class="
					highlightedOrderId === Number(order.id)
						? 'border-brand-cyan ring-2 ring-brand-cyan/80 shadow-2xl shadow-brand-cyan/20'
						: 'border-brand-border'
				"
			>
				<div
					class="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-brand-border/60 text-xs"
				>
					<div class="flex items-center gap-3">
						<span
							class="font-mono font-bold text-brand-cyan bg-brand-border/60 px-2.5 py-1 rounded-lg"
						>
							#GZ{{ order.id }}
						</span>
						<span class="text-brand-muted">
							Đặt lúc: {{ formatDate(order.order_date || order.created_at) }}
						</span>
					</div>

					<div class="flex items-center gap-2">
						<span
							v-if="highlightedOrderId === Number(order.id)"
							class="text-[10px] bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40 px-2.5 py-0.5 rounded-full font-bold animate-pulse flex items-center gap-1 shadow-sm shadow-brand-cyan/20"
						>
							<Sparkles :size="11" />
							<span>Vừa cập nhật</span>
						</span>

						<div
							class="flex items-center gap-1.5 px-3 py-1 rounded-full border font-bold text-[11px] transition-all"
							:class="getStatusBadgeClass(order.status)"
						>
							<component :is="getStatusIcon(order.status)" :size="14" />
							<span>{{ getStatusLabel(order.status) }}</span>
						</div>
					</div>
				</div>

				<div class="space-y-3">
					<div
						v-for="item in order.items"
						:key="item.product_id"
						class="flex items-center gap-3 text-xs"
					>
						<div
							class="w-16 h-16 rounded-xl bg-brand-border/40 overflow-hidden shrink-0 border border-brand-border"
						>
							<img
								v-if="item.image_url"
								:src="item.image_url"
								:alt="item.name"
								class="w-full h-full object-cover"
							/>
							<div
								v-else
								class="w-full h-full flex items-center justify-center bg-brand-border/20 text-brand-muted/40"
							>
								<Package :size="20" />
							</div>
						</div>
						<div class="flex-1 overflow-hidden space-y-1">
							<span
								v-if="item.brand_name"
								class="text-[10px] font-bold text-brand-cyan uppercase bg-brand-border px-1.5 py-0.5 rounded inline-block"
							>
								{{ item.brand_name }}
							</span>
							<h4 class="font-bold text-brand-text truncate">
								{{ item.name }}
							</h4>
							<p
								class="text-[11px] text-brand-muted flex items-center gap-1.5 flex-wrap"
							>
								<span>
									Số lượng:
									<b class="text-brand-text">{{ item.quantity }}</b>
								</span>
								<span class="text-brand-border">|</span>
								<span>Đơn giá: {{ formatPrice(item.price) }}</span>
							</p>
						</div>
						<div class="text-right shrink-0">
							<span class="font-display font-black text-brand-red text-sm">
								{{ formatPrice(item.price * item.quantity) }}
							</span>
						</div>
					</div>
				</div>

				<div
					class="p-3.5 rounded-xl bg-brand-bg/60 border border-brand-border/60 text-xs space-y-1.5 text-brand-muted"
				>
					<p>
						<b class="text-brand-text">Địa chỉ giao:</b>
						{{ order.shipping_address }}
					</p>
					<div class="flex items-center gap-2 flex-wrap">
						<b class="text-brand-text">Hình thức thanh toán:</b>
						<span>
							{{
								order.payment_method_name || "Thanh toán khi nhận hàng (COD)"
							}}
						</span>

						<span
							v-if="order.payment_status === 'paid'"
							class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
						>
							<ShieldCheck :size="12" />
							Đã thanh toán
						</span>
						<span
							v-else-if="order.payos_order_code"
							class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-brand-amber/15 text-brand-amber border border-brand-amber/30"
						>
							<Clock :size="12" />
							Chưa thanh toán (VietQR)
						</span>
						<span
							v-else
							class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-brand-border/60 text-brand-muted border border-brand-border"
						>
							Chưa thanh toán (COD)
						</span>
					</div>
				</div>

				<div
					class="flex items-center justify-between flex-wrap gap-4 pt-2 border-t border-brand-border/60"
				>
					<div class="text-xs space-y-0.5">
						<div class="text-brand-muted flex items-center gap-2">
							<span v-if="order.discount_amount > 0">
								Voucher:
								<b class="text-emerald-400 font-mono">
									-{{ formatPrice(order.discount_amount) }}
								</b>
							</span>
							<span class="text-brand-border">|</span>
							<span>
								Phí ship:
								<b
									:class="
										Number(order.shipping_fee) === 0
											? 'text-emerald-400'
											: 'text-brand-text'
									"
								>
									{{
										Number(order.shipping_fee) === 0
											? "0₫ (Freeship)"
											: formatPrice(order.shipping_fee)
									}}
								</b>
							</span>
						</div>
						<div>
							<span class="text-brand-muted">Tổng thanh toán: </span>
							<span class="text-lg font-black font-display text-brand-red">
								{{ formatPrice(order.total_amount) }}
							</span>
						</div>
					</div>

					<div class="flex items-center gap-2 flex-wrap">
						<button
							v-if="
								order.payos_order_code &&
								order.payment_status === 'unpaid' &&
								order.status === 'pending'
							"
							type="button"
							:disabled="isPayingOrderId === order.id"
							@click="handlePayOrder(order)"
							class="px-3.5 py-2 rounded-xl bg-brand-amber hover:bg-amber-500 text-black text-xs font-bold transition-all shadow-md inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
						>
							<Loader2
								v-if="isPayingOrderId === order.id"
								:size="14"
								class="animate-spin"
							/>
							<QrCode v-else :size="14" />
							<span>{{
								isPayingOrderId === order.id ? "Đang chuyển..." : "Thanh toán"
							}}</span>
						</button>
						<button
							v-if="order.status === 'pending'"
							type="button"
							@click="openCancelModal(order)"
							class="px-4 py-2 rounded-xl bg-brand-red/10 hover:bg-brand-red text-brand-red hover:text-white border border-brand-red text-xs font-bold transition-all cursor-pointer"
						>
							Hủy đơn hàng
						</button>

						<span
							v-if="order.status === 'shipping'"
							class="text-[11px] text-purple-400 font-semibold flex items-center gap-1.5"
						>
							<Truck :size="14" />
							<span>Bưu tá đang phát hàng tới bạn</span>
						</span>

						<template v-if="order.status === 'delivered'">
							<button
								type="button"
								@click="repurchaseOrder(order)"
								class="px-4 py-2 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-text text-xs font-bold transition-all cursor-pointer"
							>
								Mua lại
							</button>
							<button
								type="button"
								@click="openReviewModal(order)"
								class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center gap-1.5"
							>
								<Star :size="14" />
								<span>Đánh giá</span>
							</button>
						</template>

						<button
							v-if="order.status === 'cancelled'"
							type="button"
							@click="repurchaseOrder(order)"
							class="px-4 py-2 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-text text-xs font-bold transition-all cursor-pointer"
						>
							Mua lại
						</button>
					</div>
				</div>
			</div>
		</div>

		<div v-else class="py-16 text-center space-y-4 max-w-sm mx-auto">
			<div
				class="w-20 h-20 mx-auto rounded-3xl bg-brand-card border border-brand-border flex items-center justify-center text-brand-muted/40 shadow-inner"
			>
				<PackageX :size="40" class="text-brand-muted/40" />
			</div>
			<div>
				<h3
					class="text-base font-bold font-display uppercase tracking-wider text-brand-text"
				>
					Chưa có đơn hàng nào
				</h3>
				<p class="text-xs text-brand-muted mt-1">
					Không có đơn hàng nào thuộc trạng thái này.
				</p>
			</div>
			<router-link
				to="/products"
				class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
			>
				<Sparkles :size="14" />
				<span>Khám phá sản phẩm ngay</span>
			</router-link>
		</div>

		<div
			v-if="isCancelModalOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
			@click.self="closeCancelModal"
		>
			<div
				class="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200"
			>
				<div
					class="flex items-center justify-between pb-3 border-b border-brand-border/60"
				>
					<div class="flex items-center gap-2.5">
						<div
							class="w-8 h-8 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red"
						>
							<AlertTriangle :size="18" />
						</div>
						<h3
							class="font-bold text-sm text-brand-text uppercase tracking-wider font-display"
						>
							Xác nhận hủy đơn hàng
						</h3>
					</div>
					<button
						type="button"
						@click="closeCancelModal"
						class="text-brand-muted hover:text-brand-text transition-colors cursor-pointer"
					>
						<X :size="18" />
					</button>
				</div>

				<div class="space-y-2 text-xs text-brand-muted leading-relaxed">
					<p>
						Bạn có chắc chắn muốn hủy đơn hàng
						<b class="text-brand-cyan font-mono">#GZ{{ orderToCancel?.id }}</b>
						không?
					</p>
					<p class="text-brand-amber">
						Lưu ý: Sau khi hủy, đơn hàng sẽ chuyển sang trạng thái "Đã hủy" và
						tồn kho sản phẩm sẽ được tự động hoàn lại.
					</p>
				</div>

				<div class="flex items-center justify-end gap-3 pt-2">
					<button
						type="button"
						@click="closeCancelModal"
						:disabled="isCancelling"
						class="px-4 py-2.5 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-muted hover:text-brand-text text-xs font-bold transition-all cursor-pointer"
					>
						Đóng
					</button>
					<button
						type="button"
						@click="confirmCancelOrder"
						:disabled="isCancelling"
						class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center gap-2"
					>
						<Loader2 v-if="isCancelling" class="animate-spin" :size="14" />
						<span>{{ isCancelling ? "Đang hủy..." : "Xác nhận hủy" }}</span>
					</button>
				</div>
			</div>
		</div>

		<OrderReviewModal
			:is-open="isReviewModalOpen"
			:order="orderToReview"
			@close="closeReviewModal"
			@reviewed="fetchOrders"
		/>
	</div>
</template>
