<script setup>
import { useToastStore } from "../../stores/toast.js";
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from "@lucide/vue";

const toastStore = useToastStore();

// ====================================================

const getToastIcon = (type) => {
	switch (type) {
		case "success":
			return CheckCircle;
		case "error":
			return AlertCircle;
		case "warning":
			return AlertTriangle;
		case "info":
		default:
			return Info;
	}
};

const getToastIconColor = (type) => {
	switch (type) {
		case "success":
			return "text-emerald-400";
		case "error":
			return "text-brand-red";
		case "warning":
			return "text-brand-amber";
		case "info":
		default:
			return "text-brand-cyan";
	}
};

const getToastBorderClass = (type) => {
	switch (type) {
		case "success":
			return "border-emerald-500/40 shadow-emerald-950/20";
		case "error":
			return "border-brand-red/50 shadow-red-950/20";
		case "warning":
			return "border-brand-amber/40 shadow-amber-950/20";
		case "info":
		default:
			return "border-brand-cyan/40 shadow-cyan-950/20";
	}
};
</script>

<template>
	<div
		class="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
	>
		<TransitionGroup
			enter-active-class="transition duration-300 ease-out"
			enter-from-class="transform translate-y-[-20px] opacity-0 scale-95"
			enter-to-class="transform translate-y-0 opacity-100 scale-100"
			leave-active-class="transition duration-200 ease-in"
			leave-from-class="transform opacity-100 scale-100"
			leave-to-class="transform translate-x-[50px] opacity-0 scale-90"
		>
			<div
				v-for="toast in toastStore.toasts"
				:key="toast.id"
				class="pointer-events-auto p-4 rounded-2xl bg-brand-card/95 backdrop-blur-md border shadow-2xl flex items-start gap-3 transition-all"
				:class="getToastBorderClass(toast.type)"
			>
				<component
					:is="getToastIcon(toast.type)"
					:size="18"
					class="shrink-0 mt-0.5"
					:class="getToastIconColor(toast.type)"
				/>

				<div
					class="flex-1 text-xs font-semibold text-brand-text leading-relaxed"
				>
					{{ toast.message }}
				</div>

				<button
					type="button"
					@click="toastStore.removeToast(toast.id)"
					class="text-brand-muted hover:text-white transition-colors cursor-pointer p-0.5 -mr-1 -mt-1 rounded-lg hover:bg-brand-border/40"
					title="Đóng"
				>
					<X :size="14" />
				</button>
			</div>
		</TransitionGroup>
	</div>
</template>
