import { Flex, Switch, Text } from '@radix-ui/themes'

export const SwitchButton = ({ checked, onCheckedChange, control, label, disabled = false }) => {
    return (
        <Text as="label" size="2">
            <Flex align="center" gap="2">
                {control ?? <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />}
                {label}
            </Flex>
        </Text>
    )
}