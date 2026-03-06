<template>
  <div id="app">
    <Navbar />
    <HeroSection />
    <FeaturesSection />
    <StackSection />
    <DifferentiatorsSection />
    <RoadmapSection />
    <FooterSection />
  </div>
</template>

<script setup lang="ts">
import Navbar from './components/Navbar.vue'
import HeroSection from './components/HeroSection.vue'
import FeaturesSection from './components/FeaturesSection.vue'
import StackSection from './components/StackSection.vue'
import DifferentiatorsSection from './components/DifferentiatorsSection.vue'
import RoadmapSection from './components/RoadmapSection.vue'
import FooterSection from './components/FooterSection.vue'
</script>

<style>
#app {
  min-height: 100vh;
}
</style>
