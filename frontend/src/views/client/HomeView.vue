<template>
	<div class="space-y-8 sm:space-y-12">
		<HeroSection />
		<TrustBadges />
		<FlashSaleSection />
		<FeaturedProducts />
		<BrandPartners />
	</div>
</template>

<script setup>
import HeroSection from "../../components/client/HeroSection.vue";
import TrustBadges from "../../components/client/TrustBadges.vue";
import FlashSaleSection from "../../components/client/FlashSaleSection.vue";
import FeaturedProducts from "../../components/client/FeaturedProducts.vue";
import BrandPartners from "../../components/client/BrandPartners.vue";
</script>
