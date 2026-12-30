<template>
    <!-- Screen readers would otherwise read the name of the icon -->
    <span class="material-icons-round" :class="{ 'is-real': real || realIcons.has(name.trim()) }" :data-glyph="glyphs[name.trim()] || '*'"
        :aria-hidden="$attrs['aria-label'] || $attrs.title ? undefined : true">
        <span class="icon-name" v-text="name" />
    </span>
</template>

<script lang="ts">
// Displayed instead of icons by terminal themes. Only characters found in every monospace font.
const glyphs: { [name: string]: string } = {
    access_time: "@",
    add: "+",
    apps: "::",
    audio_file: "~",
    audiotrack: "~",
    auto_awesome: "*",
    bar_chart: "#",
    check: "x",
    checklist: "=",
    clear: "x",
    close: "x",
    compress: "=",
    delete: "x",
    edit: "/",
    error: "!",
    error_outline: "!",
    face: "@",
    filter_alt: ">",
    filter_alt_off: "?",
    folder: "/",
    folder_off: "?",
    image_not_supported: "~",
    label: "#",
    label_off: "?",
    library_music: "O",
    lock: "*",
    manage_search: "?",
    menu_book: "?",
    more_vert: ":",
    music_note: "~",
    music_off: "?",
    numbers: "#",
    pause: "||",
    person: "@",
    playlist_play: "=",
    public: "o",
    queue: "=",
    save: "s",
    search: "?",
    search_off: "?",
    settings: "%",
    sync: "@",
    sticky_note_2: "=",
    view_list: "=",
    volume_down: "<)",
    volume_mute: "<x",
};

// Arrows and the like are clearer as icons, also in terminal themes
const realIcons = new Set(["arrow_back", "arrow_downward", "arrow_drop_down", "arrow_upward", "chevron_left", "chevron_right",
    "download", "expand_less", "expand_more", "logout", "play_arrow", "playlist_add", "queue_music", "shuffle",
    "skip_next", "skip_previous", "upload"]);
</script>

<script setup lang="ts">
defineProps<{
    name: string,
    // Also use the icon itself in terminal themes
    real?: boolean,
}>();
</script>
