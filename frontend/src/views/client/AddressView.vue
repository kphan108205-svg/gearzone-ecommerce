<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useAuthStore } from "../../stores/auth.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	MapPin,
	MapPinOff,
	Plus,
	Edit2,
	Trash2,
	Phone,
	User,
	CheckCircle2,
	X,
	Loader2,
	AlertTriangle,
} from "@lucide/vue";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToastStore();

const addresses = ref([]);
const isLoading = ref(true);
const isActionLoading = ref(null);
const isModalOpen = ref(false);
const editingAddress = ref(null);
const deletingAddress = ref(null);
const isDeletingLoading = ref(false);
const isSubmitting = ref(false);

// ====================================================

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

	is_default: yup.boolean(),
});

const { handleSubmit, resetForm, setValues } = useForm({
	validationSchema: addressSchema,
	initialValues: {
		recipient_name: "",
		phone: "",
		address_detail: "",
		is_default: false,
	},
});

const { value: recipient_name, errorMessage: recipientNameError } =
	useField("recipient_name");
const { value: phone, errorMessage: phoneError } = useField("phone");
const { value: address_detail, errorMessage: addressDetailError } =
	useField("address_detail");
const { value: is_default } = useField("is_default");

// ====================================================

const fetchAddresses = async () => {
	isLoading.value = true;

	try {
		const res = await api.get("/addresses");
		addresses.value = res.data?.addresses || [];
	} catch (error) {
		toast.error(error.message || "Không thể tải danh sách địa chỉ!");
	} finally {
		isLoading.value = false;
	}
};

onMounted(() => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để quản lý sổ địa chỉ!");
		router.push({ path: "/login", query: { redirect: "/profile/addresses" } });
		return;
	}
	fetchAddresses();
});

// ====================================================

const openAddModal = () => {
	editingAddress.value = null;
	resetForm({
		values: {
			recipient_name: authStore.user?.name || "",
			phone: authStore.user?.phone || "",
			address_detail: "",
			is_default: addresses.value.length === 0,
		},
	});
	isModalOpen.value = true;
};

const openEditModal = (addr) => {
	editingAddress.value = addr;
	setValues({
		recipient_name: addr.recipient_name,
		phone: addr.phone,
		address_detail: addr.address_detail,
		is_default: addr.is_default === 1,
	});
	isModalOpen.value = true;
};

const closeModal = () => {
	isModalOpen.value = false;
	editingAddress.value = null;
	resetForm();
};

const onSubmit = handleSubmit(async (values) => {
	isSubmitting.value = true;
	try {
		const payload = {
			recipient_name: values.recipient_name.trim(),
			phone: values.phone.trim(),
			address_detail: values.address_detail.trim(),
		};

		if (editingAddress.value) {
			const res = await api.put(
				`/addresses/${editingAddress.value.id}`,
				payload,
			);
			toast.success(res.message || "Cập nhật địa chỉ thành công!");

			if (values.is_default && !editingAddress.value.is_default) {
				await api.patch(`/addresses/${editingAddress.value.id}/default`);
			}
		} else {
			payload.is_default = values.is_default ? 1 : 0;
			const res = await api.post("/addresses", payload);
			toast.success(res.message || "Thêm địa chỉ mới thành công!");
		}

		closeModal();
		await fetchAddresses();
	} catch (error) {
		toast.error(error.message || "Thao tác không thành công!");
	} finally {
		isSubmitting.value = false;
	}
});

// ====================================================

const handleSetDefault = async (id) => {
	isActionLoading.value = id;
	try {
		const res = await api.patch(`/addresses/${id}/default`);
		toast.success(res.message || "Đã đặt làm địa chỉ mặc định!");
		await fetchAddresses();
	} catch (error) {
		toast.error(error.message || "Không thể đặt địa chỉ mặc định!");
	} finally {
		isActionLoading.value = null;
	}
};

const confirmDelete = (addr) => {
	deletingAddress.value = addr;
};

const handleDelete = async () => {
	if (!deletingAddress.value) return;
	isDeletingLoading.value = true;
	try {
		const res = await api.delete(`/addresses/${deletingAddress.value.id}`);
		toast.success(res.message || "Đã xóa địa chỉ thành công!");
		deletingAddress.value = null;
		await fetchAddresses();
	} catch (error) {
		toast.error(error.message || "Không thể xóa địa chỉ!");
	} finally {
		isDeletingLoading.value = false;
	}
};
</script>

<template>
	<div class="max-w-5xl mx-auto space-y-6">
		<div
			class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-brand-border/60"
		>
			<div class="flex items-center gap-3">
				<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0"></div>
				<div>
					<h1
						class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider"
					>
						SỔ ĐỊA CHỈ NHẬN HÀNG
					</h1>
					<p class="text-xs text-brand-muted mt-0.5">
						Quản lý danh sách địa chỉ nhận hàng để thanh toán nhanh chóng hơn
					</p>
				</div>
			</div>

			<button
				type="button"
				@click="openAddModal"
				class="py-2.5 px-4 rounded-xl bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-brand-red/20 transition-all transform hover:-translate-y-0.5 cursor-pointer shrink-0"
			>
				<Plus :size="16" />
				<span>Thêm địa chỉ mới</span>
			</button>
		</div>

		<div
			v-if="isLoading"
			class="p-12 text-center rounded-2xl bg-brand-card border border-brand-border"
		>
			<Loader2 class="animate-spin text-brand-red mx-auto mb-3" :size="32" />
			<p class="text-xs text-brand-muted">Đang tải danh sách địa chỉ...</p>
		</div>

		<div
			v-else-if="addresses.length === 0"
			class="p-12 text-center rounded-2xl bg-brand-card border border-brand-border space-y-3"
		>
			<div
				class="w-16 h-16 rounded-2xl bg-brand-red/10 border border-brand-red/20 text-brand-red flex items-center justify-center mx-auto"
			>
				<MapPinOff :size="28" />
			</div>
			<div class="space-y-1">
				<h3
					class="text-base font-bold font-display uppercase tracking-wider text-brand-text"
				>
					Chưa có địa chỉ nhận hàng
				</h3>
				<p class="text-xs text-brand-muted max-w-md mx-auto">
					Thêm địa chỉ giao hàng để tiết kiệm thời gian khi đặt hàng các sản
					phẩm gaming gear yêu thích.
				</p>
			</div>
		</div>

		<div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
			<div
				v-for="addr in addresses"
				:key="addr.id"
				class="p-5 rounded-2xl bg-brand-card border transition-all relative flex flex-col justify-between group"
				:class="
					addr.is_default
						? 'border-brand-red/70 shadow-lg shadow-brand-red/5'
						: 'border-brand-border hover:border-brand-muted/50'
				"
			>
				<div class="space-y-3">
					<div class="flex items-start justify-between gap-3">
						<div class="flex items-center gap-2">
							<div
								class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
								:class="
									addr.is_default
										? 'bg-brand-red/15 text-brand-red'
										: 'bg-brand-border/60 text-brand-muted'
								"
							>
								<User :size="16" />
							</div>
							<div>
								<h3 class="text-sm font-bold text-brand-text leading-tight">
									{{ addr.recipient_name }}
								</h3>
								<div
									class="flex items-center gap-1.5 text-xs text-brand-muted mt-0.5"
								>
									<Phone :size="12" />
									<span class="font-mono text-brand-text">
										{{ addr.phone }}
									</span>
								</div>
							</div>
						</div>

						<span
							v-if="addr.is_default"
							class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-red/15 text-brand-red border border-brand-red/30 flex items-center gap-1 shrink-0"
						>
							<CheckCircle2 :size="12" />
							<span>Mặc định</span>
						</span>
					</div>

					<div
						class="flex items-start gap-2 pt-1 text-xs text-brand-muted leading-relaxed"
					>
						<MapPin :size="15" class="text-brand-muted/70 shrink-0 mt-0.5" />
						<p class="text-brand-text/90">
							{{ addr.address_detail }}
						</p>
					</div>
				</div>

				<div
					class="pt-4 mt-4 border-t border-brand-border/60 flex items-center justify-between gap-2 text-xs"
				>
					<div>
						<button
							v-if="!addr.is_default"
							type="button"
							@click="handleSetDefault(addr.id)"
							:disabled="isActionLoading === addr.id"
							class="text-[11px] font-semibold text-brand-cyan hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
						>
							<Loader2
								v-if="isActionLoading === addr.id"
								class="animate-spin"
								:size="12"
							/>
							<span>Thiết lập mặc định</span>
						</button>
					</div>

					<div class="flex items-center gap-2">
						<button
							type="button"
							@click="openEditModal(addr)"
							class="p-2 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-text hover:text-brand-cyan transition-colors cursor-pointer"
							title="Chỉnh sửa địa chỉ"
						>
							<Edit2 :size="14" />
						</button>

						<button
							type="button"
							@click="confirmDelete(addr)"
							class="p-2 rounded-lg bg-brand-border/40 hover:bg-brand-red/15 text-brand-text hover:text-brand-red transition-colors cursor-pointer"
							title="Xóa địa chỉ"
						>
							<Trash2 :size="14" />
						</button>
					</div>
				</div>
			</div>
		</div>

		<div
			v-if="isModalOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
			@click.self="closeModal"
		>
			<div
				class="w-full max-w-lg rounded-2xl bg-brand-card border border-brand-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
			>
				<div
					class="px-6 py-4 border-b border-brand-border flex items-center justify-between bg-brand-bg/50"
				>
					<div class="flex items-center gap-2.5">
						<div
							class="w-8 h-8 rounded-xl bg-brand-red/15 text-brand-red flex items-center justify-center"
						>
							<MapPin :size="18" />
						</div>
						<h3
							class="text-base font-bold font-display uppercase tracking-wider text-brand-text"
						>
							{{ editingAddress ? "CẬP NHẬT ĐỊA CHỈ" : "THÊM ĐỊA CHỈ MỚI" }}
						</h3>
					</div>
					<button
						type="button"
						@click="closeModal"
						class="text-brand-muted hover:text-brand-text p-1.5 rounded-lg hover:bg-brand-border/60 transition-colors cursor-pointer"
					>
						<X :size="18" />
					</button>
				</div>

				<form @submit.prevent="onSubmit" class="p-6 space-y-4">
					<div class="space-y-1.5">
						<label
							class="block text-xs font-bold uppercase tracking-wider text-brand-text"
						>
							Họ và tên người nhận <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<User
								:size="15"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="recipient_name"
								type="text"
								placeholder="Ví dụ: Nguyễn Văn An"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									recipientNameError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
						</div>
						<p
							v-if="recipientNameError"
							class="text-brand-red text-[11px] font-medium"
						>
							{{ recipientNameError }}
						</p>
					</div>

					<div class="space-y-1.5">
						<label
							class="block text-xs font-bold uppercase tracking-wider text-brand-text"
						>
							Số điện thoại <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<Phone
								:size="15"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="phone"
								type="text"
								placeholder="Ví dụ: 0912345678"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text font-mono placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									phoneError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
						</div>
						<p v-if="phoneError" class="text-brand-red text-[11px] font-medium">
							{{ phoneError }}
						</p>
					</div>

					<div class="space-y-1.5">
						<label
							class="block text-xs font-bold uppercase tracking-wider text-brand-text"
						>
							Địa chỉ chi tiết <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<MapPin
								:size="15"
								class="absolute left-3.5 top-3 text-brand-muted"
							/>
							<textarea
								v-model="address_detail"
								rows="3"
								placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố..."
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors resize-none"
								:class="
									addressDetailError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							></textarea>
						</div>
						<p
							v-if="addressDetailError"
							class="text-brand-red text-[11px] font-medium"
						>
							{{ addressDetailError }}
						</p>
					</div>

					<div
						v-if="!editingAddress || !editingAddress.is_default"
						class="pt-1"
					>
						<label class="flex items-center gap-2.5 cursor-pointer">
							<input
								type="checkbox"
								v-model="is_default"
								class="w-4 h-4 rounded border-brand-border text-brand-red focus:ring-0 cursor-pointer bg-[#0b0f19]"
							/>
							<span class="text-xs text-brand-text font-medium select-none">
								Đặt làm địa chỉ nhận hàng mặc định
							</span>
						</label>
					</div>

					<div
						class="pt-4 flex items-center justify-end gap-3 border-t border-brand-border/60"
					>
						<button
							type="button"
							@click="closeModal"
							class="py-2.5 px-4 rounded-xl border border-brand-border hover:bg-brand-border/60 text-brand-muted hover:text-brand-text font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
						>
							Hủy bỏ
						</button>

						<button
							type="submit"
							:disabled="isSubmitting"
							class="py-2.5 px-5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-brand-red/20 transition-all cursor-pointer disabled:opacity-50"
						>
							<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
							<span v-else>
								{{ editingAddress ? "Lưu thay đổi" : "Thêm địa chỉ" }}
							</span>
						</button>
					</div>
				</form>
			</div>
		</div>

		<div
			v-if="deletingAddress"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
			@click.self="deletingAddress = null"
		>
			<div
				class="w-full max-w-md rounded-2xl bg-brand-card border border-brand-border shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200"
			>
				<div class="flex items-center gap-3">
					<div
						class="w-10 h-10 rounded-xl bg-brand-red/15 text-brand-red flex items-center justify-center shrink-0"
					>
						<AlertTriangle :size="20" />
					</div>
					<div>
						<h3
							class="text-base font-bold font-display uppercase tracking-wider text-brand-text"
						>
							Xác nhận xóa địa chỉ
						</h3>
						<p class="text-xs text-brand-muted mt-0.5">
							Bạn có chắc chắn muốn xóa địa chỉ nhận hàng này?
						</p>
					</div>
				</div>

				<div
					class="p-3.5 rounded-xl bg-brand-bg/80 border border-brand-border/60 text-xs space-y-1"
				>
					<div class="font-bold text-brand-text">
						{{ deletingAddress.recipient_name }}
						<span class="text-brand-muted font-normal">
							({{ deletingAddress.phone }})
						</span>
					</div>
					<div class="text-brand-muted line-clamp-2">
						{{ deletingAddress.address_detail }}
					</div>
				</div>

				<div class="flex items-center justify-end gap-3 pt-2">
					<button
						type="button"
						@click="deletingAddress = null"
						class="py-2.5 px-4 rounded-xl border border-brand-border hover:bg-brand-border/60 text-brand-muted hover:text-brand-text font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
					>
						Hủy bỏ
					</button>

					<button
						type="button"
						@click="handleDelete"
						:disabled="isDeletingLoading"
						class="py-2.5 px-5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-brand-red/20 transition-all cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isDeletingLoading" class="animate-spin" :size="16" />
						<span v-else>Xóa địa chỉ</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
