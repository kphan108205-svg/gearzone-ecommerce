<script setup>
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";
import ToastContainer from "../components/common/ToastContainer.vue";
import FloatingChatWidget from "../components/chat/FloatingChatWidget.vue";
</script>

<template>
	<div class="min-h-screen bg-brand-bg text-brand-text flex flex-col font-sans">
		<!-- Header -->
		<Navbar />

		<!-- Main -->
		<main
			class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-32.5 md:pt-46.25 pb-12"
		>
			<router-view />
		</main>

		<!-- Footer -->
		<Footer />

		<!-- Floating Customer Support Live Chat -->
		<FloatingChatWidget />

		<!-- Global Toast Notifications -->
		<ToastContainer />
	</div>
</template>
