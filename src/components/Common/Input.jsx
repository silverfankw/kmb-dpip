import PropTypes from 'prop-types'
import { Text, TextField } from '@radix-ui/themes'
import { MessageText } from './MessageText'

export const Input = ({
    id,
    type = "text",
    inputMode,
    pattern,
    validInput = true,
    invalidMessage = "",
    value = "",
    style = "",
    placeholder = "",
    minLength,
    maxLength,
    onChange,
    onInput,
}) => {
    return (
        <div>
            {placeholder && (
                <Text
                    as="label"
                    htmlFor={id}
                    size="1"
                    weight="medium"
                    color="gray"
                    className="mb-1 block"
                >
                    {placeholder}
                </Text>
            )}
            <TextField.Root
                id={id}
                type={type}
                size="3"
                variant="surface"
                inputMode={inputMode}
                value={value}
                pattern={pattern}
                minLength={minLength}
                maxLength={maxLength}
                className={style}
                onChange={e => onChange?.(e.target.value)}
                onInput={onInput}
            />
            {invalidMessage && !validInput && value.length > 0 && (
                <MessageText message={invalidMessage} color="red" />
            )}
        </div>
    )
}

Input.propTypes = {
    id: PropTypes.string,
    type: PropTypes.string,
    inputMode: PropTypes.string,
    pattern: PropTypes.string,
    validInput: PropTypes.bool,
    invalidMessage: PropTypes.string,
    value: PropTypes.string,
    style: PropTypes.string,
    placeholder: PropTypes.string,
    minLength: PropTypes.number,
    maxLength: PropTypes.number,
    onChange: PropTypes.func,
    onInput: PropTypes.func,
    submitAction: PropTypes.func,
}