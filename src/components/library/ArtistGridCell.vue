<template>
    <div data-pw="artist" class="flex flex-col gap-2">
        <ArtistPhoto :name="artist.name" :image-urls="imageUrls" @click="openArtist" class="w-full shrink-0
            cursor-pointer origin-center transition-all ease-out duration-100
            hover:opacity-90 hover:scale-105" />
        <div class="min-w-0 text-sm font-medium">
            <div class="truncate">
                <span v-link @click="openArtist" v-text="artist.name" :title="artist.name"
                    class="cursor-pointer text-ls-900 dark:text-ds-200 hover:text-accent-600 hover:underline" />
            </div>
            <div class="text-xs text-ls-500 dark:text-ds-400"
                v-text="`${artist.num_songs} ${pluralize('song', artist.num_songs)}`" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { vLink } from "@/link";
import { useRouter } from 'vue-router';

import { ArtistHeader } from '@/api/dto';
import ArtistPhoto from '@/components/library/ArtistPhoto.vue';
import { pluralize } from '@/format';
import { makeArtistURL } from '@/router';

const router = useRouter();

const props = defineProps<{
    artist: ArtistHeader,
    // Undefined while loading
    imageUrls?: string[],
}>();

function openArtist() {
    router.push(makeArtistURL(props.artist.name));
}
</script>
