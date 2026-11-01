<script setup>
import { ref, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	Mail,
	Lock,
	Eye,
	EyeOff,
	Loader2,
	ShieldCheck,
	ArrowRight,
	WandIcon,
} from "@lucide/vue";

import ToastContainer from "../../components/common/ToastContainer.vue";

const toast = useToastStore();
const router = useRouter();
const route = useRoute();

const isSubmitting = ref(false);
const showPassword = ref(false);

const loginSchema = yup.object({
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

	password: yup.string().required("Mật khẩu không được để trống!"),
});

const { handleSubmit } = useForm({
	validationSchema: loginSchema,
	initialValues: {
		email: "",
		password: "",
	},
});

const { value: email, errorMessage: emailError } = useField("email");
const { value: password, errorMessage: passwordError } = useField("password");

const onLogin = handleSubmit(async (values) => {
	isSubmitting.value = true;

	try {
		const res = await api.post("/staffs/login", {
			email: values.email.trim(),
			password: values.password,
		});

		localStorage.setItem("gz_admin_token", res.data.token);
		localStorage.setItem("gz_token", res.data.token);
		localStorage.setItem("gz_staff", JSON.stringify(res.data.staff));

		localStorage.removeItem("gz_client_token");
		localStorage.removeItem("gz_user");

		toast.success(res.message);
		const redirectPath = route.query.redirect || "/admin";
		router.push(redirectPath);
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

onMounted(() => {
	if (route.query.session_expired) {
		toast.warning("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!");
	}
});
</script>

<template>
	<div
		class="min-h-screen bg-[#070a11] text-brand-text flex items-center justify-center p-4 relative overflow-hidden font-sans"
	>
		<div
			class="absolute -top-40 -left-40 w-96 h-96 bg-brand-red/10 rounded-full blur-3xl pointer-events-none"
		></div>
		<div
			class="absolute -bottom-40 -right-40 w-96 h-96 bg-brand-cyan/10 rounded-full blur-3xl pointer-events-none"
		></div>

		<div class="w-full max-w-md relative z-10">
			<div class="text-center mb-8">
				<div
					class="w-14 h-14 rounded-2xl bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center font-black font-display text-white text-2xl mx-auto shadow-xl shadow-brand-red/20 mb-4 tracking-tighter"
				>
					GZ
				</div>
				<h1
					class="text-2xl font-black font-display tracking-wider uppercase text-brand-text"
				>
					GEAR<span class="text-brand-red">ZONE</span>
				</h1>
				<p
					class="text-xs text-brand-muted mt-1.5 flex items-center justify-center gap-1.5"
				>
					<ShieldCheck :size="14" class="text-brand-cyan" />
					Hệ thống Đăng nhập Quản trị & Nhân viên
				</p>
			</div>

			<div
				class="bg-brand-card/90 backdrop-blur-xl border border-brand-border/80 rounded-2xl p-7 shadow-2xl relative"
			>
				<form @submit="onLogin" class="space-y-5 text-xs">
					<div>
						<label class="block text-brand-muted font-medium mb-1.5">
							Email nhân viên <span class="text-brand-red">*</span>
						</label>
						<div class="relative">
							<Mail
								:size="16"
								class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
							/>
							<input
								v-model="email"
								type="email"
								placeholder="admin@gearzone.vn"
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-4 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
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
								placeholder="Nhập mật khẩu quản trị..."
								class="w-full bg-[#0b0f19] border rounded-xl pl-10 pr-10 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
								:class="
									passwordError
										? 'border-rose-500 focus:border-rose-500'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<button
								type="button"
								@click="showPassword = !showPassword"
								class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text cursor-pointer p-1 transition-colors flex items-center justify-center"
							>
								<EyeOff v-if="showPassword" :size="15" />
								<Eye v-else :size="15" />
							</button>
						</div>
						<p
							v-if="passwordError"
							class="text-rose-500 text-[11px] mt-1 font-medium"
						>
							{{ passwordError }}
						</p>
					</div>

					<button
						type="submit"
						:disabled="isSubmitting"
						class="w-full py-3 px-4 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
					>
						<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
						<span v-else class="flex items-center gap-2">
							Đăng nhập hệ thống
							<ArrowRight :size="15" />
						</span>
					</button>
				</form>
			</div>

			<div class="text-center mt-6">
				<router-link
					to="/"
					class="text-xs text-brand-muted hover:text-brand-cyan transition-colors"
				>
					← Quay lại GearZone
				</router-link>
			</div>
		</div>

		<ToastContainer />
	</div>
</template>
