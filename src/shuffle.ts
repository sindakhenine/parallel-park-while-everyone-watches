export type Category = 'bad' | 'taxi' | 'good' | 'flee'
const span = (start: number, end: number) => Array.from({ length: end - start + 1 }, (_, i) => start + i)
export const groups: Record<Category, number[]> = {
  bad: span(1, 20),
  taxi: span(21, 23),
  good: span(24, 29),
  flee: span(30, 32),
}
export const storageKey = 'parking.speech.bags.32.v1'
type Bag = { queue: number[]; last: number }
type History = Partial<Record<Category, Bag>> & { recent?: number }
type Store = Pick<Storage, 'getItem' | 'setItem'>

function shuffle(items: number[], random: () => number) {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const temp = copy[i]
    copy[i] = copy[j]
    copy[j] = temp
  }
  return copy
}
function valid(bag: Bag | undefined, pool: number[]): bag is Bag {
  return Boolean(
    bag &&
    Array.isArray(bag.queue) &&
    new Set(bag.queue).size === bag.queue.length &&
    bag.queue.every((id) => pool.includes(id)) &&
    pool.includes(bag.last) &&
    !bag.queue.includes(bag.last),
  )
}

export class ShuffleBags {
  private state: History = {}
  private roles: string[]
  private random: () => number
  private store?: Store
  constructor(roles: string[], store?: Store, random: () => number = Math.random) {
    this.roles = roles
    this.random = random
    this.store = store
  }
  // Draw only at the instant playback can actually start. Superseded and expired
  // reactions never take a line from the bag.
  play(category: Category, start: (id: number) => boolean) {
    try {
      const data = this.store?.getItem(storageKey)
      if (data) {
        const stored = JSON.parse(data)
        if (stored && typeof stored === 'object' && !Array.isArray(stored)) this.state = stored
      }
    } catch {
      this.store = undefined
    }
    const pool = groups[category]
    const previous = this.state[category]
    const bag = valid(previous, pool) ? previous : { queue: [], last: 0 }
    if (!bag.queue.length) {
      bag.queue = shuffle(pool, this.random)
      // No consecutive duplicate across cycles, even with other categories between them.
      if (bag.queue[0] === bag.last) {
        const i = 1 + Math.floor(this.random() * (bag.queue.length - 1))
        const next = bag.queue[i]
        bag.queue[i] = bag.queue[0]
        bag.queue[0] = next
      }
    }
    const lastRole = this.roles[(this.state.recent ?? 0) - 1]
    // Preserve the shuffled order except to separate back-to-back performances
    // by the same actor when an unplayed alternative is available.
    const alt = bag.queue.findIndex((id) => id !== bag.last && this.roles[id - 1] !== lastRole)
    const index = Math.max(0, alt)
    const id = bag.queue[index]
    if (!start(id)) return
    bag.queue.splice(index, 1)
    bag.last = id
    this.state[category] = bag
    this.state.recent = id
    try {
      this.store?.setItem(storageKey, JSON.stringify(this.state))
    } catch {
      this.store = undefined
    }
  }
}

export function browserStore() {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}
