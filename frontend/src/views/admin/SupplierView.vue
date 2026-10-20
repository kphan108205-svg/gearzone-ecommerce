<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
import {
	Truck,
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
	Mail,
	Phone,
	MapPin,
} from "@lucide/vue";

const toast = useToastStore();

// ====================================================

const suppliers = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);

// ====================================================

const searchQuery = ref("");
const statusFilter = ref("all");
const currentPage = ref(1);
const itemsPerPage = ref(10);

const filteredSuppliers = computed(() => {
	const query = searchQuery.value.trim().toLowerCase();

	return suppliers.value.filter((supplier) => {
		const matchSearch =
			!query ||
			supplier.name.toLowerCase().includes(query) ||
			(supplier.email && supplier.email.toLowerCase().includes(query)) ||
			(supplier.phone && supplier.phone.toLowerCase().includes(query)) ||
			(supplier.address && supplier.address.toLowerCase().includes(query));

		const matchStatus =
			statusFilter.value === "all" ||
			String(supplier.status) === statusFilter.value;

		return matchSearch && matchStatus;
	});
});

const totalPages = computed(() => {
	return Math.ceil(filteredSuppliers.value.length / itemsPerPage.value) || 1;
});

const paginatedSuppliers = computed(() => {
	const start = (currentPage.value - 1) * itemsPerPage.value;
	return filteredSuppliers.value.slice(start, start + itemsPerPage.value);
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

const supplierSchema = yup.object({
	name: yup
		.string()
		.trim()
		.required("Tên nhà cung cấp không được để trống!")
		.test(
			"not-empty",
			"Tên nhà cung cấp không được để trống!",
			(val) => !!val && val.trim().length > 0,
		)
		.min(2, "Tên nhà cung cấp phải từ 2 đến 150 ký tự!")
		.max(150, "Tên nhà cung cấp phải từ 2 đến 150 ký tự!"),

	email: yup
		.string()
		.trim()
		.nullable()
		.transform((val) => (val === "" ? null : val))
		.email("Email không đúng định dạng!"),

	phone: yup
		.string()
		.trim()
		.nullable()
		.transform((val) => (val === "" ? null : val))
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/, {
			message: "Số điện thoại không hợp lệ!",
			excludeEmptyString: true,
		}),

	address: yup
		.string()
		.trim()
		.nullable()
		.transform((val) => (val === "" ? null : val))
		.max(255, "Địa chỉ tối đa 255 ký tự!"),

	status: yup.number().oneOf([0, 1], "Trạng thái không hợp lệ!").default(1),
});

const { handleSubmit, resetForm } = useForm({
	validationSchema: supplierSchema,
	initialValues: {
		name: "",
		email: "",
		phone: "",
		address: "",
		status: 1,
	},
});

const { value: supplierName, errorMessage: nameError } = useField("name");
const { value: supplierEmail, errorMessage: emailError } = useField("email");
const { value: supplierPhone, errorMessage: phoneError } = useField("phone");
const { value: supplierAddress, errorMessage: addressError } =
	useField("address");
const { value: supplierStatus } = useField("status");

const openCreateModal = () => {
	isEditing.value = false;
	currentEditId.value = null;
	resetForm({
		values: {
			name: "",
			email: "",
			phone: "",
			address: "",
			status: 1,
		},
	});
	isModalOpen.value = true;
};

const openEditModal = (supplier) => {
	isEditing.value = true;
	currentEditId.value = supplier.id;
	resetForm({
		values: {
			name: supplier.name,
			email: supplier.email || "",
			phone: supplier.phone || "",
			address: supplier.address || "",
			status: Number(supplier.status),
		},
	});
	isModalOpen.value = true;
};

const closeModal = () => {
	isModalOpen.value = false;
	resetForm();
};

// ====================================================

const fetchSuppliers = async () => {
	isLoading.value = true;

	try {
		const res = await api.get("/suppliers");
		suppliers.value = res.data?.suppliers || [];
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const onSubmit = handleSubmit(async (values) => {
	isSubmitting.value = true;

	try {
		const payload = {
			name: values.name.trim(),
			email: values.email ? values.email.trim() : null,
			phone: values.phone ? values.phone.trim() : null,
			address: values.address ? values.address.trim() : null,
			status: Number(values.status),
		};

		let res;

		if (isEditing.value) {
			res = await api.put(`/suppliers/${currentEditId.value}`, payload);
		} else {
			res = await api.post("/suppliers", payload);
		}

		toast.success(res.message);
		closeModal();
		await fetchSuppliers();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

const isDeleteModalOpen = ref(false);
const supplierToDelete = ref(null);
const isDeleting = ref(false);

const openDeleteModal = (supplier) => {
	supplierToDelete.value = supplier;
	isDeleteModalOpen.value = true;
};

const closeDeleteModal = () => {
	isDeleteModalOpen.value = false;
	supplierToDelete.value = null;
};

const confirmDeleteSupplier = async () => {
	if (!supplierToDelete.value) return;

	isDeleting.value = true;
	try {
		const res = await api.delete(`/suppliers/${supplierToDelete.value.id}`);
		toast.success(res.message);
		closeDeleteModal();
		await fetchSuppliers();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isDeleting.value = false;
	}
};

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
	fetchSuppliers();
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
					<Truck class="text-brand-red" :size="24" />
					Quản lý Nhà Cung Cấp
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Quản lý danh sách các đối tác, nhà phân phối linh kiện phần cứng chính
					hãng
				</p>
			</div>
			<button
				type="button"
				@click="openCreateModal"
				class="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer shrink-0"
			>
				<Plus :size="16" />
				Thêm Nhà Cung Cấp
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
					placeholder="Tìm theo tên, email, SĐT hoặc địa chỉ..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex items-center gap-3">
				<select
					v-model="statusFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="1">Đang hợp tác</option>
					<option value="0">Tạm dừng</option>
				</select>
				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium"
				>
					Tổng: <b class="text-brand-text">{{ filteredSuppliers.length }}</b>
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
							<th class="py-3.5 px-4">Nhà cung cấp</th>
							<th class="py-3.5 px-4">Thông tin liên hệ</th>
							<th class="py-3.5 px-4">Địa chỉ trụ sở / Kho</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
							<th class="py-3.5 px-4">Ngày tạo</th>
							<th class="py-3.5 px-4 text-right">Thao tác</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/50">
						<tr v-if="isLoading">
							<td colspan="7" class="py-12 text-center text-brand-muted">
								<Loader2
									class="animate-spin inline-block text-brand-red mb-2"
									:size="24"
								/>
								<p>Đang tải dữ liệu từ máy chủ...</p>
							</td>
						</tr>

						<tr v-else-if="filteredSuppliers.length === 0">
							<td colspan="7" class="py-12 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="28"
								/>
								<p>Không tìm thấy nhà cung cấp nào phù hợp!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="supplier in paginatedSuppliers"
							:key="supplier.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3 px-4 text-center text-brand-muted font-mono">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#{{ supplier.id }}
								</span>
							</td>
							<td class="py-3 px-4">
								<div class="flex items-center gap-3">
									<div>
										<span class="font-bold text-brand-text block">
											{{ supplier.name }}
										</span>
									</div>
								</div>
							</td>
							<td class="py-3 px-4">
								<div class="space-y-1">
									<div
										v-if="supplier.email"
										class="flex items-center gap-1.5 text-brand-muted"
									>
										<Mail :size="13" class="shrink-0" />
										<span>{{ supplier.email }}</span>
									</div>
									<div
										v-if="supplier.phone"
										class="flex items-center gap-1.5 text-brand-muted"
									>
										<Phone :size="13" class="shrink-0" />
										<span class="font-mono">{{ supplier.phone }}</span>
									</div>
									<span
										v-if="!supplier.email && !supplier.phone"
										class="text-brand-muted/50 italic text-[11px]"
									>
										Chưa cập nhật liên hệ
									</span>
								</div>
							</td>
							<td class="py-3 px-4 max-w-xs">
								<div
									v-if="supplier.address"
									class="flex items-start gap-1.5 text-brand-muted"
									:title="supplier.address"
								>
									<span class="truncate">{{ supplier.address }}</span>
								</div>
								<span v-else class="text-brand-muted/50 italic text-[11px]">
									Chưa cập nhật địa chỉ
								</span>
							</td>
							<td class="py-3 px-4 text-center">
								<span
									class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold"
									:class="
										supplier.status === 1
											? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
											: 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
									"
								>
									{{ supplier.status === 1 ? "Đang hợp tác" : "Tạm dừng" }}
								</span>
							</td>
							<td class="py-3 px-4 text-brand-muted">
								{{ formatDate(supplier.created_at) }}
							</td>
							<td class="py-3 px-4 text-right space-x-2">
								<button
									type="button"
									@click="openEditModal(supplier)"
									class="p-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer"
									title="Chỉnh sửa thông tin"
								>
									<Pencil :size="14" />
								</button>
								<button
									type="button"
									@click="openDeleteModal(supplier)"
									class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
									title="Xóa/Tạm dừng hợp tác"
								>
									<Trash2 :size="14" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="filteredSuppliers.length > 0"
				class="px-4 py-3 border-t border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-brand-card/60"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text">
						{{ (currentPage - 1) * itemsPerPage + 1 }}
					</b>
					-
					<b class="text-brand-text">
						{{ Math.min(currentPage * itemsPerPage, filteredSuppliers.length) }}
					</b>
					trên tổng số
					<b class="text-brand-text">{{ filteredSuppliers.length }}</b> nhà cung
					cấp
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
				class="bg-[#0f1422] border border-brand-border rounded-2xl w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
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
					<Truck class="text-brand-red" :size="18" />
					{{ isEditing ? "Cập nhật Nhà Cung Cấp" : "Thêm Nhà Cung Cấp Mới" }}
				</h3>

				<form @submit="onSubmit" class="space-y-4 text-xs">
					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Tên nhà cung cấp / Công ty đối tác
							<span class="text-brand-red">*</span>
						</label>
						<input
							v-model="supplierName"
							type="text"
							placeholder="VD: ASUS Việt Nam, Viễn Sơn, Vĩnh Xuân (SPC)..."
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

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<div>
							<label class="block text-brand-muted font-medium mb-1.5">
								Email liên hệ
							</label>
							<div class="relative">
								<Mail
									:size="15"
									class="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="supplierEmail"
									type="email"
									placeholder="VD: contact@asus.vn"
									class="w-full bg-[#0b0f19] border rounded-xl pl-9 pr-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										emailError
											? 'border-rose-500 focus:border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
							</div>
							<p
								v-if="emailError"
								class="text-rose-500 text-[11px] mt-1 font-medium"
							>
								{{ emailError }}
							</p>
						</div>

						<div>
							<label class="block text-brand-muted font-medium mb-1.5">
								Số điện thoại
							</label>
							<div class="relative">
								<Phone
									:size="15"
									class="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="supplierPhone"
									type="text"
									placeholder="VD: 0987654321"
									class="w-full bg-[#0b0f19] border rounded-xl pl-9 pr-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										phoneError
											? 'border-rose-500 focus:border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
							</div>
							<p
								v-if="phoneError"
								class="text-rose-500 text-[11px] mt-1 font-medium"
							>
								{{ phoneError }}
							</p>
						</div>
					</div>

					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Địa chỉ trụ sở / Kho phân phối
						</label>
						<div class="relative">
							<MapPin
								:size="15"
								class="absolute left-3 top-3 text-brand-muted"
							/>
							<textarea
								v-model="supplierAddress"
								rows="2"
								placeholder="VD: Tòa nhà Viettel, 285 Cách Mạng Tháng Tám, Quận 10, TP.HCM"
								class="w-full bg-[#0b0f19] border rounded-xl pl-9 pr-3.5 py-2 text-brand-text focus:outline-none transition-colors resize-none"
								:class="
									addressError
										? 'border-rose-500 focus:border-rose-500'
										: 'border-brand-border focus:border-brand-red'
								"
							></textarea>
						</div>
						<p
							v-if="addressError"
							class="text-rose-500 text-[11px] mt-1 font-medium"
						>
							{{ addressError }}
						</p>
					</div>

					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Trạng thái đối tác
						</label>
						<div class="grid grid-cols-2 gap-3">
							<button
								type="button"
								@click="supplierStatus = 1"
								class="py-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all"
								:class="
									supplierStatus === 1
										? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400 shadow-xs'
										: 'border-brand-border bg-brand-card text-brand-muted hover:border-brand-border/80'
								"
							>
								Đang hợp tác
							</button>
							<button
								type="button"
								@click="supplierStatus = 0"
								class="py-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all"
								:class="
									supplierStatus === 0
										? 'border-rose-500/60 bg-rose-500/10 text-rose-400 shadow-xs'
										: 'border-brand-border bg-brand-card text-brand-muted hover:border-brand-border/80'
								"
							>
								Tạm dừng
							</button>
						</div>
					</div>

					<div class="flex items-center justify-end gap-3 pt-3">
						<button
							type="button"
							@click="closeModal"
							class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text cursor-pointer transition-colors"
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
							Xác nhận xóa nhà cung cấp
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							Bạn có chắc chắn muốn xóa/ngừng hợp tác với nhà cung cấp
							<b class="text-brand-text">"{{ supplierToDelete?.name }}"</b>
							không?
						</p>
						<p class="text-[11px] text-brand-muted/70 mt-1">
							Thao tác này sẽ chuyển trạng thái của nhà cung cấp sang tạm dừng.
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
						@click="confirmDeleteSupplier"
						:disabled="isDeleting"
						class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isDeleting" class="animate-spin" :size="14" />
						<span>{{ isDeleting ? "Đang xử lý..." : "Xác nhận xóa" }}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
