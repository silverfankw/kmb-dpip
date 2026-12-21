export const SELECT_THEME = {
    text: 'var(--gray-12)',
    mutedText: 'var(--gray-11)',
    icon: 'var(--gray-10)',
    focusedIcon: 'var(--accent-11)',
    controlBackground: 'var(--color-surface)',
    menuBackground: 'var(--color-panel-solid)',
    border: 'var(--gray-a6)',
    borderHover: 'var(--gray-a8)',
    borderFocus: 'var(--accent-8)',
    focusRing: 'var(--accent-a4)',
    optionHover: 'var(--gray-a3)',
    optionActive: 'var(--accent-a4)',
    optionSelectedBg: 'var(--accent-a3)',
    optionSelectedBorder: 'var(--accent-a7)',
    optionSelectedText: 'var(--accent-12)',
}

export const createRouteSelectStyles = (isMobile, selectTheme = SELECT_THEME, isDesktop = !isMobile) => ({
    container: base => ({
        ...base,
        width: '100%',
    }),
    control: (base, state) => ({
        ...base,
        background: selectTheme.controlBackground,
        color: selectTheme.text,
        boxShadow: state.isFocused ? `0 0 0 3px ${selectTheme.focusRing}` : 'none',
        minHeight: 52,
        border: `1px solid ${state.isFocused ? selectTheme.borderFocus : selectTheme.border}`,
        borderRadius: 'var(--radius-4)',
        transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
        cursor: state.isDisabled ? 'wait' : 'text',
        '&:hover': {
            borderColor: state.isFocused ? selectTheme.borderFocus : selectTheme.borderHover,
        },
    }),
    menu: base => ({
        ...base,
        background: selectTheme.menuBackground,
        backdropFilter: 'blur(14px)',
        border: `1px solid ${selectTheme.border}`,
        borderRadius: 'var(--radius-4)',
        boxShadow: 'var(--shadow-5)',
        color: selectTheme.text,
        zIndex: 99999,
        fontSize: isMobile ? '14px' : base.fontSize,
        overflow: 'hidden',
        width: '100%',
    }),
    menuPortal: base => ({
        ...base,
        zIndex: 99999,
        ...(isDesktop ? { minWidth: 'min(760px, calc(100vw - 32px))' } : {}),
    }),
    menuList: base => ({
        ...base,
        maxHeight: isMobile ? '220px' : '420px',
        overflowX: 'hidden',
        overflowY: 'auto',
        padding: '5px',
        '&::-webkit-scrollbar': {
            width: '8px',
        },
        '&::-webkit-scrollbar-track': {
            background: 'transparent',
        },
        '&::-webkit-scrollbar-thumb': {
            background: 'var(--gray-a6)',
            borderRadius: '999px',
            '&:hover': {
                background: 'var(--gray-a8)',
            },
        },
    }),
    option: (base, state) => ({
        ...base,
        position: 'relative',
        border: state.isSelected
            ? `1px solid ${selectTheme.optionSelectedBorder}`
            : state.isFocused
                ? `1px solid ${selectTheme.border}`
                : '1px solid transparent',
        borderRadius: 'var(--radius-3)',
        backgroundColor: state.isSelected
            ? selectTheme.optionSelectedBg
            : state.isFocused
                ? selectTheme.optionHover
                : 'transparent',
        color: state.isSelected ? selectTheme.optionSelectedText : selectTheme.text,
        cursor: 'pointer',
        margin: '1px 0',
        padding: '8px 10px',
        width: 'auto',
        whiteSpace: 'normal',
        wordWrap: 'break-word',
        transition: 'background-color 0.18s ease, border-color 0.18s ease',
        '&:hover': {
            backgroundColor: selectTheme.optionHover,
            border: `1px solid ${selectTheme.optionSelectedBorder}`,
        },
        '&:active': {
            backgroundColor: selectTheme.optionActive,
        },
    }),
    input: base => ({
        ...base,
        color: selectTheme.text,
        fontSize: '16px',
        margin: 0,
        fontWeight: 500,
    }),
    placeholder: base => ({
        ...base,
        color: selectTheme.mutedText,
        opacity: 0.85,
        fontWeight: 500,
        fontSize: '14px',
    }),
    singleValue: base => ({
        ...base,
        color: selectTheme.text,
        margin: 0,
        fontWeight: 500,
        maxWidth: '100%',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
    }),
    valueContainer: base => ({
        ...base,
        padding: '6px 4px 6px 0',
        gap: '2px',
    }),
    indicatorsContainer: base => ({
        ...base,
        alignSelf: 'center',
    }),
    dropdownIndicator: (base, state) => ({
        ...base,
        color: state.isFocused ? selectTheme.focusedIcon : selectTheme.icon,
        width: 44,
        height: 44,
        padding: '12px',
        transition: 'color 0.18s ease',
        '&:hover': {
            color: selectTheme.focusedIcon,
        },
    }),
    noOptionsMessage: base => ({
        ...base,
        color: selectTheme.mutedText,
        textAlign: 'center',
        padding: '12px',
        fontWeight: 500,
    }),
    loadingMessage: base => ({
        ...base,
        color: selectTheme.mutedText,
        textAlign: 'center',
        padding: '12px',
        fontWeight: 500,
    }),
})
