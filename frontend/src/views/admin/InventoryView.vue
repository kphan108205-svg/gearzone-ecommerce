<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useForm, useField, useFieldArray, Field } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
import {
	ClipboardList,
	Plus,
	Search,
	Eye,
	X,
	AlertCircle,
	AlertTriangle,
	ChevronLeft,
	ChevronRight,
	Truck,
	User,
	Calendar,
	DollarSign,
	CheckCircle2,
	XCircle,
	Trash2,
	Loader2,
	Building2,
	Package,
	FileText,
} from "@lucide/vue";

const toast = useToastStore();

// ====================================================

const receipts = ref([]);
const suppliers = ref([]);
const products = ref([]);

const isLoading = ref(false);
const isSubmitting = ref(false);
const isCancelling = ref(false);
const isLoadingDetail = ref(false);

// ====================================================

const searchQuery = ref("");
const supplierFilter = ref("all");
const statusFilter = ref("all");
const currentPage = ref(1);
const itemsPerPage = ref(10);

const filteredReceipts = computed(() => {
	const query = searchQuery.value.trim().toLowerCase();

	return receipts.value.filter((receipt) => {
		const matchSearch =
			!query ||
			String(receipt.id).includes(query) ||
			(receipt.supplier_name &&
				receipt.supplier_name.toLowerCase().includes(query)) ||
			(receipt.staff_name &&
				receipt.staff_name.toLowerCase().includes(query)) ||
			(receipt.note && receipt.note.toLowerCase().includes(query));

		const matchSupplier =
			supplierFilter.value === "all" ||
			String(receipt.supplier_id) === String(supplierFilter.value);

		const matchStatus =
			statusFilter.value === "all" ||
			String(receipt.status) === String(statusFilter.value);

		return matchSearch && matchSupplier && matchStatus;
	});
});

const totalPages = computed(() => {
	return Math.ceil(filteredReceipts.value.length / itemsPerPage.value) || 1;
});

const paginatedReceipts = computed(() => {
	const start = (currentPage.value - 1) * itemsPerPage.value;
	return filteredReceipts.value.slice(start, start + itemsPerPage.value);
});

watch([searchQuery, supplierFilter, statusFilter], () => {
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

// Summary metrics
const totalReceiptsCount = computed(() => receipts.value.length);

const totalImportValue = computed(() =>
	receipts.value
		.filter((r) => r.status === 1)
		.reduce((sum, r) => sum + Number(r.total_amount || 0), 0),
);

const activeReceiptsCount = computed(
	() => receipts.value.filter((r) => r.status === 1).length,
);

const cancelledReceiptsCount = computed(
	() => receipts.value.filter((r) => r.status === 0).length,
);

// Active suppliers for dropdown
const activeSuppliers = computed(() =>
	suppliers.value.filter((s) => s.status === 1),
);

// ====================================================

const isCreateModalOpen = ref(false);

const inventoryReceiptSchema = yup.object({
	supplier_id: yup
		.number()
		.typeError("Vui lòng chọn nhà cung cấp!")
		.required("Vui lòng chọn nhà cung cấp!")
		.min(1, "Nhà cung cấp không hợp lệ!"),

	note: yup
		.string()
		.trim()
		.nullable()
		.transform((val) => (val === "" ? null : val))
		.max(1000, "Ghi chú tối đa 1000 ký tự!"),

	items: yup
		.array()
		.of(
			yup.object({
				product_id: yup
					.number()
					.typeError("Vui lòng chọn sản phẩm!")
					.required("Vui lòng chọn sản phẩm!")
					.min(1, "Sản phẩm không hợp lệ!"),

				quantity: yup
					.number()
					.typeError("Số lượng phải là số nguyên!")
					.required("Số lượng không được để trống!")
					.integer("Số lượng phải là số nguyên!")
					.min(1, "Số lượng nhập phải ≥ 1!"),

				import_price: yup
					.number()
					.typeError("Đơn giá nhập phải là số!")
					.required("Đơn giá nhập không được để trống!")
					.min(0, "Đơn giá nhập phải ≥ 0!"),
			}),
		)
		.min(1, "Phiếu nhập kho phải có ít nhất một sản phẩm!")
		.test(
			"no-duplicate-products",
			"Có sản phẩm bị chọn trùng lặp giữa các dòng!",
			(items) => {
				if (!items) return true;
				const validIds = items
					.map((item) => item?.product_id)
					.filter((id) => id !== undefined && id !== null && id !== "");
				return new Set(validIds).size === validIds.length;
			},
		),
});

const { handleSubmit, resetForm, errors, values } = useForm({
	validationSchema: inventoryReceiptSchema,
	initialValues: {
		supplier_id: "",
		note: "",
		items: [
			{
				product_id: "",
				quantity: 1,
				import_price: 0,
			},
		],
	},
});

const { value: supplierId, errorMessage: supplierError } =
	useField("supplier_id");
const { value: receiptNote, errorMessage: noteError } = useField("note");
const { fields, push, remove } = useFieldArray("items");

const openCreateModal = () => {
	resetForm({
		values: {
			supplier_id: "",
			note: "",
			items: [
				{
					product_id: "",
					quantity: 1,
					import_price: 0,
				},
			],
		},
	});
	isCreateModalOpen.value = true;
};

const closeCreateModal = () => {
	isCreateModalOpen.value = false;
};

const addItemRow = () => {
	push({
		product_id: "",
		quantity: 1,
		import_price: 0,
	});
};

const removeItemRow = (index) => {
	if (fields.value.length > 1) {
		remove(index);
	}
};

const totalReceiptGrandTotal = computed(() => {
	if (!values.items) return 0;
	return values.items.reduce((sum, item) => {
		const qty = Number(item?.quantity) || 0;
		const price = Number(item?.import_price) || 0;
		return sum + qty * price;
	}, 0);
});

const totalReceiptQuantity = computed(() => {
	if (!values.items) return 0;
	return values.items.reduce((sum, item) => {
		return sum + (Number(item?.quantity) || 0);
	}, 0);
});

const handleCreateSubmit = handleSubmit(async (formValues) => {
	isSubmitting.value = true;

	try {
		const payload = {
			supplier_id: Number(formValues.supplier_id),
			note: formValues.note ? formValues.note.trim() : null,
			items: formValues.items.map((item) => ({
				product_id: Number(item.product_id),
				quantity: Number(item.quantity),
				import_price: Number(item.import_price),
			})),
		};

		const res = await api.post("/inventory-receipts", payload);
		toast.success(res.message || "Tạo phiếu nhập kho thành công!");
		closeCreateModal();
		await Promise.all([fetchReceipts(), fetchProducts()]);
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

// ====================================================

const isDetailModalOpen = ref(false);
const selectedReceipt = ref(null);

const openDetailModal = async (receipt) => {
	isDetailModalOpen.value = true;
	isLoadingDetail.value = true;
	selectedReceipt.value = null;

	try {
		const res = await api.get(`/inventory-receipts/${receipt.id}`);
		selectedReceipt.value = res.data?.inventory_receipt || null;
	} catch (error) {
		toast.error(error.message);
		closeDetailModal();
	} finally {
		isLoadingDetail.value = false;
	}
};

const closeDetailModal = () => {
	isDetailModalOpen.value = false;
	selectedReceipt.value = null;
};

// ====================================================

const isCancelModalOpen = ref(false);
const receiptToCancel = ref(null);

const openCancelModal = (receipt) => {
	receiptToCancel.value = receipt;
	isCancelModalOpen.value = true;
};

const closeCancelModal = () => {
	isCancelModalOpen.value = false;
	receiptToCancel.value = null;
};

const handleCancelReceipt = async () => {
	if (!receiptToCancel.value) return;

	isCancelling.value = true;

	try {
		const res = await api.patch(
			`/inventory-receipts/${receiptToCancel.value.id}/cancel`,
		);
		toast.success(res.message || "Hủy phiếu nhập kho thành công!");
		closeCancelModal();

		if (
			isDetailModalOpen.value &&
			selectedReceipt.value?.id === receiptToCancel.value?.id
		) {
			closeDetailModal();
		}

		await Promise.all([fetchReceipts(), fetchProducts()]);
	} catch (error) {
		toast.error(error.message);
	} finally {
		isCancelling.value = false;
	}
};

// ====================================================

const fetchReceipts = async () => {
	isLoading.value = true;

	try {
		const res = await api.get("/inventory-receipts");
		receipts.value = res.data?.inventory_receipts || [];
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const fetchSuppliers = async () => {
	try {
		const res = await api.get("/suppliers");
		suppliers.value = res.data?.suppliers || [];
	} catch (error) {
		console.error("Lỗi lấy danh sách nhà cung cấp:", error);
	}
};

const fetchProducts = async () => {
	try {
		const res = await api.get("/products", {
			params: { limit: 1000 },
		});
		const list = res.data?.products?.products || res.data?.products || [];
		products.value = list;
	} catch (error) {
		console.error("Lỗi lấy danh sách sản phẩm:", error);
	}
};

const formatPrice = (value) => {
	if (value === null || value === undefined) return "0 ₫";
	return new Intl.NumberFormat("vi-VN", {
		style: "currency",
		currency: "VND",
	}).format(value);
};

const formatDateTime = (dateString) => {
	if (!dateString) return "--";
	return new Date(dateString).toLocaleString("vi-VN", {
		hour: "2-digit",
		minute: "2-digit",
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

onMounted(async () => {
	await Promise.all([fetchReceipts(), fetchSuppliers(), fetchProducts()]);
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
					<ClipboardList class="text-brand-red" :size="24" />
					Quản Lý Nhập Kho Sản Phẩm
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Theo dõi lịch sử nhập hàng sản phẩm từ đối tác, kiểm soát chi phí nhập
					và tự động đồng bộ tồn kho
				</p>
			</div>
			<button
				type="button"
				@click="openCreateModal"
				class="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer shrink-0"
			>
				<Plus :size="16" />
				Tạo Phiếu Nhập Kho
			</button>
		</div>

		<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5"
			>
				<div
					class="w-10 h-10 rounded-xl bg-brand-cyan/10 border border-brand-cyan/20 flex items-center justify-center text-brand-cyan shrink-0"
				>
					<ClipboardList :size="20" />
				</div>
				<div>
					<p class="text-[11px] text-brand-muted uppercase font-semibold">
						Tổng Phiếu Nhập
					</p>
					<p class="text-lg font-black text-brand-text font-display mt-0.5">
						{{ totalReceiptsCount }}
					</p>
				</div>
			</div>

			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5"
			>
				<div
					class="w-10 h-10 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red shrink-0"
				>
					<DollarSign :size="20" />
				</div>
				<div>
					<p class="text-[11px] text-brand-muted uppercase font-semibold">
						Tổng Tiền Nhập Kho
					</p>
					<p class="text-lg font-black text-brand-red font-display mt-0.5">
						{{ formatPrice(totalImportValue) }}
					</p>
				</div>
			</div>

			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5"
			>
				<div
					class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0"
				>
					<CheckCircle2 :size="20" />
				</div>
				<div>
					<p class="text-[11px] text-brand-muted uppercase font-semibold">
						Đã Nhập Kho
					</p>
					<p class="text-lg font-black text-emerald-400 font-display mt-0.5">
						{{ activeReceiptsCount }}
					</p>
				</div>
			</div>

			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5"
			>
				<div
					class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0"
				>
					<XCircle :size="20" />
				</div>
				<div>
					<p class="text-[11px] text-brand-muted uppercase font-semibold">
						Đã Hủy Hoàn Tồn
					</p>
					<p class="text-lg font-black text-rose-400 font-display mt-0.5">
						{{ cancelledReceiptsCount }}
					</p>
				</div>
			</div>
		</div>

		<div
			class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-brand-card p-4 rounded-xl border border-brand-border"
		>
			<div class="relative flex-1 max-w-md">
				<Search
					:size="16"
					class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
				/>
				<input
					v-model="searchQuery"
					type="text"
					placeholder="Tìm mã phiếu (#1), nhà cung cấp, nhân viên, ghi chú..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<select
					v-model="supplierFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả nhà cung cấp</option>
					<option
						v-for="supplier in suppliers"
						:key="supplier.id"
						:value="supplier.id"
					>
						{{ supplier.name }}
					</option>
				</select>

				<select
					v-model="statusFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="1">Đã nhập kho</option>
					<option value="0">Đã hủy</option>
				</select>

				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium shrink-0"
				>
					Tổng: <b class="text-brand-text">{{ filteredReceipts.length }}</b>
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
							<th class="py-3.5 px-4 w-16 text-center">Mã</th>
							<th class="py-3.5 px-4">Thời gian</th>
							<th class="py-3.5 px-4">Nhà cung cấp</th>
							<th class="py-3.5 px-4">Nhân viên tạo</th>
							<th class="py-3.5 px-4 text-right">Tổng tiền hàng</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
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
								<p>Đang tải danh sách phiếu nhập kho...</p>
							</td>
						</tr>

						<tr v-else-if="filteredReceipts.length === 0">
							<td colspan="7" class="py-12 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="28"
								/>
								<p>Không tìm thấy phiếu nhập kho nào phù hợp!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="receipt in paginatedReceipts"
							:key="receipt.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3 px-4 text-center">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#{{ receipt.id }}
								</span>
							</td>

							<td class="py-3 px-4 text-brand-muted">
								<div class="flex items-center gap-1.5">
									<Calendar :size="13" class="text-brand-muted/70 shrink-0" />
									<span>{{ formatDateTime(receipt.created_at) }}</span>
								</div>
							</td>

							<td class="py-3 px-4">
								<div class="flex items-center gap-2">
									<div
										class="w-7 h-7 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center shrink-0 text-brand-red"
									>
										<Building2 :size="14" />
									</div>
									<span class="font-bold text-brand-text">
										{{ receipt.supplier_name }}
									</span>
								</div>
							</td>

							<td class="py-3 px-4">
								<div class="flex items-center gap-1.5 text-brand-muted">
									<User :size="13" class="text-brand-cyan shrink-0" />
									<span class="text-brand-text font-medium">
										{{ receipt.staff_name }}
									</span>
								</div>
							</td>

							<td class="py-3 px-4 text-right">
								<span class="font-mono font-bold text-sm text-brand-red">
									{{ formatPrice(receipt.total_amount) }}
								</span>
							</td>

							<td class="py-3 px-4 text-center">
								<span
									class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
									:class="
										receipt.status === 1
											? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
											: 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
									"
								>
									<CheckCircle2 v-if="receipt.status === 1" :size="12" />
									<XCircle v-else :size="12" />
									{{ receipt.status === 1 ? "Đã nhập kho" : "Đã hủy" }}
								</span>
							</td>

							<td class="py-3 px-4 text-right space-x-2">
								<button
									type="button"
									@click="openDetailModal(receipt)"
									class="p-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer"
									title="Xem chi tiết phiếu nhập"
								>
									<Eye :size="14" />
								</button>

								<button
									v-if="receipt.status === 1"
									type="button"
									@click="openCancelModal(receipt)"
									class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
									title="Hủy phiếu nhập (trừ hoàn tồn kho)"
								>
									<XCircle :size="14" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="filteredReceipts.length > 0"
				class="px-4 py-3 border-t border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-brand-card/60"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text">
						{{ (currentPage - 1) * itemsPerPage + 1 }}
					</b>
					-
					<b class="text-brand-text">
						{{ Math.min(currentPage * itemsPerPage, filteredReceipts.length) }}
					</b>
					trên tổng số
					<b class="text-brand-text">{{ filteredReceipts.length }}</b> phiếu
					nhập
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
			v-if="isCreateModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto"
			>
				<div
					class="px-6 py-4 border-b border-brand-border flex items-center justify-between bg-brand-card/80 shrink-0"
				>
					<div>
						<h2
							class="text-base sm:text-lg font-bold font-display text-brand-text flex items-center gap-2"
						>
							<ClipboardList class="text-brand-red" :size="20" />
							Tạo Phiếu Nhập Kho Sản Phẩm Mới
						</h2>
						<p class="text-[11px] text-brand-muted mt-0.5">
							Sản phẩm sẽ được cộng trực tiếp vào số lượng tồn kho của hệ thống
							ngay sau khi tạo
						</p>
					</div>
					<button
						type="button"
						@click="closeCreateModal"
						class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/40 transition-colors"
					>
						<X :size="18" />
					</button>
				</div>

				<form
					@submit="handleCreateSubmit"
					class="p-6 overflow-y-auto space-y-6 flex-1 text-xs"
				>
					<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Nhà cung cấp <span class="text-brand-red">*</span>
							</label>
							<select
								v-model="supplierId"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
								:class="
									supplierError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							>
								<option value="" disabled>
									-- Chọn nhà cung cấp hợp tác --
								</option>
								<option
									v-for="sup in activeSuppliers"
									:key="sup.id"
									:value="sup.id"
								>
									{{ sup.name }}
									{{ sup.phone ? `(${sup.phone})` : "" }}
								</option>
							</select>
							<p
								v-if="supplierError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ supplierError }}
							</p>
							<p
								v-if="activeSuppliers.length === 0"
								class="text-brand-amber text-[11px] mt-1"
							>
								Hiện chưa có nhà cung cấp nào đang hoạt động. Vui lòng thêm hoặc
								mở lại trạng thái nhà cung cấp.
							</p>
						</div>

						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Ghi chú đợt nhập (Tùy chọn)
							</label>
							<input
								v-model="receiptNote"
								type="text"
								placeholder="Số hoá đơn, tình trạng kiện hàng, đợt nhập..."
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									noteError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="noteError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ noteError }}
							</p>
						</div>
					</div>

					<div class="space-y-3">
						<div class="flex items-center justify-between">
							<div>
								<h3
									class="font-bold text-brand-text uppercase tracking-wider text-[11px] flex items-center gap-2"
								>
									<Package :size="14" class="text-brand-cyan" />
									Danh Sách Sản Phẩm Nhập
								</h3>
								<p class="text-[11px] text-brand-muted">
									Chọn sản phẩm từ kho, điền số lượng nhập và đơn giá nhập thực
									tế
								</p>
							</div>

							<button
								type="button"
								@click="addItemRow"
								class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer text-xs font-bold"
							>
								<Plus :size="14" />
								Thêm Dòng
							</button>
						</div>

						<div
							class="border border-brand-border rounded-xl overflow-hidden bg-[#0b0f19]/80"
						>
							<div class="overflow-x-auto">
								<table class="w-full text-left border-collapse text-xs">
									<thead>
										<tr
											class="border-b border-brand-border bg-brand-card/90 text-brand-muted uppercase font-bold text-[10px] tracking-wider"
										>
											<th class="py-2.5 px-3 w-10 text-center">STT</th>
											<th class="py-2.5 px-3 min-w-60">Sản phẩm</th>
											<th class="py-2.5 px-3 w-32">Số lượng</th>
											<th class="py-2.5 px-3 w-40">Đơn giá nhập (₫)</th>
											<th class="py-2.5 px-3 w-40 text-right">Thành tiền</th>
											<th class="py-2.5 px-3 w-12 text-center">Xóa</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-brand-border/40">
										<tr
											v-for="(field, index) in fields"
											:key="field.key"
											class="hover:bg-brand-card/40 transition-colors"
										>
											<td
												class="py-2.5 px-3 text-center text-brand-muted font-mono"
											>
												{{ index + 1 }}
											</td>

											<td class="py-2.5 px-3">
												<Field
													:name="`items[${index}].product_id`"
													as="select"
													class="w-full bg-brand-card border rounded-lg px-2.5 py-1.5 text-xs text-brand-text focus:outline-none transition-colors"
													:class="
														errors[`items[${index}].product_id`]
															? 'border-brand-red'
															: 'border-brand-border focus:border-brand-cyan'
													"
												>
													<option value="" disabled>-- Chọn sản phẩm --</option>
													<option
														v-for="prod in products"
														:key="prod.id"
														:value="prod.id"
													>
														{{ prod.name }} (Kho: {{ prod.stock_quantity }})
													</option>
												</Field>
												<p
													v-if="errors[`items[${index}].product_id`]"
													class="text-brand-red text-[10px] mt-1"
												>
													{{ errors[`items[${index}].product_id`] }}
												</p>
											</td>

											<td class="py-2.5 px-3">
												<Field
													:name="`items[${index}].quantity`"
													type="number"
													min="1"
													step="1"
													placeholder="1"
													class="w-full bg-brand-card border rounded-lg px-2.5 py-1.5 text-xs text-brand-text font-mono focus:outline-none transition-colors"
													:class="
														errors[`items[${index}].quantity`]
															? 'border-brand-red'
															: 'border-brand-border focus:border-brand-cyan'
													"
												/>
												<p
													v-if="errors[`items[${index}].quantity`]"
													class="text-brand-red text-[10px] mt-1"
												>
													{{ errors[`items[${index}].quantity`] }}
												</p>
											</td>

											<td class="py-2.5 px-3">
												<Field
													:name="`items[${index}].import_price`"
													type="number"
													min="0"
													step="1000"
													placeholder="0"
													class="w-full bg-brand-card border rounded-lg px-2.5 py-1.5 text-xs text-brand-text font-mono focus:outline-none transition-colors"
													:class="
														errors[`items[${index}].import_price`]
															? 'border-brand-red'
															: 'border-brand-border focus:border-brand-cyan'
													"
												/>
												<p
													v-if="errors[`items[${index}].import_price`]"
													class="text-brand-red text-[10px] mt-1"
												>
													{{ errors[`items[${index}].import_price`] }}
												</p>
											</td>

											<td
												class="py-2.5 px-3 text-right font-mono font-bold text-brand-cyan"
											>
												{{
													formatPrice(
														(Number(values.items?.[index]?.quantity) || 0) *
															(Number(values.items?.[index]?.import_price) ||
																0),
													)
												}}
											</td>

											<td class="py-2.5 px-3 text-center">
												<button
													type="button"
													@click="removeItemRow(index)"
													:disabled="fields.length <= 1"
													class="p-1.5 rounded-lg text-brand-muted hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
													title="Xóa dòng"
												>
													<Trash2 :size="14" />
												</button>
											</td>
										</tr>
									</tbody>
								</table>
							</div>
						</div>

						<p v-if="errors.items" class="text-brand-red text-xs mt-1">
							{{ errors.items }}
						</p>
					</div>

					<div
						class="bg-brand-card/90 border border-brand-border rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
					>
						<div class="flex items-center gap-4 text-xs text-brand-muted">
							<span>
								Mặt hàng:
								<b class="text-brand-text">{{ fields.length }}</b>
							</span>
							<span>•</span>
							<span>
								Tổng số lượng:
								<b class="text-brand-text">{{ totalReceiptQuantity }}</b>
							</span>
						</div>

						<div class="text-right">
							<span
								class="text-[11px] text-brand-muted uppercase font-bold tracking-wider block"
							>
								Tổng giá trị phiếu nhập
							</span>
							<span
								class="text-xl font-black font-mono text-brand-red tracking-tight"
							>
								{{ formatPrice(totalReceiptGrandTotal) }}
							</span>
						</div>
					</div>

					<div
						class="pt-3 border-t border-brand-border flex items-center justify-end gap-3"
					>
						<button
							type="button"
							@click="closeCreateModal"
							class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors font-medium cursor-pointer"
						>
							Hủy bỏ
						</button>
						<button
							type="submit"
							:disabled="isSubmitting"
							class="flex items-center gap-2 px-5 py-2 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
							<span>
								{{ isSubmitting ? "Đang xử lý..." : "Xác Nhận & Nhập Kho" }}
							</span>
						</button>
					</div>
				</form>
			</div>
		</div>

		<div
			v-if="isDetailModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto"
			>
				<div
					class="px-6 py-4 border-b border-brand-border flex items-center justify-between bg-brand-card/80 shrink-0"
				>
					<div class="flex items-center gap-3">
						<div
							class="w-8 h-8 rounded-lg bg-brand-cyan/10 border border-brand-cyan/20 flex items-center justify-center text-brand-cyan"
						>
							<Eye :size="18" />
						</div>
						<div>
							<h2
								class="text-base sm:text-lg font-bold font-display text-brand-text flex items-center gap-2"
							>
								Chi Tiết Phiếu Nhập #{{ selectedReceipt?.id || "..." }}
								<span
									v-if="selectedReceipt"
									class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold"
									:class="
										selectedReceipt.status === 1
											? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
											: 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
									"
								>
									<CheckCircle2
										v-if="selectedReceipt.status === 1"
										:size="10"
									/>
									<XCircle v-else :size="10" />
									{{ selectedReceipt.status === 1 ? "Đã nhập kho" : "Đã hủy" }}
								</span>
							</h2>
							<p class="text-[11px] text-brand-muted mt-0.5">
								Thông tin người lập, nhà phân phối và danh mục sản phẩm chi tiết
							</p>
						</div>
					</div>
					<button
						type="button"
						@click="closeDetailModal"
						class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/40 transition-colors"
					>
						<X :size="18" />
					</button>
				</div>

				<div class="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
					<div
						v-if="isLoadingDetail"
						class="py-12 text-center text-brand-muted"
					>
						<Loader2
							class="animate-spin inline-block text-brand-red mb-2"
							:size="24"
						/>
						<p>Đang tải thông tin chi tiết phiếu nhập...</p>
					</div>

					<template v-else-if="selectedReceipt">
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div
								class="bg-[#0b0f19] border border-brand-border rounded-xl p-3.5 space-y-2"
							>
								<div
									class="flex items-center gap-2 text-brand-muted uppercase text-[10px] font-bold tracking-wider"
								>
									<Building2 :size="14" class="text-brand-red" />
									Nhà Cung Cấp
								</div>
								<p class="text-sm font-bold text-brand-text">
									{{ selectedReceipt.supplier_name }}
								</p>
							</div>

							<div
								class="bg-[#0b0f19] border border-brand-border rounded-xl p-3.5 space-y-2"
							>
								<div
									class="flex items-center gap-2 text-brand-muted uppercase text-[10px] font-bold tracking-wider"
								>
									<User :size="14" class="text-brand-cyan" />
									Nhân Viên Lập Phiếu
								</div>
								<p class="text-sm font-bold text-brand-text">
									{{ selectedReceipt.staff_name }}
								</p>
								<p class="text-[11px] text-brand-muted flex items-center gap-1">
									<Calendar :size="12" />
									{{ formatDateTime(selectedReceipt.created_at) }}
								</p>
							</div>
						</div>

						<div
							v-if="selectedReceipt.note"
							class="bg-[#0b0f19] border border-brand-border rounded-xl p-3.5 space-y-1"
						>
							<div
								class="flex items-center gap-1.5 text-brand-muted text-[10px] font-bold uppercase tracking-wider"
							>
								<FileText :size="13" class="text-brand-amber" />
								Ghi chú phiếu nhập
							</div>
							<p class="text-brand-text text-xs whitespace-pre-wrap">
								{{ selectedReceipt.note }}
							</p>
						</div>

						<div class="space-y-2">
							<h3
								class="font-bold text-brand-text uppercase tracking-wider text-[11px] flex items-center gap-2"
							>
								<Package :size="14" class="text-brand-cyan" />
								Chi Tiết Mặt Hàng Nhập Kho (
								{{ selectedReceipt.items?.length || 0 }}
								)
							</h3>

							<div
								class="border border-brand-border rounded-xl overflow-hidden bg-[#0b0f19]"
							>
								<table class="w-full text-left border-collapse text-xs">
									<thead>
										<tr
											class="border-b border-brand-border bg-brand-card/90 text-brand-muted uppercase font-bold text-[10px] tracking-wider"
										>
											<th class="py-2.5 px-3 w-10 text-center">STT</th>
											<th class="py-2.5 px-3">Tên sản phẩm</th>
											<th class="py-2.5 px-3 text-center w-24">Số lượng</th>
											<th class="py-2.5 px-3 text-right w-36">Đơn giá nhập</th>
											<th class="py-2.5 px-3 text-right w-36">Thành tiền</th>
										</tr>
									</thead>
									<tbody class="divide-y divide-brand-border/40">
										<tr
											v-for="(item, idx) in selectedReceipt.items"
											:key="item.id || idx"
											class="hover:bg-brand-card/30 transition-colors"
										>
											<td
												class="py-2.5 px-3 text-center text-brand-muted font-mono"
											>
												{{ idx + 1 }}
											</td>
											<td class="py-2.5 px-3">
												<span class="font-bold text-brand-text block">
													{{ item.product_name }}
												</span>
												<span
													v-if="item.product_slug"
													class="text-[10px] font-mono text-brand-muted/70 block"
												>
													{{ item.product_slug }}
												</span>
											</td>
											<td
												class="py-2.5 px-3 text-center font-mono font-bold text-brand-text"
											>
												{{ item.quantity }}
											</td>
											<td
												class="py-2.5 px-3 text-right font-mono text-brand-muted"
											>
												{{ formatPrice(item.import_price) }}
											</td>
											<td
												class="py-2.5 px-3 text-right font-mono font-bold text-brand-cyan"
											>
												{{ formatPrice(item.subtotal) }}
											</td>
										</tr>
									</tbody>
									<tfoot>
										<tr
											class="border-t border-brand-border bg-brand-card/80 font-bold"
										>
											<td colspan="4" class="py-3 px-4 text-right uppercase">
												Tổng giá trị phiếu:
											</td>
											<td
												class="py-3 px-4 text-right font-mono font-black text-sm text-brand-red"
											>
												{{ formatPrice(selectedReceipt.total_amount) }}
											</td>
										</tr>
									</tfoot>
								</table>
							</div>
						</div>
					</template>
				</div>

				<div
					class="px-6 py-4 border-t border-brand-border flex items-center justify-between bg-brand-card/80 shrink-0 text-xs"
				>
					<div>
						<button
							v-if="selectedReceipt && selectedReceipt.status === 1"
							type="button"
							@click="openCancelModal(selectedReceipt)"
							class="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer font-bold text-xs"
						>
							<XCircle :size="14" />
							Hủy Phiếu Nhập Này
						</button>
					</div>

					<button
						type="button"
						@click="closeDetailModal"
						class="px-5 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors font-medium cursor-pointer"
					>
						Đóng
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isCancelModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
			>
				<div class="flex items-start gap-3.5">
					<div
						class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0"
					>
						<AlertTriangle :size="22" />
					</div>
					<div>
						<h3 class="text-base font-bold font-display text-brand-text">
							Xác Nhận Hủy Phiếu Nhập Kho
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							Bạn có chắc chắn muốn hủy phiếu nhập kho
							<b class="text-brand-red">#{{ receiptToCancel?.id }}</b> của đối
							tác
							<b class="text-brand-text">{{ receiptToCancel?.supplier_name }}</b
							>?
						</p>
					</div>
				</div>

				<div
					class="bg-rose-500/5 border border-rose-500/20 rounded-xl p-3 text-[11px] text-rose-300 space-y-1"
				>
					<p class="font-bold">Lưu ý quan trọng:</p>
					<p>
						Hệ thống sẽ tự động trừ hoàn trả số lượng sản phẩm tương ứng khỏi
						tồn kho của các sản phẩm. Nếu số lượng tồn kho hiện tại nhỏ hơn số
						lượng cần trừ, thao tác sẽ bị từ chối.
					</p>
				</div>

				<div class="flex items-center justify-end gap-3 pt-2">
					<button
						type="button"
						@click="closeCancelModal"
						:disabled="isCancelling"
						class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors text-xs font-medium cursor-pointer"
					>
						Không, giữ lại
					</button>
					<button
						type="button"
						@click="handleCancelReceipt"
						:disabled="isCancelling"
						class="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors shadow-lg cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isCancelling" class="animate-spin" :size="14" />
						<span>{{ isCancelling ? "Đang hủy..." : "Xác Nhận Hủy" }}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
