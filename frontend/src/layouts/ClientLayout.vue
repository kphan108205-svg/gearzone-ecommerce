<template>
	<div class="min-h-screen bg-brand-bg text-brand-text flex flex-col font-sans">
		<!-- Header -->
		<Navbar />

		<!-- Main -->
		<main
			class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28.75 md:pt-38 pb-12"
		>
			<router-view />
		</main>

		<!-- Footer -->
		<footer
			class="bg-surface-container-lowest border-t border-brand-border py-6 text-center text-xs text-brand-muted/70"
		>
			<div class="max-w-7xl mx-auto">
				© 2026 GEARZONE Vietnam. All rights reserved.
			</div>
		</footer>
	</div>
</template>

<script setup>
import Navbar from "../components/common/Navbar.vue";
</script>
