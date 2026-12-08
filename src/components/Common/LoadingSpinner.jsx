import { Flex, Spinner } from '@radix-ui/themes'

export const LoadingSpinner = () => (
    <Flex justify="center" align="center" height="100%">
        <Spinner size="3" />
    </Flex>
)