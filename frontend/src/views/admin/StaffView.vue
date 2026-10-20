<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
import {
	UserCog,
	UserPlus,
	ShieldCheck,
	User,
	Search,
	Pencil,
	Lock,
	Unlock,
	X,
	AlertCircle,
	AlertTriangle,
	Loader2,
	ChevronLeft,
	ChevronRight,
	Mail,
	Phone,
	MapPin,
	CheckCircle2,
	Eye,
	EyeOff,
} from "@lucide/vue";

const toast = useToastStore();

// ====================================================

const staffs = ref([]);
const roles = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);
const showPassword = ref(false);

const currentStaff = ref(JSON.parse(localStorage.getItem("gz_staff") || "{}"));

// ====================================================

const searchQuery = ref("");
const roleFilter = ref("all");
const statusFilter = ref("all");

const currentPage = ref(1);
const itemsPerPage = ref(10);

const filteredStaffs = computed(() => {
	const query = searchQuery.value.trim().toLowerCase();

	return staffs.value.filter((staff) => {
		const matchSearch =
			!query ||
			(staff.full_name && staff.full_name.toLowerCase().includes(query)) ||
			(staff.email && staff.email.toLowerCase().includes(query)) ||
			(staff.phone && staff.phone.toLowerCase().includes(query));

		const matchRole =
			roleFilter.value === "all" ||
			String(staff.role_id) === roleFilter.value ||
			staff.role_name === roleFilter.value;

		const matchStatus =
			statusFilter.value === "all" ||
			String(staff.status) === statusFilter.value;

		return matchSearch && matchRole && matchStatus;
	});
});

const totalPages = computed(() => {
	return Math.ceil(filteredStaffs.value.length / itemsPerPage.value) || 1;
});

const paginatedStaffs = computed(() => {
	const start = (currentPage.value - 1) * itemsPerPage.value;
	return filteredStaffs.value.slice(start, start + itemsPerPage.value);
});

const totalStaffs = computed(() => staffs.value.length);
const adminCount = computed(
	() =>
		staffs.value.filter(
			(s) => s.role_name === "admin" || s.role_name === "super_admin",
		).length,
);
const staffRoleCount = computed(
	() => staffs.value.filter((s) => s.role_name === "staff").length,
);
const activeCount = computed(
	() => staffs.value.filter((s) => Number(s.status) === 1).length,
);

// Quyền hạn thao tác
const canEditStaff = (targetStaff) => {
	if (!currentStaff.value) return false;
	if (Number(currentStaff.value.id) === Number(targetStaff.id)) return true;
	if (currentStaff.value.role_name === "super_admin") return true;
	if (currentStaff.value.role_name === "admin") {
		return targetStaff.role_name === "staff";
	}
	return false;
};

const canLockStaff = (targetStaff) => {
	if (!currentStaff.value) return false;
	if (Number(currentStaff.value.id) === Number(targetStaff.id)) return false;
	if (targetStaff.role_name === "super_admin") return false;
	if (currentStaff.value.role_name === "super_admin") return true;
	if (currentStaff.value.role_name === "admin") {
		return targetStaff.role_name === "staff";
	}
	return false;
};

const getLockTooltip = (targetStaff) => {
	if (
		currentStaff.value &&
		Number(currentStaff.value.id) === Number(targetStaff.id)
	) {
		return "Không thể khóa tài khoản của chính mình";
	}

	if (targetStaff.role_name === "super_admin") {
		return "Không thể khóa tài khoản Quản trị viên cao nhất";
	}

	if (
		currentStaff.value?.role_name === "admin" &&
		targetStaff.role_name === "admin"
	) {
		return "Chỉ Quản trị viên cao nhất mới có quyền khóa Quản trị viên khác";
	}

	return Number(targetStaff.status) === 1
		? "Khóa tài khoản này"
		: "Mở khóa tài khoản này";
};

const getEditTooltip = (targetStaff) => {
	if (canEditStaff(targetStaff)) {
		return "Chỉnh sửa thông tin";
	}

	return "Chỉ Quản trị viên cao nhất mới có quyền chỉnh sửa tài khoản này";
};

const assignableRoles = computed(() => {
	const filtered = roles.value.filter((r) => r.name !== "super_admin");
	if (currentStaff.value?.role_name === "admin") {
		return filtered.filter((r) => r.name === "staff");
	}
	return filtered;
});

watch([searchQuery, roleFilter, statusFilter], () => {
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
const currentStaffId = ref(null);

const staffSchema = computed(() => {
	if (isEditing.value) {
		return yup.object({
			full_name: yup
				.string()
				.trim()
				.required("Họ và tên không được để trống!")
				.test(
					"not-empty",
					"Họ và tên không được để trống!",
					(val) => !val || val.trim().length > 0,
				)
				.min(2, "Họ và tên phải từ 2 đến 100 ký tự!")
				.max(100, "Họ và tên phải từ 2 đến 100 ký tự!"),

			role_id: yup
				.number()
				.typeError("Vai trò không hợp lệ!")
				.required("Vai trò không hợp lệ!")
				.min(1, "Vai trò không hợp lệ!"),

			password: yup
				.string()
				.nullable()
				.transform((val) => (!val || val.trim() === "" ? null : val))
				.test(
					"min6",
					"Mật khẩu mới phải chứa ít nhất 6 ký tự!",
					(val) => !val || val.length >= 6,
				),

			phone: yup
				.string()
				.trim()
				.nullable()
				.transform((val) => (!val || val.trim() === "" ? null : val))
				.test(
					"phone-format",
					"Số điện thoại không hợp lệ!",
					(val) => !val || /^(?:0(?:3|5|7|8|9))\d{8}$/.test(val),
				),

			gender: yup
				.string()
				.nullable()
				.transform((val) => (!val || val === "" ? null : val))
				.oneOf(["male", "female", null], "Giới tính phải là 'nam' hoặc 'nữ'!"),

			date_of_birth: yup
				.string()
				.nullable()
				.transform((val) => (!val || val.trim() === "" ? null : val))
				.test(
					"dob-format",
					"Ngày sinh phải đúng định dạng YYYY-MM-DD!",
					(val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
				)
				.test(
					"dob-future",
					"Ngày sinh không được ở trong tương lai!",
					(val) => {
						if (!val) return true;
						const dob = new Date(val);
						const today = new Date();
						today.setHours(0, 0, 0, 0);
						return dob < today;
					},
				),

			address: yup
				.string()
				.trim()
				.nullable()
				.transform((val) => (!val || val.trim() === "" ? null : val))
				.max(255, "Địa chỉ tối đa 255 ký tự!"),

			status: yup
				.number()
				.typeError("Trạng thái không hợp lệ!")
				.oneOf([0, 1], "Trạng thái không hợp lệ!"),
		});
	}

	return yup.object({
		full_name: yup
			.string()
			.trim()
			.required("Họ và tên không được để trống!")
			.test(
				"not-empty",
				"Họ và tên không được để trống!",
				(val) => !val || val.trim().length > 0,
			)
			.min(2, "Họ và tên phải từ 2 đến 100 ký tự!")
			.max(100, "Họ và tên phải từ 2 đến 100 ký tự!"),

		email: yup
			.string()
			.trim()
			.required("Email không được để trống!")
			.test(
				"not-empty",
				"Email không được để trống!",
				(val) => !val || val.trim().length > 0,
			)
			.email("Địa chỉ email không đúng định dạng!"),

		password: yup
			.string()
			.required("Mật khẩu không được để trống!")
			.min(6, "Mật khẩu phải chứa ít nhất 6 ký tự!"),

		role_id: yup
			.number()
			.typeError("Vai trò không hợp lệ!")
			.required("Vai trò không hợp lệ!")
			.min(1, "Vai trò không hợp lệ!"),

		phone: yup
			.string()
			.trim()
			.nullable()
			.transform((val) => (!val || val.trim() === "" ? null : val))
			.test(
				"phone-format",
				"Số điện thoại không hợp lệ!",
				(val) => !val || /^(?:0(?:3|5|7|8|9))\d{8}$/.test(val),
			),

		gender: yup
			.string()
			.nullable()
			.transform((val) => (!val || val === "" ? null : val))
			.oneOf(["male", "female", null], "Giới tính phải là 'nam' hoặc 'nữ'!"),

		date_of_birth: yup
			.string()
			.nullable()
			.transform((val) => (!val || val.trim() === "" ? null : val))
			.test(
				"dob-format",
				"Ngày sinh phải đúng định dạng YYYY-MM-DD!",
				(val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
			)
			.test("dob-future", "Ngày sinh không được ở trong tương lai!", (val) => {
				if (!val) return true;
				const dob = new Date(val);
				const today = new Date();
				today.setHours(0, 0, 0, 0);
				return dob < today;
			}),

		address: yup
			.string()
			.trim()
			.nullable()
			.transform((val) => (!val || val.trim() === "" ? null : val))
			.max(255, "Địa chỉ tối đa 255 ký tự!"),

		status: yup
			.number()
			.typeError("Trạng thái không hợp lệ!")
			.oneOf([0, 1], "Trạng thái không hợp lệ!")
			.default(1),
	});
});

const { handleSubmit, resetForm } = useForm({
	validationSchema: staffSchema,
	initialValues: {
		full_name: "",
		email: "",
		password: "",
		role_id: 3,
		phone: "",
		gender: "male",
		date_of_birth: "",
		address: "",
		status: 1,
	},
});

const { value: full_name, errorMessage: nameError } = useField("full_name");
const { value: email, errorMessage: emailError } = useField("email");
const { value: password, errorMessage: passwordError } = useField("password");
const { value: role_id, errorMessage: roleError } = useField("role_id");
const { value: phone, errorMessage: phoneError } = useField("phone");
const { value: gender } = useField("gender");
const { value: date_of_birth, errorMessage: dobError } =
	useField("date_of_birth");
const { value: address, errorMessage: addressError } = useField("address");
const { value: status } = useField("status");

const openCreateModal = () => {
	isEditing.value = false;
	currentStaffId.value = null;
	showPassword.value = false;

	const defaultRoleId =
		roles.value.find((r) => r.name === "staff")?.id ||
		(roles.value.length > 0 ? roles.value[0].id : 3);

	resetForm({
		values: {
			full_name: "",
			email: "",
			password: "",
			role_id: defaultRoleId,
			phone: "",
			gender: "male",
			date_of_birth: "",
			address: "",
			status: 1,
		},
	});
	isModalOpen.value = true;
};

const openEditModal = (staff) => {
	if (!canEditStaff(staff)) {
		toast.error(
			"Chỉ Quản trị viên cao nhất mới có quyền chỉnh sửa tài khoản này!",
		);

		return;
	}

	isEditing.value = true;
	currentStaffId.value = staff.id;
	showPassword.value = false;

	let formattedDob = "";
	if (staff.date_of_birth) {
		const d = new Date(staff.date_of_birth);
		if (!isNaN(d.getTime())) {
			formattedDob = d.toISOString().split("T")[0];
		}
	}

	resetForm({
		values: {
			full_name: staff.full_name || "",
			email: staff.email || "",
			password: "",
			role_id: staff.role_id,
			phone: staff.phone || "",
			gender: staff.gender || "male",
			date_of_birth: formattedDob,
			address: staff.address || "",
			status: staff.status,
		},
	});
	isModalOpen.value = true;
};

const closeModal = () => {
	isModalOpen.value = false;
	resetForm();
};

// ====================================================

const isLockModalOpen = ref(false);
const staffToLock = ref(null);
const isLocking = ref(false);

const openLockModal = (staff) => {
	if (!canLockStaff(staff)) {
		toast.error(getLockTooltip(staff));
		return;
	}
	staffToLock.value = staff;
	isLockModalOpen.value = true;
};

const closeLockModal = () => {
	isLockModalOpen.value = false;
	staffToLock.value = null;
};

const confirmToggleLock = async () => {
	if (!staffToLock.value) return;

	isLocking.value = true;
	try {
		const newStatus = Number(staffToLock.value.status) === 1 ? 0 : 1;

		let res;
		if (newStatus === 0) {
			res = await api.delete(`/staffs/${staffToLock.value.id}`);
		} else {
			res = await api.put(`/staffs/${staffToLock.value.id}`, {
				status: 1,
			});
		}

		toast.success(res.message);
		closeLockModal();
		await fetchStaffs();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLocking.value = false;
	}
};

// ====================================================

const fetchRoles = async () => {
	try {
		const res = await api.get("/staffs/roles");
		roles.value = res.data?.roles || [];
	} catch (error) {
		console.error("Không thể tải danh sách vai trò:", error.message);
	}
};

const fetchStaffs = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/staffs");
		staffs.value = res.data?.staffs || [];
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const onSubmit = handleSubmit(async (values) => {
	isSubmitting.value = true;

	try {
		let res;

		if (isEditing.value) {
			const payload = {
				role_id: Number(values.role_id),
				full_name: values.full_name.trim(),
				status: Number(values.status),
				phone: values.phone && values.phone.trim() ? values.phone.trim() : null,
				gender: values.gender || null,
				date_of_birth: values.date_of_birth || null,
				address:
					values.address && values.address.trim()
						? values.address.trim()
						: null,
			};

			if (values.password && values.password.trim().length >= 6) {
				payload.password = values.password.trim();
			}

			res = await api.put(`/staffs/${currentStaffId.value}`, payload);
		} else {
			const payload = {
				role_id: Number(values.role_id),
				full_name: values.full_name.trim(),
				email: values.email.trim(),
				password: values.password,
				status: Number(values.status ?? 1),
				phone: values.phone && values.phone.trim() ? values.phone.trim() : null,
				gender: values.gender || null,
				date_of_birth: values.date_of_birth || null,
				address:
					values.address && values.address.trim()
						? values.address.trim()
						: null,
			};

			res = await api.post("/staffs", payload);
		}

		toast.success(res.message);
		closeModal();
		await fetchStaffs();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

// ====================================================

const maxBirthDate = computed(() => new Date().toISOString().split("T")[0]);

const formatDate = (dateString) => {
	if (!dateString) return "--";
	const d = new Date(dateString);
	if (isNaN(d.getTime())) return "--";
	return d.toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const getInitials = (name) => {
	if (!name) return "GZ";
	const words = name.trim().split(" ");
	if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
	return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

onMounted(() => {
	fetchRoles();
	fetchStaffs();
});
</script>

<template>
	<div class="space-y-6">
		<div
			class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-card p-5 sm:p-6 rounded-2xl border border-brand-border shadow-xl"
		>
			<div class="flex items-center gap-3.5">
				<div
					class="w-11 h-11 rounded-xl bg-linear-to-br from-brand-red/20 to-orange-500/10 border border-brand-red/30 flex items-center justify-center text-brand-red shadow-inner"
				>
					<UserCog :size="24" />
				</div>
				<div>
					<h1 class="text-lg sm:text-xl font-bold font-display text-white">
						Quản Lý Nhân Viên & Phân Quyền
					</h1>
					<p class="text-xs text-brand-muted mt-0.5">
						Quản lý danh sách nhân sự, thông tin liên hệ và phân quyền vai trò
						trong hệ thống GearZone
					</p>
				</div>
			</div>

			<button
				type="button"
				@click="openCreateModal"
				class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-red-600 text-white font-bold text-xs shadow-lg shadow-brand-red/20 transition-all cursor-pointer active:scale-95"
			>
				<UserPlus :size="16" />
				<span>Thêm Nhân Viên Mới</span>
			</button>
		</div>

		<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5 shadow-sm"
			>
				<div
					class="w-10 h-10 rounded-xl bg-brand-border/40 flex items-center justify-center text-brand-muted shrink-0"
				>
					<UserCog :size="20" />
				</div>
				<div>
					<div class="text-[11px] text-brand-muted uppercase tracking-wider">
						Tổng Nhân Sự
					</div>
					<div class="text-lg font-bold font-mono text-white mt-0.5">
						{{ totalStaffs }}
					</div>
				</div>
			</div>

			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5 shadow-sm"
			>
				<div
					class="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0"
				>
					<ShieldCheck :size="20" />
				</div>
				<div>
					<div class="text-[11px] text-brand-muted uppercase tracking-wider">
						Quản Trị Viên (Admin)
					</div>
					<div class="text-lg font-bold font-mono text-purple-400 mt-0.5">
						{{ adminCount }}
					</div>
				</div>
			</div>

			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5 shadow-sm"
			>
				<div
					class="w-10 h-10 rounded-xl bg-brand-cyan/10 border border-brand-cyan/20 flex items-center justify-center text-brand-cyan shrink-0"
				>
					<User :size="20" />
				</div>
				<div>
					<div class="text-[11px] text-brand-muted uppercase tracking-wider">
						Nhân Viên (Staff)
					</div>
					<div class="text-lg font-bold font-mono text-brand-cyan mt-0.5">
						{{ staffRoleCount }}
					</div>
				</div>
			</div>

			<div
				class="bg-brand-card p-4 rounded-xl border border-brand-border flex items-center gap-3.5 shadow-sm col-span-2 sm:col-span-1"
			>
				<div
					class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0"
				>
					<CheckCircle2 :size="20" />
				</div>
				<div>
					<div class="text-[11px] text-brand-muted uppercase tracking-wider">
						Đang Hoạt Động
					</div>
					<div class="text-lg font-bold font-mono text-emerald-400 mt-0.5">
						{{ activeCount }}
					</div>
				</div>
			</div>
		</div>

		<div
			class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-brand-card p-4 rounded-xl border border-brand-border shadow-sm"
		>
			<div class="relative flex-1 max-w-md">
				<Search
					:size="16"
					class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
				/>
				<input
					v-model="searchQuery"
					type="text"
					placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<select
					v-model="roleFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả vai trò</option>
					<option value="super_admin">
						Quản trị viên cao nhất (super_admin)
					</option>
					<option value="admin">Quản trị viên (admin)</option>
					<option value="staff">Nhân viên (staff)</option>
				</select>

				<select
					v-model="statusFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="1">Đang hoạt động</option>
					<option value="0">Đã khóa</option>
				</select>

				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium"
				>
					Tổng: <b class="text-brand-text">{{ filteredStaffs.length }}</b>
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
							<th class="py-3.5 px-4">Nhân Viên</th>
							<th class="py-3.5 px-4">Liên Hệ</th>
							<th class="py-3.5 px-4 text-center">Vai Trò</th>
							<th class="py-3.5 px-4">Thông Tin Cá Nhân</th>
							<th class="py-3.5 px-4 text-center">Trạng Thái</th>
							<th class="py-3.5 px-4">Ngày Tạo</th>
							<th class="py-3.5 px-4 text-right">Thao Tác</th>
						</tr>
					</thead>

					<tbody class="divide-y divide-brand-border/50">
						<tr v-if="isLoading">
							<td colspan="8" class="py-12 text-center text-brand-muted">
								<Loader2
									class="animate-spin inline-block text-brand-red mb-2"
									:size="24"
								/>
								<p>Đang tải danh sách nhân viên từ máy chủ...</p>
							</td>
						</tr>

						<tr v-else-if="filteredStaffs.length === 0">
							<td colspan="8" class="py-12 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="28"
								/>
								<p>Không tìm thấy nhân viên nào phù hợp!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="staff in paginatedStaffs"
							:key="staff.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3.5 px-4 text-center font-mono">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#{{ staff.id }}
								</span>
							</td>

							<td class="py-3.5 px-4">
								<div class="flex items-center gap-3">
									<div
										class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs uppercase shadow-sm shrink-0"
										:class="
											staff.role_name === 'super_admin'
												? 'bg-linear-to-br from-amber-500 to-yellow-600 text-black font-black shadow-amber-500/20'
												: staff.role_name === 'admin'
													? 'bg-linear-to-br from-purple-600 to-indigo-700 text-white font-bold'
													: 'bg-linear-to-br from-brand-cyan/30 to-blue-600/30 text-brand-cyan border border-brand-cyan/30'
										"
									>
										<span> {{ getInitials(staff.full_name) }} </span>
									</div>

									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<span class="font-bold text-white truncate text-xs">
												{{ staff.full_name }}
											</span>
											<span
												v-if="currentStaff && currentStaff.id === staff.id"
												class="px-1.5 py-0.5 rounded text-[10px] bg-brand-red/10 border border-brand-red/30 text-brand-red font-medium"
											>
												Bạn
											</span>
										</div>
										<span
											class="text-[11px] text-brand-muted font-mono truncate block"
										>
											{{ staff.email }}
										</span>
									</div>
								</div>
							</td>

							<td class="py-3.5 px-4 space-y-1">
								<div class="flex items-center gap-1.5 text-brand-muted">
									<Mail :size="13" class="text-brand-muted/70 shrink-0" />
									<span class="text-[11px] truncate">{{ staff.email }}</span>
								</div>
								<div class="flex items-center gap-1.5 text-brand-muted">
									<Phone :size="13" class="text-brand-muted/70 shrink-0" />
									<span
										class="text-[11px] font-mono"
										:class="
											staff.phone ? 'text-brand-text' : 'text-brand-muted/50'
										"
									>
										{{ staff.phone || "--" }}
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center">
								<span
									v-if="staff.role_name === 'super_admin'"
									class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-sm"
								>
									Quản trị viên cao nhất
								</span>
								<span
									v-else-if="staff.role_name === 'admin'"
									class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-sm"
								>
									Quản trị viên
								</span>
								<span
									v-else
									class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/20 shadow-sm"
								>
									Nhân viên
								</span>
							</td>

							<td class="py-3.5 px-4 space-y-1">
								<div
									class="flex items-center gap-2 text-[11px] text-brand-muted"
								>
									<span>
										Giới tính:
										<b class="text-brand-text">
											{{
												staff.gender === "female"
													? "Nữ"
													: staff.gender === "male"
														? "Nam"
														: "--"
											}}
										</b>
									</span>
									<span class="text-brand-border">•</span>
									<span>
										NS:
										<b class="text-brand-text">
											{{ formatDate(staff.date_of_birth) }}
										</b>
									</span>
								</div>
								<div
									v-if="staff.address"
									class="flex items-center gap-1 text-[11px] text-brand-muted truncate max-w-xs"
									:title="staff.address"
								>
									<MapPin :size="12" class="text-brand-muted/70 shrink-0" />
									<span class="truncate">{{ staff.address }}</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center">
								<span
									v-if="Number(staff.status) === 1"
									class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
								>
									<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
									Hoạt động
								</span>
								<span
									v-else
									class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20"
								>
									<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
									Đã khóa
								</span>
							</td>

							<td class="py-3.5 px-4 text-brand-muted text-[11px] font-mono">
								{{ formatDate(staff.created_at) }}
							</td>

							<td class="py-3.5 px-4 text-right">
								<div class="flex items-center justify-end gap-1.5">
									<button
										type="button"
										@click="openEditModal(staff)"
										:disabled="!canEditStaff(staff)"
										:title="getEditTooltip(staff)"
										class="p-1.5 rounded-lg border border-brand-border text-brand-muted hover:text-brand-cyan hover:border-brand-cyan/40 hover:bg-brand-cyan/5 transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
									>
										<Pencil :size="14" />
									</button>

									<button
										v-if="Number(staff.status) === 1"
										type="button"
										@click="openLockModal(staff)"
										:disabled="!canLockStaff(staff)"
										:title="getLockTooltip(staff)"
										class="p-1.5 rounded-lg border border-brand-border text-brand-muted hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/5 transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
									>
										<Lock :size="14" />
									</button>

									<button
										v-else
										type="button"
										@click="openLockModal(staff)"
										:disabled="!canLockStaff(staff)"
										:title="getLockTooltip(staff)"
										class="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
									>
										<Unlock :size="14" />
									</button>
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="filteredStaffs.length > 0"
				class="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-brand-border bg-brand-card/50 text-xs"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text font-mono">
						{{
							Math.min(
								(currentPage - 1) * itemsPerPage + 1,
								filteredStaffs.length,
							)
						}}
					</b>
					-
					<b class="text-brand-text font-mono">
						{{ Math.min(currentPage * itemsPerPage, filteredStaffs.length) }}
					</b>
					trên tổng số
					<b class="text-brand-text font-mono">{{ filteredStaffs.length }}</b>
					nhân sự
				</span>

				<div class="flex items-center gap-1.5">
					<button
						type="button"
						@click="goToPage(currentPage - 1)"
						:disabled="currentPage === 1"
						class="p-2 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:bg-brand-border/40 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
					>
						<ChevronLeft :size="14" />
					</button>

					<div class="flex items-center gap-1">
						<button
							v-for="page in totalPages"
							:key="page"
							type="button"
							@click="goToPage(page)"
							class="w-8 h-8 rounded-xl font-mono font-bold text-xs transition-all cursor-pointer"
							:class="
								currentPage === page
									? 'bg-brand-red text-white shadow-md shadow-brand-red/30'
									: 'border border-brand-border text-brand-muted hover:text-white hover:bg-brand-border/40'
							"
						>
							{{ page }}
						</button>
					</div>

					<button
						type="button"
						@click="goToPage(currentPage + 1)"
						:disabled="currentPage === totalPages"
						class="p-2 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:bg-brand-border/40 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
					>
						<ChevronRight :size="14" />
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl relative my-8"
			>
				<div
					class="flex items-center justify-between p-5 border-b border-brand-border bg-brand-card/90"
				>
					<div class="flex items-center gap-2.5">
						<div
							class="w-8 h-8 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red"
						>
							<UserCog :size="18" />
						</div>
						<h2 class="text-base font-bold text-white font-display">
							{{
								isEditing
									? "Cập Nhật Thông Tin Nhân Viên"
									: "Thêm Nhân Viên Mới"
							}}
						</h2>
					</div>
					<button
						type="button"
						@click="closeModal"
						class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/50 transition-colors cursor-pointer"
					>
						<X :size="18" />
					</button>
				</div>

				<form @submit="onSubmit" class="p-5 space-y-4 text-xs">
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div class="space-y-1 sm:col-span-2">
							<label class="block font-semibold text-brand-text">
								Họ và tên <span class="text-brand-red">*</span>
							</label>
							<input
								v-model="full_name"
								type="text"
								placeholder="Ví dụ: Nguyễn Văn An"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none transition-colors"
								:class="
									nameError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p v-if="nameError" class="text-[11px] text-brand-red mt-1">
								{{ nameError }}
							</p>
						</div>

						<div class="space-y-1">
							<label class="block font-semibold text-brand-text">
								Email đăng nhập <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<input
									v-model="email"
									type="email"
									:disabled="isEditing"
									placeholder="nhanvien@gearzone.vn"
									class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
									:class="
										emailError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
							</div>
							<p v-if="emailError" class="text-[11px] text-brand-red mt-1">
								{{ emailError }}
							</p>
							<p v-if="isEditing" class="text-[10px] text-brand-muted mt-1">
								Email là tài khoản đăng nhập cố định, không thể thay đổi
							</p>
						</div>

						<div class="space-y-1">
							<label class="block font-semibold text-brand-text">
								Vai trò / Phân quyền <span class="text-brand-red">*</span>
							</label>
							<select
								v-model="role_id"
								:disabled="
									isEditing &&
									currentStaff &&
									currentStaff.id === currentStaffId
								"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
								:class="
									roleError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							>
								<option v-for="r in assignableRoles" :key="r.id" :value="r.id">
									{{
										r.name === "admin"
											? "Quản trị viên (admin)"
											: "Nhân viên (staff)"
									}}
								</option>
							</select>
							<p v-if="roleError" class="text-[11px] text-brand-red mt-1">
								{{ roleError }}
							</p>
							<p
								v-if="
									isEditing &&
									currentStaff &&
									currentStaff.id === currentStaffId
								"
								class="text-[10px] text-amber-400 mt-1"
							>
								Bạn không thể tự thay đổi vai trò của chính mình để tránh mất
								quyền quản trị
							</p>
							<p
								v-else-if="
									!isEditing &&
									currentStaff &&
									currentStaff.role_name === 'admin'
								"
								class="text-[10px] text-brand-muted mt-1"
							>
								Quản trị viên chỉ có quyền cấp tài khoản Nhân viên (staff)
							</p>
						</div>

						<div class="space-y-1 sm:col-span-2">
							<div class="flex items-center justify-between">
								<label class="block font-semibold text-brand-text">
									{{ isEditing ? "Đổi mật khẩu mới" : "Mật khẩu" }}
									<span v-if="!isEditing" class="text-brand-red">*</span>
								</label>
								<span v-if="isEditing" class="text-[10px] text-brand-muted">
									(Để trống nếu giữ nguyên mật khẩu cũ)
								</span>
							</div>
							<div class="relative">
								<input
									v-model="password"
									:type="showPassword ? 'text' : 'password'"
									:placeholder="
										isEditing
											? 'Nhập mật khẩu mới nếu muốn thay đổi...'
											: 'Tối thiểu 6 ký tự'
									"
									class="w-full bg-[#0b0f19] border rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-brand-text focus:outline-none transition-colors"
									:class="
										passwordError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<button
									type="button"
									@click="showPassword = !showPassword"
									class="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer"
								>
									<EyeOff v-if="showPassword" :size="16" />
									<Eye v-else :size="16" />
								</button>
							</div>
							<p v-if="passwordError" class="text-[11px] text-brand-red mt-1">
								{{ passwordError }}
							</p>
						</div>

						<div class="space-y-1">
							<label class="block font-semibold text-brand-text">
								Số điện thoại
							</label>
							<input
								v-model="phone"
								type="text"
								placeholder="0912345678"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none transition-colors"
								:class="
									phoneError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p v-if="phoneError" class="text-[11px] text-brand-red mt-1">
								{{ phoneError }}
							</p>
						</div>

						<div class="space-y-1">
							<label class="block font-semibold text-brand-text">
								Giới tính
							</label>
							<select
								v-model="gender"
								class="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:border-brand-red transition-colors"
							>
								<option value="male">Nam</option>
								<option value="female">Nữ</option>
							</select>
						</div>

						<div class="space-y-1">
							<label class="block font-semibold text-brand-text">
								Ngày sinh
							</label>
							<input
								v-model="date_of_birth"
								type="date"
								:max="maxBirthDate"
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none transition-colors"
								:class="
									dobError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p v-if="dobError" class="text-[11px] text-brand-red mt-1">
								{{ dobError }}
							</p>
						</div>

						<div class="space-y-1">
							<label class="block font-semibold text-brand-text">
								Trạng thái tài khoản
							</label>
							<select
								v-model="status"
								:disabled="
									isEditing &&
									currentStaff &&
									currentStaff.id === currentStaffId
								"
								class="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:border-brand-red transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
							>
								<option :value="1">Đang hoạt động</option>
								<option :value="0">Đã khóa tài khoản</option>
							</select>
							<p
								v-if="
									isEditing &&
									currentStaff &&
									currentStaff.id === currentStaffId
								"
								class="text-[10px] text-amber-400 mt-1"
							>
								Bạn không thể tự khóa tài khoản của chính mình
							</p>
						</div>

						<div class="space-y-1 sm:col-span-2">
							<label class="block font-semibold text-brand-text">
								Địa chỉ liên hệ
							</label>
							<input
								v-model="address"
								type="text"
								placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố..."
								class="w-full bg-[#0b0f19] border border-brand-border rounded-xl px-3.5 py-2.5 text-xs text-brand-text focus:outline-none focus:border-brand-red transition-colors"
							/>
							<p v-if="addressError" class="text-[11px] text-brand-red mt-1">
								{{ addressError }}
							</p>
						</div>
					</div>

					<div
						class="pt-4 border-t border-brand-border flex items-center justify-end gap-2.5"
					>
						<button
							type="button"
							@click="closeModal"
							class="px-4 py-2.5 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:bg-brand-border/40 font-medium transition-colors cursor-pointer"
						>
							Hủy bỏ
						</button>

						<button
							type="submit"
							:disabled="isSubmitting"
							class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-red-600 text-white font-bold transition-all cursor-pointer shadow-lg shadow-brand-red/20 disabled:opacity-50 active:scale-95"
						>
							<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
							<span>
								{{
									isSubmitting
										? "Đang lưu..."
										: isEditing
											? "Cập Nhật Nhân Viên"
											: "Tạo Tài Khoản"
								}}
							</span>
						</button>
					</div>
				</form>
			</div>
		</div>

		<div
			v-if="isLockModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4"
			>
				<div class="flex items-start gap-3.5">
					<div
						class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
						:class="
							Number(staffToLock?.status) === 1
								? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
								: 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
						"
					>
						<AlertTriangle
							v-if="Number(staffToLock?.status) === 1"
							:size="20"
						/>
						<Unlock v-else :size="20" />
					</div>

					<div>
						<h3 class="text-base font-bold text-white">
							{{
								Number(staffToLock?.status) === 1
									? "Xác Nhận Khóa Tài Khoản"
									: "Xác Nhận Mở Khóa Tài Khoản"
							}}
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							{{
								Number(staffToLock?.status) === 1
									? `Bạn có chắc chắn muốn khóa tài khoản của nhân viên "${staffToLock?.full_name}" không? Khi bị khóa, nhân viên này sẽ không thể đăng nhập vào hệ thống.`
									: `Bạn có chắc chắn muốn kích hoạt lại tài khoản cho nhân viên "${staffToLock?.full_name}" không?`
							}}
						</p>
					</div>
				</div>

				<div class="pt-2 flex items-center justify-end gap-2.5 text-xs">
					<button
						type="button"
						@click="closeLockModal"
						class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:bg-brand-border/40 transition-colors font-medium cursor-pointer"
					>
						Hủy bỏ
					</button>

					<button
						type="button"
						@click="confirmToggleLock"
						:disabled="isLocking"
						class="flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold transition-colors cursor-pointer disabled:opacity-50"
						:class="
							Number(staffToLock?.status) === 1
								? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20'
								: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20'
						"
					>
						<Loader2 v-if="isLocking" class="animate-spin" :size="14" />
						<span>
							{{
								isLocking
									? "Đang xử lý..."
									: Number(staffToLock?.status) === 1
										? "Khóa Tài Khoản"
										: "Mở Khóa Tài Khoản"
							}}
						</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
