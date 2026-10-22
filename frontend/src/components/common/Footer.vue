<script setup>
import { ShieldCheck, MessageSquare, Tv, Globe, Users } from "@lucide/vue";

// ====================================================

const policies = [
	"Chính sách bảo hành 1 đổi 1",
	"Đổi trả miễn phí 30 ngày",
	"Vận chuyển hỏa tốc 2H",
	"Hướng dẫn mua trả góp 0%",
	"Trung tâm bảo hành chính hãng",
];

const paymentMethods = ["COD", "VNPAY-QR", "MOMO", "VISA/MASTER"];
</script>

<template>
	<footer
		class="w-full bg-brand-card/40 border-t border-brand-border pt-12 sm:pt-16 pb-8 text-brand-muted"
	>
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div
				class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-10 border-b border-brand-border/60"
			>
				<div class="space-y-4">
					<router-link to="/" class="flex items-center gap-2.5">
						<img
							src="/logo.png"
							alt="GEARZONE"
							class="h-8 w-auto object-contain"
						/>
						<span
							class="text-xl font-black font-display uppercase tracking-wider text-brand-text"
						>
							GEARZONE
						</span>
					</router-link>
					<p class="text-xs text-brand-muted/80 leading-relaxed">
						Hệ thống bán lẻ thiết bị chơi game, PC Custom chuyên nghiệp và linh
						kiện hiệu năng cao số 1 Việt Nam.
					</p>
					<div class="space-y-1.5 text-[11px] text-brand-muted/70">
						<p>ĐKKD: 0108929341 do Sở KH&amp;ĐT cấp ngày 15/03/2019</p>
						<p>Showroom HN: 128 Thái Hà, Đống Đa, Hà Nội</p>
						<p>Showroom HCM: 450 Cao Thắng, Quận 10, TP.HCM</p>
						<p class="text-brand-text font-bold pt-1">
							CSKH &amp; Bảo hành: 1800 6975 (Phím 2)
						</p>
					</div>
				</div>

				<div>
					<h3
						class="text-xs sm:text-sm font-bold text-brand-text uppercase font-display tracking-wider mb-4"
					>
						CHÍNH SÁCH &amp; HỖ TRỢ
					</h3>
					<ul class="space-y-2.5 text-xs text-brand-muted/80">
						<li v-for="item in policies" :key="item">
							<a href="#" class="hover:text-brand-cyan transition-colors">
								{{ item }}
							</a>
						</li>
					</ul>
				</div>

				<div class="space-y-4">
					<h3
						class="text-xs sm:text-sm font-bold text-brand-text uppercase font-display tracking-wider"
					>
						THANH TOÁN &amp; CHỨNG NHẬN
					</h3>
					<p class="text-xs text-brand-muted/80">
						Hỗ trợ đa dạng phương thức an toàn và bảo mật:
					</p>
					<div class="flex flex-wrap gap-2">
						<span
							v-for="method in paymentMethods"
							:key="method"
							class="px-2.5 py-1 rounded bg-brand-card hover:bg-brand-card-hover border border-brand-border text-[10px] font-bold text-brand-text uppercase"
						>
							{{ method }}
						</span>
					</div>
					<div
						class="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-brand-border/40 border border-brand-border"
					>
						<ShieldCheck :size="24" class="text-brand-cyan shrink-0" />
						<div class="text-[10px] leading-tight">
							<span class="text-brand-muted/70 block uppercase font-medium"
								>ĐÃ THÔNG BÁO</span
							>
							<span class="font-bold text-brand-text"
								>Bộ Công Thương Việt Nam</span
							>
						</div>
					</div>
				</div>

				<div class="space-y-4">
					<h3
						class="text-xs sm:text-sm font-bold text-brand-text uppercase font-display tracking-wider"
					>
						KẾT NỐI &amp; NHẬN TIN
					</h3>
					<p class="text-xs text-brand-muted/80">
						Đăng ký email để nhận Voucher 200.000đ và các đợt Flash Sale độc
						quyền:
					</p>
					<form @submit.prevent class="flex items-center gap-1.5">
						<input
							type="email"
							placeholder="Nhập email của bạn..."
							class="flex-1 bg-brand-card px-3 py-2 rounded-lg text-brand-text text-xs placeholder:text-brand-muted/40 border border-brand-border focus:outline-none focus:border-brand-red transition-colors"
						/>
						<button
							type="submit"
							class="px-3.5 py-2 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shrink-0 cursor-pointer"
						>
							ĐĂNG KÝ
						</button>
					</form>
					<div class="flex items-center gap-2 pt-1">
						<a
							href="#"
							class="w-8 h-8 rounded-lg bg-brand-border/60 hover:bg-brand-red hover:text-white flex items-center justify-center transition-colors text-brand-muted"
							title="Cộng đồng"
						>
							<MessageSquare :size="15" />
						</a>
						<a
							href="#"
							class="w-8 h-8 rounded-lg bg-brand-border/60 hover:bg-brand-red hover:text-white flex items-center justify-center transition-colors text-brand-muted"
							title="Video review"
						>
							<Tv :size="15" />
						</a>
						<a
							href="#"
							class="w-8 h-8 rounded-lg bg-brand-border/60 hover:bg-brand-red hover:text-white flex items-center justify-center transition-colors text-brand-muted"
							title="Website quốc tế"
						>
							<Globe :size="15" />
						</a>
						<a
							href="#"
							class="w-8 h-8 rounded-lg bg-brand-border/60 hover:bg-brand-red hover:text-white flex items-center justify-center transition-colors text-brand-muted"
							title="Diễn đàn thành viên"
						>
							<Users :size="15" />
						</a>
					</div>
				</div>
			</div>

			<div
				class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 text-[11px] text-brand-muted/60"
			>
				<p>
					© 2026 GEARZONE Vietnam. All rights reserved. Precision-Engineered
					Gaming Hardware.
				</p>
				<div class="flex items-center gap-4">
					<a href="#" class="hover:text-brand-cyan transition-colors"
						>Điều khoản dịch vụ</a
					>
					<span>|</span>
					<a href="#" class="hover:text-brand-cyan transition-colors"
						>Bảo mật thông tin</a
					>
					<span>|</span>
					<a href="#" class="hover:text-brand-cyan transition-colors"
						>Sơ đồ trang</a
					>
				</div>
			</div>
		</div>
	</footer>
</template>
