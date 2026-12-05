import PropTypes from 'prop-types'
import { Button as RadixButton } from '@radix-ui/themes'

export const Button = ({ style = '', text, disabled, onClick, variant = 'solid', color }) => {
    return (
        <RadixButton
            type="button"
            variant={variant}
            color={color}
            size="2"
            className={style}
            onClick={() => onClick()}
            disabled={disabled}
        >
            {text}
        </RadixButton>
    )
}

Button.propTypes = {
    style: PropTypes.string,
    text: PropTypes.string.isRequired,
    disabled: PropTypes.bool,
    onClick: PropTypes.func.isRequired,
    variant: PropTypes.string,
    color: PropTypes.string,
}