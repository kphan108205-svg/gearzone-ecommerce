<script setup>
import { ref, watch } from "vue";
import api from "../../services/api.js";
import { useToastStore } from "../../stores/toast.js";
import {
	Star,
	X,
	CheckCircle2,
	Edit3,
	Package,
	Loader2,
	Send,
	Sparkles,
} from "@lucide/vue";

const props = defineProps({
	isOpen: {
		type: Boolean,
		default: false,
	},
	order: {
		type: Object,
		default: () => null,
	},
});

const emit = defineEmits(["close", "reviewed"]);
const toast = useToastStore();

const reviewedMap = ref({});
const isLoadingReviews = ref(false);

const reviewForms = ref({});
const hoverStars = ref({});
const submittingMap = ref({});

const ratingLabels = [
	"Rất tệ (1★)",
	"Chưa hài lòng (2★)",
	"Bình thường (3★)",
	"Hài lòng (4★)",
	"Tuyệt vời! Rất hài lòng (5★)",
];

const fetchUserReviews = async () => {
	if (!props.order?.id) return;

	isLoadingReviews.value = true;
	try {
		const res = await api.get("/reviews/my-reviewed-products");
		const list = res.data?.reviewedProducts || [];

		const map = {};
		list.forEach((r) => {
			map[r.product_id] = r;
		});
		reviewedMap.value = map;

		// Khởi tạo form cho từng sản phẩm trong đơn
		if (props.order.items) {
			props.order.items.forEach((item) => {
				const existing = map[item.product_id];
				reviewForms.value[item.product_id] = {
					rating: existing ? existing.rating : 5,
					content: existing ? existing.content || "" : "",
					isEditing: false,
				};
			});
		}
	} catch (error) {
		console.error("Lỗi khi tải thông tin đánh giá:", error);
	} finally {
		isLoadingReviews.value = false;
	}
};

watch(
	() => props.isOpen,
	(val) => {
		if (val) {
			fetchUserReviews();
		}
	},
);

const handleStarHover = (productId, star) => {
	hoverStars.value[productId] = star;
};

const handleStarLeave = (productId) => {
	delete hoverStars.value[productId];
};

const setRating = (productId, star) => {
	if (!reviewForms.value[productId]) {
		reviewForms.value[productId] = { rating: 5, content: "", isEditing: true };
	}
	reviewForms.value[productId].rating = star;
};

const toggleEdit = (productId) => {
	if (reviewForms.value[productId]) {
		reviewForms.value[productId].isEditing =
			!reviewForms.value[productId].isEditing;
	}
};

const submitReview = async (item) => {
	const form = reviewForms.value[item.product_id];
	if (!form) return;

	const existing = reviewedMap.value[item.product_id];
	submittingMap.value[item.product_id] = true;

	try {
		if (existing) {
			// Cập nhật đánh giá đã có
			await api.put(`/reviews/${existing.review_id}`, {
				rating: form.rating,
				content: form.content.trim(),
			});

			reviewedMap.value[item.product_id] = {
				...existing,
				rating: form.rating,
				content: form.content.trim(),
			};
			form.isEditing = false;
			toast.success(`Đã cập nhật đánh giá cho ${item.name}!`);
		} else {
			// Tạo đánh giá mới
			const res = await api.post("/reviews", {
				product_id: item.product_id,
				rating: form.rating,
				content: form.content.trim(),
			});

			reviewedMap.value[item.product_id] = {
				review_id: res.data?.review?.id,
				product_id: item.product_id,
				rating: form.rating,
				content: form.content.trim(),
			};
			form.isEditing = false;
			toast.success(`Cảm ơn bạn đã đánh giá sản phẩm ${item.name}!`);
		}

		emit("reviewed");
	} catch (error) {
		console.error("Lỗi gửi đánh giá:", error);
		toast.error(error.message || "Không thể gửi đánh giá!");
	} finally {
		submittingMap.value[item.product_id] = false;
	}
};
</script>

<template>
	<div
		v-if="isOpen && order"
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
		@click.self="emit('close')"
	>
		<div
			class="relative w-full max-w-2xl bg-[#0b0f19] border border-brand-border rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
		>
			<!-- Header -->
			<div
				class="px-6 py-4 border-b border-brand-border/80 flex items-center justify-between bg-[#0e1322] shrink-0"
			>
				<div class="flex items-center gap-3">
					<div
						class="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shadow-inner"
					>
						<Star :size="20" class="fill-amber-400" />
					</div>
					<div>
						<h3
							class="text-base font-bold text-brand-text uppercase font-display tracking-wider"
						>
							Đánh giá đơn hàng
							<span class="text-brand-cyan">#GZ{{ order.id }}</span>
						</h3>
						<p class="text-[11px] text-brand-muted">
							Chia sẻ trải nghiệm của bạn để giúp cộng đồng mua sắm tốt hơn
						</p>
					</div>
				</div>

				<button
					type="button"
					@click="emit('close')"
					class="p-2 text-brand-muted hover:text-white rounded-xl hover:bg-brand-border/50 transition-colors cursor-pointer"
				>
					<X :size="18" />
				</button>
			</div>

			<!-- Body: Danh sách sản phẩm trong đơn -->
			<div class="p-6 overflow-y-auto space-y-6 flex-1 no-scrollbar">
				<!-- Loading state -->
				<div
					v-if="isLoadingReviews"
					class="py-12 text-center space-y-3"
				>
					<Loader2 class="animate-spin text-brand-cyan mx-auto" :size="32" />
					<p class="text-xs text-brand-muted">Đang tải thông tin sản phẩm...</p>
				</div>

				<!-- Danh sách sản phẩm -->
				<div
					v-else
					v-for="item in order.items"
					:key="item.product_id"
					class="p-4 rounded-xl bg-brand-card/60 border border-brand-border/60 space-y-4"
				>
					<!-- Thông tin sản phẩm -->
					<div class="flex items-start justify-between gap-3">
						<div class="flex items-center gap-3 min-w-0">
							<div
								class="w-14 h-14 rounded-xl bg-brand-border/40 overflow-hidden shrink-0 border border-brand-border"
							>
								<img
									v-if="item.image_url"
									:src="item.image_url"
									:alt="item.name"
									class="w-full h-full object-cover"
								/>
								<div
									v-else
									class="w-full h-full flex items-center justify-center text-brand-muted/40"
								>
									<Package :size="20" />
								</div>
							</div>
							<div class="overflow-hidden">
								<h4
									class="text-xs font-bold text-brand-text truncate hover:text-brand-cyan transition-colors"
								>
									{{ item.name }}
								</h4>
								<span
									v-if="item.brand_name"
									class="text-[10px] text-brand-cyan uppercase font-mono"
								>
									{{ item.brand_name }}
								</span>
							</div>
						</div>

						<!-- Badge đã đánh giá -->
						<div
							v-if="reviewedMap[item.product_id] && !reviewForms[item.product_id]?.isEditing"
							class="flex items-center gap-1.5 shrink-0"
						>
							<span
								class="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold flex items-center gap-1"
							>
								<CheckCircle2 :size="12" />
								<span>Đã đánh giá</span>
							</span>
							<button
								type="button"
								@click="toggleEdit(item.product_id)"
								class="p-1 rounded-lg hover:bg-brand-border text-brand-muted hover:text-brand-text text-xs transition-colors cursor-pointer"
								title="Chỉnh sửa đánh giá"
							>
								<Edit3 :size="14" />
							</button>
						</div>
					</div>

					<!-- Hiển thị đánh giá đã có (khi không sửa) -->
					<div
						v-if="reviewedMap[item.product_id] && !reviewForms[item.product_id]?.isEditing"
						class="p-3 rounded-xl bg-[#0e1322] border border-brand-border/40 text-xs space-y-2"
					>
						<div class="flex items-center gap-1 text-amber-400">
							<Star
								v-for="s in 5"
								:key="s"
								:size="14"
								:class="
									s <= reviewedMap[item.product_id].rating
										? 'fill-amber-400'
										: 'text-brand-muted/30'
								"
							/>
							<span class="text-brand-muted text-[11px] ml-1.5">
								({{ ratingLabels[reviewedMap[item.product_id].rating - 1] }})
							</span>
						</div>
						<p
							v-if="reviewedMap[item.product_id].content"
							class="text-brand-text text-xs leading-relaxed italic"
						>
							"{{ reviewedMap[item.product_id].content }}"
						</p>
						<p v-else class="text-brand-muted/60 text-[11px] italic">
							(Không có nhận xét văn bản)
						</p>
					</div>

					<!-- Form viết hoặc sửa đánh giá -->
					<div
						v-else
						class="space-y-3 pt-2 border-t border-brand-border/40 text-xs"
					>
						<!-- Chọn sao -->
						<div class="space-y-1.5">
							<label class="text-[11px] font-bold text-brand-muted uppercase">
								Chất lượng sản phẩm
							</label>
							<div class="flex items-center gap-3">
								<div class="flex items-center gap-1">
									<button
										v-for="s in 5"
										:key="s"
										type="button"
										@mouseenter="handleStarHover(item.product_id, s)"
										@mouseleave="handleStarLeave(item.product_id)"
										@click="setRating(item.product_id, s)"
										class="p-1 text-amber-400 transition-transform hover:scale-125 cursor-pointer"
									>
										<Star
											:size="22"
											:class="
												s <=
												(hoverStars[item.product_id] ||
													reviewForms[item.product_id]?.rating ||
													5)
													? 'fill-amber-400'
													: 'text-brand-muted/30'
											"
										/>
									</button>
								</div>
								<span
									class="text-[11px] font-bold text-amber-400 transition-all"
								>
									{{
										ratingLabels[
											(hoverStars[item.product_id] ||
												reviewForms[item.product_id]?.rating ||
												5) - 1
										]
									}}
								</span>
							</div>
						</div>

						<!-- Nhận xét chi tiết -->
						<div class="space-y-1.5">
							<label class="text-[11px] font-bold text-brand-muted uppercase">
								Nhận xét của bạn
							</label>
							<textarea
								v-model="reviewForms[item.product_id].content"
								rows="3"
								maxlength="500"
								placeholder="Sản phẩm dùng tốt không? Đóng gói chắc chắn không? Bạn có đề xuất gì cho GearZone không..."
								class="w-full bg-[#0e1322] border border-brand-border rounded-xl p-3 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors resize-none"
							></textarea>
							<div
								class="flex items-center justify-between text-[10px] text-brand-muted/60"
							>
								<span>Tối đa 500 ký tự</span>
								<span>
									{{ (reviewForms[item.product_id]?.content || "").length }}/500
								</span>
							</div>
						</div>

						<!-- Nút gửi hoặc hủy -->
						<div class="flex items-center justify-end gap-2 pt-1">
							<button
								v-if="reviewedMap[item.product_id]"
								type="button"
								@click="toggleEdit(item.product_id)"
								class="px-3 py-1.5 rounded-lg border border-brand-border text-brand-muted hover:text-brand-text text-xs transition-colors cursor-pointer"
							>
								Hủy
							</button>

							<button
								type="button"
								@click="submitReview(item)"
								:disabled="submittingMap[item.product_id]"
								class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
							>
								<Loader2
									v-if="submittingMap[item.product_id]"
									class="animate-spin"
									:size="14"
								/>
								<Send v-else :size="14" />
								<span>
									{{
										submittingMap[item.product_id]
											? "Đang gửi..."
											: reviewedMap[item.product_id]
												? "Cập nhật đánh giá"
												: "Gửi đánh giá"
									}}
								</span>
							</button>
						</div>
					</div>
				</div>
			</div>

			<!-- Footer -->
			<div
				class="px-6 py-3.5 bg-[#0e1322] border-t border-brand-border/80 flex items-center justify-end shrink-0"
			>
				<button
					type="button"
					@click="emit('close')"
					class="px-5 py-2 rounded-xl bg-brand-border/40 hover:bg-brand-border text-brand-text text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
				>
					Đóng
				</button>
			</div>
		</div>
	</div>
</template>

