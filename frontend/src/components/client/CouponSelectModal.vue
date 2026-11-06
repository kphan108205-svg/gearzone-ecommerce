<script setup>
import { ref, computed, watch } from "vue";
import api from "../../services/api.js";
import { useToastStore } from "../../stores/toast.js";
import {
	Ticket,
	X,
	Check,
	Copy,
	Sparkles,
	Loader2,
	AlertCircle,
	ArrowRight,
	Tag,
} from "@lucide/vue";

const props = defineProps({
	isOpen: {
		type: Boolean,
		default: false,
	},
	subtotal: {
		type: Number,
		default: 0,
	},
	currentCouponCode: {
		type: String,
		default: "",
	},
});

const emit = defineEmits(["close", "select"]);
const toast = useToastStore();

const coupons = ref([]);
const isLoading = ref(false);
const copiedCode = ref(null);

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const formatDate = (dateStr) => {
	if (!dateStr) return "--";
	const d = new Date(dateStr);
	return d.toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const fetchActiveCoupons = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/coupons/active");
		coupons.value = res.data?.coupons || [];
	} catch (error) {
		console.error("Lỗi khi tải danh sách voucher:", error);
		toast.error("Không thể tải danh sách mã giảm giá!");
	} finally {
		isLoading.value = false;
	}
};

watch(
	() => props.isOpen,
	(val) => {
		if (val) {
			fetchActiveCoupons();
		}
	},
);

const handleCopyCode = async (code) => {
	try {
		await navigator.clipboard.writeText(code);
		copiedCode.value = code;
		toast.success(`Đã sao chép mã "${code}"!`);
		setTimeout(() => {
			if (copiedCode.value === code) {
				copiedCode.value = null;
			}
		}, 2500);
	} catch (err) {
		toast.info(`Mã voucher: ${code}`);
	}
};

const handleSelectCoupon = (coupon) => {
	if (coupon.is_used_by_user) {
		toast.warning(
			"Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó rồi!",
		);
		return;
	}
	const minVal = Number(coupon.min_order_value || 0);
	if (props.subtotal < minVal) {
		toast.warning(
			`Đơn hàng cần tối thiểu ${formatPrice(minVal)} để áp dụng mã này!`,
		);
		return;
	}
	emit("select", coupon);
	emit("close");
};

const isEligible = (coupon) => {
	if (coupon.is_used_by_user) return false;
	const minVal = Number(coupon.min_order_value || 0);
	return props.subtotal >= minVal;
};
</script>

<template>
	<Teleport to="body">
		<div
			v-if="isOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
			@click.self="emit('close')"
		>
			<div
				class="relative w-full max-w-lg bg-brand-card border border-brand-border rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
			>
				<div
					class="p-5 border-b border-brand-border/60 flex items-center justify-between bg-brand-surface/40"
				>
					<div class="flex items-center gap-3">
						<div
							class="w-10 h-10 rounded-xl bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red shrink-0"
						>
							<Ticket :size="20" />
						</div>
						<div>
							<h3
								class="text-base font-bold font-display uppercase tracking-wider text-brand-text flex items-center gap-2"
							>
								<span>KHO VOUCHER GEARZONE</span>
								<Sparkles :size="14" class="text-brand-amber animate-pulse" />
							</h3>
							<p class="text-xs text-brand-muted">
								Chọn mã giảm giá tốt nhất cho đơn hàng của bạn
							</p>
						</div>
					</div>
					<button
						type="button"
						@click="emit('close')"
						class="w-8 h-8 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/60 flex items-center justify-center transition-colors cursor-pointer"
					>
						<X :size="18" />
					</button>
				</div>

				<div
					class="px-5 py-3 bg-brand-border/20 border-b border-brand-border/40 flex items-center justify-between text-xs"
				>
					<span class="text-brand-muted">Giá trị giỏ hàng hiện tại:</span>
					<span class="font-bold text-brand-cyan font-display text-sm">
						{{ formatPrice(subtotal) }}
					</span>
				</div>

				<div class="p-5 overflow-y-auto space-y-3 flex-1 custom-scrollbar">
					<div
						v-if="isLoading"
						class="py-12 text-center text-xs text-brand-muted space-y-2"
					>
						<Loader2 class="animate-spin text-brand-red mx-auto" :size="24" />
						<p>Đang tìm các mã giảm giá tốt nhất...</p>
					</div>

					<div
						v-else-if="coupons.length === 0"
						class="py-12 text-center text-xs text-brand-muted space-y-2"
					>
						<Ticket class="mx-auto text-brand-muted/40" :size="36" />
						<p class="font-bold text-brand-text">
							Hiện chưa có mã giảm giá nào
						</p>
						<p class="text-[11px]">Vui lòng quay lại sau nhé!</p>
					</div>

					<div
						v-else
						v-for="coupon in coupons"
						:key="coupon.id"
						class="relative p-4 rounded-xl border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 group"
						:class="[
							currentCouponCode === coupon.code
								? 'bg-emerald-500/10 border-emerald-500/40 shadow-lg shadow-emerald-500/5'
								: coupon.is_used_by_user
									? 'bg-brand-surface/20 border-brand-border/40 opacity-55'
									: isEligible(coupon)
										? 'bg-brand-card/80 border-brand-border hover:border-brand-red/50 hover:bg-brand-card'
										: 'bg-brand-surface/20 border-brand-border/40 opacity-70',
						]"
					>
						<div class="flex items-start gap-3 flex-1">
							<div
								class="w-14 h-14 rounded-xl shrink-0 flex flex-col items-center justify-center p-1 border font-display leading-tight"
								:class="[
									currentCouponCode === coupon.code
										? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
										: isEligible(coupon)
											? 'bg-brand-red/10 border-brand-red/30 text-brand-red'
											: 'bg-brand-border/40 border-brand-border text-brand-muted',
								]"
							>
								<span
									v-if="coupon.discount_type === 'percentage'"
									class="text-base font-black tracking-tight"
								>
									-{{ Number(coupon.discount_value) }}%
								</span>
								<span
									v-else
									class="text-xs font-black tracking-tight text-center"
								>
									-{{
										Number(coupon.discount_value) >= 1000000
											? Number(coupon.discount_value) / 1000000 + "TR"
											: Number(coupon.discount_value) / 1000 + "K"
									}}
								</span>
								<span
									class="text-[9px] uppercase font-bold tracking-wider mt-0.5 opacity-80"
								>
									VOUCHER
								</span>
							</div>

							<div class="space-y-1 min-w-0 flex-1">
								<div class="flex items-center gap-2 flex-wrap">
									<span
										class="font-mono font-black text-xs px-2 py-0.5 rounded bg-brand-border text-brand-text border border-brand-border group-hover:border-brand-muted transition-colors tracking-wider"
									>
										{{ coupon.code }}
									</span>

									<button
										type="button"
										@click.stop="handleCopyCode(coupon.code)"
										class="text-[11px] text-brand-muted hover:text-brand-cyan flex items-center gap-1 transition-colors cursor-pointer"
										title="Sao chép mã"
									>
										<Check
											v-if="copiedCode === coupon.code"
											:size="12"
											class="text-emerald-400"
										/>
										<Copy v-else :size="12" />
										<span
											v-if="copiedCode === coupon.code"
											class="text-emerald-400 font-bold"
											>Đã sao chép</span
										>
										<span v-else>Sao chép</span>
									</button>
								</div>

								<p
									class="text-xs font-medium text-brand-text leading-snug line-clamp-2"
								>
									{{
										coupon.description ||
										(coupon.discount_type === "percentage"
											? `Giảm ${Number(coupon.discount_value)}% cho đơn hàng`
											: `Giảm ${formatPrice(coupon.discount_value)}`)
									}}
								</p>

								<div
									class="flex items-center gap-2 text-[11px] text-brand-muted flex-wrap pt-0.5"
								>
									<span>
										Đơn tối thiểu:
										<b class="text-brand-text font-mono">
											{{ formatPrice(coupon.min_order_value) }}
										</b>
									</span>
									<span
										v-if="
											coupon.discount_type === 'percentage' &&
											coupon.max_discount_amount
										"
									>
										Tối đa:
										<b class="text-brand-text font-mono">
											{{ formatPrice(coupon.max_discount_amount) }}
										</b>
									</span>
									<span>HSD: {{ formatDate(coupon.end_date) }}</span>
								</div>
							</div>
						</div>

						<div class="sm:self-center shrink-0 flex items-center justify-end">
							<div
								v-if="currentCouponCode === coupon.code"
								class="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 select-none"
							>
								<Check :size="14" />
								<span>Đang áp dụng</span>
							</div>

							<div
								v-else-if="coupon.is_used_by_user"
								class="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold flex items-center justify-center gap-1.5 select-none"
								title="Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó"
							>
								<AlertCircle :size="13" class="text-amber-400" />
								<span>Đã sử dụng</span>
							</div>

							<button
								v-else-if="isEligible(coupon)"
								type="button"
								@click="handleSelectCoupon(coupon)"
								class="w-full sm:w-auto px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-md hover:shadow-brand-red/20 active:scale-95 flex items-center justify-center gap-1.5"
							>
								<span>Áp dụng</span>
								<ArrowRight :size="13" />
							</button>

							<button
								v-else
								type="button"
								disabled
								class="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-brand-border/40 text-brand-muted/70 text-xs font-bold cursor-not-allowed border border-brand-border/40 select-none text-center"
							>
								Chưa đủ điều kiện
							</button>
						</div>
					</div>
				</div>

				<div
					class="p-4 bg-brand-surface/40 border-t border-brand-border/60 flex items-center justify-between text-xs text-brand-muted"
				>
					<span>Mỗi mã voucher áp dụng tối đa 1 lần / khách hàng</span>
					<button
						type="button"
						@click="emit('close')"
						class="px-4 py-2 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-text text-xs font-bold transition-colors cursor-pointer"
					>
						Đóng
					</button>
				</div>
			</div>
		</div>
	</Teleport>
</template>
