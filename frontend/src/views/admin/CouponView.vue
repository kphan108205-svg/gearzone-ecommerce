<script setup>
import { ref, computed, onMounted } from "vue";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
import {
	Ticket,
	Plus,
	Search,
	Pencil,
	Trash2,
	X,
	AlertCircle,
	AlertTriangle,
	Loader2,
	ChevronLeft,
	ChevronRight,
	Check,
	Copy,
	Power,
} from "@lucide/vue";

const toast = useToastStore();

// ====================================================

const coupons = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);

const searchQuery = ref("");
const discountTypeFilter = ref("all");
const statusFilter = ref("all");

const currentPage = ref(1);
const itemsPerPage = 8;

const isModalOpen = ref(false);
const isEditing = ref(false);
const currentCouponId = ref(null);

const isDeleteModalOpen = ref(false);
const couponToDelete = ref(null);
const isDeleting = ref(false);

const copiedCode = ref(null);

// ====================================================

const couponSchema = yup.object({
	code: yup
		.string()
		.trim()
		.required("Mã giảm giá không được để trống!")
		.test(
			"not-empty",
			"Mã giảm giá không được để trống!",
			(val) => !!val && val.trim().length > 0,
		)
		.min(3, "Mã giảm giá từ 3 đến 50 ký tự!")
		.max(50, "Mã giảm giá tối đa 50 ký tự!")
		.matches(
			/^[A-Za-z0-9_-]+$/,
			"Mã chỉ chứa chữ cái, số, gạch ngang (-) và gạch dưới (_)!",
		),

	description: yup
		.string()
		.trim()
		.nullable()
		.transform((val) => (val === "" ? null : val))
		.max(255, "Mô tả tối đa 255 ký tự!"),

	discount_type: yup
		.string()
		.required("Vui lòng chọn loại giảm giá!")
		.oneOf(["percentage", "fixed_amount"]),

	discount_value: yup
		.number()
		.typeError("Giá trị giảm phải là số hợp lệ!")
		.required("Giá trị giảm không được để trống!")
		.min(1, "Giá trị giảm phải lớn hơn 0!")
		.test(
			"max-percentage",
			"Giảm theo % không được vượt quá 100%!",
			function (val) {
				return this.parent.discount_type !== "percentage" || val <= 100;
			},
		),

	min_order_value: yup
		.number()
		.typeError("Đơn tối thiểu phải là số!")
		.min(0, "Đơn hàng tối thiểu không được âm!")
		.default(0),

	max_discount_amount: yup
		.number()
		.nullable()
		.transform((val, orig) => (orig === "" || orig == null ? null : val))
		.min(0, "Mức giảm tối đa không được âm!"),

	usage_limit: yup
		.number()
		.typeError("Giới hạn lượt dùng phải là số nguyên!")
		.min(0, "Lượt dùng không được âm!")
		.default(0),

	start_date: yup.string().required("Vui lòng chọn ngày bắt đầu!"),

	end_date: yup
		.string()
		.required("Vui lòng chọn ngày kết thúc!")
		.test(
			"after-start",
			"Ngày kết thúc phải sau ngày bắt đầu!",
			function (val) {
				if (!val || !this.parent.start_date) return true;
				return new Date(val) > new Date(this.parent.start_date);
			},
		),

	status: yup.number().oneOf([0, 1], "Trạng thái không hợp lệ!").default(1),
});

const { handleSubmit, resetForm, values, errors } = useForm({
	validationSchema: couponSchema,
	initialValues: {
		code: "",
		description: "",
		discount_type: "fixed_amount",
		discount_value: 50000,
		min_order_value: 0,
		max_discount_amount: null,
		usage_limit: 0,
		start_date: "",
		end_date: "",
		status: 1,
	},
});

const { value: code, errorMessage: codeError } = useField("code");
const { value: description, errorMessage: descriptionError } =
	useField("description");
const { value: discount_type } = useField("discount_type");
const { value: discount_value, errorMessage: discountValueError } =
	useField("discount_value");
const { value: min_order_value, errorMessage: minOrderValueError } =
	useField("min_order_value");
const { value: max_discount_amount, errorMessage: maxDiscountAmountError } =
	useField("max_discount_amount");
const { value: usage_limit, errorMessage: usageLimitError } =
	useField("usage_limit");
const { value: start_date, errorMessage: startDateError } =
	useField("start_date");
const { value: end_date, errorMessage: endDateError } = useField("end_date");
const { value: status } = useField("status");

// ====================================================

const fetchCoupons = async () => {
	isLoading.value = true;

	try {
		const res = await api.get("/coupons");
		coupons.value = res.data?.coupons || [];
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const onSubmit = handleSubmit(async (formValues) => {
	isSubmitting.value = true;

	try {
		const payload = {
			code: formValues.code.trim().toUpperCase(),
			description: formValues.description
				? formValues.description.trim()
				: null,
			discount_type: formValues.discount_type,
			discount_value: Number(formValues.discount_value),
			min_order_value: Number(formValues.min_order_value) || 0,
			max_discount_amount:
				formValues.discount_type === "percentage" &&
				formValues.max_discount_amount != null &&
				formValues.max_discount_amount !== ""
					? Number(formValues.max_discount_amount)
					: null,
			usage_limit: Number(formValues.usage_limit) || 0,
			start_date: new Date(formValues.start_date).toISOString(),
			end_date: new Date(formValues.end_date).toISOString(),
			status: Number(formValues.status),
		};

		let res;

		if (isEditing.value && currentCouponId.value) {
			res = await api.put(`/coupons/${currentCouponId.value}`, payload);
		} else {
			res = await api.post("/coupons", payload);
		}

		toast.success(res.message);

		closeModal();
		await fetchCoupons();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

const handleToggleStatus = async (coupon) => {
	const newStatus = coupon.status === 1 ? 0 : 1;
	try {
		const res = await api.put(`/coupons/${coupon.id}`, {
			status: newStatus,
		});
		coupon.status = newStatus;
		toast.success(res.message);
	} catch (error) {
		toast.error(error.message);
	}
};

const openDeleteModal = (coupon) => {
	couponToDelete.value = coupon;
	isDeleteModalOpen.value = true;
};

const closeDeleteModal = () => {
	isDeleteModalOpen.value = false;
	couponToDelete.value = null;
};

const confirmDeleteCoupon = async () => {
	if (!couponToDelete.value) return;

	isDeleting.value = true;
	try {
		const res = await api.delete(`/coupons/${couponToDelete.value.id}`);
		toast.success(res.message);
		closeDeleteModal();
		await fetchCoupons();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isDeleting.value = false;
	}
};

// ====================================================

const toDatetimeLocal = (dateStr) => {
	if (!dateStr) return "";
	const d = new Date(dateStr);
	const pad = (n) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const getDefaultDates = () => {
	const now = new Date();
	const nextMonth = new Date();
	nextMonth.setDate(nextMonth.getDate() + 30);
	return {
		start: toDatetimeLocal(now),
		end: toDatetimeLocal(nextMonth),
	};
};

const openCreateModal = () => {
	isEditing.value = false;
	currentCouponId.value = null;
	const dates = getDefaultDates();

	resetForm({
		values: {
			code: "",
			description: "",
			discount_type: "fixed_amount",
			discount_value: 50000,
			min_order_value: 0,
			max_discount_amount: null,
			usage_limit: 0,
			start_date: dates.start,
			end_date: dates.end,
			status: 1,
		},
	});
	isModalOpen.value = true;
};

const openEditModal = (coupon) => {
	isEditing.value = true;
	currentCouponId.value = coupon.id;

	resetForm({
		values: {
			code: coupon.code,
			description: coupon.description || "",
			discount_type: coupon.discount_type,
			discount_value: Number(coupon.discount_value),
			min_order_value: Number(coupon.min_order_value) || 0,
			max_discount_amount: coupon.max_discount_amount
				? Number(coupon.max_discount_amount)
				: null,
			usage_limit: coupon.usage_limit || 0,
			start_date: toDatetimeLocal(coupon.start_date),
			end_date: toDatetimeLocal(coupon.end_date),
			status: coupon.status,
		},
	});
	isModalOpen.value = true;
};

const closeModal = () => {
	isModalOpen.value = false;
	currentCouponId.value = null;
	resetForm();
};

const copyCode = (codeText) => {
	navigator.clipboard.writeText(codeText);
	copiedCode.value = codeText;
	setTimeout(() => {
		copiedCode.value = null;
	}, 2000);
};

// ====================================================

const formatPrice = (val) => {
	if (val == null) return "0 ₫";
	return Number(val).toLocaleString("vi-VN") + " ₫";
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

const getCouponStatusInfo = (coupon) => {
	const now = new Date();
	const end = new Date(coupon.end_date);
	const start = new Date(coupon.start_date);

	if (coupon.status === 0) {
		return { label: "Tạm khóa", class: "bg-brand-border/40 text-brand-muted" };
	}
	if (now < start) {
		return {
			label: "Sắp diễn ra",
			class: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
		};
	}
	if (now > end) {
		return {
			label: "Hết hạn",
			class: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
		};
	}
	if (coupon.usage_limit > 0 && coupon.used_count >= coupon.usage_limit) {
		return {
			label: "Hết lượt dùng",
			class: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
		};
	}
	return {
		label: "Đang hiệu lực",
		class: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
	};
};

// ====================================================

const stats = computed(() => {
	const now = new Date();
	let active = 0;
	let expired = 0;
	let totalUsed = 0;

	coupons.value.forEach((c) => {
		totalUsed += c.used_count || 0;
		const isEnd = now > new Date(c.end_date);
		const isLimit = c.usage_limit > 0 && c.used_count >= c.usage_limit;

		if (c.status === 1 && !isEnd && !isLimit && now >= new Date(c.start_date)) {
			active++;
		} else {
			expired++;
		}
	});

	return {
		total: coupons.value.length,
		active,
		expired,
		totalUsed,
	};
});

const filteredCoupons = computed(() => {
	let list = coupons.value;

	if (searchQuery.value.trim()) {
		const q = searchQuery.value.trim().toLowerCase();
		list = list.filter(
			(c) =>
				c.code.toLowerCase().includes(q) ||
				(c.description && c.description.toLowerCase().includes(q)),
		);
	}

	if (discountTypeFilter.value !== "all") {
		list = list.filter((c) => c.discount_type === discountTypeFilter.value);
	}

	if (statusFilter.value !== "all") {
		const now = new Date();
		if (statusFilter.value === "active") {
			list = list.filter(
				(c) =>
					c.status === 1 &&
					now <= new Date(c.end_date) &&
					now >= new Date(c.start_date) &&
					(c.usage_limit === 0 || c.used_count < c.usage_limit),
			);
		} else if (statusFilter.value === "inactive") {
			list = list.filter((c) => c.status === 0);
		} else if (statusFilter.value === "expired") {
			list = list.filter(
				(c) =>
					now > new Date(c.end_date) ||
					(c.usage_limit > 0 && c.used_count >= c.usage_limit),
			);
		}
	}

	return list;
});

const totalPages = computed(() => {
	return Math.ceil(filteredCoupons.value.length / itemsPerPage) || 1;
});

const paginatedCoupons = computed(() => {
	const start = (currentPage.value - 1) * itemsPerPage;
	return filteredCoupons.value.slice(start, start + itemsPerPage);
});

const goToPage = (p) => {
	if (p >= 1 && p <= totalPages.value) {
		currentPage.value = p;
	}
};

onMounted(() => {
	fetchCoupons();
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
					<Ticket class="text-brand-red" :size="24" />
					Quản Lý Mã Giảm Giá
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Quản lý các chương trình ưu đãi, voucher chiết khấu đơn hàng và theo
					dõi lượt sử dụng của khách hàng
				</p>
			</div>

			<button
				type="button"
				@click="openCreateModal"
				class="flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer text-xs shrink-0"
			>
				<Plus :size="16" />
				Tạo Mã Giảm Giá
			</button>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Tổng mã giảm giá
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-brand-text">
						{{ stats.total }}
					</span>
					<span class="text-[10px] text-brand-muted">toàn hệ thống</span>
				</div>
			</div>

			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Đang có hiệu lực
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-emerald-400">
						{{ stats.active }}
					</span>
					<span class="text-[10px] text-emerald-400/80">khách có thể dùng</span>
				</div>
			</div>

			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Hết hạn / Đã khóa
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-rose-400">
						{{ stats.expired }}
					</span>
					<span class="text-[10px] text-rose-400/80">tạm ngừng áp dụng</span>
				</div>
			</div>

			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Tổng lượt đã dùng
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-mono text-brand-cyan">
						{{ stats.totalUsed }}
					</span>
					<span class="text-[10px] text-brand-muted">lượt kích hoạt</span>
				</div>
			</div>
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
					placeholder="Tìm mã code (GEARZONE10, FREESHIP...) hoặc mô tả..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<select
					v-model="discountTypeFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả hình thức</option>
					<option value="percentage">Giảm theo %</option>
					<option value="fixed_amount">Giảm số tiền cố định</option>
				</select>

				<select
					v-model="statusFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="active">Đang hiệu lực</option>
					<option value="inactive">Đang tạm khóa</option>
					<option value="expired">Đã hết hạn / Hết lượt</option>
				</select>

				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium shrink-0"
				>
					Kết quả: <b class="text-brand-text">{{ filteredCoupons.length }}</b>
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
							<th class="py-3.5 px-4 min-w-44">Mã Voucher</th>
							<th class="py-3.5 px-4 min-w-36">Mức giảm</th>
							<th class="py-3.5 px-4 min-w-32">Đơn tối thiểu</th>
							<th class="py-3.5 px-4 text-center min-w-28">Lượt sử dụng</th>
							<th class="py-3.5 px-4 min-w-44">Thời hạn áp dụng</th>
							<th class="py-3.5 px-4 text-center w-28">Trạng thái</th>
							<th class="py-3.5 px-4 text-right w-28">Thao tác</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/50">
						<tr v-if="isLoading">
							<td colspan="8" class="py-14 text-center text-brand-muted">
								<Loader2
									class="animate-spin inline-block text-brand-red mb-2"
									:size="26"
								/>
								<p>Đang tải danh sách mã giảm giá từ máy chủ...</p>
							</td>
						</tr>

						<tr v-else-if="filteredCoupons.length === 0">
							<td colspan="8" class="py-14 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="30"
								/>
								<p>Không tìm thấy mã giảm giá nào phù hợp!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="coupon in paginatedCoupons"
							:key="coupon.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3 px-4 text-center text-brand-muted font-mono">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#{{ coupon.id }}
								</span>
							</td>

							<td class="py-3 px-4">
								<div class="space-y-1">
									<div class="flex items-center gap-1.5">
										<span
											class="font-mono font-black text-sm text-brand-text tracking-wide bg-[#0b0f19] px-2.5 py-0.5 rounded-lg border border-brand-border"
										>
											{{ coupon.code }}
										</span>
										<button
											type="button"
											@click="copyCode(coupon.code)"
											class="p-1 rounded text-brand-muted hover:text-white transition-colors cursor-pointer"
											:title="
												copiedCode === coupon.code
													? 'Đã sao chép!'
													: 'Sao chép mã'
											"
										>
											<Check
												v-if="copiedCode === coupon.code"
												:size="13"
												class="text-emerald-400"
											/>
											<Copy v-else :size="13" />
										</button>
									</div>
									<p
										v-if="coupon.description"
										class="text-[11px] text-brand-muted line-clamp-1 max-w-xs"
										:title="coupon.description"
									>
										{{ coupon.description }}
									</p>
								</div>
							</td>

							<td class="py-3 px-4">
								<div class="space-y-0.5">
									<span
										v-if="coupon.discount_type === 'percentage'"
										class="font-mono font-bold text-sm text-brand-text block"
									>
										Giảm {{ Number(coupon.discount_value) }}%
									</span>
									<span
										v-else
										class="font-mono font-bold text-sm text-brand-text block"
									>
										Giảm {{ formatPrice(coupon.discount_value) }}
									</span>
									<span
										v-if="
											coupon.discount_type === 'percentage' &&
											coupon.max_discount_amount
										"
										class="text-[10px] text-brand-muted block"
									>
										Tối đa {{ formatPrice(coupon.max_discount_amount) }}
									</span>
								</div>
							</td>

							<td class="py-3 px-4">
								<span
									v-if="Number(coupon.min_order_value) > 0"
									class="font-mono text-brand-text"
								>
									Từ {{ formatPrice(coupon.min_order_value) }}
								</span>
								<span v-else class="text-brand-muted italic text-[11px]">
									Không giới hạn
								</span>
							</td>

							<td class="py-3 px-4 text-center font-mono">
								<span class="font-bold text-brand-text">
									{{ coupon.used_count || 0 }}
								</span>
								<span class="text-brand-muted">
									/ {{ coupon.usage_limit > 0 ? coupon.usage_limit : "∞" }}
								</span>
							</td>

							<td class="py-3 px-4 text-[11px] text-brand-muted">
								<div>
									{{ formatDate(coupon.start_date) }} -
									{{ formatDate(coupon.end_date) }}
								</div>
								<div class="mt-1">
									<span
										class="px-2 py-0.5 rounded-full text-[10px] font-semibold"
										:class="getCouponStatusInfo(coupon).class"
									>
										{{ getCouponStatusInfo(coupon).label }}
									</span>
								</div>
							</td>

							<td class="py-3 px-4 text-center">
								<button
									type="button"
									@click="handleToggleStatus(coupon)"
									class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
									:class="
										coupon.status === 1 ? 'bg-emerald-500' : 'bg-brand-border'
									"
									:title="
										coupon.status === 1
											? 'Nhấn để tạm khóa'
											: 'Nhấn để kích hoạt'
									"
								>
									<span
										class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out"
										:class="
											coupon.status === 1 ? 'translate-x-4' : 'translate-x-0'
										"
									/>
								</button>
							</td>

							<td class="py-3 px-4 text-right space-x-1.5">
								<button
									type="button"
									@click="openEditModal(coupon)"
									class="p-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer"
									title="Chỉnh sửa mã giảm giá"
								>
									<Pencil :size="14" />
								</button>
								<button
									type="button"
									@click="openDeleteModal(coupon)"
									class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
									title="Xóa mã giảm giá"
								>
									<Trash2 :size="14" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="filteredCoupons.length > 0"
				class="px-4 py-3 border-t border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-brand-card/60"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text">
						{{ (currentPage - 1) * itemsPerPage + 1 }}
					</b>
					-
					<b class="text-brand-text">
						{{ Math.min(currentPage * itemsPerPage, filteredCoupons.length) }}
					</b>
					trên tổng số
					<b class="text-brand-text">{{ filteredCoupons.length }}</b> mã giảm
					giá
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
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto"
			>
				<div
					class="px-6 py-4 border-b border-brand-border flex items-center justify-between bg-brand-card/90 shrink-0"
				>
					<div>
						<h2
							class="text-base sm:text-lg font-bold font-display text-brand-text flex items-center gap-2.5"
						>
							<Ticket class="text-brand-red" :size="20" />
							{{
								isEditing
									? `Cập Nhật Mã Giảm Giá #${currentCouponId}`
									: "Tạo Mã Giảm Giá Mới"
							}}
						</h2>
						<p class="text-[11px] text-brand-muted mt-0.5">
							Điền các tham số ưu đãi, điều kiện áp dụng và thời hạn sử dụng mã
						</p>
					</div>

					<button
						type="button"
						@click="closeModal"
						class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/40 transition-colors"
					>
						<X :size="18" />
					</button>
				</div>

				<form
					@submit="onSubmit"
					class="p-6 overflow-y-auto space-y-4 text-xs flex-1"
				>
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Mã giảm giá (Voucher Code) <span class="text-brand-red">*</span>
							</label>
							<input
								v-model="code"
								type="text"
								placeholder="VD: GEARZONE10, HELLO2026..."
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text font-mono font-bold uppercase placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									codeError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="codeError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ codeError }}
							</p>
						</div>

						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Mô tả chương trình
							</label>
							<input
								v-model="description"
								type="text"
								placeholder="VD: Giảm 10% tối đa 150k cho đơn từ 500k"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									descriptionError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="descriptionError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ descriptionError }}
							</p>
						</div>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Loại hình chiết khấu <span class="text-brand-red">*</span>
							</label>
							<select
								v-model="discount_type"
								class="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none focus:border-brand-red"
							>
								<option value="fixed_amount">Số tiền cố định (₫)</option>
								<option value="percentage">Phần trăm (%)</option>
							</select>
						</div>

						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Mức giảm {{ discount_type === "percentage" ? "(%)" : "(₫)" }}
								<span class="text-brand-red">*</span>
							</label>
							<input
								v-model="discount_value"
								type="number"
								:placeholder="
									discount_type === 'percentage'
										? 'VD: 10, 15, 20...'
										: 'VD: 50000, 100000...'
								"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text font-mono placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									discountValueError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="discountValueError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ discountValueError }}
							</p>
						</div>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Giá trị đơn tối thiểu (₫)
							</label>
							<input
								v-model="min_order_value"
								type="number"
								placeholder="0 = Không yêu cầu tối thiểu"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text font-mono placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									minOrderValueError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="minOrderValueError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ minOrderValueError }}
							</p>
						</div>

						<div v-if="discount_type === 'percentage'">
							<label class="block font-bold text-brand-text mb-1.5">
								Số tiền giảm tối đa (₫) (Tùy chọn)
							</label>
							<input
								v-model="max_discount_amount"
								type="number"
								placeholder="Để trống nếu không giới hạn trần"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text font-mono placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									maxDiscountAmountError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="maxDiscountAmountError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ maxDiscountAmountError }}
							</p>
						</div>

						<div v-else>
							<label class="block font-bold text-brand-text mb-1.5">
								Giới hạn lượt dùng toàn hệ thống
							</label>
							<input
								v-model="usage_limit"
								type="number"
								placeholder="0 = Không giới hạn lượt"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text font-mono placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									usageLimitError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="usageLimitError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ usageLimitError }}
							</p>
						</div>
					</div>

					<div
						v-if="discount_type === 'percentage'"
						class="grid grid-cols-1 sm:grid-cols-2 gap-4"
					>
						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Giới hạn lượt dùng toàn hệ thống
							</label>
							<input
								v-model="usage_limit"
								type="number"
								placeholder="0 = Không giới hạn lượt"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text font-mono placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									usageLimitError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="usageLimitError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ usageLimitError }}
							</p>
						</div>

						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Trạng thái kích hoạt
							</label>
							<select
								v-model="status"
								class="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none focus:border-brand-red"
							>
								<option :value="1">Đang kích hoạt (Cho phép dùng)</option>
								<option :value="0">Tạm khóa (Không cho phép dùng)</option>
							</select>
						</div>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Thời điểm bắt đầu <span class="text-brand-red">*</span>
							</label>
							<input
								v-model="start_date"
								type="datetime-local"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									startDateError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="startDateError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ startDateError }}
							</p>
						</div>

						<div>
							<label class="block font-bold text-brand-text mb-1.5">
								Thời điểm kết thúc <span class="text-brand-red">*</span>
							</label>
							<input
								v-model="end_date"
								type="datetime-local"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text placeholder-brand-muted/50 focus:outline-none transition-colors"
								:class="
									endDateError
										? 'border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="endDateError"
								class="text-brand-red text-[11px] mt-1 flex items-center gap-1"
							>
								<AlertCircle :size="12" />
								{{ endDateError }}
							</p>
						</div>
					</div>

					<div v-if="discount_type !== 'percentage'">
						<label class="block font-bold text-brand-text mb-1.5">
							Trạng thái kích hoạt
						</label>
						<select
							v-model="status"
							class="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none focus:border-brand-red"
						>
							<option :value="1">Đang kích hoạt (Cho phép dùng)</option>
							<option :value="0">Tạm khóa (Không cho phép dùng)</option>
						</select>
					</div>

					<div
						class="pt-4 border-t border-brand-border/60 flex items-center justify-end gap-3"
					>
						<button
							type="button"
							@click="closeModal"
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
							<span>{{
								isSubmitting
									? "Đang lưu..."
									: isEditing
										? "Cập Nhật"
										: "Tạo Mới"
							}}</span>
						</button>
					</div>
				</form>
			</div>
		</div>

		<div
			v-if="isDeleteModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4"
			>
				<div class="flex items-start gap-3.5">
					<div
						class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0"
					>
						<AlertTriangle :size="20" />
					</div>
					<div>
						<h3 class="text-base font-bold text-brand-text">
							Xác Nhận Xóa Mã Giảm Giá
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							Bạn có chắc chắn muốn xóa mã
							<b class="text-brand-text font-mono">
								{{ couponToDelete?.code }}
							</b>
							?
						</p>
						<p
							v-if="couponToDelete && couponToDelete.used_count > 0"
							class="text-xs text-amber-400 mt-2 bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl"
						>
							Lưu ý: Mã này đã được sử dụng
							<b>{{ couponToDelete.used_count }}</b> lần trong các đơn hàng
							trước đó. Để bảo toàn lịch sử hóa đơn, bạn nên chuyển sang trạng
							thái <b>Tạm khóa</b> thay vì xóa hoàn toàn.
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
						v-if="couponToDelete && couponToDelete.used_count > 0"
						type="button"
						@click="
							handleToggleStatus(couponToDelete);
							closeDeleteModal();
						"
						class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold transition-colors cursor-pointer"
					>
						Tạm Khóa Mã Này
					</button>

					<button
						v-else
						type="button"
						@click="confirmDeleteCoupon"
						:disabled="isDeleting"
						class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isDeleting" class="animate-spin" :size="14" />
						<span>{{ isDeleting ? "Đang xóa..." : "Xóa Vĩnh Viễn" }}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
