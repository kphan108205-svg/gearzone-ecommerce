<script setup>
defineProps({
	showText: {
		type: Boolean,
		default: true,
	},
	size: {
		type: String,
		default: "md", // 'sm' | 'md' | 'lg'
	},
	textSize: {
		type: String,
		default: "text-lg sm:text-2xl",
	},
});
</script>

<template>
	<div class="flex items-center gap-2.5 sm:gap-3 shrink-0 select-none group">
		<div
			class="relative shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
			:class="{
				'w-7 h-7 sm:w-8 sm:h-8': size === 'sm',
				'w-8 h-8 sm:w-9 sm:h-9': size === 'md',
				'w-11 h-11 sm:w-13 sm:h-13': size === 'lg',
			}"
		>
			<svg
				class="w-full h-full drop-shadow-[0_0_10px_rgba(6,182,212,0.35)] group-hover:drop-shadow-[0_0_14px_rgba(255,84,81,0.5)] transition-all duration-300"
				viewBox="0 0 100 100"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				<defs>
					<linearGradient
						id="gz-logo-hex"
						x1="10"
						y1="10"
						x2="90"
						y2="90"
						gradientUnits="userSpaceOnUse"
					>
						<stop offset="0%" stop-color="#00f2fe" />
						<stop offset="100%" stop-color="#2563eb" />
					</linearGradient>
					<linearGradient
						id="gz-logo-bolt"
						x1="30"
						y1="15"
						x2="70"
						y2="85"
						gradientUnits="userSpaceOnUse"
					>
						<stop offset="0%" stop-color="#ff7675" />
						<stop offset="50%" stop-color="#ff5451" />
						<stop offset="100%" stop-color="#f97316" />
					</linearGradient>
					<filter
						id="gz-logo-glow"
						x="-10"
						y="-10"
						width="120"
						height="120"
						filterUnits="userSpaceOnUse"
					>
						<feGaussianBlur stdDeviation="2.5" result="blur" />
						<feComposite in="SourceGraphic" in2="blur" operator="over" />
					</filter>
				</defs>
				<polygon
					points="50,4 90,26 90,74 50,96 10,74 10,26"
					stroke="url(#gz-logo-hex)"
					stroke-width="5"
					stroke-linejoin="round"
					fill="#0b0f19"
					fill-opacity="0.95"
				/>
				<circle cx="50" cy="13" r="2.5" fill="#00f2fe" />
				<circle cx="82" cy="31" r="2.5" fill="#00f2fe" />
				<circle cx="82" cy="69" r="2.5" fill="#00f2fe" />
				<circle cx="50" cy="87" r="2.5" fill="#00f2fe" />
				<circle cx="18" cy="69" r="2.5" fill="#00f2fe" />
				<circle cx="18" cy="31" r="2.5" fill="#00f2fe" />
				<path
					d="M54,18 L30,52 L48,52 L42,82 L70,46 L50,46 Z"
					fill="url(#gz-logo-bolt)"
					filter="url(#gz-logo-glow)"
				/>
			</svg>
		</div>

		<div
			v-if="showText"
			class="font-display font-black tracking-wider uppercase text-white leading-none flex items-center"
			:class="textSize"
		>
			<span>GEAR</span>
			<span
				class="text-brand-red ml-0.5 group-hover:text-amber-400 transition-colors"
			>
				ZONE
			</span>
		</div>
	</div>
</template>

