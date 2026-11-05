<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import ToastContainer from "../../components/common/ToastContainer.vue";
import BrandLogo from "../../components/common/BrandLogo.vue";
import {
	Mail,
	Lock,
	Eye,
	EyeOff,
	Loader2,
	Gamepad2,
	ArrowLeft,
	KeyRound,
	ShieldCheck,
	CheckCircle2,
	RotateCcw,
	Sparkles,
} from "@lucide/vue";
import api from "../../services/api";
import { useToastStore } from "../../stores/toast";

const router = useRouter();
const route = useRoute();
const toast = useToastStore();

const currentStep = ref(1);

const email = ref("");
const otp = ref("");
const newPassword = ref("");
const confirmPassword = ref("");

const showNewPassword = ref(false);
const showConfirmPassword = ref(false);
const isSubmitting = ref(false);
const isResending = ref(false);

const resendCountdown = ref(0);
let timerInterval = null;

const redirectCountdown = ref(3);
let redirectInterval = null;

const startResendTimer = (seconds = 60) => {
	resendCountdown.value = seconds;
	if (timerInterval) clearInterval(timerInterval);
	timerInterval = setInterval(() => {
		if (resendCountdown.value > 0) {
			resendCountdown.value--;
		} else {
			clearInterval(timerInterval);
		}
	}, 1000);
};

onMounted(() => {
	if (route.query.email) {
		email.value = String(route.query.email).trim();
	}
	if (route.query.otp) {
		otp.value = String(route.query.otp).trim();
		currentStep.value = 2;
		startResendTimer(60);
	}
});

onUnmounted(() => {
	if (timerInterval) clearInterval(timerInterval);
	if (redirectInterval) clearInterval(redirectInterval);
});

const handleSendOtp = async () => {
	const trimmedEmail = email.value.trim();
	if (!trimmedEmail) {
		toast.error("Vui lòng nhập địa chỉ email của bạn!");
		return;
	}

	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	if (!emailRegex.test(trimmedEmail)) {
		toast.error("Địa chỉ email không đúng định dạng!");
		return;
	}

	isSubmitting.value = true;
	try {
		const res = await api.post("/auth/forgot-password", {
			email: trimmedEmail,
		});

		toast.success(res.message || "Mã OTP đã được gửi đến email của bạn!");
		currentStep.value = 2;
		startResendTimer(60);
	} catch (error) {
		toast.error(
			error.message || "Không thể gửi mã xác nhận. Vui lòng thử lại!",
		);
	} finally {
		isSubmitting.value = false;
	}
};

const handleResendOtp = async () => {
	if (resendCountdown.value > 0 || isResending.value) return;

	isResending.value = true;
	try {
		const res = await api.post("/auth/forgot-password", {
			email: email.value.trim(),
		});

		toast.success(res.message || "Mã OTP mới đã được gửi lại!");
		startResendTimer(60);
	} catch (error) {
		toast.error(error.message || "Không thể gửi lại mã OTP!");
	} finally {
		isResending.value = false;
	}
};

const handleResetPassword = async () => {
	const trimmedOtp = otp.value.trim();
	const pass = newPassword.value;
	const confirmPass = confirmPassword.value;

	if (!trimmedOtp || trimmedOtp.length !== 6) {
		toast.error("Vui lòng nhập đầy đủ mã OTP 6 chữ số!");
		return;
	}

	if (!pass || pass.length < 6) {
		toast.error("Mật khẩu mới phải có ít nhất 6 ký tự!");
		return;
	}

	if (pass !== confirmPass) {
		toast.error("Mật khẩu xác nhận không khớp với mật khẩu mới!");
		return;
	}

	isSubmitting.value = true;
	try {
		const res = await api.post("/auth/reset-password", {
			email: email.value.trim(),
			otp: trimmedOtp,
			password: pass,
		});

		toast.success(res.message || "Đặt lại mật khẩu thành công!");
		currentStep.value = 3;

		redirectCountdown.value = 3;
		redirectInterval = setInterval(() => {
			if (redirectCountdown.value > 1) {
				redirectCountdown.value--;
			} else {
				clearInterval(redirectInterval);
				router.push("/login");
			}
		}, 1000);
	} catch (error) {
		toast.error(error.message || "Đặt lại mật khẩu thất bại!");
	} finally {
		isSubmitting.value = false;
	}
};
</script>

<template>
	<div
		class="min-h-screen bg-[#070a11] text-brand-text flex items-center justify-center p-4 relative overflow-hidden font-sans"
	>
		<div
			class="absolute top-1/4 -left-32 w-80 h-80 bg-brand-red/10 rounded-full blur-3xl pointer-events-none"
		></div>
		<div
			class="absolute bottom-1/4 -right-32 w-80 h-80 bg-brand-cyan/10 rounded-full blur-3xl pointer-events-none"
		></div>

		<div class="w-full max-w-md relative z-10 py-8">
			<div class="text-center mb-7">
				<router-link
					to="/"
					class="inline-flex items-center justify-center mb-4 group"
					title="Trang chủ GearZone"
				>
					<BrandLogo size="lg" text-size="text-2xl font-black font-display tracking-wider uppercase text-white" />
				</router-link>
				<h1
					class="text-2xl font-black font-display tracking-wider uppercase text-white"
				>
					Khôi Phục <span class="text-brand-red">Mật Khẩu</span>
				</h1>
				<p
					class="text-xs text-brand-muted mt-1.5 flex items-center justify-center gap-1.5"
				>
					<Gamepad2 :size="14" class="text-brand-cyan" />
					GearZone - Bảo mật tài khoản của bạn
				</p>
			</div>

			<div
				class="bg-brand-card/90 backdrop-blur-xl border border-brand-border/80 rounded-2xl p-7 shadow-2xl relative"
			>
				<div v-if="currentStep === 1" class="space-y-5">
					<div class="text-center space-y-1">
						<div
							class="w-12 h-12 rounded-xl bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red mx-auto mb-2"
						>
							<KeyRound :size="24" />
						</div>
						<h3 class="text-sm font-bold text-white font-display">
							Quên mật khẩu đăng nhập?
						</h3>
						<p class="text-xs text-brand-muted leading-relaxed">
							Nhập email tài khoản của bạn. Chúng tôi sẽ gửi mã xác nhận OTP để
							bạn thiết lập mật khẩu mới.
						</p>
					</div>

					<form @submit.prevent="handleSendOtp" class="space-y-4 text-xs">
						<div class="space-y-1.5">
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
									placeholder="example@gmail.com"
									class="w-full bg-[#0b0f19] border border-brand-border focus:border-brand-red rounded-xl pl-10 pr-4 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									required
									:disabled="isSubmitting"
								/>
							</div>
						</div>

						<button
							type="submit"
							:disabled="isSubmitting || !email.trim()"
							class="w-full py-3 px-4 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
						>
							<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
							<span>
								{{ isSubmitting ? "Đang gửi mã OTP..." : "Nhận mã xác nhận" }}
							</span>
						</button>
					</form>

					<div class="pt-3 border-t border-brand-border/60 text-center">
						<router-link
							to="/login"
							class="text-xs text-brand-muted hover:text-white inline-flex items-center gap-1.5 transition-colors"
						>
							<ArrowLeft :size="14" />
							Quay lại trang Đăng nhập
						</router-link>
					</div>
				</div>

				<div v-else-if="currentStep === 2" class="space-y-5">
					<div class="text-center space-y-1">
						<div
							class="w-12 h-12 rounded-xl bg-brand-cyan/10 border border-brand-cyan/30 flex items-center justify-center text-brand-cyan mx-auto mb-2"
						>
							<ShieldCheck :size="24" />
						</div>
						<h3 class="text-sm font-bold text-white font-display">
							Xác thực & Tạo mật khẩu mới
						</h3>
						<p class="text-xs text-brand-muted">
							Mã OTP đã được gửi tới:
							<span class="text-brand-cyan font-semibold block mt-0.5">
								{{ email }}
							</span>
						</p>

						</div>

					<form @submit.prevent="handleResetPassword" class="space-y-4 text-xs">
						<div class="space-y-1.5">
							<div class="flex items-center justify-between">
								<label class="block text-brand-muted font-medium">
									Mã OTP 6 số <span class="text-brand-red">*</span>
								</label>
								<button
									type="button"
									@click="handleResendOtp"
									:disabled="resendCountdown > 0 || isResending"
									class="text-[11px] text-brand-red hover:underline disabled:text-brand-muted disabled:no-underline cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
								>
									<RotateCcw
										:size="12"
										:class="{ 'animate-spin': isResending }"
									/>
									<span v-if="resendCountdown > 0">
										Gửi lại sau ({{ resendCountdown }}s)
									</span>
									<span v-else>Gửi lại mã OTP</span>
								</button>
							</div>
							<input
								v-model="otp"
								type="text"
								maxlength="6"
								placeholder="000000"
								class="w-full bg-[#0b0f19] border border-brand-border focus:border-brand-red rounded-xl px-4 py-2.5 text-center text-lg font-bold tracking-[8px] text-brand-cyan placeholder-brand-muted/30 focus:outline-none transition-colors"
								required
								:disabled="isSubmitting"
							/>
						</div>

						<div class="space-y-1.5">
							<label class="block text-brand-muted font-medium">
								Mật khẩu mới <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<Lock
									:size="16"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="newPassword"
									:type="showNewPassword ? 'text' : 'password'"
									placeholder="Ít nhất 6 ký tự..."
									class="w-full bg-[#0b0f19] border border-brand-border focus:border-brand-red rounded-xl pl-10 pr-10 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									required
									:disabled="isSubmitting"
								/>
								<button
									type="button"
									@click="showNewPassword = !showNewPassword"
									class="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer transition-colors"
								>
									<EyeOff v-if="showNewPassword" :size="15" />
									<Eye v-else :size="15" />
								</button>
							</div>
						</div>

						<div class="space-y-1.5">
							<label class="block text-brand-muted font-medium">
								Xác nhận mật khẩu mới <span class="text-brand-red">*</span>
							</label>
							<div class="relative">
								<Lock
									:size="16"
									class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
								/>
								<input
									v-model="confirmPassword"
									:type="showConfirmPassword ? 'text' : 'password'"
									placeholder="Nhập lại mật khẩu mới..."
									class="w-full bg-[#0b0f19] border border-brand-border focus:border-brand-red rounded-xl pl-10 pr-10 py-2.5 text-brand-text placeholder-brand-muted/40 focus:outline-none transition-colors"
									required
									:disabled="isSubmitting"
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
						</div>

						<button
							type="submit"
							:disabled="
								isSubmitting || !otp || !newPassword || !confirmPassword
							"
							class="w-full py-3 px-4 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
						>
							<Loader2 v-if="isSubmitting" class="animate-spin" :size="16" />
							<span>
								{{ isSubmitting ? "Đang xử lý..." : "Đặt lại mật khẩu" }}
							</span>
						</button>
					</form>

					<div
						class="pt-3 border-t border-brand-border/60 flex items-center justify-between text-xs"
					>
						<button
							type="button"
							@click="currentStep = 1"
							class="text-brand-muted hover:text-white transition cursor-pointer"
						>
							← Đổi email khác
						</button>
						<router-link
							to="/login"
							class="text-brand-muted hover:text-white transition"
						>
							Đăng nhập
						</router-link>
					</div>
				</div>

				<div v-else-if="currentStep === 3" class="text-center py-4 space-y-5">
					<div
						class="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto shadow-lg shadow-emerald-500/20"
					>
						<CheckCircle2 :size="36" />
					</div>

					<div class="space-y-1.5">
						<h3
							class="text-base font-bold text-white font-display flex items-center justify-center gap-1.5"
						>
							ĐỔI MẬT KHẨU THÀNH CÔNG!
							<Sparkles :size="16" class="text-brand-cyan" />
						</h3>
						<p
							class="text-xs text-brand-muted max-w-xs mx-auto leading-relaxed"
						>
							Mật khẩu của bạn đã được cập nhật thành công. Bạn có thể sử dụng
							mật khẩu mới để đăng nhập ngay bây giờ.
						</p>
					</div>

					<div
						class="p-3 bg-[#0b0f19] rounded-xl border border-brand-border text-xs text-brand-muted"
					>
						Tự động chuyển hướng về trang Đăng nhập sau
						<span class="text-brand-red font-bold font-mono">
							{{ redirectCountdown }}s </span
						>...
					</div>

					<router-link
						to="/login"
						class="inline-flex items-center justify-center w-full py-3 px-4 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg hover:shadow-brand-red/30"
					>
						Đăng nhập ngay
					</router-link>
				</div>
			</div>
		</div>

		<ToastContainer />
	</div>
</template>
