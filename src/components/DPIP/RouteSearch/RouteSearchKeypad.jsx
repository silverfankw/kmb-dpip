import { useEffect, useRef, useState } from 'react'
import { Button, Dialog, ScrollArea, Text, TextField } from '@radix-ui/themes'
import { Delete, Filter } from 'lucide-react'
import { RouteNumber, RouteDetails } from './RouteOption'
import { RouteTypeFilterBar } from './RouteTypeFilterBar.jsx'
import { getAppTextConfig } from '../../sharedComponentConfig'
import { getRouteSearchResult } from '@utils'
import '@styles/routeSearch/routeSearchKeypad.css'

const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

const keypadText = {
    zh: {
        title: '搜尋路線', close: '關閉', clear: '清除', backspace: '刪除一字',
        numbers: '數字', letters: '可用字母',
    },
    en: {
        title: 'Search routes', close: 'Close', clear: 'Clear', backspace: 'Backspace',
        numbers: 'Numbers', letters: 'Available letters',
    },
}

export const RouteSearchKeypad = ({
    searchIndex,
    availableTypes = [],
    selectedTypes = [],
    onToggleType,
    language,
    uiMode,
    onSelect,
    onClose,
}) => {
    const queryRef = useRef(null)
    const hasSelectedRouteRef = useRef(false)
    const selectionKey = selectedTypes.join(',')
    const prevSelectionKeyRef = useRef(selectionKey)
    const [query, setQuery] = useState('')
    const [isFilterOpen, setIsFilterOpen] = useState(false)
    const text = keypadText[language === 'en' ? 'en' : 'zh']
    const appText = getAppTextConfig(language)
    const { matches, letters, nextCharacters } = getRouteSearchResult(searchIndex, query)

    useEffect(() => {
        if (prevSelectionKeyRef.current !== selectionKey) {
            prevSelectionKeyRef.current = selectionKey
            if (query && getRouteSearchResult(searchIndex, query).matches.length === 0) {
                setQuery('')
            }
        }
    }, [selectionKey, searchIndex, query])

    const updateQuery = value => {
        setQuery(value)
        queryRef.current?.focus({ preventScroll: true })
    }

    return (
        <Dialog.Root
            open
            onOpenChange={open => {
                if (!open) onClose()
            }}
        >
            <Dialog.Content
                className="route-search-keypad"
                data-theme={uiMode}
                aria-describedby={undefined}
                onCloseAutoFocus={event => {
                    if (hasSelectedRouteRef.current) {
                        event.preventDefault()
                    }
                }}
                onKeyDown={event => {
                    event.stopPropagation()
                    if (event.ctrlKey || event.metaKey || event.altKey) return
                    if (/^[0-9a-z]$/i.test(event.key)) {
                        event.preventDefault()
                        const character = event.key.toUpperCase()
                        if (nextCharacters.has(character)) updateQuery(value => value + character)
                    } else if (event.key === 'Backspace') {
                        event.preventDefault()
                        updateQuery(value => value.slice(0, -1))
                    }
                }}
            >
                <header className="route-search-keypad__header">
                    <Dialog.Title size="4" mb="0" style={{ flex: 1 }}>
                        {text.title}
                    </Dialog.Title>
                    <Dialog.Close>
                        <Button type="button" variant="soft" color="gray" size="2">
                            {text.close}
                        </Button>
                    </Dialog.Close>
                </header>
                <div className="route-search-keypad__query">
                    <TextField.Root
                        ref={queryRef}
                        size="3"
                        variant="surface"
                        aria-label={text.title}
                        value={query}
                        placeholder={appText.routeInputPlaceholder}
                        readOnly
                        inputMode="none"
                        className="route-search-keypad__input"
                    />
                    {availableTypes.length > 0 && onToggleType && (
                        <button
                            type="button"
                            className={`route-query__filter-btn route-search-keypad__filter-btn${isFilterOpen ? ' route-query__filter-btn--open' : ''}${selectedTypes.length > 0 ? ' route-query__filter-btn--active' : ''}`}
                            aria-label={appText.routeTypeFilterLabel}
                            aria-expanded={isFilterOpen}
                            aria-pressed={isFilterOpen}
                            title={appText.routeTypeFilterLabel}
                            onClick={() => setIsFilterOpen(open => !open)}
                        >
                            <Filter size={16} aria-hidden="true" />
                            {selectedTypes.length > 0 && (
                                <span className="route-query__filter-count">{selectedTypes.length}</span>
                            )}
                        </button>
                    )}
                </div>
                {isFilterOpen && availableTypes.length > 0 && onToggleType && (
                    <RouteTypeFilterBar
                        className="route-type-filter--keypad"
                        types={availableTypes}
                        selectedTypes={selectedTypes}
                        onToggleType={onToggleType}
                        language={language}
                        uiMode={uiMode}
                        scrollable
                    />
                )}
                <ScrollArea type="auto" scrollbars="vertical" className="route-search-keypad__results" aria-label={text.title}>
                    <div className="route-search-keypad__results-inner">
                        {matches.map(option => (
                            <Button
                                key={option.value}
                                type="button"
                                variant="soft"
                                color="gray"
                                size="3"
                                className="route-search-keypad__result"
                                onClick={() => {
                                    hasSelectedRouteRef.current = true
                                    onSelect(option)
                                }}
                            >
                                <RouteNumber route={option.routeLabel} operator={option.detail.operator} isSpecial={option.isSpecial} isCancelled={option.isCancelled} isCustom={option.isCustom} componentType="Option" isMobile />
                                <RouteDetails origin={option.originLabel} destination={option.destinationLabel} remark={option.specialRemarkLabel} />
                            </Button>
                        ))}
                        {!matches.length && (
                            <Text as="p" size="2" color="gray" role="status">
                                {appText.routeSearchNoResults}
                            </Text>
                        )}
                    </div>
                </ScrollArea>
                <div className="route-search-keypad__keys">
                    <div className="route-search-keypad__numbers" role="group" aria-label={text.numbers}>
                        {digits.map(digit => (
                            <Button
                                key={digit}
                                type="button"
                                variant="soft"
                                color="gray"
                                size="3"
                                className="route-search-keypad__key"
                                disabled={!nextCharacters.has(digit)}
                                onClick={() => updateQuery(value => value + digit)}
                            >
                                {digit}
                            </Button>
                        ))}
                        <Button
                            type="button"
                            variant="outline"
                            color="gray"
                            size="3"
                            className="route-search-keypad__key route-search-keypad__clear"
                            disabled={!query}
                            onClick={() => updateQuery('')}
                        >
                            {text.clear}
                        </Button>
                        <Button
                            type="button"
                            variant="soft"
                            color="gray"
                            size="3"
                            className="route-search-keypad__key"
                            disabled={!nextCharacters.has('0')}
                            onClick={() => updateQuery(value => value + '0')}
                        >
                            0
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            color="gray"
                            size="3"
                            className="route-search-keypad__key route-search-keypad__backspace"
                            aria-label={text.backspace}
                            disabled={!query}
                            onClick={() => updateQuery(value => value.slice(0, -1))}
                        >
                            <Delete size={22} aria-hidden="true" />
                        </Button>
                    </div>
                    <ScrollArea type="auto" scrollbars="vertical" className="route-search-keypad__letters" role="group" aria-label={text.letters}>
                        <div className="route-search-keypad__letters-grid">
                            {letters.map(letter => (
                                <Button
                                    key={letter}
                                    type="button"
                                    variant="soft"
                                    color="sky"
                                    size="3"
                                    className="route-search-keypad__key"
                                    onClick={() => updateQuery(value => value + letter)}
                                >
                                    {letter}
                                </Button>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
            </Dialog.Content>
        </Dialog.Root>
    )
}