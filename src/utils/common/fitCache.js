export const createFontFitCache = (maxSize = 300) => {
    const cache = new Map()

    const isFontsReady = () =>
        typeof document === 'undefined' || document.fonts?.status === 'loaded'

    return {
        get(key) {
            if (!isFontsReady() || !cache.has(key)) return undefined
            const value = cache.get(key)
            cache.delete(key)
            cache.set(key, value)
            return value
        },
        set(key, value) {
            if (!isFontsReady()) return
            if (cache.has(key)) {
                cache.delete(key)
            } else if (cache.size >= maxSize) {
                cache.delete(cache.keys().next().value)
            }
            cache.set(key, value)
        },
    }
}
