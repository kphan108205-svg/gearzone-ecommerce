<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useAuthStore } from "../../stores/auth.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import { renderGoogleSignInButton } from "../../services/googleAuth.js";
import {
	User,
	Mail,
	Phone,
	Lock,
	Eye,
	EyeOff,
	Loader2,
	UserPlus,
	CheckCircle2,
	Gamepad2,
} from "@lucide/vue";

import ToastContainer from "../../components/common/ToastContainer.vue";

const router = useRouter();
const authStore = useAuthStore();
const toast = useToastStore();

const isSubmitting = ref(false);
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const googleBtnContainer = ref(null);
const isGoogleLoading = ref(false);

const handleGoogleCallback = async (response) => {
	if (!response?.credential) {
		toast.error("Đăng ký bằng Google không thành công. Vui lòng thử lại!");
		return;
	}

	isGoogleLoading.value = true;

	try {
		const res = await api.post("/auth/google", {
			idToken: response.credential,
		});

		authStore.setAuth(res.data.user, res.data.token);
		toast.success(res.message);

		router.push("/");
	} catch (error) {
		toast.error(
			error.message ||
				"Đăng ký bằng Google không thành công. Vui lòng thử lại!",
		);
	} finally {
		isGoogleLoading.value = false;
	}
};

onMounted(() => {
	renderGoogleSignInButton({
		container: googleBtnContainer.value,
		callback: handleGoogleCallback,
		text: "signup_with",
	});
});

// ====================================================

const registerSchema = yup.object({
	name: yup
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

	phone: yup
		.string()
		.trim()
		.required("Số điện thoại không được để trống!")
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/, "Số điện thoại không hợp lệ!"),

	password: yup
		.string()
		.required("Mật khẩu không được để trống!")
		.min(6, "Mật khẩu phải chứa ít nhất 6 ký tự!"),

	confirmPassword: yup
		.string()
		.required("Vui lòng xác nhận lại mật khẩu!")
		.oneOf([yup.ref("password")], "Mật khẩu xác nhận không trùng khớp!"),
});

const { handleSubmit } = useForm({
	validationSchema: registerSchema,
	initialValues: {
		name: "",
		email: "",
		phone: "",
		password: "",
		confirmPassword: "",
	},
});

const { value: name, errorMessage: nameError } = useField("name");
const { value: email, errorMessage: emailError } = useField("email");
const { value: phone, errorMessage: phoneError } = useField("phone");
const { value: password, errorMessage: passwordError } = useField("password");
const { value: confirmPassword, errorMessage: confirmPasswordError } =
	useField("confirmPassword");

// ====================================================

const onRegister = handleSubmit(async (values) => {
	isSubmitting.value = true;

	try {
		const payload = {
			name: values.name.trim(),
			email: values.email.trim(),
			phone: values.phone.trim(),
			password: values.password,
		};

		const res = await api.post("/auth/register", payload);

		toast.success(res.message);
		router.push("/login");
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});
</script>

<template>
	<div
		class="min-h-screen bg-[#070a11] text-brand-text flex items-center justify-center p-4 relative overflow-hidden font-sans"
	>
		<div
			class="absolute top-1/4 -right-32 w-80 h-80 bg-brand-red/10 rounded-full blur-3xl pointer-events-none"
		></div>
		<div
			class="absolute bottom-1/4 -left-32 w-80 h-80 bg-brand-cyan/10 rounded-full blur-3xl pointer-events-none"
		></div>

		<div class="w-full max-w-md relative z-10 py-8">
			<div class="text-center mb-7">
				<router-link to="/" class="inline-block mb-3">
					<div
						class="w-13 h-13 rounded-2xl bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center font-black font-display text-white text-xl mx-auto shadow-xl shadow-brand-red/20 tracking-tighter"
					>
						GZ
					</div>
				</router-link>
				<h1
					class="text-2xl font-black font-display tracking-wider uppercase text-white"
				>
					Tạo Tài Khoản <span class="text-brand-red">Mới</span>
				</h1>
				<p
					class="text-xs text-brand-muted mt-1.5 flex items-center justify-center gap-1.5"
				>
					<Gamepad2 :size="14" class="text-brand-cyan" />
					Gia nhập cộng đồng công nghệ GearZone
				</p>
			</div>

			<div
				class="bg-brand-card/90 backdrop-blur-xl border border-brand-border/80 rounded-2xl p-7 shadow-2xl relative"
			>
				<form @submit="onRegister" class="space-y-4 text-xs">
					<div class="space-y-1">
						<label class="block text-brand-muted font-medium">
							Họ và tên <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<User
								:size="16"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="name"
								type="text"
								placeholder="Nguyễn Văn An"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									nameError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
						</div>
						<p v-if="nameError" class="text-brand-red text-[11px] font-medium">
							{{ nameError }}
						</p>
					</div>

					<div class="space-y-1">
						<label class="block text-brand-muted font-medium">
							Địa chỉ Email <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<Mail
								:size="16"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="email"
								type="email"
								placeholder="an.nguyen@example.com"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									emailError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
						</div>
						<p v-if="emailError" class="text-brand-red text-[11px] font-medium">
							{{ emailError }}
						</p>
					</div>

					<div class="space-y-1">
						<label class="block text-brand-muted font-medium">
							Số điện thoại <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<Phone
								:size="16"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="phone"
								type="text"
								placeholder="0912345678"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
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

					<div class="space-y-1">
						<label class="block text-brand-muted font-medium">
							Mật khẩu <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<Lock
								:size="16"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="password"
								:type="showPassword ? 'text' : 'password'"
								placeholder="Tối thiểu 6 ký tự"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-10 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									passwordError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<button
								type="button"
								@click="showPassword = !showPassword"
								class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer transition-colors"
							>
								<EyeOff v-if="showPassword" :size="15" />
								<Eye v-else :size="15" />
							</button>
						</div>
						<p
							v-if="passwordError"
							class="text-brand-red text-[11px] font-medium"
						>
							{{ passwordError }}
						</p>
					</div>

					<div class="space-y-1">
						<label class="block text-brand-muted font-medium">
							Xác nhận mật khẩu <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<Lock
								:size="16"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="confirmPassword"
								:type="showConfirmPassword ? 'text' : 'password'"
								placeholder="Nhập lại mật khẩu"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-10 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									confirmPasswordError
										? 'border-brand-red focus:border-brand-red'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<button
								type="button"
								@click="showConfirmPassword = !showConfirmPassword"
								class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer transition-colors"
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

					<button
						type="submit"
						:disabled="isSubmitting || isGoogleLoading"
						class="w-full py-3 px-4 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
					>
						<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
						<span v-else class="flex items-center gap-2">
							<UserPlus :size="15" />
							Đăng ký tài khoản
						</span>
					</button>

					<div class="relative flex items-center justify-center my-4 pt-1">
						<div class="border-t border-brand-border/60 w-full"></div>
						<span
							class="bg-[#0e1320] px-3 text-[10px] text-brand-muted uppercase tracking-wider font-semibold"
						>
							Hoặc đăng ký nhanh với
						</span>
					</div>

					<div class="relative w-full">
						<div
							class="w-full py-2.5 px-4 rounded-xl border border-brand-border bg-[#0b0f19] hover:bg-[#121826] hover:border-brand-border/80 text-brand-text font-bold text-xs transition-all flex items-center justify-center gap-3 shadow-md group cursor-pointer"
						>
							<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24">
								<path
									fill="#4285F4"
									d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
								/>
								<path
									fill="#34A853"
									d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
								/>
								<path
									fill="#FBBC05"
									d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
								/>
								<path
									fill="#EA4335"
									d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
								/>
							</svg>
							<span class="tracking-wide"> Đăng ký bằng Google </span>
						</div>

						<div
							ref="googleBtnContainer"
							class="absolute inset-0 opacity-[0.001] overflow-hidden flex items-center justify-center cursor-pointer pointer-events-auto"
							style="transform: scale(1.1); transform-origin: center"
						></div>
					</div>

					<div
						v-if="isGoogleLoading"
						class="flex items-center justify-center gap-2 text-brand-muted text-xs py-1"
					>
						<Loader2 class="animate-spin text-brand-cyan" :size="15" />
						<span>Đang xác thực tài khoản Google...</span>
					</div>
				</form>

				<div
					class="pt-5 mt-5 border-t border-brand-border/60 text-center text-xs text-brand-muted"
				>
					Đã có tài khoản GearZone?
					<router-link
						to="/login"
						class="text-brand-cyan hover:underline font-bold ml-1"
					>
						Đăng nhập ngay
					</router-link>
				</div>
			</div>

			<div class="text-center mt-5">
				<router-link
					to="/"
					class="text-xs text-brand-muted hover:text-brand-cyan transition-colors"
				>
					← Quay lại Trang Chủ GearZone
				</router-link>
			</div>
		</div>

		<ToastContainer />
	</div>
</template>
