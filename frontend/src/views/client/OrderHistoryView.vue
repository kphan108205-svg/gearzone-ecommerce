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

		<div v-if="filteredOrders.length > 0" class="space-y-4">
			<div
				v-for="order in filteredOrders"
				:key="order.id"
				class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-lg transition-all"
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
							Đặt lúc: {{ formatDate(order.order_date) }}
						</span>
					</div>

					<div
						class="flex items-center gap-1.5 px-3 py-1 rounded-full border font-bold text-[11px]"
						:class="getStatusBadgeClass(order.status)"
					>
						<component :is="getStatusIcon(order.status)" :size="14" />
						<span>{{ getStatusLabel(order.status) }}</span>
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
								:src="item.image_url"
								:alt="item.name"
								class="w-full h-full object-cover"
							/>
						</div>
						<div class="flex-1 overflow-hidden space-y-1">
							<span
								class="text-[10px] font-bold text-brand-cyan uppercase bg-brand-border px-1.5 py-0.5 rounded inline-block"
							>
								{{ item.brand_name }}
							</span>
							<h4 class="font-bold text-brand-text truncate">
								{{ item.name }}
							</h4>
							<p class="text-[11px] text-brand-muted">
								Số lượng: <b class="text-brand-text">{{ item.quantity }}</b> •
								Đơn giá: {{ formatPrice(item.price) }}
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
					class="p-3.5 rounded-xl bg-brand-bg/60 border border-brand-border/60 text-xs space-y-1 text-brand-muted"
				>
					<p>
						<b class="text-brand-text">Địa chỉ giao:</b>
						{{ order.shipping_address }}
					</p>
					<p>
						<b class="text-brand-text">Hình thức thanh toán:</b>
						{{ order.payment_method_name }}
					</p>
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
							<span>
								• Phí ship:
								<b
									:class="
										order.shipping_fee === 0
											? 'text-emerald-400'
											: 'text-brand-text'
									"
								>
									{{
										order.shipping_fee === 0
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

					<div class="flex items-center gap-2">
						<button
							v-if="order.status === 'pending'"
							type="button"
							@click="cancelOrder(order.id)"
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
							<router-link
								:to="`/products/${order.items[0]?.slug}`"
								class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center gap-1.5"
							>
								<Star :size="14" />
								<span>Đánh giá</span>
							</router-link>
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
	</div>
</template>

<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import { useToastStore } from "../../stores/toast.js";
import {
	Clock,
	Package,
	Truck,
	CheckCircle2,
	XCircle,
	Star,
	PackageX,
	Sparkles,
} from "@lucide/vue";

const router = useRouter();
const toast = useToastStore();

const activeStatus = ref("all");

const statusTabs = [
	{ key: "all", label: "Tất cả" },
	{ key: "pending", label: "Chờ xác nhận" },
	{ key: "processing", label: "Đang xử lý" },
	{ key: "shipping", label: "Đang giao" },
	{ key: "delivered", label: "Đã giao" },
	{ key: "cancelled", label: "Đã hủy" },
];

const orders = ref([
	{
		id: 10084,
		order_date: "2026-10-15T09:30:00",
		status: "pending",
		shipping_address:
			"Trần Minh Quân - 0912345678 - Số 45 Đường số 7, KDC Him Lam, Phường Tân Hưng, Quận 7, TP. Hồ Chí Minh",
		payment_method_name: "Thanh toán khi nhận hàng (COD)",
		discount_amount: 500000,
		shipping_fee: 0,
		total_amount: 89490000,
		items: [
			{
				product_id: 1,
				name: "PC GEARZONE Apex Valkyrie Core i9-14900KS / RTX 4090 D",
				slug: "pc-gearzone-apex-valkyrie",
				brand_name: "ASUS ROG",
				price: 89990000,
				quantity: 1,
				image_url:
					"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=200&auto=format&fit=crop",
			},
		],
	},
	{
		id: 10083,
		order_date: "2026-10-14T14:15:00",
		status: "processing",
		shipping_address:
			"Trần Minh Quân - 0912345678 - Tòa nhà Bitexco, Tầng 18, Số 2 Hải Triều, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
		payment_method_name: "Chuyển khoản Ngân hàng (VietQR 24/7)",
		discount_amount: 0,
		shipping_fee: 0,
		total_amount: 8990000,
		items: [
			{
				product_id: 2,
				name: 'Màn hình Gaming ASUS ROG Swift PG27AQDM 27" OLED 2K 240Hz',
				slug: "man-hinh-gaming-asus-rog-swift",
				brand_name: "ASUS ROG",
				price: 8990000,
				quantity: 1,
				image_url:
					"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=200&auto=format&fit=crop",
			},
		],
	},
	{
		id: 10082,
		order_date: "2026-10-13T10:00:00",
		status: "shipping",
		shipping_address:
			"Trần Minh Quân - 0912345678 - Số 45 Đường số 7, KDC Him Lam, Phường Tân Hưng, Quận 7, TP. Hồ Chí Minh",
		payment_method_name: "Ví điện tử VNPAY",
		discount_amount: 0,
		shipping_fee: 40000, // Dưới 5 triệu nên có phí ship 40k chuẩn GearVN
		total_amount: 4930000,
		items: [
			{
				product_id: 3,
				name: "Bàn phím cơ không dây Gaming Razer BlackWidow V4 Pro",
				slug: "ban-phim-co-razer-blackwidow-v4-pro",
				brand_name: "Razer",
				price: 4890000,
				quantity: 1,
				image_url:
					"https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=200&auto=format&fit=crop",
			},
		],
	},
	{
		id: 10081,
		order_date: "2026-10-10T08:00:00",
		status: "delivered",
		shipping_address:
			"Trần Minh Quân - 0912345678 - Số 45 Đường số 7, KDC Him Lam, Phường Tân Hưng, Quận 7, TP. Hồ Chí Minh",
		payment_method_name: "Thanh toán khi nhận hàng (COD)",
		discount_amount: 0,
		shipping_fee: 40000,
		total_amount: 3330000,
		items: [
			{
				product_id: 4,
				name: "Chuột Gaming không dây siêu nhẹ Logitech G Pro X Superlight 2",
				slug: "chuot-gaming-logitech-g-pro-x-superlight-2",
				brand_name: "Logitech",
				price: 3290000,
				quantity: 1,
				image_url:
					"https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=200&auto=format&fit=crop",
			},
		],
	},
]);

const filteredOrders = computed(() => {
	if (activeStatus.value === "all") return orders.value;
	return orders.value.filter((o) => o.status === activeStatus.value);
});

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const formatDate = (dateStr) => {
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

const cancelOrder = (orderId) => {
	const targetOrder = orders.value.find((o) => o.id === orderId);
	if (!targetOrder || targetOrder.status !== "pending") return;

	targetOrder.status = "cancelled";
	toast.success("Hủy đơn hàng thành công!");
};

const repurchaseOrder = (order) => {
	toast.info("Đã thêm các sản phẩm trong đơn vào giỏ hàng!");
	router.push("/cart");
};
</script>
