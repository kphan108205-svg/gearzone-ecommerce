<template>
	<div class="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
		<header class="bg-slate-900 border-b border-slate-800 py-4 px-6">
			<div class="max-w-7xl mx-auto flex items-center justify-between">
				<div class="text-xl font-bold tracking-wider text-red-500 font-display">
					⚡ GEARZONE
				</div>
				<div class="text-xs text-slate-400">Hệ thống Gaming Gear</div>
			</div>
		</header>

		<main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
			<router-view />
		</main>

		<footer
			class="bg-slate-900 border-t border-slate-800 py-6 text-center text-xs text-slate-500"
		>
			<div class="max-w-7xl mx-auto">
				© 2026 GEARZONE Vietnam. All rights reserved.
			</div>
		</footer>
	</div>
</template>

<script setup>
// Khung layout cơ bản cho khách hàng
</script>
