/**
 * Bali Haven — Nuxt UI v3 component customization.
 *
 * Goal: every component must NOT look like the default Nuxt UI.
 *  - Editorial serif headings + Inter body
 *  - Sharp editorial radius (4-10px, not 16px+)
 *  - Warm tropical palette (jungle/sand/ivory/gold) instead of indigo
 *  - Generous spacing, layered shadows
 *  - All tap targets ≥ 44px (WCAG 2.5.5)
 *
 * Docs: https://ui.nuxt.com/components — each component has a `slots`,
 * `variants`, and `defaultVariants` config.
 */
export default defineAppConfig({
  ui: {
    // =================================================================
    // Colors — semantic, mapped from main.css :root vars
    // =================================================================
    colors: {
      primary: 'jungle',
      secondary: 'sand',
      neutral: 'charcoal',
      success: 'jungle',
      warning: 'gold',
      error: 'red',
      info: 'sky',
    },

    // =================================================================
    // Button — editorial, 44px tap target minimum, gold hover accent
    // =================================================================
    button: {
      slots: {
        base: [
          'relative inline-flex items-center justify-center gap-2',
          'font-sans font-medium tracking-tight whitespace-nowrap',
          'focus-visible:outline-2 focus-visible:outline-offset-2',
          'transition-[background-color,box-shadow,border-color,color,transform]',
          'duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)]',
          'disabled:pointer-events-none disabled:opacity-50',
          'min-h-11', // 44px tap target minimum (overridden per size)
        ].join(' '),
        label: 'truncate',
        leadingIcon: 'shrink-0 size-5',
        trailingIcon: 'shrink-0 size-5',
        loadingIcon: 'shrink-0 size-5 animate-spin',
      },
      variants: {
        // Variants — tropical luxury palette
        variant: {
          solid:
            'text-[var(--ui-primary-contrast)] bg-[var(--ui-primary)] shadow-[var(--shadow-sm)] hover:bg-[color-mix(in_srgb,var(--ui-primary)_85%,var(--color-gold-500)_15%)] hover:shadow-[var(--shadow-md)] active:scale-[0.98]',
          outline:
            'border border-[var(--ui-border)] text-[var(--ui-text)] bg-transparent hover:bg-[var(--ui-bg-elevated)] hover:border-[var(--ui-primary)]',
          soft:
            'text-[var(--ui-primary)] bg-[color-mix(in_srgb,var(--ui-primary)_10%,transparent)] hover:bg-[color-mix(in_srgb,var(--ui-primary)_18%,transparent)]',
          subtle:
            'text-[var(--ui-primary)] bg-[var(--ui-bg-elevated)] hover:bg-[var(--ui-bg-muted)]',
          ghost:
            'text-[var(--ui-text-muted)] bg-transparent hover:bg-[var(--ui-bg-muted)] hover:text-[var(--ui-text)]',
          link:
            'text-[var(--ui-primary)] underline-offset-4 hover:underline px-0 min-h-0 shadow-none',
        },
        size: {
          // All sizes meet 44px tap target (min-h-11 = 44px)
          xs: 'text-xs px-2.5 min-h-11',
          sm: 'text-sm px-3 min-h-11',
          md: 'text-sm px-4 min-h-11',
          lg: 'text-base px-5 min-h-12',
          xl: 'text-lg px-6 min-h-14',
        },
        block: {
          true: 'w-full',
        },
      },
      defaultVariants: {
        variant: 'solid',
        size: 'md',
      },
    },

    // =================================================================
    // Input — editorial, sharp border, jungle focus ring
    // =================================================================
    input: {
      slots: {
        root: 'inline-flex items-center gap-1.5 w-full',
        base: [
          'block w-full bg-transparent',
          'rounded-[var(--radius-md)]',
          'border border-[var(--ui-border)]',
          'text-[var(--ui-text)] placeholder:text-[var(--ui-text-dim)]',
          'px-3.5 py-2.5 text-sm min-h-11', // 44px
          'transition-[border-color,box-shadow] duration-[var(--duration-fast)]',
          'focus:border-[var(--ui-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--ui-primary)_25%,transparent)] focus:outline-none',
          'disabled:opacity-50 disabled:cursor-not-allowed',
        ].join(' '),
        leading: 'pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5 text-[var(--ui-text-dim)]',
        trailing: 'absolute inset-y-0 end-0 flex items-center pe-3.5 text-[var(--ui-text-dim)]',
      },
    },

    // =================================================================
    // Select (USelectMenu / USelect) — match Input aesthetic
    // =================================================================
    select: {
      slots: {
        base: [
          'rounded-[var(--radius-md)] border border-[var(--ui-border)]',
          'text-[var(--ui-text)] bg-transparent',
          'min-h-11 px-3.5 py-2.5 text-sm',
          'focus:border-[var(--ui-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--ui-primary)_25%,transparent)]',
          'transition-[border-color,box-shadow] duration-[var(--duration-fast)]',
        ].join(' '),
        trailing: 'text-[var(--ui-text-dim)]',
      },
    },

    selectMenu: {
      slots: {
        base: 'min-w-32 bg-[var(--ui-bg-elevated)] border border-[var(--ui-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] overflow-hidden',
        item: 'px-3 py-2 text-sm min-h-11 flex items-center gap-2 text-[var(--ui-text)] hover:bg-[var(--ui-bg-muted)] cursor-pointer',
        label: 'px-3 py-1.5 text-xs font-semibold text-[var(--ui-text-dim)] uppercase tracking-wider',
      },
    },

    // =================================================================
    // Modal — editorial, sharp corners, warm overlay
    // =================================================================
    modal: {
      slots: {
        overlay: 'fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--color-charcoal)_55%,transparent)] backdrop-blur-sm',
        content: [
          'relative z-50 bg-[var(--ui-bg-elevated)]',
          'rounded-[var(--radius-lg)] shadow-[var(--shadow-xl)]',
          'w-full max-w-lg my-8 mx-auto',
          'border border-[var(--ui-border)]',
        ].join(' '),
        header: 'px-6 pt-6 pb-2 border-b border-[var(--ui-border-muted)]',
        body: 'px-6 py-4',
        footer: 'px-6 pb-6 pt-2 border-t border-[var(--ui-border-muted)] flex gap-3 justify-end',
        title: 'font-serif text-xl text-[var(--ui-text)] font-medium tracking-tight',
        description: 'text-sm text-[var(--ui-text-muted)] mt-1',
        close: 'absolute top-4 end-4 text-[var(--ui-text-dim)] hover:text-[var(--ui-text)] min-h-11 min-w-11',
      },
    },

    // =================================================================
    // Card — editorial, warm shadow, sharp-ish corners
    // =================================================================
    card: {
      slots: {
        root: [
          'bg-[var(--ui-bg-elevated)] border border-[var(--ui-border)]',
          'rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)]',
          'transition-[transform,box-shadow] duration-[var(--duration-base)] [transition-timing-function:var(--ease-luxury)]',
        ].join(' '),
        header: 'p-5 border-b border-[var(--ui-border-muted)]',
        body: 'p-5',
        footer: 'p-5 border-t border-[var(--ui-border-muted)] flex gap-2 items-center',
        title: 'font-serif text-lg text-[var(--ui-text)] font-medium',
        description: 'text-sm text-[var(--ui-text-muted)] mt-0.5',
      },
    },

    // =================================================================
    // Badge — editorial pill, gold/jungle variants
    // =================================================================
    badge: {
      slots: {
        base: [
          'inline-flex items-center gap-1',
          'px-2.5 py-0.5 text-xs font-semibold tracking-wide',
          'rounded-[var(--radius-pill)]',
          'border',
          'whitespace-nowrap',
          'min-h-6', // badges can be smaller — they're not tap targets
        ].join(' '),
      },
      variants: {
        variant: {
          solid: 'text-[var(--ui-bg)] bg-[var(--color-jungle-700)] border-transparent',
          soft: 'text-[var(--color-jungle-700)] bg-[color-mix(in_srgb,var(--color-jungle-500)_15%,transparent)] border-transparent',
          outline: 'text-[var(--ui-text-muted)] border-[var(--ui-border)] bg-transparent',
          subtle: 'text-[var(--color-gold-600)] bg-[color-mix(in_srgb,var(--color-gold-300)_25%,transparent)] border-transparent',
        },
        color: {
          gold: 'text-[var(--color-charcoal)] bg-[var(--color-gold-300)] border-transparent',
          jungle: 'text-[var(--color-ivory)] bg-[var(--color-jungle-700)] border-transparent',
          sand: 'text-[var(--color-charcoal)] bg-[var(--color-sand-200)] border-transparent',
          ivory: 'text-[var(--color-charcoal)] bg-[var(--color-ivory)] border-[var(--color-sand-200)]',
        },
      },
      defaultVariants: {
        variant: 'soft',
        color: 'jungle',
      },
    },

    // =================================================================
    // Skeleton — warm shimmer
    // =================================================================
    skeleton: {
      slots: {
        base: 'bg-[var(--color-sand-100)] animate-pulse rounded-[var(--radius-sm)]',
      },
    },

    // =================================================================
    // Dropdown — match Modal aesthetic
    // =================================================================
    dropdownMenu: {
      slots: {
        base: 'min-w-44 bg-[var(--ui-bg-elevated)] border border-[var(--ui-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] overflow-hidden py-1',
        item: 'px-3 py-2.5 text-sm min-h-11 flex items-center gap-2 text-[var(--ui-text)] hover:bg-[var(--ui-bg-muted)] cursor-pointer',
        label: 'px-3 py-1.5 text-xs font-semibold text-[var(--ui-text-dim)] uppercase tracking-wider',
      },
    },

    // =================================================================
    // Separator — editorial thin gold
    // =================================================================
    separator: {
      slots: {
        root: 'block bg-[var(--ui-border)]',
        border: 'border-[var(--ui-border)]',
      },
    },

    // =================================================================
    // Tooltip
    // =================================================================
    tooltip: {
      slots: {
        base: 'bg-[var(--color-charcoal)] text-[var(--color-ivory)] text-xs px-2.5 py-1.5 rounded-[var(--radius-sm)] shadow-[var(--shadow-md)] font-sans',
      },
    },

    // =================================================================
    // Form / Field — wrapper label
    // =================================================================
    field: {
      slots: {
        label: 'block text-sm font-medium text-[var(--ui-text)] mb-1.5',
        hint: 'text-xs text-[var(--ui-text-dim)] mt-1',
        error: 'text-xs text-[var(--ui-error)] mt-1',
      },
    },

    // =================================================================
    // Navigation menu / links
    // =================================================================
    navigationMenu: {
      slots: {
        root: 'relative flex items-center gap-1',
        link: [
          'inline-flex items-center gap-1.5 px-3 py-2 rounded-[var(--radius-sm)]',
          'text-sm font-medium text-[var(--ui-text-muted)]',
          'hover:text-[var(--ui-text)] hover:bg-[var(--ui-bg-muted)]',
          'transition-colors duration-[var(--duration-fast)]',
          'min-h-11',
        ].join(' '),
        linkActive: 'text-[var(--ui-primary)] bg-[color-mix(in_srgb,var(--ui-primary)_10%,transparent)]',
      },
    },
  },
})
