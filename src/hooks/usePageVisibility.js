import { useSyncExternalStore } from 'react'

const getIsPageVisible = () =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden'

const syncRootVisibilityAttribute = (visible) => {
    if (typeof document === 'undefined') return
    if (visible) {
        delete document.documentElement.dataset.pageHidden
    } else {
        document.documentElement.dataset.pageHidden = 'true'
    }
}

let isVisible = getIsPageVisible()
syncRootVisibilityAttribute(isVisible)

const listeners = new Set()

const handleVisibilityChange = () => {
    const next = getIsPageVisible()
    if (next === isVisible) return
    isVisible = next
    syncRootVisibilityAttribute(next)
    listeners.forEach(listener => listener())
}

const subscribe = (listener) => {
    listeners.add(listener)
    if (listeners.size === 1 && typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange)
    }
    return () => {
        listeners.delete(listener)
        if (listeners.size === 0 && typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }
}

const getSnapshot = () => {
    const next = getIsPageVisible()
    if (next !== isVisible) {
        isVisible = next
        syncRootVisibilityAttribute(next)
    }
    return isVisible
}

export const usePageVisibility = () =>
    useSyncExternalStore(subscribe, getSnapshot, () => true)
