<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useAuthStore } from "../../stores/auth.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	User,
	Mail,
	Phone,
	Calendar,
	Lock,
	CheckCircle,
	AlertCircle,
	Loader2,
	Eye,
	EyeOff,
	Sparkles,
	Clock,
} from "@lucide/vue";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToastStore();

const activeTab = ref("info"); // 'info' | 'password'
const isLoading = ref(true);
const isUpdatingProfile = ref(false);
const isChangingPassword = ref(false);

const showCurrentPassword = ref(false);
const showNewPassword = ref(false);
const showConfirmPassword = ref(false);

const profileData = ref(null);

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

const getUserInitials = (name) => {
	if (!name) return "GZ";
	const parts = name.trim().split(" ");
	if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
	return parts[0][0] + parts[parts.length - 1][0].toUpperCase();
};

// Form Profile
const profileSchema = yup.object({
	name: yup
		.string()
		.trim()
		.required("Họ và tên không được để trống!")
		.min(2, "Họ và tên phải từ 2 đến 100 ký tự!")
		.max(100, "Họ và tên phải từ 2 đến 100 ký tự!"),

	phone: yup
		.string()
		.trim()
		.nullable()
		.transform((val) => (val === "" ? null : val))
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/, {
			message: "Số điện thoại không hợp lệ!",
			excludeEmptyString: true,
		}),

	gender: yup.string().nullable(),

	birthday: yup.string().nullable(),
});

const { handleSubmit: handleProfileSubmit, resetForm: resetProfileForm } =
	useForm({
		validationSchema: profileSchema,
		initialValues: {
			name: "",
			phone: "",
			gender: "male",
			birthday: "",
		},
	});

const { value: name, errorMessage: nameError } = useField("name");
const { value: phone, errorMessage: phoneError } = useField("phone");
const { value: gender } = useField("gender");
const { value: birthday } = useField("birthday");

// Form Password
const passwordSchema = yup.object({
	current_password: yup.string().required("Vui lòng nhập mật khẩu hiện tại!"),

	new_password: yup
		.string()
		.required("Vui lòng nhập mật khẩu mới!")
		.min(6, "Mật khẩu mới phải có ít nhất 6 ký tự!"),

	confirm_password: yup
		.string()
		.required("Vui lòng xác nhận mật khẩu mới!")
		.oneOf([yup.ref("new_password")], "Mật khẩu xác nhận không khớp!"),
});

const { handleSubmit: handlePasswordSubmit, resetForm: resetPasswordForm } =
	useForm({
		validationSchema: passwordSchema,
		initialValues: {
			current_password: "",
			new_password: "",
			confirm_password: "",
		},
	});

const { value: current_password, errorMessage: currentPasswordError } =
	useField("current_password");
const { value: new_password, errorMessage: newPasswordError } =
	useField("new_password");
const { value: confirm_password, errorMessage: confirmPasswordError } =
	useField("confirm_password");

const fetchProfile = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/auth/profile");
		profileData.value = res.data?.profile || null;

		if (profileData.value) {
			resetProfileForm({
				values: {
					name: profileData.value.name || "",
					phone: profileData.value.phone || "",
					gender: profileData.value.gender || "male",
					birthday: profileData.value.birthday
						? profileData.value.birthday.split("T")[0]
						: "",
				},
			});

			// Cập nhật authStore user
			authStore.user = {
				...authStore.user,
				name: profileData.value.name,
				phone: profileData.value.phone,
			};

			localStorage.setItem("gz_user", JSON.stringify(authStore.user));
		}
	} catch (error) {
		console.error("Không thể tải hồ sơ cá nhân:", error);
		toast.error(error.message || "Không thể tải hồ sơ cá nhân!");
	} finally {
		isLoading.value = false;
	}
};

const onUpdateProfile = handleProfileSubmit(async (values) => {
	isUpdatingProfile.value = true;
	try {
		const res = await api.put("/auth/profile", {
			name: values.name.trim(),
			phone: values.phone ? values.phone.trim() : null,
			gender: values.gender || null,
			birthday: values.birthday || null,
		});

		toast.success(res.message || "Cập nhật thông tin thành công!");
		await fetchProfile();
	} catch (error) {
		toast.error(error.message || "Cập nhật thất bại!");
	} finally {
		isUpdatingProfile.value = false;
	}
});

const onChangePassword = handlePasswordSubmit(async (values) => {
	isChangingPassword.value = true;
	try {
		const res = await api.put("/auth/change-password", {
			current_password: values.current_password,
			new_password: values.new_password,
		});

		toast.success(res.message || "Đổi mật khẩu thành công!");
		resetPasswordForm();
	} catch (error) {
		toast.error(error.message || "Đổi mật khẩu thất bại!");
	} finally {
		isChangingPassword.value = false;
	}
});

onMounted(() => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để xem thông tin tài khoản!");
		router.push({ path: "/login", query: { redirect: "/profile" } });
		return;
	}
	fetchProfile();
});
</script>

<template>
	<div class="max-w-5xl mx-auto space-y-8">
		<div
			v-if="isLoading"
			class="p-12 text-center rounded-2xl bg-brand-card border border-brand-border"
		>
			<Loader2 class="animate-spin text-brand-red mx-auto mb-3" :size="32" />
			<p class="text-xs text-brand-muted">Đang tải thông tin tài khoản...</p>
		</div>

		<div v-else-if="profileData" class="space-y-6">
			<div
				class="relative overflow-hidden rounded-3xl bg-linear-to-r from-brand-card via-[#131927] to-brand-card border border-brand-border p-6 sm:p-8 shadow-2xl"
			>
				<div
					class="absolute -right-16 -top-16 w-64 h-64 bg-brand-red/10 rounded-full blur-3xl pointer-events-none"
				></div>
				<div
					class="absolute -left-16 -bottom-16 w-64 h-64 bg-brand-cyan/10 rounded-full blur-3xl pointer-events-none"
				></div>

				<div
					class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
				>
					<div class="flex items-center gap-4 sm:gap-5">
						<div class="relative">
							<div
								class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-linear-to-tr from-brand-red to-orange-500 flex items-center justify-center font-black font-display text-white text-xl sm:text-2xl shadow-xl shadow-brand-red/25 uppercase border-2 border-brand-border"
							>
								{{ getUserInitials(profileData.name) }}
							</div>
							<div
								class="absolute -bottom-1 -right-1 p-1 rounded-full bg-brand-card border border-brand-border"
							>
								<div class="w-3.5 h-3.5 rounded-full bg-emerald-500"></div>
							</div>
						</div>

						<div class="space-y-1">
							<div class="flex items-center gap-2.5 flex-wrap">
								<h1
									class="text-xl sm:text-2xl font-black font-display text-brand-text tracking-wide"
								>
									{{ profileData.name }}
								</h1>
								<span
									class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1"
								>
									<CheckCircle :size="12" />
									<span>Tài khoản hoạt động</span>
								</span>
							</div>
							<p class="text-xs text-brand-muted flex items-center gap-2">
								<Mail :size="13" class="text-brand-cyan shrink-0" />
								<span>{{ profileData.email }}</span>
							</p>
						</div>
					</div>

					<div
						class="bg-brand-bg/60 border border-brand-border/80 rounded-2xl p-4 md:min-w-72 space-y-2 backdrop-blur-xs text-xs"
					>
						<div class="flex items-center justify-between">
							<span class="text-brand-muted">Ngày tham gia:</span>
							<span class="font-bold text-brand-text flex items-center gap-1">
								<Clock :size="13" class="text-brand-cyan" />
								<span>{{ formatDate(profileData.created_at) }}</span>
							</span>
						</div>
						<div class="flex items-center justify-between">
							<span class="text-brand-muted">Tổng chi tiêu:</span>
							<span class="font-bold text-brand-red font-display">
								{{ formatPrice(profileData.stats?.total_spent) }}
							</span>
						</div>
						<div
							class="flex items-center justify-between pt-1 border-t border-brand-border/60 text-[11px]"
						>
							<span class="text-brand-muted">Phương thức:</span>
							<span class="font-medium text-brand-cyan">
								{{
									profileData.provider === "google"
										? "Tài khoản Google"
										: "Tài khoản GearZone"
								}}
							</span>
						</div>
					</div>
				</div>
			</div>

			<div
				class="bg-brand-card border border-brand-border rounded-3xl p-6 sm:p-8 shadow-xl space-y-6"
			>
				<div
					class="flex items-center gap-2 border-b border-brand-border/60 pb-3"
				>
					<button
						type="button"
						@click="activeTab = 'info'"
						class="px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
						:class="
							activeTab === 'info'
								? 'bg-brand-red text-white shadow-md'
								: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
						"
					>
						<User :size="15" />
						<span>Thông tin cá nhân</span>
					</button>

					<button
						type="button"
						@click="activeTab = 'password'"
						class="px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
						:class="
							activeTab === 'password'
								? 'bg-brand-red text-white shadow-md'
								: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
						"
					>
						<Lock :size="15" />
						<span>Đổi mật khẩu</span>
					</button>
				</div>

				<div v-show="activeTab === 'info'" class="space-y-6">
					<form @submit.prevent="onUpdateProfile" class="space-y-4 max-w-xl">
						<div class="space-y-1.5">
							<label
								class="block text-xs font-bold uppercase tracking-wider text-brand-text"
							>
								Họ và tên <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<User
									:size="15"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="name"
									type="text"
									placeholder="Họ và tên của bạn..."
									class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									:class="
										nameError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
							</div>
							<p
								v-if="nameError"
								class="text-brand-red text-[11px] font-medium"
							>
								{{ nameError }}
							</p>
						</div>

						<div class="space-y-1.5">
							<label
								class="block text-xs font-bold uppercase tracking-wider text-brand-text"
							>
								Địa chỉ Email
							</label>
							<div class="relative">
								<Mail
									:size="15"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									:value="profileData.email"
									disabled
									type="email"
									class="w-full bg-brand-border/20 border border-brand-border/40 rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-muted cursor-not-allowed"
								/>
							</div>
							<p class="text-[10px] text-brand-muted/70">
								Email tài khoản được cố định và không thể thay đổi.
							</p>
						</div>

						<div class="space-y-1.5">
							<label
								class="block text-xs font-bold uppercase tracking-wider text-brand-text"
							>
								Số điện thoại
							</label>
							<div class="relative">
								<Phone
									:size="15"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="phone"
									type="text"
									placeholder="Ví dụ: 0948981867"
									class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text font-mono placeholder-brand-muted/40 focus:outline-none transition-colors"
									:class="
										phoneError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
							</div>
							<p
								v-if="phoneError"
								class="text-brand-red text-[11px] font-medium"
							>
								{{ phoneError }}
							</p>
						</div>

						<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div class="space-y-1.5">
								<label
									class="block text-xs font-bold uppercase tracking-wider text-brand-text"
								>
									Giới tính
								</label>
								<div class="flex items-center gap-4 pt-1">
									<label class="flex items-center gap-2 cursor-pointer text-xs">
										<input
											type="radio"
											name="gender"
											value="male"
											v-model="gender"
											class="text-brand-red focus:ring-0"
										/>
										<span>Nam</span>
									</label>
									<label class="flex items-center gap-2 cursor-pointer text-xs">
										<input
											type="radio"
											name="gender"
											value="female"
											v-model="gender"
											class="text-brand-red focus:ring-0"
										/>
										<span>Nữ</span>
									</label>
								</div>
							</div>

							<div class="space-y-1.5">
								<label
									class="block text-xs font-bold uppercase tracking-wider text-brand-text"
								>
									Ngày sinh
								</label>
								<div class="relative">
									<input
										v-model="birthday"
										type="date"
										class="w-full bg-[#0b0f19] border border-brand-border focus:border-brand-red rounded-xl px-3 py-2 text-xs text-brand-text focus:outline-none transition-colors"
									/>
								</div>
							</div>
						</div>

						<div class="pt-4">
							<button
								type="submit"
								:disabled="isUpdatingProfile"
								class="px-6 py-3 rounded-xl bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-brand-red/20 transition-all cursor-pointer disabled:opacity-50"
							>
								<Loader2
									v-if="isUpdatingProfile"
									class="animate-spin"
									:size="15"
								/>
								<CheckCircle v-else :size="15" />
								<span>
									{{ isUpdatingProfile ? "Đang lưu..." : "Lưu thay đổi" }}
								</span>
							</button>
						</div>
					</form>
				</div>

				<div v-show="activeTab === 'password'" class="space-y-6">
					<div
						v-if="profileData.provider === 'google'"
						class="p-5 rounded-2xl bg-brand-cyan/10 border border-brand-cyan/30 text-xs text-brand-cyan max-w-xl space-y-2"
					>
						<div class="flex items-center gap-2 font-bold">
							<Sparkles :size="18" />
							<span>Tài khoản liên kết Google</span>
						</div>
						<p class="text-brand-text/80 leading-relaxed">
							Tài khoản của bạn được bảo mật và đăng nhập an toàn thông qua
							Google OAuth. Bạn không cần thiết lập mật khẩu cục bộ trên hệ
							thống GearZone.
						</p>
					</div>

					<form
						v-else
						@submit.prevent="onChangePassword"
						class="space-y-4 max-w-xl"
					>
						<div class="space-y-1.5">
							<label
								class="block text-xs font-bold uppercase tracking-wider text-brand-text"
							>
								Mật khẩu hiện tại <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<Lock
									:size="15"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="current_password"
									:type="showCurrentPassword ? 'text' : 'password'"
									placeholder="Nhập mật khẩu hiện tại..."
									class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-10 py-2.5 text-xs text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									:class="
										currentPasswordError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<button
									type="button"
									@click="showCurrentPassword = !showCurrentPassword"
									class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer"
								>
									<EyeOff v-if="showCurrentPassword" :size="15" />
									<Eye v-else :size="15" />
								</button>
							</div>
							<p
								v-if="currentPasswordError"
								class="text-brand-red text-[11px] font-medium"
							>
								{{ currentPasswordError }}
							</p>
						</div>

						<div class="space-y-1.5">
							<label
								class="block text-xs font-bold uppercase tracking-wider text-brand-text"
							>
								Mật khẩu mới <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<Lock
									:size="15"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="new_password"
									:type="showNewPassword ? 'text' : 'password'"
									placeholder="Tối thiểu 6 ký tự..."
									class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-10 py-2.5 text-xs text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									:class="
										newPasswordError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<button
									type="button"
									@click="showNewPassword = !showNewPassword"
									class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer"
								>
									<EyeOff v-if="showNewPassword" :size="15" />
									<Eye v-else :size="15" />
								</button>
							</div>
							<p
								v-if="newPasswordError"
								class="text-brand-red text-[11px] font-medium"
							>
								{{ newPasswordError }}
							</p>
						</div>

						<div class="space-y-1.5">
							<label
								class="block text-xs font-bold uppercase tracking-wider text-brand-text"
							>
								Xác nhận mật khẩu mới <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<Lock
									:size="15"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="confirm_password"
									:type="showConfirmPassword ? 'text' : 'password'"
									placeholder="Nhập lại mật khẩu mới..."
									class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-10 py-2.5 text-xs text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									:class="
										confirmPasswordError
											? 'border-brand-red focus:border-brand-red'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<button
									type="button"
									@click="showConfirmPassword = !showConfirmPassword"
									class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer"
								>
									<EyeOff v-if="showConfirmPassword" :size="15" />
									<Eye v-else :size="15" />
								</button>
							</div>
							<p
								v-if="confirmPasswordError"
								class="text-brand-red text-[11px] font-medium"
							>
								{{ confirmPasswordError }}
							</p>
						</div>

						<div class="pt-4">
							<button
								type="submit"
								:disabled="isChangingPassword"
								class="px-6 py-3 rounded-xl bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white font-display font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-brand-red/20 transition-all cursor-pointer disabled:opacity-50"
							>
								<Loader2
									v-if="isChangingPassword"
									class="animate-spin"
									:size="15"
								/>
								<Lock v-else :size="15" />
								<span>
									{{
										isChangingPassword ? "Đang xử lý..." : "Cập nhật mật khẩu"
									}}
								</span>
							</button>
						</div>
					</form>
				</div>
			</div>
		</div>
	</div>
</template>
