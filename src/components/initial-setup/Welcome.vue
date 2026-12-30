<template>
	<Step :title="`Welcome to ${siteName}!`" description="Your server is up and running, let's configure a couple things.">
		<Button label="Sounds good!" size="xl" @click="emits('proceed')" data-pw="submit-welcome" />
	</Step>
</template>

<script setup lang="ts">
import { siteName } from "@/site-name";
import Button from "@/components/basic/Button.vue";
import Step from "@/components/initial-setup/Step.vue";

const emits = defineEmits<{
	"proceed": [],
}>();
</script>
