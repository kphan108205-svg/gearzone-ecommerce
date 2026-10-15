<template>
	<div class="space-y-6">
		<div
			class="flex items-center justify-between pb-3 border-b border-brand-border/60"
		>
			<div class="flex items-center gap-3">
				<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0"></div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider"
				>
					ĐẶT HÀNG & THANH TOÁN
				</h1>
			</div>

			<router-link
				to="/cart"
				class="text-xs font-bold text-brand-cyan hover:underline inline-flex items-center gap-1.5 transition-colors"
			>
				<ArrowLeft :size="16" />
				<span>Quay lại giỏ hàng</span>
			</router-link>
		</div>

		<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
			<div class="lg:col-span-8 space-y-6">
				<div
					class="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-5 shadow-lg"
				>
					<div
						class="flex items-center justify-between border-b border-brand-border/60 pb-3"
					>
						<h2
							class="text-sm sm:text-base font-bold font-display uppercase tracking-wider text-brand-text flex items-center gap-2.5"
						>
							<MapPin :size="20" class="text-brand-red" />
							<span>1. ĐỊA CHỈ NHẬN HÀNG</span>
						</h2>
						<span class="text-[11px] text-brand-cyan font-semibold">
							Giao tận nơi
						</span>
					</div>

					<div
						v-if="!isNewAddress"
						class="grid grid-cols-1 sm:grid-cols-2 gap-3"
					>
						<label
							v-for="addr in savedAddresses"
							:key="addr.id"
							class="relative p-3.5 rounded-xl cursor-pointer flex flex-col justify-between gap-2 transition-all border-2"
							:class="
								selectedAddressId === addr.id
									? 'bg-brand-border/40 border-brand-red'
									: 'bg-brand-border/20 border-brand-border hover:border-brand-muted/40'
							"
						>
							<div class="flex items-start justify-between">
								<div class="flex items-center gap-2">
									<input
										type="radio"
										name="address_select"
										:value="addr.id"
										v-model="selectedAddressId"
										class="text-brand-red focus:ring-0"
									/>
									<span class="text-xs font-bold text-brand-text">
										{{ addr.recipient_name }}
									</span>
								</div>
								<span
									v-if="addr.is_default"
									class="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-red/20 text-brand-red border border-brand-red/30"
								>
									Mặc định
								</span>
							</div>
							<p class="text-xs text-brand-muted leading-relaxed">
								<span class="font-mono text-brand-text">{{ addr.phone }}</span>
								<br />
								{{ addr.address_detail }}
							</p>
						</label>
					</div>

					<div class="pt-1">
						<button
							type="button"
							@click="toggleNewAddressForm"
							class="text-xs font-bold text-brand-cyan hover:underline inline-flex items-center gap-1.5 cursor-pointer transition-colors"
						>
							<component :is="isNewAddress ? X : PlusCircle" :size="16" />
							<span>
								{{
									isNewAddress
										? "Chọn từ sổ địa chỉ đã lưu"
										: "+ Nhập địa chỉ nhận hàng khác"
								}}
							</span>
						</button>
					</div>

					<div
						v-if="isNewAddress"
						class="p-4 rounded-xl bg-brand-bg/60 border border-brand-border/80 space-y-4"
					>
						<h4
							class="text-xs font-bold text-brand-text uppercase tracking-wider"
						>
							Thông tin người nhận mới
						</h4>
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div>
								<label class="block text-xs font-bold text-brand-text mb-1"
									>Họ và tên người nhận *</label
								>
								<input
									type="text"
									v-model.trim="newAddress.recipient_name"
									placeholder="Ví dụ: Nguyễn Văn A"
									class="w-full px-3 py-2.5 rounded-xl bg-brand-card border border-brand-border text-xs text-brand-text focus:outline-none focus:border-brand-red transition-colors"
								/>
							</div>
							<div>
								<label class="block text-xs font-bold text-brand-text mb-1"
									>Số điện thoại *</label
								>
								<input
									type="text"
									v-model.trim="newAddress.phone"
									placeholder="Ví dụ: 0987654321"
									class="w-full px-3 py-2.5 rounded-xl bg-brand-card border border-brand-border text-xs text-brand-text font-mono focus:outline-none focus:border-brand-red transition-colors"
								/>
							</div>
						</div>
						<div>
							<label class="block text-xs font-bold text-brand-text mb-1">
								Địa chỉ chi tiết (Số nhà, tên đường, phường/xã, tỉnh/TP) *
							</label>
							<textarea
								rows="2"
								v-model.trim="newAddress.address_detail"
								placeholder="Ví dụ: Số 123 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh"
								class="w-full p-3 rounded-xl bg-brand-card border border-brand-border text-xs text-brand-text focus:outline-none focus:border-brand-red transition-colors"
							></textarea>
						</div>
					</div>
				</div>

				<div
					class="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-lg"
				>
					<div
						class="flex items-center justify-between border-b border-brand-border/60 pb-3"
					>
						<h2
							class="text-sm sm:text-base font-bold font-display uppercase tracking-wider text-brand-text flex items-center gap-2.5"
						>
							<CreditCard :size="20" class="text-brand-red" />
							<span>2. PHƯƠNG THỨC THANH TOÁN</span>
						</h2>
					</div>

					<div class="space-y-3">
						<label
							v-for="pm in paymentMethods"
							:key="pm.id"
							class="p-4 rounded-xl cursor-pointer flex items-center justify-between gap-3 transition-all border-2"
							:class="
								selectedPaymentMethodId === pm.id
									? 'bg-brand-border/40 border-brand-red'
									: 'bg-brand-border/10 border border-brand-border hover:border-brand-muted/40'
							"
						>
							<div class="flex items-center gap-3.5">
								<input
									type="radio"
									name="payment_method"
									:value="pm.id"
									v-model="selectedPaymentMethodId"
									class="text-brand-red focus:ring-0"
								/>
								<div
									class="w-9 h-9 rounded-lg bg-brand-border/60 flex items-center justify-center shrink-0"
								>
									<component :is="pm.icon" :size="20" :class="pm.iconColor" />
								</div>
								<div>
									<span class="text-xs font-bold text-brand-text block">
										{{ pm.name }}
									</span>
									<span class="text-[11px] text-brand-muted">
										{{ pm.description }}
									</span>
								</div>
							</div>
							<span
								class="text-[10px] font-bold text-brand-muted hidden sm:inline"
							>
								{{ pm.badge }}
							</span>
						</label>
					</div>
				</div>
			</div>

			<div class="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-5 shadow-xl"
				>
					<div
						class="flex items-center justify-between border-b border-brand-border/60 pb-3"
					>
						<h3
							class="font-display font-black text-sm text-brand-text uppercase tracking-wider"
						>
							ĐƠN HÀNG CỦA BẠN ({{ totalItemsCount }} MÓN)
						</h3>
						<router-link
							to="/cart"
							class="text-xs text-brand-cyan hover:underline font-bold"
						>
							Sửa giỏ
						</router-link>
					</div>

					<div class="space-y-3 max-h-60 overflow-y-auto pr-1">
						<div
							v-for="item in checkoutItems"
							:key="item.id"
							class="flex items-center gap-3 text-xs"
						>
							<div
								class="relative w-14 h-14 rounded-lg bg-brand-border/40 overflow-hidden shrink-0 border border-brand-border"
							>
								<img
									:src="item.image_url"
									:alt="item.name"
									class="w-full h-full object-cover"
								/>
								<span
									class="absolute bottom-0 right-0 bg-brand-red text-white text-[9px] font-bold px-1 rounded-tl"
								>
									x{{ item.quantity }}
								</span>
							</div>
							<div class="flex-1 overflow-hidden">
								<h4 class="font-bold text-brand-text truncate">
									{{ item.name }}
								</h4>
								<p class="text-[10px] text-brand-muted">
									{{ item.brand_name }}
								</p>
								<span class="text-brand-red font-bold font-display">
									{{ formatPrice(item.price * item.quantity) }}
								</span>
							</div>
						</div>
					</div>

					<div
						v-if="appliedCoupon"
						class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-400"
					>
						<div class="flex items-center gap-2">
							<Ticket :size="16" class="shrink-0" />
							<span
								>Voucher:
								<b class="font-mono">{{ appliedCoupon.code }}</b></span
							>
						</div>
						<span class="font-bold"
							>- {{ formatPrice(appliedCoupon.discount_amount) }}</span
						>
					</div>

					<div class="space-y-2.5 text-xs border-t border-brand-border/60 pt-4">
						<div class="flex justify-between items-center text-brand-muted">
							<span>Tạm tính ({{ totalItemsCount }} sản phẩm):</span>
							<span class="font-bold text-brand-text">
								{{ formatPrice(subtotal) }}
							</span>
						</div>

						<div
							v-if="discountAmount > 0"
							class="flex justify-between items-center text-emerald-400 font-semibold"
						>
							<span>Giảm giá Voucher:</span>
							<span>- {{ formatPrice(discountAmount) }}</span>
						</div>

						<div class="flex justify-between items-center text-brand-muted">
							<span>Phí vận chuyển:</span>
							<span v-if="shippingFee === 0" class="text-emerald-400 font-bold">
								Miễn phí (Đơn từ 5tr)
							</span>
							<span v-else class="text-brand-text font-bold">
								{{ formatPrice(shippingFee) }}
							</span>
						</div>
					</div>

					<div class="pt-3 border-t border-brand-border/60 space-y-1">
						<div class="flex justify-between items-baseline">
							<span class="text-xs font-bold text-brand-muted uppercase">
								Tổng thanh toán:
							</span>
							<span
								class="text-2xl font-black font-display text-brand-red tracking-tight"
							>
								{{ formatPrice(grandTotal) }}
							</span>
						</div>
						<p class="text-[11px] text-brand-muted text-right">
							Đã bao gồm thuế GTGT (VAT 10%)
						</p>
					</div>

					<button
						type="button"
						@click="handlePlaceOrder"
						class="w-full py-4 rounded-xl bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-brand-red/20 transition-all transform hover:-translate-y-0.5 cursor-pointer"
					>
						<span>XÁC NHẬN ĐẶT HÀNG</span>
						<CheckCircle :size="16" />
					</button>
				</div>

				<div
					class="p-4 rounded-xl bg-brand-card/50 border border-brand-border/60 space-y-2 text-[11px] text-brand-muted"
				>
					<div class="flex items-center gap-2 text-brand-text font-bold">
						<ShieldCheck :size="16" class="text-emerald-400" />
						<span>Chính sách đảm bảo tại GearZone</span>
					</div>
					<p>• Đồng kiểm sản phẩm tận tay trước khi thanh toán.</p>
					<p>• Xuất hóa đơn VAT điện tử đầy đủ theo yêu cầu.</p>
					<p>
						• Hotline hỗ trợ 24/7: <b class="text-brand-text">1900 8888</b>.
					</p>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import { useToastStore } from "../../stores/toast.js";
import {
	ArrowLeft,
	MapPin,
	CreditCard,
	Ticket,
	CheckCircle,
	ShieldCheck,
	X,
	PlusCircle,
	Banknote,
	QrCode,
	Wallet,
} from "@lucide/vue";

const router = useRouter();
const toast = useToastStore();

const checkoutItems = ref([
	{
		id: 1,
		product_id: 1,
		name: "PC GEARZONE Apex Valkyrie Core i9-14900KS / RTX 4090 D",
		brand_name: "ASUS ROG",
		price: 89990000,
		quantity: 1,
		image_url:
			"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=200&auto=format&fit=crop",
	},
	{
		id: 2,
		product_id: 2,
		name: 'Màn hình Gaming ASUS ROG Swift PG27AQDM 27" OLED 2K',
		brand_name: "ASUS ROG",
		price: 8990000,
		quantity: 2,
		image_url:
			"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=200&auto=format&fit=crop",
	},
]);

const savedAddresses = ref([
	{
		id: 1,
		recipient_name: "Trần Minh Quân",
		phone: "0912345678",
		address_detail:
			"Số 45 Đường số 7, KDC Him Lam, Phường Tân Hưng, Quận 7, TP. Hồ Chí Minh",
		is_default: 1,
	},
	{
		id: 2,
		recipient_name: "Trần Minh Quân (Công ty)",
		phone: "0912345678",
		address_detail:
			"Tòa nhà Bitexco, Tầng 18, Số 2 Hải Triều, Bến Nghé, Quận 1, TP. Hồ Chí Minh",
		is_default: 0,
	},
]);

const paymentMethods = ref([
	{
		id: 1,
		name: "Thanh toán khi nhận hàng (COD)",
		description:
			"Kiểm tra linh kiện và thanh toán tiền mặt cho nhân viên giao hàng",
		badge: "Tiền mặt",
		icon: Banknote,
		iconColor: "text-emerald-400",
	},
	{
		id: 2,
		name: "Chuyển khoản Ngân hàng (Quét mã VietQR 24/7)",
		description: "Tự động xác nhận giao dịch không cần gửi ủy nhiệm chi",
		badge: "VietQR",
		icon: QrCode,
		iconColor: "text-brand-cyan",
	},
	{
		id: 3,
		name: "Ví điện tử VNPAY (Thẻ ATM nội địa, Visa, Mastercard)",
		description: "Cổng thanh toán điện tử bảo mật chuẩn quốc tế",
		badge: "VNPAY",
		icon: Wallet,
		iconColor: "text-brand-amber",
	},
]);

const selectedAddressId = ref(1);
const isNewAddress = ref(false);
const newAddress = ref({
	recipient_name: "",
	phone: "",
	address_detail: "",
});

const selectedPaymentMethodId = ref(1);

const appliedCoupon = ref({
	code: "GEARZONE500K",
	discount_amount: 500000,
});

const totalItemsCount = computed(() => {
	return checkoutItems.value.reduce((total, item) => total + item.quantity, 0);
});

const subtotal = computed(() => {
	return checkoutItems.value.reduce(
		(total, item) => total + item.price * item.quantity,
		0,
	);
});

const discountAmount = computed(() => {
	return appliedCoupon.value ? appliedCoupon.value.discount_amount : 0;
});

const shippingFee = computed(() => {
	return subtotal.value >= 5000000 ? 0 : 40000;
});

const grandTotal = computed(() => {
	return Math.max(0, subtotal.value - discountAmount.value + shippingFee.value);
});

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const toggleNewAddressForm = () => {
	isNewAddress.value = !isNewAddress.value;
};

const handlePlaceOrder = () => {
	let finalShippingAddress = "";

	if (isNewAddress.value) {
		if (
			!newAddress.value.recipient_name ||
			!newAddress.value.phone ||
			!newAddress.value.address_detail
		) {
			toast.error(
				"Vui lòng điền đủ Họ tên, Số điện thoại và Địa chỉ nhận hàng!",
			);
			return;
		}

		const phoneRegex = /^(?:0(?:3|5|7|8|9))\d{8}$/;
		if (!phoneRegex.test(newAddress.value.phone)) {
			toast.error("Số điện thoại không hợp lệ!");
			return;
		}

		finalShippingAddress = `${newAddress.value.recipient_name} - ${newAddress.value.phone} - ${newAddress.value.address_detail}`;
	} else {
		const currentAddr = savedAddresses.value.find(
			(a) => a.id === selectedAddressId.value,
		);

		finalShippingAddress = `${currentAddr.recipient_name} - ${currentAddr.phone} - ${currentAddr.address_detail}`;
	}

	const orderPayload = {
		payment_method_id: selectedPaymentMethodId.value,
		shipping_address: finalShippingAddress,
		items: checkoutItems.value.map((i) => ({
			product_id: i.product_id,
			quantity: i.quantity,
		})),
		coupon_code: appliedCoupon.value ? appliedCoupon.value.code : null,
	};

	console.log("Dữ liệu gửi lên Backend (POST /api/orders):", orderPayload);

	toast.success("Chúc mừng! Đơn hàng của bạn đã được đặt thành công.");

	setTimeout(() => {
		router.push("/orders");
	}, 1500);
};
</script>
