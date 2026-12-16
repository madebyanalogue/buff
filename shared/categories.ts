import type { Exercise, Slot, SlotCategory, SlotProgress } from './types'

export const CATEGORY_ORDER: SlotCategory[] = [
  'strength',
  'core',
  'carry',
  'balance',
  'mobility',
  'cardio',
]

/** Neon RGB category accents */
export const CATEGORY_COLOR: Record<SlotCategory, string> = {
  strength: '#FF2D55',
  core: '#00F5FF',
  carry: '#FF9F0A',
  balance: '#BF5AF2',
  mobility: '#39FF14',
  cardio: '#1B7BFF',
}

export const CATEGORY_LABEL: Record<SlotCategory, string> = {
  strength: 'Strength',
  core: 'Core',
  carry: 'Carry',
  balance: 'Balance',
  mobility: 'Mobility',
  cardio: 'Cardio',
}

export function categoryFromMovement(movement: Exercise['movement']): SlotCategory {
  if (movement === 'lift') return 'strength'
  if (movement === 'core') return 'core'
  if (movement === 'balance') return 'balance'
  if (movement === 'mobility') return 'mobility'
  return 'cardio'
}

export function categoryStyle(category: SlotCategory): { borderLeftColor: string } {
  return { borderLeftColor: CATEGORY_COLOR[category] }
}

export function groupSlotProgress(
  slots: Slot[],
  progress: SlotProgress[],
): { category: SlotCategory; items: { slot: Slot; progress: SlotProgress }[] }[] {
  const byCat = new Map<SlotCategory, { slot: Slot; progress: SlotProgress }[]>()
  for (const cat of CATEGORY_ORDER) byCat.set(cat, [])

  for (const slot of slots) {
    const sp = progress.find((p) => p.slotId === slot.id)
    if (!sp) continue
    byCat.get(slot.category)?.push({ slot, progress: sp })
  }

  return CATEGORY_ORDER
    .map((category) => ({ category, items: byCat.get(category) ?? [] }))
    .filter((g) => g.items.length > 0)
}

export function groupExercises(
  exercises: Exercise[],
  slotById: Record<string, Slot | undefined>,
): { category: SlotCategory; items: Exercise[] }[] {
  const byCat = new Map<SlotCategory, Exercise[]>()
  for (const cat of CATEGORY_ORDER) byCat.set(cat, [])

  for (const ex of exercises) {
    const cat = ex.slotId && slotById[ex.slotId]
      ? slotById[ex.slotId]!.category
      : categoryFromMovement(ex.movement)
    byCat.get(cat)?.push(ex)
  }

  return CATEGORY_ORDER
    .map((category) => ({
      category,
      items: (byCat.get(category) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((g) => g.items.length > 0)
}
