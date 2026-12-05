import PropTypes from 'prop-types'
import { Text } from '@radix-ui/themes'

export const MessageText = ({ message = "", style = {}, tailwindStyle = "", color }) => {
    return (
        <Text as="span" size="1" color={color} style={style} className={tailwindStyle}>
            {message}
        </Text>
    )
}

MessageText.propTypes = {
    message: PropTypes.string.isRequired,
    style: PropTypes.object,
    tailwindStyle: PropTypes.string,
    color: PropTypes.string,
}