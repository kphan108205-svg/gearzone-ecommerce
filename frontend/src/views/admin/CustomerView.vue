<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useToastStore } from "../../stores/toast";
import api from "../../services/api";
import {
	Users,
	User,
	Mail,
	Phone,
	MapPin,
	ShoppingBag,
	Lock,
	Unlock,
	Search,
	Eye,
	X,
	ChevronLeft,
	ChevronRight,
	AlertTriangle,
	Loader2,
} from "@lucide/vue";

const toast = useToastStore();

// ====================================================

const customers = ref([]);
const isLoading = ref(false);

const searchQuery = ref("");
const statusFilter = ref("all");
const providerFilter = ref("all");

const currentPage = ref(1);
const itemsPerPage = ref(10);

// ====================================================

const filteredCustomers = computed(() => {
	const query = searchQuery.value.trim().toLowerCase();

	return customers.value.filter((user) => {
		const matchSearch =
			!query ||
			(user.name && user.name.toLowerCase().includes(query)) ||
			(user.email && user.email.toLowerCase().includes(query)) ||
			(user.phone && user.phone.toLowerCase().includes(query));

		const matchStatus =
			statusFilter.value === "all" ||
			String(user.status) === statusFilter.value;

		const matchProvider =
			providerFilter.value === "all" || user.provider === providerFilter.value;

		return matchSearch && matchStatus && matchProvider;
	});
});

const totalPages = computed(() => {
	return Math.ceil(filteredCustomers.value.length / itemsPerPage.value) || 1;
});

const paginatedCustomers = computed(() => {
	const start = (currentPage.value - 1) * itemsPerPage.value;
	return filteredCustomers.value.slice(start, start + itemsPerPage.value);
});

const totalCustomers = computed(() => customers.value.length);
const activeCount = computed(
	() => customers.value.filter((c) => Number(c.status) === 1).length,
);
const lockedCount = computed(
	() => customers.value.filter((c) => Number(c.status) === 0).length,
);
const googleCount = computed(
	() => customers.value.filter((c) => c.provider === "google").length,
);

watch([searchQuery, statusFilter, providerFilter], () => {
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

const fetchCustomers = async () => {
	isLoading.value = true;

	try {
		const res = await api.get("/users");
		customers.value = res.data?.users || [];
	} catch (error) {
		toast.error(error.message || "Không thể tải danh sách khách hàng!");
	} finally {
		isLoading.value = false;
	}
};

// ====================================================

const isDetailModalOpen = ref(false);
const selectedCustomer = ref(null);
const isLoadingDetail = ref(false);

const openDetailModal = async (customer) => {
	isDetailModalOpen.value = true;
	isLoadingDetail.value = true;
	selectedCustomer.value = null;

	try {
		const res = await api.get(`/users/${customer.id}`);
		selectedCustomer.value = res.data?.user || customer;
	} catch (error) {
		toast.error(error.message || "Không thể tải chi tiết khách hàng!");
		selectedCustomer.value = customer;
	} finally {
		isLoadingDetail.value = false;
	}
};

const closeDetailModal = () => {
	isDetailModalOpen.value = false;
	selectedCustomer.value = null;
};

// ====================================================

const isLockModalOpen = ref(false);
const customerToToggle = ref(null);
const isLocking = ref(false);

const openLockModal = (customer) => {
	customerToToggle.value = customer;
	isLockModalOpen.value = true;
};

const closeLockModal = () => {
	isLockModalOpen.value = false;
	customerToToggle.value = null;
};

const confirmToggleLock = async () => {
	if (!customerToToggle.value) return;

	isLocking.value = true;
	try {
		const targetStatus = Number(customerToToggle.value.status) === 1 ? 0 : 1;
		const res = await api.patch(`/users/${customerToToggle.value.id}/status`, {
			status: targetStatus,
		});

		toast.success(res.message);
		closeLockModal();
		await fetchCustomers();

		if (
			selectedCustomer.value &&
			selectedCustomer.value.id === customerToToggle.value.id
		) {
			selectedCustomer.value.status = targetStatus;
		}
	} catch (error) {
		toast.error(error.message || "Thao tác không thành công!");
	} finally {
		isLocking.value = false;
	}
};

// ====================================================

const formatPrice = (value) => {
	if (!value && value !== 0) return "0 ₫";
	return new Intl.NumberFormat("vi-VN", {
		style: "currency",
		currency: "VND",
	}).format(Number(value));
};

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
	if (!name) return "KH";
	const words = name.trim().split(" ");
	if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
	return (words[0][0] + words[words.length - 1][0]).toUpperCase();
};

const getOrderStatusClass = (status) => {
	switch (status) {
		case "delivered":
			return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
		case "shipping":
			return "bg-blue-500/10 text-blue-400 border-blue-500/30";
		case "processing":
			return "bg-amber-500/10 text-amber-400 border-amber-500/30";
		case "cancelled":
			return "bg-rose-500/10 text-rose-400 border-rose-500/30";
		default:
			return "bg-purple-500/10 text-purple-400 border-purple-500/30";
	}
};

const getOrderStatusText = (status) => {
	switch (status) {
		case "delivered":
			return "Giao thành công";
		case "shipping":
			return "Đang giao";
		case "processing":
			return "Đang xử lý";
		case "cancelled":
			return "Đã hủy";
		case "pending":
			return "Chờ xác nhận";
		default:
			return status;
	}
};

onMounted(() => {
	fetchCustomers();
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
					<Users class="text-brand-red" :size="24" />
					Quản Lý Khách Hàng
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Theo dõi danh sách khách hàng, lịch sử chi tiêu mua sắm, sổ địa chỉ và
					quản lý trạng thái tài khoản
				</p>
			</div>
		</div>

		<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Tổng khách hàng
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-brand-text">
						{{ totalCustomers }}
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
					Đang hoạt động
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-emerald-400">
						{{ activeCount }}
					</span>
					<span class="text-[10px] text-emerald-400/80">bình thường</span>
				</div>
			</div>

			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Đã bị khóa
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-rose-400">
						{{ lockedCount }}
					</span>
					<span class="text-[10px] text-rose-400/80">tạm ngừng</span>
				</div>
			</div>

			<div
				class="bg-brand-card border border-brand-border rounded-2xl p-4.5 space-y-2 shadow-sm"
			>
				<span
					class="text-[11px] font-semibold text-brand-muted uppercase tracking-wider block"
				>
					Google OAuth
				</span>
				<div class="flex items-baseline justify-between">
					<span class="text-2xl font-black font-display text-amber-400">
						{{ googleCount }}
					</span>
					<span class="text-[10px] text-amber-400/80">liên kết Google</span>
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
					placeholder="Tìm khách hàng theo tên, email hoặc số điện thoại..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<select
					v-model="statusFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red cursor-pointer"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="1">Đang hoạt động</option>
					<option value="0">Đã khóa</option>
				</select>

				<select
					v-model="providerFilter"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red cursor-pointer"
				>
					<option value="all">Tất cả hình thức đăng ký</option>
					<option value="local">GearZone ID</option>
					<option value="google">Google OAuth</option>
				</select>

				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium shrink-0"
				>
					Kết quả: <b class="text-brand-text">{{ filteredCustomers.length }}</b>
				</span>
			</div>
		</div>

		<div
			class="bg-brand-card rounded-2xl border border-brand-border overflow-hidden shadow-xl"
		>
			<div
				v-if="isLoading"
				class="p-12 flex flex-col items-center justify-center gap-3"
			>
				<Loader2 class="animate-spin text-brand-cyan" :size="32" />
				<span class="text-xs text-brand-muted">
					Đang tải danh sách khách hàng...
				</span>
			</div>

			<div
				v-else-if="filteredCustomers.length === 0"
				class="p-12 text-center text-brand-muted space-y-2"
			>
				<Users :size="40" class="mx-auto text-brand-muted/40 stroke-1" />
				<p class="text-xs">Không tìm thấy khách hàng nào phù hợp với bộ lọc</p>
			</div>

			<div v-else class="overflow-x-auto">
				<table class="w-full text-left border-collapse text-xs">
					<thead>
						<tr
							class="border-b border-brand-border/80 bg-brand-card text-[11px] text-brand-muted uppercase tracking-wider font-semibold"
						>
							<th class="py-3.5 px-4">Khách hàng</th>
							<th class="py-3.5 px-4">Liên hệ</th>
							<th class="py-3.5 px-4">Thông tin cá nhân</th>
							<th class="py-3.5 px-4 text-center">Đơn hàng</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
							<th class="py-3.5 px-4">Ngày đăng ký</th>
							<th class="py-3.5 px-4 text-right">Thao tác</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/40">
						<tr
							v-for="customer in paginatedCustomers"
							:key="customer.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3.5 px-4">
								<div class="flex items-center gap-3">
									<div
										class="w-9 h-9 rounded-xl bg-linear-to-br from-brand-cyan/20 to-blue-600/30 border border-brand-cyan/30 flex items-center justify-center font-bold text-xs text-brand-cyan font-mono shrink-0 shadow-sm"
									>
										{{ getInitials(customer.name) }}
									</div>
									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<span class="font-bold text-white truncate text-xs">
												{{ customer.name }}
											</span>
											<span
												v-if="customer.provider === 'google'"
												class="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 border border-amber-500/30 text-amber-400 font-medium shrink-0"
												title="Đăng ký bằng Google OAuth"
											>
												Google
											</span>
											<span
												v-else
												class="px-1.5 py-0.5 rounded text-[10px] bg-brand-cyan/10 border border-brand-cyan/30 text-brand-cyan font-medium shrink-0"
												title="Tài khoản nội bộ GearZone"
											>
												GearZone
											</span>
										</div>
										<span
											class="text-[11px] text-brand-muted font-mono truncate block mt-0.5"
										>
											#KH-{{ String(customer.id).padStart(4, "0") }}
										</span>
									</div>
								</div>
							</td>

							<td class="py-3.5 px-4 space-y-1">
								<div class="flex items-center gap-1.5 text-brand-muted">
									<Mail :size="13" class="text-brand-muted/70 shrink-0" />
									<span class="text-[11px] truncate">{{ customer.email }}</span>
								</div>
								<div class="flex items-center gap-1.5 text-brand-muted">
									<Phone :size="13" class="text-brand-muted/70 shrink-0" />
									<span class="text-[11px] font-mono">
										{{ customer.phone || "--" }}
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 space-y-1">
								<div class="text-[11px] text-brand-muted">
									Giới tính:
									<b class="text-brand-muted">
										{{
											customer.gender === "female"
												? "Nữ"
												: customer.gender === "male"
													? "Nam"
													: "--"
										}}
									</b>
								</div>
								<div class="text-[11px] text-brand-muted">
									Ngày sinh:
									<b class="text-brand-muted font-mono">
										{{ formatDate(customer.birthday) }}
									</b>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center space-y-1">
								<div>
									<span
										class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20"
									>
										{{ customer.total_orders || 0 }} đơn
									</span>
								</div>
							</td>

							<td class="py-3.5 px-4 text-center">
								<span
									v-if="Number(customer.status) === 1"
									class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
								>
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
								{{ formatDate(customer.created_at) }}
							</td>

							<td class="py-3.5 px-4 text-right">
								<div class="flex items-center justify-end gap-1.5">
									<button
										type="button"
										@click="openDetailModal(customer)"
										title="Xem chi tiết hồ sơ & lịch sử đơn hàng"
										class="p-1.5 rounded-lg border border-brand-border text-brand-muted hover:text-brand-cyan hover:border-brand-cyan/40 hover:bg-brand-cyan/5 transition-colors cursor-pointer"
									>
										<Eye :size="14" />
									</button>

									<button
										v-if="Number(customer.status) === 1"
										type="button"
										@click="openLockModal(customer)"
										title="Khóa tài khoản khách hàng"
										class="p-1.5 rounded-lg border border-brand-border text-brand-muted hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/5 transition-colors cursor-pointer"
									>
										<Lock :size="14" />
									</button>
									<button
										v-else
										type="button"
										@click="openLockModal(customer)"
										title="Mở khóa tài khoản khách hàng"
										class="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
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
				v-if="filteredCustomers.length > 0"
				class="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-brand-border bg-brand-card/50 text-xs"
			>
				<span class="text-brand-muted">
					Hiển thị
					<b class="text-brand-text font-mono">
						{{
							Math.min(
								(currentPage - 1) * itemsPerPage + 1,
								filteredCustomers.length,
							)
						}}
					</b>
					-
					<b class="text-brand-text font-mono">
						{{ Math.min(currentPage * itemsPerPage, filteredCustomers.length) }}
					</b>
					trên tổng số
					<b class="text-brand-text font-mono">
						{{ filteredCustomers.length }}
					</b>
					khách hàng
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
			v-if="isDetailModalOpen"
			class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
		>
			<div
				class="bg-brand-card border border-brand-border rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl relative my-8"
			>
				<div
					class="flex items-center justify-between p-5 border-b border-brand-border bg-brand-card/90"
				>
					<div class="flex items-center gap-2.5">
						<div
							class="w-9 h-9 rounded-lg bg-brand-cyan/10 border border-brand-cyan/20 flex items-center justify-center text-brand-cyan"
						>
							<User :size="18" />
						</div>
						<div>
							<h2 class="text-base font-bold text-white font-display">
								Hồ Sơ Khách Hàng
							</h2>
							<p class="text-[11px] text-brand-muted">
								Thông tin chi tiết, địa chỉ giao hàng và lịch sử đơn hàng
							</p>
						</div>
					</div>
					<button
						type="button"
						@click="closeDetailModal"
						class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/50 transition-colors cursor-pointer"
					>
						<X :size="18" />
					</button>
				</div>

				<div v-if="isLoadingDetail" class="p-12 text-center">
					<Loader2 class="animate-spin text-brand-cyan mx-auto" :size="32" />
					<p class="text-xs text-brand-muted mt-2">
						Đang tải thông tin khách hàng...
					</p>
				</div>

				<div
					v-else-if="selectedCustomer"
					class="p-6 space-y-6 text-xs max-h-[75vh] overflow-y-auto"
				>
					<div
						class="bg-[#0b0f19] border border-brand-border rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
					>
						<div class="flex items-center gap-3.5">
							<div
								class="w-12 h-12 rounded-xl bg-linear-to-br from-brand-cyan/30 to-blue-600/40 border border-brand-cyan/40 flex items-center justify-center font-bold text-sm text-brand-cyan font-mono shrink-0 shadow-md"
							>
								{{ getInitials(selectedCustomer.name) }}
							</div>
							<div>
								<div class="flex items-center gap-2">
									<h3 class="text-sm font-bold text-white">
										{{ selectedCustomer.name }}
									</h3>
									<span
										v-if="Number(selectedCustomer.status) === 1"
										class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
									>
										Đang hoạt động
									</span>
									<span
										v-else
										class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20"
									>
										Đã khóa
									</span>
								</div>
								<div
									class="flex flex-wrap items-center gap-3 text-brand-muted text-[11px] mt-1"
								>
									<span class="flex items-center gap-1 font-mono">
										<Mail :size="12" /> {{ selectedCustomer.email }}
									</span>
									<span class="flex items-center gap-1 font-mono">
										<Phone :size="12" />
										{{ selectedCustomer.phone || "Chưa có SĐT" }}
									</span>
								</div>
							</div>
						</div>

						<div class="text-left sm:text-right text-[11px] text-brand-muted">
							<div>
								Hình thức:
								<b class="text-brand-text">
									{{
										selectedCustomer.provider === "google"
											? "Google OAuth"
											: "GearZone ID"
									}}
								</b>
							</div>
							<div>
								Đăng ký ngày:
								<b class="text-brand-text font-mono">
									{{ formatDate(selectedCustomer.created_at) }}
								</b>
							</div>
						</div>
					</div>

					<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
						<div class="bg-[#0b0f19] border border-brand-border rounded-xl p-3">
							<span class="text-[10px] text-brand-muted block">
								Tổng đơn hàng
							</span>
							<b class="text-base text-white font-mono block mt-1">
								{{ selectedCustomer.stats?.total_orders || 0 }}
							</b>
						</div>
						<div class="bg-[#0b0f19] border border-brand-border rounded-xl p-3">
							<span class="text-[10px] text-brand-muted block">
								Giao thành công
							</span>
							<b class="text-base text-emerald-400 font-mono block mt-1">
								{{ selectedCustomer.stats?.delivered_orders || 0 }}
							</b>
						</div>
						<div class="bg-[#0b0f19] border border-brand-border rounded-xl p-3">
							<span class="text-[10px] text-brand-muted block">Đơn đã hủy</span>
							<b class="text-base text-rose-400 font-mono block mt-1">
								{{ selectedCustomer.stats?.cancelled_orders || 0 }}
							</b>
						</div>
						<div class="bg-[#0b0f19] border border-brand-border rounded-xl p-3">
							<span class="text-[10px] text-brand-muted block">
								Tổng tiền chi tiêu
							</span>
							<b class="text-base text-amber-400 font-mono block mt-1">
								{{ formatPrice(selectedCustomer.stats?.total_spent || 0) }}
							</b>
						</div>
					</div>

					<div class="space-y-2.5">
						<div class="flex items-center gap-2 text-white font-semibold">
							<MapPin :size="15" class="text-brand-cyan" />
							<span>Sổ Địa Chỉ Giao Hàng</span>
							<span class="text-[11px] text-brand-muted font-normal">
								({{ selectedCustomer.addresses?.length || 0 }} địa chỉ)
							</span>
						</div>

						<div
							v-if="
								!selectedCustomer.addresses ||
								selectedCustomer.addresses.length === 0
							"
							class="p-4 bg-[#0b0f19] border border-brand-border rounded-xl text-center text-brand-muted text-[11px]"
						>
							Khách hàng chưa lưu địa chỉ nhận hàng nào
						</div>

						<div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
							<div
								v-for="addr in selectedCustomer.addresses"
								:key="addr.id"
								class="p-3 bg-[#0b0f19] border rounded-xl relative space-y-1.5"
								:class="
									addr.is_default
										? 'border-brand-cyan/40 bg-brand-cyan/5'
										: 'border-brand-border'
								"
							>
								<div class="flex items-center justify-between">
									<span class="font-bold text-white text-xs">
										{{ addr.recipient_name }}
									</span>
									<span
										v-if="addr.is_default"
										class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30"
									>
										Mặc định
									</span>
								</div>
								<div class="text-[11px] text-brand-muted font-mono">
									{{ addr.phone }}
								</div>
								<div class="text-[11px] text-brand-text leading-relaxed">
									{{ addr.address_detail }}
								</div>
							</div>
						</div>
					</div>

					<div class="space-y-2.5">
						<div class="flex items-center gap-2 text-white font-semibold">
							<ShoppingBag :size="15" class="text-amber-400" />
							<span>Đơn Hàng Gần Đây</span>
						</div>

						<div
							v-if="
								!selectedCustomer.recent_orders ||
								selectedCustomer.recent_orders.length === 0
							"
							class="p-4 bg-[#0b0f19] border border-brand-border rounded-xl text-center text-brand-muted text-[11px]"
						>
							Khách hàng chưa có lịch sử đặt hàng nào
						</div>

						<div
							v-else
							class="border border-brand-border rounded-xl overflow-hidden bg-[#0b0f19]"
						>
							<table class="w-full text-left text-[11px]">
								<thead>
									<tr
										class="border-b border-brand-border bg-brand-card/50 text-brand-muted uppercase text-[10px]"
									>
										<th class="py-2.5 px-3">Mã đơn</th>
										<th class="py-2.5 px-3">Ngày đặt</th>
										<th class="py-2.5 px-3">Địa chỉ nhận</th>
										<th class="py-2.5 px-3 text-right">Tổng tiền</th>
										<th class="py-2.5 px-3 text-center">Trạng thái</th>
									</tr>
								</thead>
								<tbody class="divide-y divide-brand-border/40 font-mono">
									<tr
										v-for="order in selectedCustomer.recent_orders"
										:key="order.id"
									>
										<td class="py-2.5 px-3 font-bold text-white">
											#DH-{{ String(order.id).padStart(4, "0") }}
										</td>
										<td class="py-2.5 px-3 text-brand-muted">
											{{ formatDate(order.order_date) }}
										</td>
										<td
											class="py-2.5 px-3 text-brand-muted truncate max-w-xs font-sans"
										>
											{{ order.shipping_address }}
										</td>
										<td
											class="py-2.5 px-3 text-right font-bold text-brand-text"
										>
											{{ formatPrice(order.total_amount) }}
										</td>
										<td class="py-2.5 px-3 text-center">
											<span
												class="inline-block px-2 py-0.5 rounded text-[10px] font-semibold border font-sans"
												:class="getOrderStatusClass(order.status)"
											>
												{{ getOrderStatusText(order.status) }}
											</span>
										</td>
									</tr>
								</tbody>
							</table>
						</div>
					</div>
				</div>

				<div
					class="p-4 border-t border-brand-border flex items-center justify-end bg-brand-card/90"
				>
					<button
						type="button"
						@click="closeDetailModal"
						class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-white hover:bg-brand-border/40 font-medium transition-colors cursor-pointer text-xs"
					>
						Đóng
					</button>
				</div>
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
							Number(customerToToggle?.status) === 1
								? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
								: 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
						"
					>
						<AlertTriangle
							v-if="Number(customerToToggle?.status) === 1"
							:size="20"
						/>
						<Unlock v-else :size="20" />
					</div>

					<div>
						<h3 class="text-base font-bold text-white font-display">
							{{
								Number(customerToToggle?.status) === 1
									? "Xác Nhận Khóa Tài Khoản"
									: "Xác Nhận Mở Khóa Tài Khoản"
							}}
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							{{
								Number(customerToToggle?.status) === 1
									? `Bạn có chắc chắn muốn khóa tài khoản của khách hàng "${customerToToggle?.name}" không? Khi bị khóa, khách hàng này sẽ không thể đăng nhập hoặc đặt hàng.`
									: `Bạn có chắc chắn muốn mở khóa lại tài khoản cho khách hàng "${customerToToggle?.name}" không?`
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
							Number(customerToToggle?.status) === 1
								? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20'
								: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20'
						"
					>
						<Loader2 v-if="isLocking" class="animate-spin" :size="14" />
						<span>
							{{
								isLocking
									? "Đang xử lý..."
									: Number(customerToToggle?.status) === 1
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
