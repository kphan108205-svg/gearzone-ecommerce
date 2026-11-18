<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useAuthStore } from "../../stores/auth.js";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import CouponSelectModal from "../../components/client/CouponSelectModal.vue";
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
	ExternalLink,
	Loader2,
	FileText,
	Phone,
	Package,
} from "@lucide/vue";

const router = useRouter();
const authStore = useAuthStore();
const cartStore = useCartStore();
const toast = useToastStore();

const savedAddresses = ref([]);
const selectedAddressId = ref(null);
const isNewAddress = ref(false);
const isAddressLoading = ref(false);
const saveNewAddressToBook = ref(true);

const paymentMethods = ref([]);
const selectedPaymentMethodId = ref(null);
const isPaymentMethodsLoading = ref(false);

const isSubmitting = ref(false);
const isCouponModalOpen = ref(false);

const handleSelectCouponFromModal = async (coupon) => {
	try {
		const res = await api.post("/coupons/apply", {
			code: coupon.code,
			subtotal: subtotal.value,
		});
		cartStore.applyCoupon(res.data?.coupon);
		toast.success(res.message);
	} catch (err) {
		toast.error(err.message);
	}
};

const addressSchema = yup.object({
	recipient_name: yup
		.string()
		.trim()
		.required("Họ và tên người nhận không được để trống!")
		.test(
			"not-empty",
			"Họ và tên người nhận không được để trống!",
			(val) => !val || val.trim().length > 0,
		)
		.min(2, "Họ và tên phải từ 2 đến 100 ký tự!")
		.max(100, "Họ và tên phải từ 2 đến 100 ký tự!"),

	phone: yup
		.string()
		.trim()
		.required("Số điện thoại không được để trống!")
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/, "Số điện thoại không hợp lệ!"),

	address_detail: yup
		.string()
		.trim()
		.required("Chi tiết địa chỉ không được để trống!")
		.test(
			"not-empty",
			"Chi tiết địa chỉ không được để trống!",
			(val) => !val || val.trim().length > 0,
		)
		.min(5, "Chi tiết địa chỉ phải từ 5 đến 255 ký tự!")
		.max(255, "Chi tiết địa chỉ phải từ 5 đến 255 ký tự!"),
});

const { validate: validateNewAddress, setValues: setNewAddressValues } =
	useForm({
		validationSchema: addressSchema,
		initialValues: {
			recipient_name: "",
			phone: "",
			address_detail: "",
		},
	});

const { value: recipient_name, errorMessage: recipientNameError } =
	useField("recipient_name");
const { value: phone, errorMessage: phoneError } = useField("phone");
const { value: address_detail, errorMessage: addressDetailError } =
	useField("address_detail");

const checkoutItems = computed(() => cartStore.items);
const appliedCoupon = computed(() => cartStore.appliedCoupon);
const totalItemsCount = computed(() => cartStore.totalItemsCount);
const subtotal = computed(() => cartStore.subtotal);
const discountAmount = computed(() => cartStore.discountAmount);
const shippingFee = computed(() => cartStore.shippingFee);
const grandTotal = computed(() => cartStore.grandTotal);

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const getPaymentMethodMeta = (name) => {
	const n = (name || "").toUpperCase();
	if (n.includes("COD") || n.includes("TIỀN MẶT")) {
		return {
			icon: Banknote,
			iconColor: "text-emerald-400",
		};
	}
	if (n.includes("VNPAY")) {
		return {
			icon: Wallet,
			iconColor: "text-brand-amber",
		};
	}
	if (n.includes("MOMO")) {
		return {
			icon: Wallet,
			iconColor: "text-pink-400",
		};
	}
	if (n.includes("BANK") || n.includes("CHUYỂN KHOẢN")) {
		return {
			icon: QrCode,
			iconColor: "text-brand-cyan",
		};
	}
	return {
		icon: CreditCard,
		iconColor: "text-brand-cyan",
	};
};

const toggleNewAddressForm = () => {
	isNewAddress.value = !isNewAddress.value;
	if (
		isNewAddress.value &&
		(!recipient_name.value || !phone.value) &&
		authStore.user
	) {
		setNewAddressValues({
			recipient_name: authStore.user.name || "",
			phone: authStore.user.phone || "",
			address_detail: address_detail.value || "",
		});
	}
};

const fetchAddresses = async () => {
	if (!authStore.isAuthenticated) {
		isNewAddress.value = true;
		if (authStore.user) {
			setNewAddressValues({
				recipient_name: authStore.user.name || "",
				phone: authStore.user.phone || "",
				address_detail: "",
			});
		}
		return;
	}
	isAddressLoading.value = true;
	try {
		const res = await api.get("/addresses");
		savedAddresses.value = res.data?.addresses || [];
		if (savedAddresses.value.length > 0) {
			const def = savedAddresses.value.find((a) => a.is_default);
			selectedAddressId.value = def ? def.id : savedAddresses.value[0].id;
			isNewAddress.value = false;
		} else {
			isNewAddress.value = true;
			if (authStore.user) {
				setNewAddressValues({
					recipient_name: authStore.user.name || "",
					phone: authStore.user.phone || "",
					address_detail: "",
				});
			}
		}
	} catch (error) {
		isNewAddress.value = true;
	} finally {
		isAddressLoading.value = false;
	}
};

const fetchPaymentMethods = async () => {
	isPaymentMethodsLoading.value = true;
	try {
		const res = await api.get("/payment-methods");
		const list = res.data?.paymentMethods || [];
		paymentMethods.value = list.map((pm) => {
			const meta = getPaymentMethodMeta(pm.name);
			return {
				...pm,
				icon: meta.icon,
				iconColor: meta.iconColor,
			};
		});
		if (paymentMethods.value.length > 0) {
			selectedPaymentMethodId.value = paymentMethods.value[0].id;
		}
	} catch (error) {
		console.error("Không thể tải phương thức thanh toán:", error);
	} finally {
		isPaymentMethodsLoading.value = false;
	}
};

const handlePlaceOrder = async () => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để tiến hành đặt hàng!");
		router.push({ path: "/login", query: { redirect: "/checkout" } });
		return;
	}

	if (cartStore.isEmpty) {
		toast.error(
			"Giỏ hàng của bạn đang trống! Vui lòng chọn sản phẩm trước khi thanh toán.",
		);
		router.push("/cart");
		return;
	}

	let finalShippingAddress = "";

	if (isNewAddress.value) {
		const { valid } = await validateNewAddress();
		if (!valid) {
			return;
		}

		finalShippingAddress = `${recipient_name.value.trim()} - ${phone.value.trim()} - ${address_detail.value.trim()}`;
	} else {
		const currentAddr = savedAddresses.value.find(
			(a) => a.id === selectedAddressId.value,
		);

		if (!currentAddr) {
			toast.error("Vui lòng chọn hoặc nhập địa chỉ nhận hàng!");
			return;
		}

		finalShippingAddress = `${currentAddr.recipient_name} - ${currentAddr.phone} - ${currentAddr.address_detail}`;
	}

	if (
		isNewAddress.value &&
		saveNewAddressToBook.value &&
		authStore.isAuthenticated
	) {
		api
			.post("/addresses", {
				recipient_name: recipient_name.value.trim(),
				phone: phone.value.trim(),
				address_detail: address_detail.value.trim(),
				is_default: savedAddresses.value.length === 0 ? 1 : 0,
			})
			.catch(() => {});
	}

	const orderPayload = {
		payment_method_id: selectedPaymentMethodId.value,
		shipping_address: finalShippingAddress,
		items: checkoutItems.value.map((i) => ({
			product_id: i.product_id || i.id,
			quantity: i.quantity,
		})),
		coupon_code: appliedCoupon.value ? appliedCoupon.value.code : null,
	};

	isSubmitting.value = true;
	try {
		const res = await api.post("/orders", orderPayload);
		toast.success(res.message);
		cartStore.clearCart();

		const createdOrder = res.data?.order;

		if (createdOrder?.payos?.checkoutUrl) {
			window.location.href = createdOrder.payos.checkoutUrl;
			return;
		}

		router.push("/orders");
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
};

onMounted(() => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để tiến hành thanh toán!");
		router.push({ path: "/login", query: { redirect: "/checkout" } });
		return;
	}
	if (cartStore.isEmpty) {
		toast.error("Giỏ hàng của bạn đang trống!");
		router.push("/cart");
		return;
	}
	if (cartStore.appliedCoupon) {
		api
			.post("/coupons/apply", {
				code: cartStore.appliedCoupon.code,
				subtotal: subtotal.value,
			})
			.catch((err) => {
				cartStore.removeCoupon();
				toast.warning(
					`Mã giảm giá đã được gỡ bỏ: ${err.message || "Không khả dụng"}`,
				);
			});
	}
	fetchAddresses();
	fetchPaymentMethods();
});
</script>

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
						<router-link
							to="/profile/addresses"
							class="text-xs text-brand-cyan hover:underline font-semibold flex items-center gap-1 transition-colors"
						>
							<span>Sổ địa chỉ</span>
							<ExternalLink :size="13" />
						</router-link>
					</div>

					<div
						v-if="isAddressLoading"
						class="py-6 text-center text-xs text-brand-muted"
					>
						<Loader2
							class="animate-spin text-brand-red mx-auto mb-2"
							:size="20"
						/>
						<span>Đang tải sổ địa chỉ...</span>
					</div>

					<div
						v-else-if="!isNewAddress && savedAddresses.length > 0"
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
							<div class="space-y-1">
								<label class="block text-xs font-bold text-brand-text">
									Họ và tên người nhận <span class="text-brand-red">*</span>
								</label>
								<input
									type="text"
									v-model="recipient_name"
									placeholder="Ví dụ: Nguyễn Văn A"
									class="w-full px-3 py-2.5 rounded-xl bg-brand-card border text-xs text-brand-text focus:outline-none transition-colors"
									:class="
										recipientNameError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<p
									v-if="recipientNameError"
									class="text-brand-red text-[11px] font-medium"
								>
									{{ recipientNameError }}
								</p>
							</div>

							<div class="space-y-1">
								<label class="block text-xs font-bold text-brand-text">
									Số điện thoại <span class="text-brand-red">*</span>
								</label>
								<input
									type="text"
									v-model="phone"
									placeholder="Ví dụ: 0912345678"
									class="w-full px-3 py-2.5 rounded-xl bg-brand-card border text-xs text-brand-text font-mono focus:outline-none transition-colors"
									:class="
										phoneError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<p
									v-if="phoneError"
									class="text-brand-red text-[11px] font-medium"
								>
									{{ phoneError }}
								</p>
							</div>
						</div>

						<div class="space-y-1">
							<label class="block text-xs font-bold text-brand-text">
								Địa chỉ chi tiết (Số nhà, tên đường, phường/xã, tỉnh/TP)
								<span class="text-brand-red">*</span>
							</label>
							<textarea
								rows="2"
								v-model="address_detail"
								placeholder="Ví dụ: Số 123 Lê Duẩn, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh"
								class="w-full p-3 rounded-xl bg-brand-card border text-xs text-brand-text focus:outline-none transition-colors resize-none"
								:class="
									addressDetailError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							></textarea>
							<p
								v-if="addressDetailError"
								class="text-brand-red text-[11px] font-medium"
							>
								{{ addressDetailError }}
							</p>
						</div>

						<div v-if="authStore.isAuthenticated" class="pt-1">
							<label class="flex items-center gap-2 cursor-pointer">
								<input
									type="checkbox"
									v-model="saveNewAddressToBook"
									class="w-4 h-4 rounded border-brand-border text-brand-red focus:ring-0 cursor-pointer bg-[#0b0f19]"
								/>
								<span class="text-xs text-brand-text font-medium select-none">
									Lưu địa chỉ này vào sổ địa chỉ để sử dụng cho lần sau
								</span>
							</label>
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

					<div
						v-if="isPaymentMethodsLoading"
						class="py-6 text-center text-xs text-brand-muted"
					>
						<Loader2
							class="animate-spin text-brand-red mx-auto mb-2"
							:size="20"
						/>
						<span>Đang tải phương thức thanh toán...</span>
					</div>

					<div v-else class="space-y-3">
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
										{{ pm.description || pm.name }}
									</span>
								</div>
							</div>
							<span
								v-if="pm.name"
								class="text-[10px] font-bold text-brand-muted hidden sm:inline"
							>
								{{ pm.name }}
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
								class="relative w-14 h-14 rounded-lg bg-brand-border/40 overflow-hidden shrink-0 border border-brand-border flex items-center justify-center"
							>
								<img
									v-if="item.image_url"
									:src="item.image_url"
									:alt="item.name"
									class="w-full h-full object-cover"
								/>
								<Package v-else :size="18" class="text-brand-muted/40" />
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
						<div class="flex items-center gap-2">
							<span class="font-bold">- {{ formatPrice(discountAmount) }}</span>
							<button
								type="button"
								@click="isCouponModalOpen = true"
								class="text-[11px] font-bold text-brand-cyan hover:underline cursor-pointer ml-1"
							>
								Đổi
							</button>
						</div>
					</div>
					<button
						v-else
						type="button"
						@click="isCouponModalOpen = true"
						class="w-full py-2.5 px-3 rounded-xl border border-dashed border-brand-red/40 hover:border-brand-red bg-brand-red/5 hover:bg-brand-red/10 text-brand-red text-xs font-bold flex items-center justify-between transition-colors cursor-pointer group"
					>
						<div class="flex items-center gap-2">
							<Ticket :size="15" />
							<span>Chọn mã giảm giá (Voucher)</span>
						</div>
						<span class="text-[11px] text-brand-cyan group-hover:underline">
							Xem kho voucher
						</span>
					</button>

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
					<div class="space-y-1.5 pt-1">
						<div class="flex items-start gap-2">
							<CheckCircle
								:size="13"
								class="text-emerald-400 shrink-0 mt-0.5"
							/>
							<span>Đồng kiểm sản phẩm tận tay trước khi thanh toán.</span>
						</div>
						<div class="flex items-start gap-2">
							<FileText :size="13" class="text-brand-cyan shrink-0 mt-0.5" />
							<span>Xuất hóa đơn VAT điện tử đầy đủ theo yêu cầu.</span>
						</div>
						<div class="flex items-start gap-2">
							<Phone :size="13" class="text-brand-amber shrink-0 mt-0.5" />
							<span
								>Hotline hỗ trợ (8:00 - 21:00):
								<b class="text-brand-text">1900.5301</b>.</span
							>
						</div>
					</div>
				</div>
			</div>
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
