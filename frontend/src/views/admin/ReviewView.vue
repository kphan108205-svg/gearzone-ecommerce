<script setup>
import { ref, onMounted } from "vue";
import api from "../../services/api.js";
import { useToastStore } from "../../stores/toast.js";
import {
	Star,
	Search,
	Eye,
	EyeOff,
	Trash2,
	Loader2,
	Sparkles,
	MessageSquare,
	AlertTriangle,
	ChevronLeft,
	ChevronRight,
	Package,
} from "@lucide/vue";

const toast = useToastStore();

const reviews = ref([]);
const isLoading = ref(true);
const isTogglingId = ref(null);

const pagination = ref({
	total: 0,
	page: 1,
	limit: 10,
	totalPages: 1,
});

const stats = ref({
	totalReviews: 0,
	averageRating: 5.0,
	hiddenReviews: 0,
	starBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
});

// Filters
const searchQuery = ref("");
const selectedRating = ref("all");
const activeStatusTab = ref("all");
const selectedSort = ref("newest");
let searchTimeout = null;

// Modal xóa
const isDeleteModalOpen = ref(false);
const reviewToDelete = ref(null);
const isDeleting = ref(false);

const ratingTabs = [
	{ key: "all", label: "Tất cả sao" },
	{ key: "5", label: "5 Sao" },
	{ key: "4", label: "4 Sao" },
	{ key: "3", label: "3 Sao" },
	{ key: "2", label: "2 Sao" },
	{ key: "1", label: "1 Sao" },
];

const statusTabs = [
	{ key: "all", label: "Tất cả trạng thái" },
	{ key: "1", label: "Đang hiển thị" },
	{ key: "0", label: "Đang bị ẩn" },
];

const fetchReviews = async () => {
	isLoading.value = true;
	try {
		const params = {
			page: pagination.value.page,
			limit: pagination.value.limit,
			sort: selectedSort.value,
		};

		if (searchQuery.value.trim()) {
			params.search = searchQuery.value.trim();
		}

		if (selectedRating.value !== "all") {
			params.rating = selectedRating.value;
		}

		if (activeStatusTab.value !== "all") {
			params.status = activeStatusTab.value;
		}

		const res = await api.get("/reviews/admin/all", { params });

		reviews.value = res.data?.reviews || [];
		if (res.data?.pagination) {
			pagination.value = {
				...pagination.value,
				total: res.data.pagination.total,
				totalPages: res.data.pagination.totalPages,
				page: res.data.pagination.page,
			};
		}
		if (res.data?.stats) {
			stats.value = res.data.stats;
		}
	} catch (error) {
		console.error("Lỗi khi tải danh sách đánh giá:", error);
		toast.error(error.message || "Không thể tải danh sách đánh giá!");
	} finally {
		isLoading.value = false;
	}
};

const onSearchInput = () => {
	clearTimeout(searchTimeout);
	searchTimeout = setTimeout(() => {
		pagination.value.page = 1;
		fetchReviews();
	}, 400);
};

const onFilterChange = () => {
	pagination.value.page = 1;
	fetchReviews();
};

const goToPage = (page) => {
	if (page >= 1 && page <= pagination.value.totalPages) {
		pagination.value.page = page;
		fetchReviews();
	}
};

const toggleStatus = async (review) => {
	isTogglingId.value = review.id;
	const nextStatus = review.status === 1 ? 0 : 1;

	try {
		const res = await api.patch(`/reviews/admin/${review.id}/status`, {
			status: nextStatus,
		});

		review.status = nextStatus;
		toast.success(res.message);

		// Cập nhật thống kê ẩn/hiện
		if (nextStatus === 0) {
			stats.value.hiddenReviews++;
		} else {
			stats.value.hiddenReviews = Math.max(0, stats.value.hiddenReviews - 1);
		}
	} catch (error) {
		console.error("Lỗi thay đổi trạng thái đánh giá:", error);
		toast.error(error.message || "Không thể cập nhật trạng thái!");
	} finally {
		isTogglingId.value = null;
	}
};

const openDeleteModal = (review) => {
	reviewToDelete.value = review;
	isDeleteModalOpen.value = true;
};

const closeDeleteModal = () => {
	isDeleteModalOpen.value = false;
	reviewToDelete.value = null;
};

const confirmDeleteReview = async () => {
	if (!reviewToDelete.value) return;

	isDeleting.value = true;
	try {
		const res = await api.delete(`/reviews/admin/${reviewToDelete.value.id}`);
		toast.success(res.message || "Đã xóa đánh giá thành công!");
		closeDeleteModal();
		await fetchReviews();
	} catch (error) {
		console.error("Lỗi xóa đánh giá:", error);
		toast.error(error.message || "Không thể xóa đánh giá!");
	} finally {
		isDeleting.value = false;
	}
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

const getUserInitials = (name) => {
	if (!name) return "KH";
	const parts = name.trim().split(" ");
	if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
	return parts[0][0] + parts[parts.length - 1][0].toUpperCase();
};

onMounted(() => {
	fetchReviews();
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
					<Star class="text-amber-400 fill-amber-400" :size="24" />
					Quản Lý Đánh Giá Khách Hàng
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Theo dõi nhận xét, kiểm duyệt nội dung và nâng cao chất lượng trải
					nghiệm mua sắm
				</p>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			<div
				class="p-5 rounded-2xl bg-brand-card/60 border border-brand-border/80 relative overflow-hidden"
			>
				<div class="flex items-center justify-between mb-2">
					<span class="text-xs font-bold text-brand-muted uppercase">
						Tổng đánh giá
					</span>
					<div
						class="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center"
					>
						<MessageSquare :size="16" />
					</div>
				</div>
				<div class="text-2xl font-black font-display text-brand-text">
					{{ stats.totalReviews }}
				</div>
				<p class="text-[11px] text-brand-muted mt-1">
					Được tạo từ khách hàng đã mua
				</p>
			</div>

			<div
				class="p-5 rounded-2xl bg-brand-card/60 border border-brand-border/80 relative overflow-hidden"
			>
				<div class="flex items-center justify-between mb-2">
					<span class="text-xs font-bold text-brand-muted uppercase">
						Điểm trung bình
					</span>
					<div
						class="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center"
					>
						<Star :size="16" class="fill-amber-400" />
					</div>
				</div>
				<div class="flex items-baseline gap-2">
					<span class="text-2xl font-black font-display text-amber-400">
						{{ stats.averageRating }}
					</span>
					<span class="text-xs text-brand-muted">/ 5.0</span>
				</div>
				<div class="flex items-center gap-1 text-amber-400 mt-1">
					<Star
						v-for="s in 5"
						:key="s"
						:size="12"
						:class="
							s <= Math.round(stats.averageRating)
								? 'fill-amber-400'
								: 'text-brand-muted/30'
						"
					/>
					<span class="text-[10px] text-brand-muted ml-1">Đánh giá chung</span>
				</div>
			</div>

			<div
				class="p-5 rounded-2xl bg-brand-card/60 border border-brand-border/80 relative overflow-hidden"
			>
				<div class="flex items-center justify-between mb-2">
					<span class="text-xs font-bold text-brand-muted uppercase">
						Đánh giá 5 Sao
					</span>
					<div
						class="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center"
					>
						<Sparkles :size="16" />
					</div>
				</div>
				<div class="text-2xl font-black font-display text-emerald-400">
					{{ stats.starBreakdown[5] || 0 }}
				</div>
				<p class="text-[11px] text-brand-muted mt-1">
					{{
						stats.totalReviews > 0
							? Math.round(
									((stats.starBreakdown[5] || 0) / stats.totalReviews) * 100,
								)
							: 0
					}}% khách hàng rất hài lòng
				</p>
			</div>

			<div
				class="p-5 rounded-2xl bg-brand-card/60 border border-brand-border/80 relative overflow-hidden"
			>
				<div class="flex items-center justify-between mb-2">
					<span class="text-xs font-bold text-brand-muted uppercase">
						Đang bị ẩn
					</span>
					<div
						class="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center"
					>
						<EyeOff :size="16" />
					</div>
				</div>
				<div class="text-2xl font-black font-display text-rose-400">
					{{ stats.hiddenReviews }}
				</div>
				<p class="text-[11px] text-brand-muted mt-1">
					Tạm ẩn khỏi trang chi tiết sản phẩm
				</p>
			</div>
		</div>

		<div
			class="bg-brand-card/60 p-4 rounded-2xl border border-brand-border space-y-3 shadow-md"
		>
			<div
				class="flex flex-col md:flex-row items-stretch md:items-center gap-3"
			>
				<div class="relative flex-1">
					<Search
						:size="16"
						class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
					/>
					<input
						v-model="searchQuery"
						@input="onSearchInput"
						type="text"
						placeholder="Tìm theo tên khách hàng, email, tên sản phẩm..."
						class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
					/>
				</div>

				<select
					v-model="selectedRating"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-red cursor-pointer"
				>
					<option v-for="tab in ratingTabs" :key="tab.key" :value="tab.key">
						{{ tab.label }}
					</option>
				</select>

				<select
					v-model="activeStatusTab"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-red cursor-pointer"
				>
					<option v-for="tab in statusTabs" :key="tab.key" :value="tab.key">
						{{ tab.label }}
					</option>
				</select>

				<select
					v-model="selectedSort"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-brand-red cursor-pointer"
				>
					<option value="newest">Mới nhất trước</option>
					<option value="oldest">Cũ nhất trước</option>
					<option value="rating_high">Điểm: Cao đến thấp</option>
					<option value="rating_low">Điểm: Thấp đến cao</option>
				</select>
			</div>
		</div>

		<div
			class="bg-brand-card/60 rounded-2xl border border-brand-border overflow-hidden shadow-lg"
		>
			<div v-if="isLoading" class="py-24 text-center space-y-3">
				<Loader2 class="animate-spin text-brand-red mx-auto" :size="32" />
				<p class="text-xs text-brand-muted">Đang tải danh sách đánh giá...</p>
			</div>

			<div v-else-if="reviews.length === 0" class="py-16 text-center space-y-3">
				<div
					class="w-16 h-16 rounded-2xl bg-brand-border/40 text-brand-muted flex items-center justify-center mx-auto"
				>
					<MessageSquare :size="28" />
				</div>
				<h3 class="text-sm font-bold text-brand-text">
					Không tìm thấy đánh giá nào
				</h3>
				<p class="text-xs text-brand-muted max-w-sm mx-auto">
					Thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt các bộ lọc số sao / trạng
					thái.
				</p>
			</div>

			<div v-else class="overflow-x-auto">
				<table class="w-full text-left border-collapse text-xs">
					<thead>
						<tr
							class="border-b border-brand-border/80 bg-[#0e1322] text-brand-muted font-bold uppercase text-[11px]"
						>
							<th class="py-3.5 px-4">Khách hàng</th>
							<th class="py-3.5 px-4">Sản phẩm</th>
							<th class="py-3.5 px-4">Số sao</th>
							<th class="py-3.5 px-4">Nội dung nhận xét</th>
							<th class="py-3.5 px-4">Ngày gửi</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
							<th class="py-3.5 px-4 text-center">Hành động</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/40">
						<tr
							v-for="r in reviews"
							:key="r.id"
							class="hover:bg-brand-border/20 transition-colors"
							:class="{ 'opacity-60 bg-rose-950/10': r.status === 0 }"
						>
							<td class="py-3.5 px-4">
								<div class="flex items-center gap-2.5">
									<div
										class="w-8 h-8 rounded-xl bg-linear-to-br from-brand-red to-purple-600 flex items-center justify-center text-white text-[10px] font-bold uppercase shrink-0 shadow-sm"
									>
										{{ getUserInitials(r.user_name) }}
									</div>
									<div class="overflow-hidden">
										<div class="font-bold text-brand-text truncate">
											{{ r.user_name }}
										</div>
										<div class="text-[10px] text-brand-muted truncate">
											{{ r.user_email }}
										</div>
									</div>
								</div>
							</td>

							<td class="py-3.5 px-4">
								<div class="flex items-center gap-2.5 max-w-xs">
									<div
										class="w-10 h-10 rounded-xl bg-brand-border/40 overflow-hidden shrink-0 border border-brand-border"
									>
										<img
											v-if="r.product_image"
											:src="r.product_image"
											:alt="r.product_name"
											class="w-full h-full object-cover"
										/>
										<div
											v-else
											class="w-full h-full flex items-center justify-center text-brand-muted/40"
										>
											<Package :size="16" />
										</div>
									</div>
									<div class="overflow-hidden">
										<a
											:href="`/products/${r.product_slug}`"
											target="_blank"
											class="font-bold text-brand-text truncate block hover:text-brand-cyan transition-colors"
											:title="r.product_name"
										>
											{{ r.product_name }}
										</a>
										<span class="text-[10px] text-brand-muted">
											ID: #{{ r.product_id }}
										</span>
									</div>
								</div>
							</td>

							<td class="py-3.5 px-4">
								<div class="flex items-center gap-1 text-amber-400">
									<Star
										v-for="s in 5"
										:key="s"
										:size="13"
										:class="
											s <= r.rating ? 'fill-amber-400' : 'text-brand-muted/30'
										"
									/>
									<span class="text-[11px] font-bold text-brand-text ml-1">
										{{ r.rating }}.0
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 max-w-md">
								<p
									v-if="r.content"
									class="text-xs text-brand-text line-clamp-2 leading-relaxed"
								>
									"{{ r.content }}"
								</p>
								<p v-else class="text-[11px] text-brand-muted/50 italic">
									(Không có nhận xét văn bản)
								</p>
							</td>

							<td
								class="py-3.5 px-4 text-brand-muted text-[11px] whitespace-nowrap"
							>
								{{ formatDate(r.created_at) }}
							</td>

							<td class="py-3.5 px-4 text-center whitespace-nowrap">
								<span
									class="px-2.5 py-1 rounded-full text-[10px] font-bold border inline-flex items-center gap-1"
									:class="
										r.status === 1
											? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
											: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
									"
								>
									<span
										class="w-1.5 h-1.5 rounded-full"
										:class="r.status === 1 ? 'bg-emerald-400' : 'bg-rose-400'"
									></span>
									<span>{{
										r.status === 1 ? "Đang hiển thị" : "Đã bị ẩn"
									}}</span>
								</span>
							</td>

							<td class="py-3.5 px-4 text-center whitespace-nowrap">
								<div class="flex items-center justify-center gap-1.5">
									<button
										type="button"
										@click="toggleStatus(r)"
										:disabled="isTogglingId === r.id"
										class="p-2 rounded-xl transition-colors cursor-pointer"
										:class="
											r.status === 1
												? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400'
												: 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
										"
										:title="
											r.status === 1
												? 'Ẩn đánh giá này'
												: 'Hiển thị đánh giá này'
										"
									>
										<Loader2
											v-if="isTogglingId === r.id"
											class="animate-spin"
											:size="14"
										/>
										<EyeOff v-else-if="r.status === 1" :size="14" />
										<Eye v-else :size="14" />
									</button>

									<button
										type="button"
										@click="openDeleteModal(r)"
										class="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
										title="Xóa đánh giá vĩnh viễn"
									>
										<Trash2 :size="14" />
									</button>
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="pagination.totalPages > 1"
				class="p-4 bg-[#0e1322] border-t border-brand-border/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
			>
				<span class="text-brand-muted">
					Hiển thị trang {{ pagination.page }} trên
					{{ pagination.totalPages }} (Tổng {{ pagination.total }} đánh giá)
				</span>

				<div class="flex items-center gap-1.5">
					<button
						type="button"
						@click="goToPage(pagination.page - 1)"
						:disabled="pagination.page <= 1"
						class="p-2 rounded-xl bg-brand-border/40 hover:bg-brand-border disabled:opacity-30 disabled:pointer-events-none text-brand-text transition-colors cursor-pointer"
						title="Trang trước"
					>
						<ChevronLeft :size="16" />
					</button>

					<button
						v-for="p in pagination.totalPages"
						:key="p"
						type="button"
						@click="goToPage(p)"
						class="w-8 h-8 rounded-xl font-bold text-xs transition-colors cursor-pointer"
						:class="
							p === pagination.page
								? 'bg-brand-red text-white shadow-md'
								: 'bg-brand-border/40 hover:bg-brand-border text-brand-muted hover:text-brand-text'
						"
					>
						{{ p }}
					</button>

					<button
						type="button"
						@click="goToPage(pagination.page + 1)"
						:disabled="pagination.page >= pagination.totalPages"
						class="p-2 rounded-xl bg-brand-border/40 hover:bg-brand-border disabled:opacity-30 disabled:pointer-events-none text-brand-text transition-colors cursor-pointer"
						title="Trang sau"
					>
						<ChevronRight :size="16" />
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isDeleteModalOpen && reviewToDelete"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
		>
			<div
				class="relative w-full max-w-md bg-[#0b0f19] border border-brand-border rounded-2xl shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200"
			>
				<div class="flex items-center gap-3 text-rose-400">
					<div
						class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0"
					>
						<AlertTriangle :size="20" />
					</div>
					<div>
						<h3
							class="text-sm font-bold text-brand-text uppercase font-display"
						>
							Xác nhận xóa đánh giá
						</h3>
						<p class="text-[11px] text-brand-muted">
							Hành động này không thể hoàn tác
						</p>
					</div>
				</div>

				<div
					class="p-3.5 rounded-xl bg-[#0e1322] border border-brand-border/60 text-xs space-y-1.5"
				>
					<div class="text-brand-muted">
						Khách hàng:
						<span class="font-bold text-brand-text">{{
							reviewToDelete.user_name
						}}</span>
					</div>
					<div class="text-brand-muted">
						Sản phẩm:
						<span class="font-bold text-brand-cyan">{{
							reviewToDelete.product_name
						}}</span>
					</div>
					<div class="text-brand-muted italic line-clamp-2">
						"{{ reviewToDelete.content || "(Không có nội dung)" }}"
					</div>
				</div>

				<p class="text-xs text-brand-muted leading-relaxed">
					Bạn có chắc chắn muốn xóa vĩnh viễn đánh giá này không? Đánh giá sẽ
					biến mất hoàn toàn khỏi cơ sở dữ liệu.
				</p>

				<div class="flex items-center justify-end gap-2.5 pt-2">
					<button
						type="button"
						@click="closeDeleteModal"
						:disabled="isDeleting"
						class="px-4 py-2 rounded-xl bg-brand-border/40 hover:bg-brand-border text-brand-text text-xs font-bold transition-colors cursor-pointer"
					>
						Hủy bỏ
					</button>
					<button
						type="button"
						@click="confirmDeleteReview"
						:disabled="isDeleting"
						class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
					>
						<Loader2 v-if="isDeleting" class="animate-spin" :size="14" />
						<span>{{ isDeleting ? "Đang xóa..." : "Xác nhận xóa" }}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
