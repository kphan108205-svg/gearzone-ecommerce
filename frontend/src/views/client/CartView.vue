<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.js";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import CouponSelectModal from "../../components/client/CouponSelectModal.vue";
import {
	ArrowLeft,
	ArrowRight,
	Ticket,
	Trash2,
	Sparkles,
	AlertCircle,
	CheckCircle,
	ShieldAlert,
	ShoppingCart,
	Loader2,
	RotateCcw,
	Phone,
	Package,
} from "@lucide/vue";

const router = useRouter();
const authStore = useAuthStore();
const cartStore = useCartStore();
const toast = useToastStore();

const couponInput = ref("");
const isApplyingCoupon = ref(false);
const couponError = ref("");
const isCouponModalOpen = ref(false);

const cartItems = computed(() => cartStore.items);
const totalItemsCount = computed(() => cartStore.totalItemsCount);
const subtotal = computed(() => cartStore.subtotal);
const appliedCoupon = computed(() => cartStore.appliedCoupon);
const discountAmount = computed(() => cartStore.discountAmount);
const shippingFee = computed(() => cartStore.shippingFee);
const grandTotal = computed(() => cartStore.grandTotal);

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const updateQuantity = (item, delta) => {
	const newQty = item.quantity + delta;
	if (newQty >= 1 && newQty <= item.stock_quantity) {
		cartStore.updateQuantity(item.product_id || item.id, newQty);
	}
};

const removeItem = (id) => {
	cartStore.removeItem(id);
	toast.info("Đã xóa sản phẩm khỏi giỏ hàng.");
};

const clearAllCart = () => {
	cartStore.clearCart();
	couponInput.value = "";
	couponError.value = "";
	toast.info("Đã xóa toàn bộ giỏ hàng.");
};

const applyCoupon = async () => {
	couponError.value = "";
	const code = couponInput.value.trim().toUpperCase();

	if (!code) {
		couponError.value = "Vui lòng nhập mã giảm giá!";
		return;
	}

	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để áp dụng mã giảm giá!");
		router.push({ path: "/login", query: { redirect: "/cart" } });
		return;
	}

	isApplyingCoupon.value = true;
	try {
		const res = await api.post("/coupons/apply", {
			code,
			subtotal: subtotal.value,
		});

		const couponData = res.data?.coupon;
		cartStore.applyCoupon(couponData);
		couponInput.value = "";
		toast.success(res.message);
	} catch (error) {
		couponError.value = error.message;
		toast.error(couponError.value);
	} finally {
		isApplyingCoupon.value = false;
	}
};

const removeCoupon = () => {
	cartStore.removeCoupon();
	couponError.value = "";
	toast.info("Đã hủy áp dụng mã giảm giá.");
};

const handleSelectCouponFromModal = async (coupon) => {
	couponInput.value = coupon.code;
	await applyCoupon();
};

const proceedToCheckout = () => {
	if (cartStore.isEmpty) {
		toast.error("Giỏ hàng của bạn đang trống!");
		return;
	}
	router.push("/checkout");
};
</script>

<template>
	<div class="space-y-6">
		<div
			class="flex items-center justify-between pb-3 border-b border-brand-border/60"
		>
			<div class="flex items-center gap-3">
				<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0"></div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider flex items-center gap-3"
				>
					<span>GIỎ HÀNG CỦA BẠN</span>
					<span
						class="text-xs font-bold font-sans px-2.5 py-0.5 rounded-full bg-brand-border text-brand-cyan border border-brand-border"
					>
						{{ totalItemsCount }} sản phẩm
					</span>
				</h1>
			</div>

			<button
				v-if="cartItems.length > 0"
				type="button"
				@click="clearAllCart"
				class="text-xs text-brand-red hover:text-brand-red-hover hover:underline font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
			>
				<Trash2 :size="14" />
				<span>Xóa tất cả</span>
			</button>
		</div>

		<div
			v-if="cartItems.length > 0"
			class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
		>
			<div class="lg:col-span-8 space-y-4">
				<div
					class="hidden sm:grid grid-cols-12 gap-4 px-4 py-2 text-xs font-bold text-brand-muted uppercase tracking-wider border-b border-brand-border/40"
				>
					<div class="col-span-6">Sản phẩm</div>
					<div class="col-span-2 text-center">Đơn giá</div>
					<div class="col-span-2 text-center">Số lượng</div>
					<div class="col-span-2 text-right">Thành tiền</div>
				</div>

				<div class="space-y-3">
					<div
						v-for="item in cartItems"
						:key="item.product_id || item.id"
						class="p-4 rounded-2xl bg-brand-card border border-brand-border flex flex-col sm:grid sm:grid-cols-12 gap-4 items-center shadow-md group transition-all"
					>
						<div class="col-span-6 flex items-center gap-3 w-full">
							<div
								class="relative w-20 h-20 sm:w-22 sm:h-22 rounded-xl overflow-hidden bg-brand-border/40 shrink-0 border border-brand-border flex items-center justify-center"
							>
								<img
									v-if="item.image_url"
									:src="item.image_url"
									:alt="item.name"
									class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
								/>
								<Package v-else :size="24" class="text-brand-muted/40" />
							</div>
							<div class="space-y-1 overflow-hidden flex-1">
								<span
									v-if="item.brand_name"
									class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-brand-border text-brand-cyan inline-block"
								>
									{{ item.brand_name }}
								</span>
								<h3
									class="font-bold text-xs sm:text-sm text-brand-text line-clamp-2 group-hover:text-brand-cyan transition-colors"
								>
									{{ item.name }}
								</h3>
								<p class="text-[11px] text-emerald-400 font-medium">
									Còn {{ item.stock_quantity }} sản phẩm trong kho
								</p>
							</div>
						</div>

						<div
							class="col-span-2 text-left sm:text-center w-full sm:w-auto flex sm:block justify-between items-center text-xs"
						>
							<span class="sm:hidden text-brand-muted">Đơn giá:</span>
							<span class="font-bold text-brand-text">
								{{ formatPrice(item.price) }}
							</span>
						</div>

						<div
							class="col-span-2 flex items-center justify-between sm:justify-center w-full sm:w-auto"
						>
							<span class="sm:hidden text-xs text-brand-muted">Số lượng:</span>
							<div
								class="flex items-center rounded-xl bg-brand-border/50 border border-brand-border px-3 py-1 text-xs font-bold text-brand-text"
							>
								<button
									@click="updateQuantity(item, -1)"
									:disabled="item.quantity <= 1"
									class="w-7 h-7 rounded-lg hover:bg-brand-card text-brand-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
								>
									-
								</button>
								<span
									class="w-8 text-center text-xs font-bold text-brand-text select-none"
								>
									{{ item.quantity }}
								</span>
								<button
									@click="updateQuantity(item, 1)"
									:disabled="item.quantity >= item.stock_quantity"
									class="w-7 h-7 rounded-lg hover:bg-brand-card text-brand-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
								>
									+
								</button>
							</div>
						</div>

						<div
							class="col-span-2 flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-brand-border/40"
						>
							<div class="text-left sm:text-right">
								<span class="sm:hidden text-xs text-brand-muted block">
									Tổng món:
								</span>
								<span
									class="text-sm sm:text-base font-black font-display text-brand-red"
								>
									{{ formatPrice(item.price * item.quantity) }}
								</span>
							</div>

							<button
								type="button"
								@click="removeItem(item.product_id || item.id)"
								class="w-8 h-8 rounded-lg text-brand-muted/60 hover:text-brand-red hover:bg-brand-red/10 flex items-center justify-center transition-colors cursor-pointer"
								title="Xóa sản phẩm"
							>
								<Trash2 :size="16" />
							</button>
						</div>
					</div>
				</div>

				<div class="pt-2">
					<router-link
						to="/products"
						class="text-xs font-bold text-brand-cyan hover:underline inline-flex items-center gap-1.5 transition-colors"
					>
						<ArrowLeft :size="16" />
						<span>Tiếp tục tìm sản phẩm khác</span>
					</router-link>
				</div>
			</div>

			<div class="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-3 shadow-lg"
				>
					<div class="flex items-center justify-between">
						<h3
							class="font-bold text-xs text-brand-text uppercase tracking-wider flex items-center gap-2"
						>
							<Ticket :size="16" class="text-brand-red" />
							<span>MÃ GIẢM GIÁ (VOUCHER)</span>
						</h3>
						<button
							type="button"
							@click="isCouponModalOpen = true"
							class="text-xs text-brand-cyan hover:underline font-bold flex items-center gap-1 cursor-pointer transition-colors"
						>
							<Sparkles :size="13" class="text-brand-amber animate-pulse" />
							<span>Kho Voucher</span>
						</button>
					</div>

					<div class="flex gap-2">
						<input
							type="text"
							v-model.trim="couponInput"
							@keyup.enter="applyCoupon"
							placeholder="Nhập mã voucher..."
							class="flex-1 px-3 py-2.5 rounded-xl bg-brand-border/40 border border-brand-border text-brand-text uppercase placeholder:normal-case placeholder-brand-muted/50 text-xs font-bold focus:outline-none focus:border-brand-red transition-colors"
						/>
						<button
							type="button"
							@click="applyCoupon"
							:disabled="!couponInput || isApplyingCoupon"
							class="px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-md flex items-center gap-1.5"
						>
							<Loader2
								v-if="isApplyingCoupon"
								class="animate-spin"
								:size="14"
							/>
							<span>Áp dụng</span>
						</button>
					</div>

					<div
						v-if="appliedCoupon"
						class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-400"
					>
						<div class="flex items-center gap-2">
							<CheckCircle :size="16" class="shrink-0" />
							<span>
								Đã áp dụng:
								<b class="font-mono">{{ appliedCoupon.code }}</b>
								(-{{ formatPrice(discountAmount) }})
							</span>
						</div>
						<button
							type="button"
							@click="removeCoupon"
							class="text-xs text-brand-muted hover:text-white cursor-pointer px-1 transition-colors"
							title="Hủy mã"
						>
							✕
						</button>
					</div>

					<p
						v-if="couponError"
						class="text-[11px] text-brand-red font-medium flex items-center gap-1.5"
					>
						<AlertCircle :size="14" class="shrink-0" />
						<span>{{ couponError }}</span>
					</p>
				</div>

				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-xl"
				>
					<h3
						class="font-display font-black text-sm text-brand-text uppercase tracking-wider border-b border-brand-border/60 pb-3"
					>
						TÓM TẮT ĐƠN HÀNG
					</h3>
					<div class="space-y-2.5 text-xs">
						<div class="flex justify-between items-center text-brand-muted">
							<span>Tạm tính ({{ totalItemsCount }} món):</span>
							<span class="font-bold text-brand-text">
								{{ formatPrice(subtotal) }}
							</span>
						</div>

						<div
							v-if="discountAmount > 0"
							class="flex justify-between items-center text-emerald-400 font-semibold"
						>
							<span class="flex items-center gap-1">
								<Sparkles :size="14" />
								<span>Giảm giá Voucher:</span>
							</span>
							<span>- {{ formatPrice(discountAmount) }}</span>
						</div>

						<div class="flex justify-between items-center text-brand-muted">
							<span>Phí vận chuyển:</span>
							<span v-if="shippingFee === 0" class="text-emerald-400 font-bold">
								Miễn phí (Đơn từ 5 triệu)
							</span>
							<span v-else class="text-brand-text font-bold">
								{{ formatPrice(shippingFee) }}
							</span>
						</div>
					</div>

					<div class="pt-3 border-t border-brand-border/60 space-y-1">
						<div class="flex justify-between items-baseline">
							<span class="text-xs font-bold text-brand-muted uppercase"
								>Tổng thanh toán:</span
							>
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
						@click="proceedToCheckout"
						class="w-full py-4 rounded-xl bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
					>
						<span>TIẾN HÀNH ĐẶT HÀNG</span>
						<ArrowRight :size="16" />
					</button>
				</div>

				<div
					class="p-4 rounded-xl bg-brand-card/50 border border-brand-border/60 space-y-2 text-[11px] text-brand-muted"
				>
					<div class="flex items-center gap-2 text-brand-text font-bold">
						<ShieldAlert :size="16" class="text-brand-cyan" />
						<span>Quyền lợi mua hàng tại GearZone</span>
					</div>
					<div class="space-y-1.5 pt-1">
						<div class="flex items-start gap-2">
							<CheckCircle
								:size="13"
								class="text-emerald-400 shrink-0 mt-0.5"
							/>
							<span>
								Kiểm tra hàng trước khi thanh toán (Đồng kiểm tận nơi).
							</span>
						</div>
						<div class="flex items-start gap-2">
							<RotateCcw :size="13" class="text-brand-amber shrink-0 mt-0.5" />
							<span>1 Đổi 1 trong 30 ngày nếu phát sinh lỗi phần cứng.</span>
						</div>
						<div class="flex items-start gap-2">
							<Phone :size="13" class="text-brand-cyan shrink-0 mt-0.5" />
							<span>
								Hotline kỹ thuật &amp; bảo hành:
								<b class="text-brand-text">1900.5325</b>.
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>

		<div v-else class="py-16 text-center space-y-5 max-w-md mx-auto">
			<div
				class="w-24 h-24 mx-auto rounded-3xl bg-brand-card border border-brand-border flex items-center justify-center text-brand-muted/40 shadow-inner"
			>
				<ShoppingCart :size="48" class="text-brand-muted/40" />
			</div>
			<div class="space-y-1.5">
				<h2
					class="text-xl font-bold font-display text-brand-text uppercase tracking-wide"
				>
					GIỎ HÀNG CỦA BẠN ĐANG TRỐNG
				</h2>
				<p class="text-xs text-brand-muted">
					Bạn chưa có món đồ gaming nào trong giỏ. Hãy dạo quanh showroom để
					chọn những chiến hữu phần cứng ưng ý nhất nhé!
				</p>
			</div>
			<router-link
				to="/products"
				class="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-lg cursor-pointer"
			>
				<Sparkles :size="16" />
				<span>Khám phá sản phẩm ngay</span>
			</router-link>
		</div>

		<CouponSelectModal
			:is-open="isCouponModalOpen"
			:subtotal="subtotal"
			:current-coupon-code="appliedCoupon?.code || ''"
			@close="isCouponModalOpen = false"
			@select="handleSelectCouponFromModal"
		/>
	</div>
</template>
