import { Button, Callout, Flex, Text } from '@radix-ui/themes'
import { AlertCircle } from 'lucide-react'
import { useSelector } from 'react-redux'

import { errorMessageConfig, getAppTextConfig } from '../sharedComponentConfig'

export const ErrorMessage = ({ error, onRetry }) => {
    const language = useSelector(state => state.userPreference.language)
    const appText = getAppTextConfig(language)

    return (
        <Flex align="center" justify="center" p="4" width="100%">
            <Callout.Root color="red" variant="surface" size="3" role="alert" style={{ maxWidth: '42rem', width: '100%' }}>
                <Callout.Icon>
                    <AlertCircle size={20} aria-hidden="true" />
                </Callout.Icon>
                <Flex direction="column" gap="3" align="start">
                    <Callout.Text>
                        <Text as="span" size="2">
                            {error || errorMessageConfig.fallback}
                        </Text>
                    </Callout.Text>
                    <Button
                        type="button"
                        variant="soft"
                        color="red"
                        size="2"
                        onClick={onRetry ?? (() => window.location.reload())}
                    >
                        {onRetry ? appText.routeDataRetry : errorMessageConfig.refresh}
                    </Button>
                </Flex>
            </Callout.Root>
        </Flex>
    )
}