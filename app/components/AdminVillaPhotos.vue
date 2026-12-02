<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
    <!-- Upload zone -->
    <div class="flex items-center justify-between">
      <div>
        <p class="eyebrow !text-gold-600">{{ $t('admin.photos') }}</p>
        <p class="mt-1 text-xs text-muted">{{ $t('admin.photosHint') }}</p>
      </div>
      <UButton
        color="primary"
        variant="solid"
        size="md"
        :label="$t('admin.upload')"
        icon="ph:upload-bold"
        :loading="uploading"
        @click="triggerFileInput"
      />
      <input
        ref="fileInput"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        class="hidden"
        @change="onFileChange"
      />
    </div>

    <!-- Upload errors -->
    <UAlert
      v-for="(err, i) in uploadErrors"
      :key="i"
      class="mt-3"
      color="error"
      variant="soft"
      icon="ph:warning-circle-bold"
      :title="err.filename"
      :description="err.error"
    />

    <!-- Gallery grid -->
    <div v-if="images.length" class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      <div
        v-for="(img, i) in images"
        :key="img.id"
        class="group relative aspect-square overflow-hidden rounded-[var(--radius-md)] border border-sand-200 bg-ivory"
      >
        <img :src="img.url" :alt="img.altId || ''" class="h-full w-full object-cover" loading="lazy" />
        <!-- Cover badge -->
        <div v-if="img.isCover" class="absolute left-2 top-2 rounded-[var(--radius-sm)] bg-gold-400 px-2 py-0.5 text-[10px] font-semibold text-charcoal">
          {{ $t('admin.cover') }}
        </div>
        <!-- Position + actions overlay -->
        <div class="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-charcoal/70 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
          <span class="text-xs text-ivory">{{ i + 1 }}</span>
          <div class="flex gap-1">
            <button
              class="icon-only flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-ivory/20 text-ivory hover:bg-ivory/30"
              :disabled="i === 0"
              @click="moveImage(img, i - 1)"
            >
              <UIcon name="ph:arrow-up-bold" class="size-4" />
            </button>
            <button
              class="icon-only flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-ivory/20 text-ivory hover:bg-ivory/30"
              :disabled="i === images.length - 1"
              @click="moveImage(img, i + 1)"
            >
              <UIcon name="ph:arrow-down-bold" class="size-4" />
            </button>
            <button
              class="icon-only flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-ivory/20 text-ivory hover:bg-red-500/80"
              @click="deleteImage(img)"
            >
              <UIcon name="ph:trash-bold" class="size-4" />
            </button>
          </div>
        </div>
        <!-- Set cover button -->
        <button
          v-if="!img.isCover"
          class="absolute right-2 top-2 icon-only rounded-[var(--radius-sm)] bg-ivory/20 px-2 py-1 text-[10px] text-ivory opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gold-400 hover:text-charcoal"
          @click="setCover(img)"
        >
          {{ $t('admin.setCover') }}
        </button>
      </div>
    </div>

    <div v-else class="mt-6 rounded-[var(--radius-md)] border-2 border-dashed border-sand-300 p-12 text-center">
      <UIcon name="ph:images-square-bold" class="size-12 text-sand-400" />
      <p class="mt-3 text-sm text-muted">{{ $t('admin.noPhotos') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

const props = defineProps<{ villa: any }>()
const emit = defineEmits<{ changed: [] }>()

const images = ref([...(props.villa.images || [])])
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadErrors = ref<Array<{ filename: string; error: string }>>([])

function triggerFileInput() {
  fileInput.value?.click()
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files?.length) return

  uploading.value = true
  uploadErrors.value = []

  const formData = new FormData()
  for (const file of Array.from(input.files)) {
    formData.append('files', file)
  }

  try {
    const res = await $fetch(`/api/admin/villas/${props.villa.id}/images`, {
      method: 'POST',
      body: formData,
    }) as any

    if (res.ok) {
      images.value.push(...res.data.uploaded)
      uploadErrors.value = res.data.errors
      emit('changed')
    }
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Upload failed')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function moveImage(img: any, newPosition: number) {
  try {
    await $fetch(`/api/admin/images/${img.id}`, {
      method: 'PUT',
      body: { position: newPosition },
    })
    // Reorder local array
    const idx = images.value.findIndex((i) => i.id === img.id)
    if (idx === -1 || newPosition < 0 || newPosition >= images.value.length) return
    const [moved] = images.value.splice(idx, 1)
    images.value.splice(newPosition, 0, moved)
  } catch (e: any) {
    alert(e?.data?.statusMessage)
  }
}

async function setCover(img: any) {
  try {
    await $fetch(`/api/admin/images/${img.id}`, {
      method: 'PUT',
      body: { isCover: true },
    })
    images.value.forEach((i) => { i.isCover = i.id === img.id })
    emit('changed')
  } catch (e: any) {
    alert(e?.data?.statusMessage)
  }
}

async function deleteImage(img: any) {
  if (!confirm('Delete this image?')) return
  try {
    await $fetch(`/api/admin/images/${img.id}`, { method: 'DELETE' })
    images.value = images.value.filter((i) => i.id !== img.id)
    emit('changed')
  } catch (e: any) {
    alert(e?.data?.statusMessage)
  }
}
</script>
