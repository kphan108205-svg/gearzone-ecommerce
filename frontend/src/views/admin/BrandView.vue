<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
import {
	Boxes,
	Plus,
	Search,
	Pencil,
	Trash2,
	Loader2,
	X,
	AlertCircle,
	AlertTriangle,
	ChevronLeft,
	ChevronRight,
	Image as ImageIcon,
	Upload,
} from "@lucide/vue";

const toast = useToastStore();

// ====================================================

const brands = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);

// ====================================================

const searchQuery = ref("");
const statusFilter = ref("all");
const currentPage = ref(1);
const itemsPerPage = ref(10);

const filteredBrands = computed(() => {
	const query = searchQuery.value.trim().toLowerCase();

	return brands.value.filter((brand) => {
		const matchSearch =
			!query ||
			brand.name.toLowerCase().includes(query) ||
			(brand.slug && brand.slug.toLowerCase().includes(query));

		const matchStatus =
			statusFilter.value === "all" ||
			String(brand.status) === statusFilter.value;

		return matchSearch && matchStatus;
	});
});

const totalPages = computed(() => {
	return Math.ceil(filteredBrands.value.length / itemsPerPage.value) || 1;
});

const paginatedBrands = computed(() => {
	const start = (currentPage.value - 1) * itemsPerPage.value;
	return filteredBrands.value.slice(start, start + itemsPerPage.value);
});

watch([searchQuery, statusFilter], () => {
	currentPage.value = 1;
});

watch(totalPages, (newTotal) => {
	if (currentPage.value > newTotal) {
		currentPage.value = newTotal;
	}
});

const goToPage = (page) => {
	if (page >= 1 && page <= totalPages.value) {
		currentPage.value = page;
	}
};

// ====================================================

const isModalOpen = ref(false);
const isEditing = ref(false);
const currentEditId = ref(null);

const fileInputRef = ref(null);
const selectedFile = ref(null);
const previewLogo = ref("");
const fileError = ref("");

const brandSchema = yup.object({
	name: yup
		.string()
		.trim()
		.required("Tên thương hiệu không được để trống!")
		.test(
			"not-empty",
			"Tên thương hiệu không được để trống!",
			(val) => !!val && val.trim().length > 0,
		)
		.min(2, "Tên thương hiệu phải từ 2 đến 100 ký tự!")
		.max(100, "Tên thương hiệu phải từ 2 đến 100 ký tự!"),
	status: yup.number().oneOf([0, 1], "Trạng thái không hợp lệ!").default(1),
});

const { handleSubmit, resetForm } = useForm({
	validationSchema: brandSchema,
	initialValues: {
		name: "",
		status: 1,
	},
});

const { value: brandName, errorMessage: nameError } = useField("name");
const { value: brandStatus } = useField("status");

const handleFileChange = (e) => {
	const file = e.target.files[0];

	if (!file) return;

	if (!file.type.startsWith("image/")) {
		fileError.value =
			"Vui lòng chọn file hình ảnh (JPG, JPEG, PNG, WEBP, GIF)!";
		return;
	}

	if (file.size > 5 * 1024 * 1024) {
		fileError.value = "Dung lượng ảnh không được vượt quá 5MB!";
		return;
	}

	fileError.value = "";
	selectedFile.value = file;
	previewLogo.value = URL.createObjectURL(file);
};

const removeLogo = () => {
	selectedFile.value = null;
	previewLogo.value = "";
	fileError.value = "";

	if (fileInputRef.value) {
		fileInputRef.value.value = "";
	}
};

const openCreateModal = () => {
	isEditing.value = false;
	currentEditId.value = null;
	removeLogo();
	resetForm({ values: { name: "", status: 1 } });
	isModalOpen.value = true;
};

const openEditModal = (brand) => {
	isEditing.value = true;
	currentEditId.value = brand.id;
	selectedFile.value = null;
	previewLogo.value = brand.logo || "";
	fileError.value = "";
	resetForm({
		values: {
			name: brand.name,
			status: Number(brand.status),
		},
	});
	isModalOpen.value = true;
};

const closeModal = () => {
	isModalOpen.value = false;
	removeLogo();
	resetForm();
};

// ====================================================

const isDeleteModalOpen = ref(false);
const brandToDelete = ref(null);
const isDeleting = ref(false);

const openDeleteModal = (brand) => {
	brandToDelete.value = brand;
	isDeleteModalOpen.value = true;
};

const closeDeleteModal = () => {
	isDeleteModalOpen.value = false;
	brandToDelete.value = null;
};

const confirmDeleteBrand = async () => {
	if (!brandToDelete.value) return;

	isDeleting.value = true;
	try {
		const res = await api.delete(`/brands/${brandToDelete.value.id}`);
		toast.success(res.message);
		closeDeleteModal();
		await fetchBrands();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isDeleting.value = false;
	}
};

// ====================================================

const fetchBrands = async () => {
	isLoading.value = true;

	try {
		const res = await api.get("/brands");
		brands.value = res.data?.brands || [];
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const onSubmit = handleSubmit(async (values) => {
	isSubmitting.value = true;

	try {
		let finalLogoUrl = previewLogo.value;

		if (selectedFile.value) {
			const uploadFormData = new FormData();
			uploadFormData.append("image", selectedFile.value);
			const uploadRes = await api.post(
				"/upload/single?folder=brands",
				uploadFormData,
				{
					headers: { "Content-Type": "multipart/form-data" },
				},
			);
			finalLogoUrl = uploadRes.data?.url || "";
		}

		const payload = {
			name: values.name.trim(),
			logo: finalLogoUrl || null,
			status: Number(values.status),
		};

		let res;

		if (isEditing.value) {
			res = await api.put(`/brands/${currentEditId.value}`, payload);
		} else {
			res = await api.post("/brands", payload);
		}

		toast.success(res.message);
		closeModal();
		await fetchBrands();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

// ====================================================

const formatDate = (dateString) => {
	if (!dateString) return "--";
	return new Date(dateString).toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

onMounted(() => {
	fetchBrands();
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
					<Boxes class="text-brand-red" :size="24" />
					Quản lý Thương hiệu
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Xem danh sách, thêm mới và tùy chỉnh các thương hiệu đối tác phần cứng
				</p>
			</div>
			<button
				type="button"
				@click="openCreateModal"
				class="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer shrink-0"
			>
				<Plus :size="16" />
				Thêm Thương Hiệu
			</button>
		</div>

		<div
			class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-brand-card p-4 rounded-xl border border-brand-border"
		>
			<div class="relative flex-1 max-w-md">
				<Search
					:size="16"
					class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
				/>
				<input
					v-model="searchQuery"
					type="text"
					placeholder="Tìm theo tên hoặc slug thương hiệu..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>
			<div class="flex items-center gap-3">
				<select
					v-model="statusFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="1">Đang hiển thị</option>
					<option value="0">Đang ẩn</option>
				</select>
				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium"
				>
					Tổng: <b class="text-brand-text">{{ filteredBrands.length }}</b>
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
							<th class="py-3.5 px-4 w-16 text-center">ID</th>
							<th class="py-3.5 px-4">Thương hiệu</th>
							<th class="py-3.5 px-4">Slug định danh</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
							<th class="py-3.5 px-4">Ngày tạo</th>
							<th class="py-3.5 px-4 text-right">Thao tác</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/50">
						<tr v-if="isLoading">
							<td colspan="6" class="py-12 text-center text-brand-muted">
								<Loader2
									class="animate-spin inline-block text-brand-red mb-2"
									:size="24"
								/>
								<p>Đang tải dữ liệu từ máy chủ...</p>
							</td>
						</tr>

						<tr v-else-if="filteredBrands.length === 0">
							<td colspan="6" class="py-12 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="28"
								/>
								<p>Không tìm thấy thương hiệu nào phù hợp!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="brand in paginatedBrands"
							:key="brand.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3 px-4 text-center text-brand-muted font-mono">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#{{ brand.id }}
								</span>
							</td>
							<td class="py-3 px-4">
								<div class="flex items-center gap-3">
									<div
										class="w-10 h-10 rounded-xl bg-[#0b0f19] border border-brand-border p-1.5 flex items-center justify-center shrink-0 overflow-hidden"
									>
										<img
											v-if="brand.logo"
											:src="brand.logo"
											:alt="brand.name"
											class="max-w-full max-h-full object-contain"
										/>
										<ImageIcon v-else :size="18" class="text-brand-muted/40" />
									</div>
									<span class="font-bold text-brand-text">
										{{ brand.name }}
									</span>
								</div>
							</td>
							<td class="py-3 px-4">
								<span
									class="px-2 py-0.5 rounded bg-brand-border/40 font-mono text-[11px] text-brand-cyan"
								>
									{{ brand.slug }}
								</span>
							</td>
							<td class="py-3 px-4 text-center">
								<span
									class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold"
									:class="
										brand.status === 1
											? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
											: 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
									"
								>
									{{ brand.status === 1 ? "Hoạt động" : "Tạm ẩn" }}
								</span>
							</td>
							<td class="py-3 px-4 text-brand-muted">
								{{ formatDate(brand.created_at) }}
							</td>
							<td class="py-3 px-4 text-right space-x-2">
								<button
									type="button"
									@click="openEditModal(brand)"
									class="p-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer"
									title="Chỉnh sửa"
								>
									<Pencil :size="14" />
								</button>
								<button
									type="button"
									@click="openDeleteModal(brand)"
									class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
									title="Xóa thương hiệu"
								>
									<Trash2 :size="14" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="filteredBrands.length > 0"
				class="px-4 py-3 border-t border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-brand-card/60"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text">
						{{ (currentPage - 1) * itemsPerPage + 1 }}
					</b>
					-
					<b class="text-brand-text">
						{{ Math.min(currentPage * itemsPerPage, filteredBrands.length) }}</b
					>
					trên tổng số
					<b class="text-brand-text">{{ filteredBrands.length }}</b> thương hiệu
				</span>
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						@click="goToPage(currentPage - 1)"
						:disabled="currentPage === 1"
						class="p-1.5 rounded-lg border border-brand-border bg-brand-card hover:bg-brand-border/40 text-brand-muted hover:text-brand-text disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
						title="Trang trước"
					>
						<ChevronLeft :size="16" />
					</button>
					<button
						v-for="page in totalPages"
						:key="page"
						type="button"
						@click="goToPage(page)"
						class="w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition-all cursor-pointer"
						:class="
							currentPage === page
								? 'bg-brand-red text-white shadow-sm'
								: 'border border-brand-border bg-brand-card text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
						"
					>
						{{ page }}
					</button>
					<button
						type="button"
						@click="goToPage(currentPage + 1)"
						:disabled="currentPage === totalPages"
						class="p-1.5 rounded-lg border border-brand-border bg-brand-card hover:bg-brand-border/40 text-brand-muted hover:text-brand-text disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
						title="Trang sau"
					>
						<ChevronRight :size="16" />
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isModalOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
		>
			<div
				class="bg-[#0f1422] border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
			>
				<button
					type="button"
					@click="closeModal"
					class="absolute top-4 right-4 text-brand-muted hover:text-brand-text cursor-pointer"
				>
					<X :size="18" />
				</button>
				<h3
					class="text-base font-bold text-brand-text mb-4 flex items-center gap-2"
				>
					<Boxes class="text-brand-red" :size="18" />
					{{ isEditing ? "Cập nhật Thương hiệu" : "Thêm Thương hiệu Mới" }}
				</h3>
				<form @submit="onSubmit" class="space-y-4 text-xs">
					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Tên thương hiệu <span class="text-brand-red">*</span>
						</label>
						<input
							v-model="brandName"
							type="text"
							placeholder="VD: ASUS, MSI, Corsair, Gigabyte..."
							class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
							:class="
								nameError
									? 'border-rose-500 focus:border-rose-500'
									: 'border-brand-border focus:border-brand-red'
							"
						/>
						<p
							v-if="nameError"
							class="text-rose-500 text-[11px] mt-1 font-medium"
						>
							{{ nameError }}
						</p>
					</div>
					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Logo thương hiệu
						</label>
						<input
							ref="fileInputRef"
							type="file"
							accept="image/*"
							class="hidden"
							@change="handleFileChange"
						/>
						<div class="flex items-center gap-4">
							<div
								class="w-16 h-16 rounded-2xl bg-[#0b0f19] border border-brand-border flex items-center justify-center shrink-0 overflow-hidden relative p-2"
							>
								<img
									v-if="previewLogo"
									:src="previewLogo"
									alt="Logo Preview"
									class="max-w-full max-h-full object-contain"
								/>
								<ImageIcon v-else :size="24" class="text-brand-muted/40" />
							</div>
							<div class="space-y-1.5">
								<div class="flex items-center gap-2">
									<button
										type="button"
										@click="fileInputRef?.click()"
										class="px-3.5 py-2 rounded-xl bg-brand-border/40 hover:bg-brand-border text-brand-text font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors"
									>
										<Upload :size="14" class="text-brand-cyan" />
										<span>{{
											previewLogo ? "Đổi ảnh khác" : "Chọn ảnh từ máy"
										}}</span>
									</button>
									<button
										v-if="previewLogo"
										type="button"
										@click="removeLogo"
										class="p-2 rounded-xl border border-rose-500/30 hover:bg-rose-500/20 text-rose-400 cursor-pointer transition-colors"
										title="Xóa logo này"
									>
										<Trash2 :size="14" />
									</button>
								</div>
							</div>
						</div>
						<p
							v-if="fileError"
							class="text-rose-500 text-[11px] mt-1 font-medium"
						>
							{{ fileError }}
						</p>
					</div>
					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Trạng thái
						</label>
						<div class="grid grid-cols-2 gap-3">
							<button
								type="button"
								@click="brandStatus = 1"
								class="py-2 rounded-xl border text-center font-bold cursor-pointer transition-all"
								:class="
									brandStatus === 1
										? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400'
										: 'border-brand-border bg-brand-card text-brand-muted'
								"
							>
								Hiển thị
							</button>
							<button
								type="button"
								@click="brandStatus = 0"
								class="py-2 rounded-xl border text-center font-bold cursor-pointer transition-all"
								:class="
									brandStatus === 0
										? 'border-rose-500/60 bg-rose-500/10 text-rose-400'
										: 'border-brand-border bg-brand-card text-brand-muted'
								"
							>
								Tạm ẩn
							</button>
						</div>
					</div>
					<div class="flex items-center justify-end gap-3 pt-3">
						<button
							type="button"
							@click="closeModal"
							class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text cursor-pointer"
						>
							Hủy bỏ
						</button>
						<button
							type="submit"
							:disabled="isSubmitting"
							class="px-5 py-2 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white font-bold transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
						>
							<Loader2 v-if="isSubmitting" class="animate-spin" :size="14" />
							<span>{{ isEditing ? "Lưu thay đổi" : "Thêm mới" }}</span>
						</button>
					</div>
				</form>
			</div>
		</div>

		<div
			v-if="isDeleteModalOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
		>
			<div
				class="bg-[#0f1422] border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4 animate-in fade-in zoom-in-95 duration-200"
			>
				<div class="flex items-start gap-3.5">
					<div
						class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0"
					>
						<AlertTriangle :size="20" />
					</div>
					<div>
						<h3 class="text-base font-bold text-brand-text">
							Xác nhận xóa thương hiệu
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							Bạn có chắc chắn muốn xóa thương hiệu
							<b class="text-brand-text">"{{ brandToDelete?.name }}"</b> không?
						</p>
						<p class="text-[11px] text-brand-muted/70 mt-1">
							Thao tác này sẽ chuyển trạng thái của thương hiệu sang tạm ẩn.
						</p>
					</div>
				</div>

				<div class="pt-2 flex items-center justify-end gap-2.5 text-xs">
					<button
						type="button"
						@click="closeDeleteModal"
						class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors font-medium cursor-pointer"
					>
						Hủy bỏ
					</button>

					<button
						type="button"
						@click="confirmDeleteBrand"
						:disabled="isDeleting"
						class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isDeleting" class="animate-spin" :size="14" />
						<span>{{ isDeleting ? "Đang xóa..." : "Xác nhận xóa" }}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
